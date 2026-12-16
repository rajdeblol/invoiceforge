# Final submission copy

Project name: InvoiceForge

Repository: https://github.com/rajdeblol/invoiceforge

Live app: https://invoiceforge-mu.vercel.app/

Judge review: https://invoiceforge-mu.vercel.app/#judge

30-second demo: https://invoiceforge-mu.vercel.app/demo/invoiceforge.mp4

## Description

InvoiceForge is a milestone escrow app on Pharos Atlantic. A client funds an invoice, the freelancer delivers work, and approved milestones can be released. A native 0x53 sponsor covers eligible invoice actions with per-wallet credit and call limits, target and selector restrictions, and gas and fee caps. Preflight checks catch predictable failures before signing.

The final v2 sponsor completed create, fund, deliver, approve, release and refund using sponsorship. All six receipts succeeded, sender balances stayed unchanged and historical registry balance changes match the gas fees. Total sponsored gas cost was 0.000695719 PROS. Mint and token approval were self-paid setup.

## Proof links

- Operator supplement (three v2 fee outcomes, same-block pair, ledger): https://github.com/rajdeblol/invoiceforge/blob/main/docs/supplement/README.md

- Final sponsored lifecycle: https://github.com/rajdeblol/invoiceforge/blob/main/docs/SPONSORED_FINAL.md
- Source match and exit checklist: https://github.com/rajdeblol/invoiceforge/blob/main/docs/TRACK1_CHECKLIST.md
- Phase 0 and prior self-paid flow: https://github.com/rajdeblol/invoiceforge/blob/main/docs/SUBMISSION_PROOF.md
- Independent verification: npm ci, then node scripts/verify-sponsored.mjs

## Final sponsor

0x83703De5C96836f880B67b60D1DA11092E942A47

The organizer approved the source/deployed-bytecode audit at commit b77de65 and locked 45 PROS at a 2 gwei cap. The vault remains locked with no pending withdrawal. Explorer verification still returns HTTP 403; exact inputs and independent bytecode checks are public.

## Review flow

Verify the six sponsored lifecycle receipts, the three v2 fee outcomes and the two-wallet inclusion in block 34764504, then reproduce the operator ledger. The film and labelled local playground provide optional context.

The playground is explicitly a simulation. It does not broadcast transactions or guarantee admission. The film is a silent motion explainer with captions.

## Execution and escrow limits

State may change after preflight and before inclusion. Registry admission rejection has no included transaction or execution fee. An included sponsor decline charges the sender; an approved application revert charges the sponsor. Policy credit is separate from the registry vault and reserves worst-case fees without automatic headroom refunds.

The currently deployed escrow does not implement rejection or timeout for delivered work. If the client never approves, funds can remain locked. dueDate is informational after creation.
