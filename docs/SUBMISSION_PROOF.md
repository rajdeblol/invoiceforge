# InvoiceForge submission proof

Phase 0 official ChallengeSponsor evidence is confirmed and independently reproducible using node scripts/verify-evidence.mjs. The evidence JSON files include canonical receipts, account balance snapshots, sponsor approval decisions and quota reservations.

Account B control is 0xa8c5b9a38402db299b37d5d74b957b681bae3cd786a9ab5001bac6ccd7919238.

The official identity and call isolation script recorded C spoofing and A tampering declines, with A's quota intact. The ledger script recorded an approved application revert and a self-paid direct willPay call. Exact-budget and plus-one are policy eth_call probes; gasLimit=1 deliberately isolates the comparison and cannot execute a native transaction.

## InvoiceForge deployment

Deployment addresses and hashes are in deployments.json. The token is permissionless InvoiceForge Test USD (tUSD), a demonstration asset with no monetary or redemption value. Its code supports mint, approval and ERC-20 transfers.

The custom pool has 0.005 native test tokens locked. The native invoice creation attempt was rejected before inclusion with TX_SPONSOR_BELOW_WATER_LEVEL (164). Invoice lifecycle sponsorship evidence is NOT_RUN. No claim is made that local policy approval guarantees admission. A larger vault balance or organizer-approved sponsorship is needed.

## Verification status

Explorer verification was attempted against the public explorer API path. The endpoint returned HTTP 404. Published source verification remains pending. The compiled ABI and source are included for independent checks.

This package still requires a funded custom pool, sponsored invoice lifecycle receipts and explorer source verification before final submission.
