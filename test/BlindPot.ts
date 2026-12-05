import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { BlindPot, BlindPot__factory } from "../types";
import { expect } from "chai";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("BlindPot")) as BlindPot__factory;
  const blindPot = (await factory.deploy()) as BlindPot;
  const blindPotAddress = await blindPot.getAddress();
  return { blindPot, blindPotAddress };
}

async function buyTickets(blindPot: BlindPot, signers: HardhatEthersSigner[], n: number) {
  const price = await blindPot.TICKET_PRICE();
  for (let i = 0; i < n; i++) {
    const buyer = signers[i % signers.length];
    const tx = await blindPot.connect(buyer).buyTicket({ value: price });
    await tx.wait();
  }
}

describe("BlindPot", function () {
  let signers: Signers;
  let blindPot: BlindPot;
  let blindPotAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }
    ({ blindPot, blindPotAddress } = await deployFixture());
  });

  it("starts open with zero tickets and zero pot", async function () {
    expect(await blindPot.phase()).to.eq(0); // Open
    expect(await blindPot.ticketCount()).to.eq(0);
    expect(await blindPot.pot()).to.eq(0);
  });

  it("rejects a ticket with the wrong price", async function () {
    await expect(
      blindPot.connect(signers.alice).buyTicket({ value: ethers.parseEther("0.002") }),
    ).to.be.revertedWith("BlindPot: wrong ticket price");
  });

  it("sells tickets and tracks owners + pot", async function () {
    await buyTickets(blindPot, [signers.alice, signers.bob, signers.deployer], 3);
    expect(await blindPot.ticketCount()).to.eq(3);
    expect(await blindPot.ticketsOwned(signers.alice.address)).to.eq(1);
    expect(await blindPot.ticketsOwned(signers.bob.address)).to.eq(1);
    const price = await blindPot.TICKET_PRICE();
    expect(await blindPot.pot()).to.eq(price * 3n);
  });

  it("refuses to draw with fewer than MIN_TICKETS_TO_DRAW tickets", async function () {
    await buyTickets(blindPot, [signers.alice], 2);
    await expect(blindPot.draw()).to.be.revertedWith("BlindPot: not enough tickets");
  });

  it("refuses to draw before the delay unless sold out", async function () {
    await buyTickets(blindPot, [signers.alice, signers.bob], 5);
    await expect(blindPot.draw()).to.be.revertedWith("BlindPot: draw too early");
  });

  it("draws an encrypted winner, reveals it via public decrypt, and pays the winner", async function () {
    this.timeout(120000);
    const buyers = [signers.alice, signers.bob, signers.deployer];
    await buyTickets(blindPot, buyers, 5);

    // Fast-forward past the 1h draw delay.
    await ethers.provider.send("evm_increaseTime", [3601]);
    await ethers.provider.send("evm_mine", []);

    const tx = await blindPot.draw();
    await tx.wait();
    expect(await blindPot.phase()).to.eq(1); // Drawn

    const handle = await blindPot.winningIndexHandle();
    expect(handle).to.not.eq(ethers.ZeroHash);

    // Public-decrypt the winning index off-chain (mock relayer in tests).
    const decrypted = await fhevm.publicDecrypt([handle]);
    const clearIndex = Number(decrypted.clearValues[handle]);

    const revealTx = await blindPot.reveal(decrypted.abiEncodedClearValues, decrypted.decryptionProof);
    await revealTx.wait();
    expect(await blindPot.phase()).to.eq(2); // Revealed
    expect(await blindPot.winningIndex()).to.eq(clearIndex);

    const winner = await blindPot.winner();
    expect(buyers.map((s) => s.address)).to.include(winner);

    // Non-winner cannot claim.
    const loser = buyers.find((s) => s.address !== winner)!;
    await expect(blindPot.connect(loser).claim()).to.be.revertedWith("BlindPot: not the winner");

    // Winner claims the whole pot.
    const potBefore = await blindPot.pot();
    const winnerSigner = buyers.find((s) => s.address === winner)!;
    const claimTx = await blindPot.connect(winnerSigner).claim();
    await claimTx.wait();
    expect(await blindPot.phase()).to.eq(3); // Claimed
    expect(await blindPot.pot()).to.eq(0);
    expect(potBefore).to.eq((await blindPot.TICKET_PRICE()) * 5n);
  });

  it("rejects a forged reveal (wrong cleartext for the handle)", async function () {
    this.timeout(120000);
    await buyTickets(blindPot, [signers.alice, signers.bob], 5);
    await ethers.provider.send("evm_increaseTime", [3601]);
    await ethers.provider.send("evm_mine", []);
    await (await blindPot.draw()).wait();

    const handle = await blindPot.winningIndexHandle();
    const decrypted = await fhevm.publicDecrypt([handle]);
    // Forge: claim the winning index is 999 (out of range for 5 tickets).
    const forgedCleartexts = ethers.AbiCoder.defaultAbiCoder().encode(["uint32"], [999]);
    await expect(blindPot.reveal(forgedCleartexts, decrypted.decryptionProof)).to.be.reverted;
  });
});
