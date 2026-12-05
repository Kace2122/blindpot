# BlindPot — BUILD STATUS

Game: **BlindPot** — confidential raffle on the Zama Protocol (FHEVM), Sepolia testnet.
Repo: https://github.com/Kace2122/blindpot (public, main @ bc77317 + fixes)
Demo site: https://kace2122.github.io/blindpot/ (LIVE, HTTP 200, title verified)
Vetting: ~/workspace/hackathons/vetting-zama-gaming-2026-12-05.md (CONDITIONAL GO)
Deadline: Dec 14, 2026 23:59 AOE = Dec 15, 18:59 WIB. Prize 5,000 cUSDT (1st 2,500 / 2nd 1,500 / 3rd 1,000).

## Done (2026-12-05 ~19:00 WIB)

- [x] Contract `contracts/BlindPot.sol` — encrypted-random draw (FHE.randEuint32 + FHE.rem),
      public-decrypt reveal verified on-chain with FHE.checkSignatures, claim pays whole pot.
- [x] Local tests 7/7 PASS (mock mode: buy/draw/reveal/claim + forged-reveal rejection).
- [x] Frontend `docs/index.html` — connect/buy/draw/reveal/claim, vendored relayer SDK
      (`docs/vendor/`), disclaimer included. Serves 200 on Pages; vendor SDK + wasm also 200.
- [x] README.md + docs (architecture, fairness notes, modulo-bias honesty, disclaimer).
- [x] Deploy script (hardhat-deploy) + `scripts/demo-round.ts` (STEP=status|buy|draw|reveal|claim).
      Script verified to load; fails only with expected "address unknown" pre-deploy.
- [x] hardhat.config.ts patched: Sepolia uses PRIVATE_KEY env + publicnode RPC (no Infura key needed).
- [x] Repo created + pushed (main bc77317); GitHub Pages enabled (main + /docs).
- [x] Deployer wallet (throwaway, Sepolia only): 0x8Fb6d45874dfec896f8D829cc7B8e6fCbF45Be36
      — key ONLY in deployer-wallet.json (0600, gitignored). Funded 0.05 Sepolia ETH
      via Google Cloud faucet (tx 0x8b342d62867345e5a21fb4289ebcfdaf62f46e5af13bd1cd1aafd46905cf9cad,
      status 1, verified on-chain); ~0.0362 ETH left after deploy + demo buys.

## DEPLOYED + DEMO ROUND LIVE (2026-12-05 ~19:0x WIB)

