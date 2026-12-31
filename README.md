# ShadeDesk BNB

Institutional privacy treasury, shielded payroll & merchant checkout router, cryptographic **Viewing-Key** selective-disclosure desk, and **`@hinkal/mcp`** AI-agent spend-limit firewall built on live **Hinkal Protocol** deployments on **BNB Smart Chain (`Chain ID 56`)**.

- **Live Web App (GitHub Pages):** https://wwwaang3.github.io/shadedesk-bnb/
- **Hackathon Track:** BNB Privacy Hackathon — `Hinkal — Private Transactions on BNB Chain`
- **Demo Video:** [`docs/media/shadedesk_demo.mp4`](./docs/media/shadedesk_demo.mp4)

![ShadeDesk BNB — Live Hinkal BSC 56 Registry](./docs/media/01-hinkal-bsc.jpg)

## What Is Live-Verified vs. Locally Simulated

- **Live BNB Chain (`56`) Mainnet Verified:**
  - Official deployment addresses extracted directly from `@hinkal/common@0.4.2` (`common/src/constants/deploy-data/deploy-data-bnbMainnet.json.cjs` and `chains.constants.cjs`).
  - Live `eth_chainId`, `eth_blockNumber`, `eth_gasPrice`, `eth_getCode` bytecode verification for all 10 deployed Hinkal contracts + `poseidon2` and `poseidon4` via `https://bsc-dataseed.binance.org` (fallback `https://bsc-rpc.publicnode.com`).
  - Refreshed `2026-12-31` read-only telemetry snapshot saved in [`telemetry/bsc-rpc-snapshot.json`](./telemetry/bsc-rpc-snapshot.json) and [`src/data/hinkalBscSnapshot.json`](./src/data/hinkalBscSnapshot.json): **BSC Mainnet (`56`)** block `#142,573,107` (`0x87f7e33`, gas `0.05 gwei` via `https://bsc-dataseed.binance.org/`) and **BSC Testnet (`97`)** block `#151,698,397` (`0x90abbdd`, gas `0.1 gwei` via `https://bsc-testnet-rpc.publicnode.com`).
  - Live view reads: `Hinkal.getRootHash()`, `Hinkal.m_index()`, `Hinkal.owner()` (Timelock), `HinkalHelper.getRelayStore()`, `HinkalHelper.MAX_LEAVES_PD()` (`100`), `HinkalHelper.calculateRelayFee(...)`, `ReceiveVaultFactory.vaultVersionCount()`, and live pool balances (`BNB`, `USDT`, `USDC`, `WBNB`).
  - Live token list: `51` supported BSC tokens fetched via `POST https://wallet-prodv12.hinkal.io/server/get-tokens-for-chain` (`{ "chainId": 56 }`), the exact route in `@hinkal/common@0.4.2`.
  - Complete `35`-tool catalog audited directly from `@hinkal/mcp@0.0.8` README.
- **Locally Simulated / Honest `$0.00` Spend Scope:**
  - `contracts/src/ShadeDeskTreasury.sol` is compiled and tested locally in Foundry (`22/22` tests including `4 × 256`-run fuzz suites); it is **not** broadcast to BSC mainnet or testnet (`$0.00` real wallet spend, zero fake hashes).
  - UTXO payroll note splitting, stealth merchant checkout QR payloads, BscScan metadata exposure reduction scores (explicitly labeled **heuristic field exposure**), Web Crypto AES-256-GCM viewing keys, and the `@hinkal/mcp` JSON-RPC firewall evaluator run locally in-browser and in Node CLI with no custody or private-key handling.

## Official Hinkal BNB Chain (`56`) Contracts Verified

Extracted from `@hinkal/common@0.4.2` and verified with `eth_getCode` on BNB Chain (`56`):

