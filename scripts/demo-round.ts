// Demo-round driver for BlindPot on Sepolia.
// Usage:
//   PRIVATE_KEY=0x... STEP=status npx hardhat run scripts/demo-round.ts --network sepolia
//   PRIVATE_KEY=0x... STEP=buy npx hardhat run scripts/demo-round.ts --network sepolia
//   PRIVATE_KEY=0x... STEP=draw npx hardhat run scripts/demo-round.ts --network sepolia
//   PRIVATE_KEY=0x... STEP=reveal npx hardhat run scripts/demo-round.ts --network sepolia
//   PRIVATE_KEY=0x... STEP=claim npx hardhat run scripts/demo-round.ts --network sepolia
// Address resolution: BLIND_POT_ADDRESS env, else deployments/sepolia/BlindPot.json.
// The private key is NEVER printed. Buy step buys 5 tickets (0.005 ETH) from the
// deployer wallet, so the deployer is always the winner of the demo round.
import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";

const RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const ABI = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "docs", "abi.json"), "utf8"));

function getAddress(): string {
  if (process.env.BLIND_POT_ADDRESS) return process.env.BLIND_POT_ADDRESS;
  const f = path.join(__dirname, "..", "deployments", "sepolia", "BlindPot.json");
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8")).address;
  throw new Error("BlindPot address unknown: set BLIND_POT_ADDRESS or deploy first");
}

async function main() {
  // hardhat run does not forward trailing CLI args; pass the step via STEP env.
  const step = process.env.STEP || process.argv[process.argv.length - 1];
  const pk = process.env.PRIVATE_KEY;
  if (!pk) throw new Error("PRIVATE_KEY env var required");
  const provider = new ethers.JsonRpcProvider(RPC);
  const wallet = new ethers.Wallet(pk, provider);
  const address = getAddress();
  const pot = new ethers.Contract(address, ABI, wallet);
  const PHASES = ["Open", "Drawn", "Revealed", "Claimed"];

  if (step === "status") {
    const [phase, count, p, price, firstAt] = await Promise.all([
      pot.phase(), pot.ticketCount(), pot.pot(), pot.TICKET_PRICE(), pot.firstTicketAt(),
    ]);
    console.log(JSON.stringify({
      address, phase: PHASES[Number(phase)], tickets: Number(count),
      potEth: ethers.formatEther(p), ticketPriceEth: ethers.formatEther(price),
      firstTicketAt: Number(firstAt),
    }, null, 2));
    return;
  }

  if (step === "buy") {
    for (let i = 0; i < 5; i++) {
      const tx = await pot.buyTicket({ value: ethers.parseEther("0.001") });
      console.log(`buy ${i + 1}/5 tx ${tx.hash}`);
      await tx.wait();
    }
    console.log("bought 5 tickets");
    return;
  }

  if (step === "draw") {
    const tx = await pot.draw();
    console.log(`draw tx ${tx.hash}`);
    await tx.wait();
    console.log("drawn; winningIndexHandle:", await pot.winningIndexHandle());
    return;
  }

  if (step === "reveal") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const sdk = require("@zama-fhe/relayer-sdk");
    const instance = await sdk.createInstance(sdk.SepoliaConfig);
    const handle = await pot.winningIndexHandle();
    console.log("requesting publicDecrypt for handle", handle);
    const res = await instance.publicDecrypt([handle]);
    console.log("decrypted winning index:", res.clearValues[0]);
    const tx = await pot.reveal(res.abiEncodedClearValues, res.decryptionProof);
    console.log(`reveal tx ${tx.hash}`);
    await tx.wait();
    console.log("revealed; winner:", await pot.winner());
    return;
  }

  if (step === "claim") {
    const tx = await pot.claim();
    console.log(`claim tx ${tx.hash}`);
    await tx.wait();
    console.log("claimed");
    return;
  }

  throw new Error(`unknown step: ${step} (want status|buy|draw|reveal|claim)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
