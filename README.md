# InvoiceForge

Milestone payments for freelancers, with gas sponsorship on Pharos Atlantic.

A client funds an invoice upfront. The freelancer delivers each milestone, the client approves it, and either participant can release the approved payment. InvoiceForge adds a sponsor policy and a preflight check so eligible users can make those calls without paying gas themselves.

[Open the app](https://invoiceforge-mu.vercel.app/) · [Read the evidence](docs/SUBMISSION_PROOF.md) · [Inspect sponsorship](https://invoiceforge-mu.vercel.app/#quota)

## 30-second demo

[![Watch the InvoiceForge demo](public/demo/poster.jpg)](https://invoiceforge-mu.vercel.app/demo/invoiceforge.mp4)

[Watch with captions and judge tools](https://invoiceforge-mu.vercel.app/#judge) · [Download the MP4](public/demo/invoiceforge.mp4)

The motion demo explains the completed sponsored flow and sponsorship protections. See [final sponsored receipts](docs/SPONSORED_FINAL.md).

## Try it without a wallet

Select **Watch replay** on the dashboard. It follows a real 100 tUSD invoice through funding, delivery, approval, a 40 tUSD payment and a 60 tUSD refund. Each step links to its receipt on PharosScan.

The replay uses recorded transactions. Both participants paid their own gas in this run.

## Sponsored run completed

The organizer audited and funded v2. Create, fund, deliver, approve, release and refund are confirmed with unchanged sender balances and sponsor-paid gas. [Inspect receipts and fees](docs/SPONSORED_FINAL.md) or run `node scripts/verify-sponsored.mjs`.

## Track 1 review

The corrected sponsor, source matching script and exit tests are documented in [TRACK1_CHECKLIST.md](docs/TRACK1_CHECKLIST.md). The old sponsor is archived. Wallet limits now persist until an owner reset; there are no timestamp-based policy decisions or shared writes in willPay.

## What works today

| Part | Status |
| --- | --- |
| Create, fund, deliver, approve and release | Completed on Atlantic with self-paid gas |
| Refund an undelivered milestone | Completed on Atlantic |
| Account B sponsored control | Confirmed using the official ChallengeSponsor and reference app |
| Identity and call isolation | Confirmed on-chain |
| Exact quota and quota + 1 | Read-only policy checks at a fixed block |
| InvoiceForge sponsored lifecycle | Six successful native 0x53 actions on v2 |
| Explorer source verification | Pending after the explorer verification endpoint returned HTTP 403 |

The previous sponsor's recorded locked balance was 0.005 PHRS. Its invoice creation attempt was rejected with `TX_SPONSOR_BELOW_WATER_LEVEL`. The app reads the current balance from the registry. The organizer specified 45 PROS for a 2 gwei cap. The corrected sponsor uses 2 gwei and received 45 PROS from the organizer; the live panel shows its current balance.

## Run locally

Use Node.js 22 or newer and [Foundry](https://getfoundry.sh/).

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Viewing the dashboard, replay and evidence does not require private keys or environment variables.

```sh
npm run typecheck
npm test
npm run build
node scripts/verify-evidence.mjs
```

The tests cover the escrow lifecycle, delivery protection, sponsor caps, account isolation, transaction encoding and fee attribution. The verification script checks recorded transactions against Atlantic RPC, including receipt status, canonical inclusion and fees. It sends no transactions.

Set `PHAROS_RPC_URL` for the verification script if you need another Atlantic endpoint.

## How sponsorship works

A wallet first activates on Atlantic with an ordinary transaction. Subsequent eligible invoice calls use Pharos native type `0x53` transactions. Users still sign every action.

The sponsor limits calls to the escrow contract and its allowed functions. Each wallet has its own credit and call count. Gas limits, fee caps and per-wallet call limits bound what an approved request can consume.

Before signing, the SDK checks registry state and simulates both the sponsor decision and the invoice call. This catches predictable failures before broadcast. State can change after simulation, and an included application revert can still spend sponsor gas and quota.

The policy reserves `gasLimit × maxFeePerGas`. That reservation is different from the fee actually charged. The evidence includes both quota snapshots and receipt-based fee attribution.

## Make an invoice

1. Connect the freelancer wallet on Pharos Atlantic, chain **688689**.
2. Enter a distinct client wallet, due date and milestone amounts.
3. The client obtains tUSD from the test token's public mint function and approves the escrow to spend the invoice amount.
4. The client funds escrow. The freelancer marks a milestone delivered.
5. The client approves the milestone, then either participant releases it.
6. The client can cancel undelivered work after all delivered milestones are settled.

The current token is **InvoiceForge Test USD (tUSD)**, a demonstration token with no monetary or redemption value. Token approval is a self-paid setup transaction. The configured challenge wallets have completed this gasless flow. New wallets need an allocation from the sponsor owner.

Native signing requires a wallet that supports unprefixed `eth_sign`. The app checks the recovered signer before sending. Wallets that reject or prefix this method need the local signer described below.

## Deployed contracts

All addresses are on Pharos Atlantic.

| Contract | Address |
| --- | --- |
| InvoiceEscrow | [0x15D28cB58d1531EA759FC6bF0447f261655Db3d3](https://atlantic.pharosscan.xyz/address/0x15D28cB58d1531EA759FC6bF0447f261655Db3d3) |
| InvoiceForgeSponsor | [0x83703De5C96836f880B67b60D1DA11092E942A47](https://atlantic.pharosscan.xyz/address/0x83703De5C96836f880B67b60D1DA11092E942A47) |
| TestUSD | [0x3E0558d69Cc7a93FB55437cc857e921aedF82a60](https://atlantic.pharosscan.xyz/address/0x3E0558d69Cc7a93FB55437cc857e921aedF82a60) |

[deployments.json](deployments.json) records deployment and configuration transactions. [verification/](verification/) contains the exact compiler inputs and constructor arguments.

## Review the proofs

Start with [SUBMISSION_PROOF.md](docs/SUBMISSION_PROOF.md). It links every invoice receipt and documents the remaining work.

- [Account B control](docs/evidence/b-control.json) records a sponsored transaction on the official reference app.
- [Identity and call isolation](docs/evidence/challenge-01-isolation.json) records declined requests and unchanged quota.
- [Ledger forensics](docs/evidence/challenge-02-ledger-forensics.json) compares sponsored reverts with sender-paid calls.
- [Quota boundary checks](docs/evidence/exact-budget.json) compare the exact available budget with one wei over it.
- [Invoice receipts](docs/evidence/invoice-selfpaid-lifecycle.json) include the full self-paid lifecycle and balance snapshots.

The exact-budget checks use a gas limit of 1 to isolate the policy comparison. They do not prove that an executable native transaction would be accepted. The official ChallengeSponsor is restricted to its reference app and cannot sponsor InvoiceForge's escrow.

## Project layout

| Directory | Contents |
| --- | --- |
| `app/` | Next.js dashboard, invoice flow, replay and evidence views |
| `contracts/` | Escrow, sponsor policy and test token |
| `sdk/` | Native transaction encoding, preflight, signing and fee attribution |
| `test/` | Foundry contract tests |
| `scripts/` | Deployment, local signing and receipt verification |
| `docs/evidence/` | Recorded receipts and quota snapshots |
| `verification/` | Explorer verification inputs |

## Deploy your own contracts

Run `forge build`, set `PRIVATE_KEY_A` and `PRIVATE_KEY_B` in your local environment, then run `node scripts/deploy.mjs`. The script writes and resumes from `deployments.json`. Use a fresh checkout without that manifest when deploying a separate instance.

Deployments use ordinary gas. Policy credit allocations do not fund the registry pool. Fund the pool separately and confirm the network water-level requirement before attempting sponsored calls.

For local signing, create a JSON request containing `sponsor`, `target` and hex-encoded `data`. Set `INVOICEFORGE_SIGNER_KEY` locally, then run:

```sh
npx tsx scripts/send.ts request.json
```

Keep wallet packs and private keys outside the repository. The hosted app does not accept private keys. If submission returns an unresolved transaction hash, look up that hash before retrying.

## Submission status

The custom sponsored run and proof pack are complete. Explorer source verification still returns HTTP 403; the organizer independently approved the source/bytecode audit. Keep sponsor funds locked until judging finishes. Final form submission remains to be confirmed.
