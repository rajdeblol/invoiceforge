# InvoiceForge build status

Phase 0 completed with two official broadcast challenge runs and the successful B control. Exact-budget and plus-one policy eth_call results are PRE_BROADCAST and use gasLimit=1. These establish the policy comparison, with no claim of native transaction acceptance.

Implemented InvoiceEscrow and InvoiceForgeSponsor. Four Foundry tests pass for milestone lifecycle, cancellation protection, quota isolation, cooldown, fee and gas caps, caller matching and ERC-165 identifiers.

The initial dashboard supports wallet connection, loading existing invoice records and self-paid invoice creation after simulation. Its production build passes.

Pending work includes guardedSend integration, escrow action controls, full fee attribution, live token selection and funding, deployment, source verification, live sponsored invoice evidence and submission documentation. InvoiceForge is not submission-ready.
