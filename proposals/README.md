# Delivery rejection proposal

This contract is not deployed and is not the source of either current live address. It adds a client-only rejectMilestone operation to reopen delivered, unapproved work. The client can then cancel for a refund or the freelancer can redeliver.

Approved or released milestones cannot be rejected. Tests exercise rejection, refund, redelivery and access control.

This does not solve an unresponsive client. A timeout or dispute policy requires a separate decision about who receives funds and when.

The live escrow is non-upgradeable. The funded sponsor has an immutable escrow address and rejects permissions for other targets. Deploying this proposal for sponsored use therefore requires a new escrow, a new sponsor, organizer review/funding and new on-chain proofs. The existing vault must remain locked until judging finishes. No migration or withdrawal has been performed.

Run forge test --match-contract RejectionProposalTest.
