# InvoiceForge

Milestone escrow with a native Pharos sponsor, preflight guard and independently checkable challenge evidence.

## Review without a wallet

Open the [dashboard](https://invoiceforge-mu.vercel.app/) with your wallet disconnected and select **Watch replay**. Select any stage to pause and inspect its PharosScan receipt. Invoice #0001 moved 100 tUSD into escrow, released 40 tUSD and refunded 60 tUSD. The replay uses recorded transactions from `docs/evidence/invoice-selfpaid-lifecycle.json` and never requests a signature.

The participants paid gas for this invoice. [Challenge evidence](https://invoiceforge-mu.vercel.app/#evidence) shows the separate sponsored control on the reference app and the quota boundary checks. [Quota & Sponsorship](https://invoiceforge-mu.vercel.app/#quota) reads the InvoiceForge pool on Atlantic.

## Run

Install Node.js 22 and Foundry.

    npm ci
    npm test
    npm run build
    npm run dev
    node scripts/verify-evidence.mjs

Open localhost:3000. The dashboard defaults to the deployed Atlantic contracts in deployments.json. Connect an Ethereum wallet on chain 688689. Claim tUSD by calling mint on the test token. Approve InvoiceEscrow once, create an invoice, fund it from the client wallet, deliver from the creator wallet, approve from the client wallet and release from either participant. Cancellation refunds undelivered milestones after delivered work is settled.

Invoice actions pass through guardedSend. The browser wallet must support raw digest eth_sign for native 0x53, and recovered signatures are checked before use. Wallets that prefix or reject that method receive an explicit error. Private keys never enter the hosted app.

## Sponsorship

The custom policy enforces escrow target and selector permissions, isolated user credit, calls per epoch, gas and fee caps and cooldown. Approval reserves gasLimit × maxFeePerGas. Actual gas charge is read from confirmed receipts. A later app revert can still consume quota.

Preflight checks registry state, pending withdrawal, funding for the maximum call fee, sponsor simulation and target simulation. The network additionally applies the protocol water-level rule. The deployed pool currently fails that requirement. Native invoice submission is blocked until sufficient funds are supplied. Read docs/SUBMISSION_PROOF.md for precise status.

USDC can be configured by deploying InvoiceEscrow with a known token address. The current public demonstration uses tUSD, an explicitly labelled test asset. Token approval is a self-paid prerequisite.

## Files

contracts contains escrow, sponsor and the test token. sdk contains the codec, preflight, guarded submission and fee evidence helpers. app contains the Next.js dashboard. docs/evidence contains Phase 0 receipts and block-specific quota snapshots. scripts/verify-evidence.mjs checks existing evidence without keys.

No optional voucher or external organizer allowlist approval is claimed. Source verification and full sponsored invoice receipts remain pending.

## Deployment and local signer

Compile with forge build, then set PRIVATE_KEY_A and PRIVATE_KEY_B locally and run node scripts/deploy.mjs. The script writes deployments.json as it progresses and resumes completed deployments. A and B pay normal deployment gas; policy allocations do not provide registry funding. The pool must separately meet the network water level.

For wallets lacking native signing support, create a JSON request with sponsor, target and data, set INVOICEFORGE_SIGNER_KEY locally and run npx tsx scripts/send.ts request.json. The same guardedSend path is used by the dashboard. Inspect an unresolved transaction hash before attempting a retry.

## How to reproduce the escrow lifecycle

Use a creator and a distinct client on Atlantic. Enter the deployed escrow and sponsor from deployments.json. The client calls tUSD.mint and approves the escrow for the invoice total. Create an invoice with two milestones, fund from the client, deliver from the creator, approve from the client and release to the creator. Cancel the remaining undelivered milestone to check its refund.

The confirmed reference lifecycle currently uses ordinary sender-paid transactions because the sponsor vault is under the native funding threshold. All six hashes and exact quota snapshots are in docs/SUBMISSION_PROOF.md. Verify them against Atlantic receipts without wallet credentials. Gasless reproduction uses guardedSend after the pool funding requirement is satisfied.
