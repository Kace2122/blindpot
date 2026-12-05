# BlindPot — a confidential raffle on the Zama Protocol

A confidential on-chain raffle built with [Zama FHEVM](https://docs.zama.ai/protocol) on **Sepolia testnet**.
Tickets cost 0.001 Sepolia ETH. The winning ticket is drawn as an **encrypted random number on-chain**,
so nobody — not even the deployer or any player — knows the winner until the public-decryption reveal.
The reveal is verified on-chain with `FHE.checkSignatures`, so a forged result reverts.

Live demo: https://kace2122.github.io/blindpot/

> This project is not audited, endorsed or operated by Zama. Use at your own risk.
> Sepolia testnet only — no real money.

## How it works

1. **Buy a ticket** — 0.001 Sepolia ETH, up to 50 tickets per round, minimum 5 to draw.
2. **Draw** — anyone calls `draw()` once 5+ tickets are sold and 1 hour has passed since the first
   ticket (or the round sells out). The contract generates the winning index as an encrypted random
   number with `FHE.randEuint32()` + `FHE.rem()`, marks it publicly decryptable with
   `FHE.makePubliclyDecryptable()`, and stores only its handle. The winner is unknown to everyone.
3. **Reveal** — anyone runs the Zama relayer `publicDecrypt` on the winning-index handle (in the
   browser via `@zama-fhe/relayer-sdk`, or via `scripts/demo-round.ts`), then submits the clear value
   + KMS proof to `reveal()`. The contract verifies the KMS signatures with `FHE.checkSignatures`
   before accepting the winner. A forged reveal reverts.
4. **Claim** — the revealed winner calls `claim()` and receives the whole pot.

## Confidentiality & fairness design

- **Outcome confidentiality:** the draw itself is encrypted randomness. No observer, player, or
  deployer can learn, influence, or front-run the winner before the reveal.
- **Verifiable outcome:** the reveal is a KMS-signed public decryption verified on-chain. The winner
  is the true decrypted draw, not a value the caller invented.
- **No encrypted user inputs needed:** players only send ETH, so the frontend is a plain ethers dApp.
  The only FHE operations are randomness (free) and one public decryption
  (0.1 Sepolia $ZAMA per the Zama docs, paid when the reveal is triggered).
- **Honest limitations:** `FHE.rem` by the ticket count has a negligible modulo bias for a demo
  raffle; it is documented here, not hidden. The 1-hour draw delay prevents an instant draw right
  after the first sale. This is a demo/hackathon build, **not audited** — do not use with real funds.

## Contracts

- `contracts/BlindPot.sol` — the raffle (FHEVM `@fhevm/solidity` 0.11.1, `ZamaEthereumConfig`).
- Local tests: `npx hardhat test` — 7/7 pass (buy/draw/reveal/claim full flow + forged-reveal rejection).
- Deploy (Sepolia): `PRIVATE_KEY=0x... npx hardhat deploy --network sepolia`
- Demo round: `PRIVATE_KEY=0x... STEP=<status|buy|draw|reveal|claim> npx hardhat run scripts/demo-round.ts --network sepolia`
  (the `buy` step buys 5 tickets from the deployer wallet, so the deployer wins the demo round).

## Frontend

## Live deployment (Sepolia)

- **BlindPot:** `0x0eF2f06C18699AfcdFCea38B6dDaEEC47E836402`
  ([Etherscan](https://sepolia.etherscan.io/address/0x0eF2f06C18699AfcdFCea38B6dDaEEC47E836402),
  deploy tx `0x286f1314c7c615a6ae05c86b80d72a1cd8335e251e1efc720dbbefcbae16a149`, block 12275784)
- Demo site: https://kace2122.github.io/blindpot/

`docs/` is a static site (GitHub Pages). It uses ethers v6 + the vendored `@zama-fhe/relayer-sdk`
web build (`docs/vendor/`) for the in-browser public decryption. The deployed address is wired
in `docs/index.html` (`CONTRACT_ADDRESS`); the ABI lives in `docs/abi.js`.

## Repo layout

```
contracts/BlindPot.sol   the raffle contract
test/BlindPot.ts         local mock tests (7/7)
deploy/deploy.ts         hardhat-deploy script
scripts/demo-round.ts    live demo-round driver (buy/draw/reveal/claim)
docs/                    static frontend + demo site (GitHub Pages)
```

## Submission context

Built for the Zama Developer Program Mainnet Season 5 — Confidential Gaming (deadline Dec 14, 2026).
Entry: contract + frontend + demo site + docs. Video pitch and X post are done separately by the builder.