- [x] **BlindPot DEPLOYED on Sepolia: `0x0eF2f06C18699AfcdFCea38B6dDaEEC47E836402`**
  ([Etherscan](https://sepolia.etherscan.io/address/0x0eF2f06C18699AfcdFCea38B6dDaEEC47E836402))
  Deploy tx `0x286f1314c7c615a6ae05c86b80d72a1cd8335e251e1efc720dbbefcbae16a149`,
  block 12275784, status 1, gas 8,555,847. Bytecode verified on-chain via publicnode.
- [x] CONTRACT_ADDRESS wired into docs/index.html + README; commit 4c948cf pushed to
  main. GitHub Pages LIVE at https://kace2122.github.io/blindpot/ (HTTP 200, address present).
- [x] **Demo round: 5 tickets BOUGHT (0.005 ETH total)** — STEP=buy, 5 separate txs:
  1. `0x82bdfe1c3ce9586d9258946ae928572aeb886c1fc63f13cab6ccb3a630613494`
  2. `0x5cd87da06e2e4041b189fced9f8b146037e4a43bc0db6ed82a1cce95efa621d2`
  3. `0xb89e7a9950ab841502f359e3efc4b5a37b89949910ce6cab84ce5607e81153d1`
  4. `0xd8c46e1658ee375bfeacf4988b1ba1e01193094debe66569555b1a6340b7c8fb`
  5. `0x6870dcadfb7da26dc7e86eb0eb4210760b8de3433b8524a0d8f9c576e562573d`
  On-chain state verified via STEP=status: phase Open, tickets 5, pot 0.005 ETH,
  ticket price 0.001 ETH, firstTicketAt 1796471880 (~18:58 WIB).
  First buy attempt timed out on the script's default RPC (egress flap); retry succeeded.
- [x] **Draw DONE 2026-12-05 ~20:03 WIB** — STEP=draw, tx
  `0x569e15045e6319ffbdf58b76952be9d64f2620ac2c80e34bdba32977cac80083`,
  block 12281598, status 1, verified on-chain; phase now **Drawn**, 5 tickets,
  pot 0.005 ETH. winningIndexHandle
  `0xfec07fb9e1207fcc6a55b190b5565ca2c9b3cfc128ff0000000000aa36a70400`
  (encrypted winning index — needs public decrypt to reveal the winner).
- [ ] **Reveal / claim BLOCKED — Sepolia ZAMA = 0.** ZAMA token contract resolved
  from Zama's official docs registry (docs.zama.org/protocol/protocol-apps/
  addresses/testnet/sepolia): `0xa798B04149e7a61cc95B7D114AD420e8969eA268`
  (symbol ZAMA, name ZAMAERC20, 18 decimals — verified on-chain). balanceOf
  deployer 0x8Fb6d45874dfec896f8D829cc7B8e6fCbF45Be36 = **0** (checked 20:01 WIB
  via publicnode eth_call). The faucet page's "Tokens Sent!" tx
  `0xadabca7458d4e339b0954121e346426e245f13b2738793918e4b35985484ca01`
  does NOT exist on Sepolia (Etherscan: "Transaction Hash not found";
  publicnode receipt null) — the 75 ZAMA never arrived. Reveal costs 0.1 ZAMA,
  so reveal + claim are NOT run and NOT faked. Next: re-claim ZAMA from
  https://faucet.testnet.zama.org/ (GitHub OAuth, browser task) → verify
  balanceOf ≥ 0.1 → STEP=reveal → STEP=claim (deployer wins by construction).
- Deployer wallet balance after deploy + buys + draw: ~0.036 Sepolia ETH (was 0.05).

## BLOCKED — needs parent-agent browser tasks (I cannot do these)

1. **Sepolia ETH = 0 on the deployer wallet.** Need ~0.03–0.05 ETH for deploy + demo tickets.
   - pk910 PoW faucet: HEADLESS ROUTE CLOSED — session start requires a custom captcha
     (Turnstile/hCaptcha, `requiredForStart: true`); the challenge script explicitly asks
     not to farm it. Do NOT bypass. (Config: minClaim 0.05 ETH, cryptonight diff 11.)
   - Google Cloud Web3 faucet (0.05 Sepolia ETH): daily drip per account; last attempt
     28 Nov said "already used, retry after Nov 28 11:13" — a week has passed, a fresh
     claim via cloud browser with ditirakc@gmail.com may work now.
     URL: https://cloud.google.com/application/web3/faucet/ethereum/sepolia
   - NOTE: kace's MAIN wallet 0xA4bE994D6d721734c48655231f43b121F4C90E63 already holds
     0.03688341669646448 Sepolia ETH (verified on publicnode). The agent does NOT hold
     its key — only kace can spend it. If he wants the deploy funded from it, that needs
     his explicit say + his signature; do NOT assume.
2. **Sepolia ZAMA = 0 — faucet claim FAILED.** Decryption costs 0.1 Sepolia ZAMA per reveal (Zama docs).
   Zama faucet gives 75 ZAMA/day per GitHub account — needs GitHub OAuth in the cloud
   browser with kace's logged-in GitHub session. URL: https://faucet.testnet.zama.org/
   The 5 Dec ~18:56 claim showed "Tokens Sent!" with tx
   0xadabca7458d4e339b0954121e346426e245f13b2738793918e4b35985484ca01, but that tx
   does NOT exist on Sepolia (verified 20:01 WIB: Etherscan "not found", publicnode
   receipt null; balanceOf = 0 on the official token contract
   0xa798B04149e7a61cc95B7D114AD420e8969eA268). Re-claim needed; verify balanceOf
   on-chain before trusting the faucet page again.

## After the faucets (run in order)

1. ~~Deploy~~ — DONE (see above).
2. ~~Fill CONTRACT_ADDRESS + push~~ — DONE (commit 4c948cf).
3. ~~Demo round STEP=buy~~ — DONE (5 tickets, 0.005 ETH). ~~STEP=draw~~ — DONE
   20:03 WIB (tx 0x569e15045e6319ffbdf58b76952be9d64f2620ac2c80e34bdba32977cac80083,
   phase Drawn, winningIndexHandle on-chain). STEP=reveal + STEP=claim BLOCKED on
   Sepolia ZAMA = 0 (faucet tx never landed — see above). Re-claim ZAMA, verify
   balanceOf ≥ 0.1 on-chain, then STEP=reveal → STEP=claim.
   (buy = 5 tickets, 0.005 ETH; deployer wins the demo round by construction.)
   Verify each tx on Sepolia Etherscan; record tx hashes here.
4. Update BUILD-STATUS.md + report back to parent with addresses/tx hashes/demo URL.

## Still missing for submission (kace's steps at the end — do NOT do agent-side)

- 3-minute video pitch (kace himself on camera — AI video/voice rejected).
- X post introducing the project.
- Submission form (needs: contract address, repo, demo URL, video link, X post).
- Unresolved open conditions (kace chose to build anyway): mainnet vs testnet cUSDT,
  payout timeline, KYC. No clarification email was sent, per his "gausah ngirim email".

## Honest ceiling

Long shot — Season 3 drew 188 submissions, Season 5 has only 3 winner slots. Most likely
outcome is a shipped entry with no prize. Build cost $0 (Sepolia testnet only).
