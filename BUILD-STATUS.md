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
      — key ONLY in deployer-wallet.json (0600, gitignored). Balance 0 Sepolia ETH.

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
2. **Sepolia ZAMA = 0.** Decryption costs 0.1 Sepolia ZAMA per reveal (Zama docs).
   Zama faucet gives 75 ZAMA/day per GitHub account — needs GitHub OAuth in the cloud
   browser with kace's logged-in GitHub session. URL: https://faucet.testnet.zama.org/

## After the faucets (run in order)

1. `PRIVATE_KEY=$(python3 -c "import json;print(json.load(open('deployer-wallet.json'))['private_key'])") npx hardhat deploy --network sepolia`
   — record contract address + deploy tx.
2. Fill CONTRACT_ADDRESS in docs/index.html + README, commit, push (Pages rebuilds).
3. Demo round: STEP=buy → wait 1h (draw delay) → STEP=draw → STEP=reveal → STEP=claim.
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
