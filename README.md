# InvoiceForge

Milestone escrow with a native Pharos sponsor, preflight guard and independently checkable challenge evidence.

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
