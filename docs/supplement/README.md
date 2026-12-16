# Operator proof supplement

This supplement keeps the audited InvoiceForgeSponsor at `0x83703De5C96836f880B67b60D1DA11092E942A47` and the original escrow. It adds scripts, observations and a pool view. No contract was deployed, reconfigured or withdrawn.

The supplement was developed from `81346eb` and is now merged into `main`. The organizer's bytecode audit referenced `b77de65`. The exact commit entered in the submission form is not available to these scripts; neither historical commit is rewritten. Sponsor runtime code hash remains `0x99dbb6763c3d5e75e1dee95be13847e9ae5d4b8bcdbd9b950dbef26430d20369`.

## Three outcomes on our v2 sponsor

| Case | Observed result | Evidence |
| --- | --- | --- |
| Gas price above 2 gwei | RPC rejected with `TX_SPONSOR_GASPRICE_TOO_HIGH`; no transaction or receipt found; sender nonce/balance, credit and vault unchanged between recorded blocks | [Admission observation](fee-outcomes.json). The signed-envelope hash is a local identifier, not an included transaction. |
| Disallowed selector | Included failure; sender paid `0.000028318 PROS`; wallet quota and vault unchanged | [Receipt, block 34764465](https://atlantic.pharosscan.xyz/tx/0xa681db6ff39a300898d8a144e59dab6f5d7eedf6752ed4e3ed9fdf3f1d36ab37) |
| Allowed selector, reverting target | Included failure; sponsor paid `0.000050364 PROS`; `0.0004 PROS` of wallet credit remained reserved | [Receipt, block 34764476](https://atlantic.pharosscan.xyz/tx/0x6a2c27dcedaff65545e81eba23027976d0b69b196835d2dbd357afdc5d413e03) |

These are intentional negative tests. The last case calls `markDelivered` on a nonexistent invoice. The dedicated runner bypasses application preflight so the network's fee behavior can be measured. The production sender continues to simulate first.

The admission error was captured on December 15 and its absent transaction/receipt plus unchanged state were rechecked on December 16 after the first capture stopped. Historical checks verify the recorded block states. A read-only verifier cannot recreate a past RPC error; rebroadcasting a newly signed test is a separate, explicit operation.

## Two senders in one block

Both transactions succeeded in **block 34764504**, using the same v2 sponsor:

- [Wallet A receipt](https://atlantic.pharosscan.xyz/tx/0xb0c98252551fcdcec265b522d51f2bf22b9c0d360153cdcb4c71114b91ecef49)
- [Wallet B receipt](https://atlantic.pharosscan.xyz/tx/0xe4d2edb65d888ba2466aa2b7d8d7206fb26b75ff93c3f8d4ff78c5a88aa720d1)

Each creates an unfunded test invoice for one base unit of tUSD. No token approval or transfer is involved. The test submits one pair and never retries to chase a shared block.

This proves same-block inclusion, not parallel scheduling. The sponsor uses per-wallet writes, but `createInvoice` also writes the escrow's shared invoice counter. Node scheduler traces would be needed for an execution-parallelism claim.

## Read-only verification

From the repository root, with Node 22+:

```sh
npm ci
npx tsx scripts/operator/verify-outcomes.ts
npx tsx scripts/operator/verify-same-block.ts
npx tsx scripts/operator/ledger.ts
node scripts/verify-sponsored.mjs
```

The scripts use public Atlantic RPC by default. Set `PHAROS_RPC_URL` for another Atlantic archive endpoint. Ledger scans use at most 1,000 blocks per request. Historical balance reads are required.

The ledger matches every `Authorized` event in its reported block range with a canonical receipt. It separates worst-case reserved credit, receipt fees and unused reservation. Direct calls to public `willPay` are identified separately. Registry deltas are reconciled per block, so two sponsored receipts in one block are compared with their combined fee. An unmatched vault movement stays visible instead of being attributed to an arbitrary transaction.

`45 PROS` is the organizer's operational funding target. The exact admission water level is not inferred from it. If an operator independently confirms a network threshold, `WATER_LEVEL_WEI` can supply it; the report labels that value operator-provided. Calls remaining are estimates for the selected gas ceiling at the current cap, bounded by both credit and call count.

## Reproduce new negative transactions

Read-only verification needs no key. Broadcasting needs an activated wallet already configured on this sponsor, enough native balance to pay the intentional decline, and remaining quota. An arbitrary new wallet is not automatically eligible.

Load `PRIVATE_KEY_A` locally without committing it, then choose a new output path:

```sh
PROOF_OUTPUT=/tmp/invoiceforge-fee-outcomes.json npx tsx scripts/operator/run-outcomes.ts --broadcast
npx tsx scripts/operator/verify-outcomes.ts /tmp/invoiceforge-fee-outcomes.json
```

This performs one rejected admission attempt and exactly two included negative tests, each capped at 200,000 gas and 2 gwei. Maximum included gas liability is `0.0008 PROS` in total. Existing output files are never silently overwritten. Review any recorded hash before retrying; `--resume` supports only the initial recorded admission rejection.

## Integration walkthrough

[Use the payer in a small TypeScript application](INTEGRATION.md). The default example is a keyless preview; broadcasting is opt-in. Public proof verification requires no team wallet access.

## Recorded operator position

At block **34764606**, nine authorizations reconciled across eight blocks. The vault held **44.998819973 PROS**. Reserved wallet credit totaled **0.0048 PROS**; actual sponsor fees totaled **0.001180027 PROS**; unused reservation was **0.003619973 PROS**. Wallet A had credit for 9 creates or 18 standard actions; B had 10 creates or 20 standard actions at the 2 gwei cap. These alternatives share the same credit, so they are not additive.
