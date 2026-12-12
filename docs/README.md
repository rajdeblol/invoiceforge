# InvoiceForge

Milestone escrow with native Pharos sponsorship. Phase 0 receipts and quota snapshots are in PHASE0-REPORT.md and evidence/.

The escrow uses a single ERC-20 asset fixed at deployment. Clients approve that asset for InvoiceEscrow before funding. A creator marks a milestone delivered, the client approves it, then either party releases payment to the creator. Cancellation refunds undelivered funds only after delivered milestones are settled.

Run forge test from the project directory. Deployment, source verification and end-to-end gasless invoice actions are pending.