| Contract | Address | Verified Bytecode |
| --- | --- | ---: |
| Hinkal Pool | `0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4` | `22,454 B` |
| HinkalHelper | `0x22EC8949E47795E01A8e42D60f7681075071fD95` | `14,428 B` |
| DepositOnChainUTXOs | `0x5c678009c53b154dE1baE9a0b6daE5eB9cE902B0` | `5,626 B` |
| HinkalWrapper | `0x0fAb8C78cC588D2dc2B96971685747FC980c08fb` | `5,611 B` |
| Emporium | `0x0AEcD18E04FB5263155476059fDcAA41a8efF0F9` | `2,227 B` |
| EmporiumAdmin | `0xD4081DEc94633b863DCAe04ecd63D4cEcA708Ce7` | `1,690 B` |
| HinkalWallet | `0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49` | `3,589 B` |
| LiFi ExternalAction | `0x93A4b8A37B0282e01340f827b92854B1cf956E29` | `6,607 B` |
| Timelock (Owner) | `0x65C649917Df3359FbADdf262adb8Aa8e486897c0` | `8,260 B` |
| ReceiveVaultFactory | `0xB2445b1f2fB462F4cF4EAdb90584ce19DBB0acfd` | `708 B` |
| `poseidon2` (via `Hinkal.poseidon2()`) | `0xA7405f60b443FA6083ECd54d6af59B9d89E349de` | `9,743 B` |
| `poseidon4` (via `Hinkal.poseidon4()`) | `0x894AaD927d215ABF3F482F7c1CB51c2B38bfAAe0` | `16,276 B` |

## Architecture

- **`contracts/src/ShadeDeskTreasury.sol`**:
  - **Shielded Merchant Invoices:** Encrypted note commitments, stealth receipt hash verification, expiry/cancel controls, nullifier replay protection, relayer fee BPS cap, balance-delta escrow accounting, and `nonReentrant` guards.
  - **Shielded Batch Payroll Router:** Capped at `MAX_PAYROLL_NOTES_PER_BATCH = 100` (matching live `HinkalHelper.MAX_LEAVES_PD()`), per-batch duplicate nullifier detection, chained commitment root, exact total conservation.
  - **Viewing-Key Attestation Registry:** Anchors only the `SHA-256` commitment of an AES-256-GCM disclosure bundle on-chain (no amounts, memos, or counterparties leaked), with issuer revocation.
  - **AI-Agent Spend Policy Guard:** On-chain mirror of the `@hinkal/mcp` policy firewall enforcing active state, token/action allowlists, per-tx cap, rolling 24h cap, and intent replay protection.
- **`src/core/`**: Browser + Node 24 dual-runtime TypeScript modules:
  - `hinkalBsc.ts` — Live BSC `56` RPC + Hinkal token API reader with retry/fallback + snapshot parity.
  - `shieldedFlow.ts` — UTXO payroll note splitter, merchant `shadedesk://pay` invoice URI generator, `HinkalHelper` fee parity, and heuristic exposure reduction calculator.
  - `viewingKey.ts` — Web Crypto `AES-256-GCM` selective-disclosure exporter & independent `SHA-256` commitment verifier.
  - `mcpGuard.ts` — Full `35`-tool `@hinkal/mcp@0.0.8` JSON-RPC 2.0 spend-limit firewall, rolling 24h ledger, and MCP client config generator.
  - `hinkalSdkBridge.mjs` — Node bridge loading `@hinkal/common@0.4.2` directly for CLI/tests parity verification.
- **`cli/shadedesk.mjs`**: Node CLI with `verify` (`10` live + offline checks), `registry`, `invoice`, `payroll`, `viewing-key`, and `guard-check`.
- **`docs/`**: Static 4-tab Vite web app deployed directly via GitHub Pages (`main:/docs`).

## Screenshots

| Live Hinkal BSC (56) Registry | Private Payroll & Checkout QR |
| --- | --- |
| ![Registry](./docs/media/01-hinkal-bsc.jpg) | ![Payroll](./docs/media/02-payroll-checkout.jpg) |

| Viewing-Key Selective Disclosure | `@hinkal/mcp` Firewall & CLI |
| --- | --- |
| ![Viewing Key](./docs/media/03-viewing-key.jpg) | ![MCP Guard](./docs/media/04-mcp-cli.jpg) |

## Quickstart & Verification

```bash
npm install
npx tsc --noEmit
npm run build
npm test                                               # 24/24 node --test tests
node cli/shadedesk.mjs verify                          # 10/10 live BSC 56 + offline checks
forge test --root contracts --no-dynamic-test-linking  # 22/22 tests (4 × 256 fuzz runs)
```

### CLI Examples

```bash
node cli/shadedesk.mjs registry
node cli/shadedesk.mjs invoice --amount 250 --token USDT --merchant "Acme Cloud"
node cli/shadedesk.mjs payroll --input 10000 --token USDT
node cli/shadedesk.mjs viewing-key
node cli/shadedesk.mjs guard-check --tool private_send --token USDT --amount 150 --chain 56
```

## License

MIT License — see [LICENSE](./LICENSE).
