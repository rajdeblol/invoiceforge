# InvoiceForge

**Milestone escrow for freelancers. Native gas sponsorship on Pharos Atlantic.**

A client deposits the project payment upfront. The freelancer delivers each milestone, the client approves it, and either participant can release the approved amount. InvoiceForge covers eligible transaction fees while giving the sponsor control over who can spend its gas budget.

[Live app](https://invoiceforge-mu.vercel.app/) · [Judge review](https://invoiceforge-mu.vercel.app/#judge) · [Sponsored receipts](docs/SPONSORED_FINAL.md) · [Operator proof pack](docs/supplement/README.md)

## A complete payment, on-chain

The final v2 sponsor paid for **six successful native `0x53` transactions**—create, fund, deliver, approve, release and refund.

| Recorded result | Amount |
| --- | --- |
| Client deposited into escrow | 100 tUSD |
| Approved work paid to freelancer | 40 tUSD |
| Undelivered work refunded to client | 60 tUSD |
| Gas paid by the sponsor across all six actions | 0.000695719 PROS |
| Native balance change for each sender during these actions | 0 |

Minting tUSD and approving the escrow were separate, self-paid setup transactions. tUSD is a test token with no monetary or redemption value.

The organizer approved the v2 source/deployed-bytecode match at commit [b77de65](https://github.com/rajdeblol/invoiceforge/tree/b77de65) and [funded its registry vault with 45 PROS](https://atlantic.pharosscan.xyz/tx/0x1fb814372f34308b383a3493bf10ad75c71c593b257e07a9346dcaf052ddc6c3). The vault uses a 2 gwei cap.

## Three fee outcomes on the same v2 sponsor

| Check | Observed result | Proof |
| --- | --- | --- |
| Gas price above the registry cap | Rejected before inclusion; no receipt found, recorded nonce and balances unchanged | [Captured RPC error and snapshots](docs/supplement/fee-outcomes.json) |
| Disallowed selector | Included failure; sender paid 0.000028318 PROS, quota and vault unchanged | [Block 34764465](https://atlantic.pharosscan.xyz/tx/0xa681db6ff39a300898d8a144e59dab6f5d7eedf6752ed4e3ed9fdf3f1d36ab37) |
| Allowed call that reverts | Sponsor paid 0.000050364 PROS; 0.0004 PROS reservation remained deducted | [Block 34764476](https://atlantic.pharosscan.xyz/tx/0x6a2c27dcedaff65545e81eba23027976d0b69b196835d2dbd357afdc5d413e03) |

The included failures are intentional negative tests. The admission error is a recorded RPC observation; the read-only verifier checks absent inclusion and historical snapshots rather than claiming to recreate that response.

## Two wallets, block 34764504

[Wallet A](https://atlantic.pharosscan.xyz/tx/0xb0c98252551fcdcec265b522d51f2bf22b9c0d360153cdcb4c71114b91ecef49) and [Wallet B](https://atlantic.pharosscan.xyz/tx/0xe4d2edb65d888ba2466aa2b7d8d7206fb26b75ff93c3f8d4ff78c5a88aa720d1) each completed a sponsored invoice creation in **block 34764504**. These receipts prove same-block inclusion. They do not establish parallel scheduling; the escrow writes a shared invoice counter.

## Reproduce the proof and operator ledger

Use Node.js 22+. These commands require no private key and send no transactions:

```sh
git clone https://github.com/rajdeblol/invoiceforge.git
cd invoiceforge
npm ci
node scripts/verify-sponsored.mjs
npx tsx scripts/operator/verify-outcomes.ts
npx tsx scripts/operator/verify-same-block.ts
npx tsx scripts/operator/ledger.ts
```

The ledger scans `Authorized` events, checks canonical receipts and reconciles aggregate fees against registry movements per block. The [recorded report](docs/supplement/operator-ledger.json), through block **34764606**, contains **9 authorizations across 8 reconciled blocks**:

| Accounting | PROS |
| --- | ---: |
| Reserved wallet credit | 0.0048 |
| Actual sponsor gas expenditure | 0.001180027 |
| Unused reservation retained against wallet credit | 0.003619973 |
| Recorded registry balance | 44.998819973 |

Wallet credit, configured authorization budget and registry funds are separate quantities. The organizer's 45 PROS funding target is not presented as an exact admission water level. Full methodology and limits are in the [operator proof pack](docs/supplement/README.md).

## What protects the sponsor?

| Protection | Implementation | Evidence |
| --- | --- | --- |
| Only permitted escrow calls | Target and function-selector allowlist | [Sponsor contract](contracts/InvoiceForgeSponsor.sol) |
| Each wallet spends its own allocation | Independent credit and call limits | [Isolation tests](test/Sponsor.t.sol) |
| Bounded reservation per action | Gas limit, gas-price cap and fee cap | [Quota boundary tests](test/Sponsor.t.sol) |
| Predictable failures stopped before signing | Registry checks, sponsor simulation and application simulation | [Preflight](sdk/preflight.ts) |
| Deterministic authorization | No timestamp-dependent decisions or external calls in the policy path | [Track 1 audit](docs/TRACK1_CHECKLIST.md) |
| Independent sender accounting | No shared storage writes in `willPay` | [Disjoint-slot test](test/Sponsor.t.sol) |
| Recoverable registry funds | Owner-only full exit and delayed claim | [Atlantic fork exit test](test/RegistryExit.t.sol) |

An approval reserves `gasLimit × maxFeePerGas` from the wallet's credit. Unused reservation headroom is intentionally not refunded to wallet credit; this conservative authorization budget bounds sponsor exposure, while the registry settles only actual gas. Actual gas settlement is measured from receipts and registry balances. An approved call that later reverts can still consume both gas and quota.

Limits persist until the owner resets an allocation. There is no automatic daily refill. Preflight reduces predictable failures; execution can still fail if state changes before inclusion.

## Proofs and their scope

| Evidence | What it establishes |
| --- | --- |
| [Final v2 sponsored lifecycle](docs/SPONSORED_FINAL.md) | Six successful invoice actions, unchanged sender balances and sponsor-paid gas |
| [Account B control](docs/evidence/b-control.json) | Successful sponsorship on the official reference app |
| [Phase 0 isolation](docs/evidence/challenge-01-isolation.json) | Identity-spoof and altered-call declines with protected quotas |
| [Exact quota and +1 checks](docs/evidence/exact-budget.json) | Read-only policy comparisons at a fixed block |
| [Ledger forensics](docs/evidence/challenge-02-ledger-forensics.json) | Who pays for an approved revert versus a direct call |
| [Deployment comparison](docs/evidence/deployment-match-v2.json) | Matching creation input and runtime outside constructor immutable slots |

The Phase 0 exact-budget probes use a gas limit of 1 to isolate the comparison. They do not demonstrate executable transaction acceptance. The official ChallengeSponsor proofs and InvoiceForge v2 receipts are separate runs.

## Run and verify

Use **Node.js 22 or newer** and [Foundry](https://getfoundry.sh/).

```sh
git clone https://github.com/rajdeblol/invoiceforge.git
cd invoiceforge
npm ci
npm run dev
```

Open http://localhost:3000. Public review features require no environment variables.

```sh
npm run typecheck
npm test
npm run build

# Verify the final sponsored receipts against Atlantic.
node scripts/verify-sponsored.mjs

# Rebuild with the deployment settings and compare bytecode.
forge build
node scripts/verify-deployment.mjs

# Check the current sponsor and sample invoice policy.
node scripts/check-sponsor.mjs

# Verify earlier Phase 0 and self-paid receipts.
node scripts/verify-evidence.mjs
```

The receipt scripts are read-only. They check recorded evidence without sending transactions. `PHAROS_RPC_URL` can select another Atlantic endpoint.

The deployed-path suite has 13 tests; five additional tests cover an explicitly undeployed delivery-rejection proposal. The registry exit test is skipped without an Atlantic fork. Run it separately:

```sh
forge test --match-contract RegistryExitTest \
  --fork-url https://atlantic.dplabs-internal.com \
  --evm-version cancun -vv
```

The fork test advances blocks locally and moves no live funds. Run `forge build` again with the default Paris settings before comparing deployed bytecode.

## Contracts

Pharos Atlantic · chain **688689**

| Contract | Address |
| --- | --- |
| InvoiceEscrow | [0x15D28cB58d1531EA759FC6bF0447f261655Db3d3](https://atlantic.pharosscan.xyz/address/0x15D28cB58d1531EA759FC6bF0447f261655Db3d3) |
| InvoiceForgeSponsor v2 | [0x83703De5C96836f880B67b60D1DA11092E942A47](https://atlantic.pharosscan.xyz/address/0x83703De5C96836f880B67b60D1DA11092E942A47) |
| TestUSD | [0x3E0558d69Cc7a93FB55437cc857e921aedF82a60](https://atlantic.pharosscan.xyz/address/0x3E0558d69Cc7a93FB55437cc857e921aedF82a60) |

[Deployment manifest](deployments.json) · [Compiler inputs](verification/) · [Full proof index](docs/SUBMISSION_PROOF.md)

## Build on it

`app/` contains the Next.js interface. `contracts/` holds the escrow, sponsor and test token. `sdk/` provides native encoding, guarded signing and fee attribution. Recorded evidence lives in `docs/evidence/`.

See [the development guide](docs/DEVELOPMENT.md) for invoice setup, wallet compatibility, local signing and deploying a separate instance.

New wallets need an allocation from the sponsor owner. Native signing requires unprefixed `eth_sign`; the app verifies the recovered signer. Wallets without that support can use the local signer. Private keys never enter the hosted app.

## Escrow settlement scope

The deployed escrow requires client approval after delivery and has no reject or timeout path. If the client does not approve, delivered work can remain unpaid and locked. dueDate is informational after creation. A [tested rejection proposal](proposals/) is available for review but is not deployed or supported by the funded sponsor.

## Review resources

[Final sponsored proof pack](docs/SPONSORED_FINAL.md) · [Source and bytecode checks](docs/TRACK1_CHECKLIST.md) · [Development and deployment notes](docs/DEVELOPMENT.md)

## Operator supplement

The [operator proof pack](docs/supplement/README.md) and [integration walkthrough](docs/supplement/INTEGRATION.md) are included in `main`. The audited contracts and deployment addresses remain unchanged.

## Film and local playground

[![Watch the 30-second InvoiceForge motion demo](public/demo/poster.jpg)](https://invoiceforge-mu.vercel.app/demo/invoiceforge.mp4)

1. **Watch the film.** A silent, captioned overview of the payment flow and sponsor protections.
2. **Try a boundary.** In [Judge Review](https://invoiceforge-mu.vercel.app/#judge), select **Exact credit**, then **Reservation 1 wei over credit**. This is a labelled local simulation.
3. **Verify a receipt.** Select a recorded invoice action and click **Verify receipt** to check canonical inclusion, execution, fees and available gas-payer evidence against Atlantic RPC.
4. **Inspect readiness.** The live panel reads the vault balance, cap and pending withdrawal, and simulates a sample invoice call.

No wallet or private key is needed to review the project. The dashboard’s **Watch replay** follows sponsored Invoice #2. Judge Review provides one-click verification of 16 checks, including four clearly labelled historical policy simulations; missing RPC data is shown as unavailable.


The hosted verification report can be downloaded as JSON. Its Protection Lab checks the exact gas/price caps, one unit above each cap, and a wrong selector at block 34687620. A passing positive control is required before a negative simulation is reported as passed. These simulations do not broadcast transactions or measure quota changes.

Run the same 16 checks without a browser using `npm run verify:all`. A mismatch or unavailable check produces a nonzero exit code.
