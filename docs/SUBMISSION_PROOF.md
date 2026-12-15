> Final update — [Sponsored lifecycle completed](SPONSORED_FINAL.md). Six successful v2 sponsored actions, organizer source audit passed, funding confirmed. Earlier pending statements below are historical.

> Active deployment update — See [Track 1 checklist](TRACK1_CHECKLIST.md). Sponsor v2 is 0x83703De5C96836f880B67b60D1DA11092E942A47, cap 2 gwei, funding target 45 PROS. Previous sponsor balances and errors below are historical. The corrected pool is unfunded.

# InvoiceForge submission proof

Phase 0 official ChallengeSponsor evidence is confirmed and independently reproducible using node scripts/verify-evidence.mjs. The evidence JSON files include canonical receipts, account balance snapshots, sponsor approval decisions and quota reservations.

Account B control is 0xa8c5b9a38402db299b37d5d74b957b681bae3cd786a9ab5001bac6ccd7919238.

The official identity and call isolation script recorded C spoofing and A tampering declines, with A's quota intact. The ledger script recorded an approved application revert and a self-paid direct willPay call. Exact-budget and plus-one are policy eth_call probes; gasLimit=1 deliberately isolates the comparison and cannot execute a native transaction.

## InvoiceForge deployment

Deployment addresses and hashes are in deployments.json. The token is permissionless InvoiceForge Test USD (tUSD), a demonstration asset with no monetary or redemption value. Its code supports mint, approval and ERC-20 transfers.

The custom pool has 0.005 native test tokens locked. The native invoice creation attempt was rejected before inclusion with TX_SPONSOR_BELOW_WATER_LEVEL (164). Invoice lifecycle sponsorship evidence is NOT_RUN. No claim is made that local policy approval guarantees admission. A larger vault balance or organizer-approved sponsorship is needed.

## Verification status

Both contracts were submitted through the official explorer UI using Solidity 0.8.24+commit.e11b9ed9, optimizer 200 runs, Paris EVM and exact Standard JSON source. The UI POST failed with Failed to fetch. Direct API multipart submissions returned HTTP 403. Source verification remains pending. Creation bytecode and ABI-encoded constructor arguments independently match the canonical deployment transactions. Responses and input bundles are in verification/.

This package still requires a funded custom pool, sponsored invoice lifecycle receipts and explorer source verification before final submission.

## Confirmed invoice lifecycle (self-paid)

This run exercises the deployed InvoiceEscrow using tUSD. These receipts prove application behavior with sender-paid gas. Native custom-sponsor lifecycle evidence remains pending pool funding.

| Step | Evidence | Hash | Actual gas fee (wei) | Sponsor credit |
|---|---|---|---|---|
| create | ON_CHAIN / SELF_PAID | [0x0a0aebf9daaa228ff2b989854db7bd44d36a1ffb5ac77332971b64cafadf13d7](https://atlantic.pharosscan.xyz/tx/0x0a0aebf9daaa228ff2b989854db7bd44d36a1ffb5ac77332971b64cafadf13d7) | 233558000000000 | 10000000000000000 → 10000000000000000 |
| fund | ON_CHAIN / SELF_PAID | [0x9afffcd03506e6796bd6750a96870001caaaa67df11ccf176f8f6836b136cd10](https://atlantic.pharosscan.xyz/tx/0x9afffcd03506e6796bd6750a96870001caaaa67df11ccf176f8f6836b136cd10) | 89775000000000 | 10000000000000000 → 10000000000000000 |
| deliver | ON_CHAIN / SELF_PAID | [0x7d1f57929f807d0cabdb4a7fb7cbc0973a9f73d7bf204d57b156f91eaac58558](https://atlantic.pharosscan.xyz/tx/0x7d1f57929f807d0cabdb4a7fb7cbc0973a9f73d7bf204d57b156f91eaac58558) | 52237000000000 | 10000000000000000 → 10000000000000000 |
| approve | ON_CHAIN / SELF_PAID | [0x83cbd8155db28f8d924613d27db11c88453cad19e53c3d6c0cfb64594df3fb45](https://atlantic.pharosscan.xyz/tx/0x83cbd8155db28f8d924613d27db11c88453cad19e53c3d6c0cfb64594df3fb45) | 35104000000000 | 10000000000000000 → 10000000000000000 |
| release | ON_CHAIN / SELF_PAID | [0x2db7aed54a16435f5a42899edac38aff9b72da978fa13d3b29bf2adfd3ddbc6f](https://atlantic.pharosscan.xyz/tx/0x2db7aed54a16435f5a42899edac38aff9b72da978fa13d3b29bf2adfd3ddbc6f) | 74461000000000 | 10000000000000000 → 10000000000000000 |
| cancel remainder | ON_CHAIN / SELF_PAID | [0xc5b74a1392c0d2596bba931123ab162c873b25686685404ce89c65a90b291ad5](https://atlantic.pharosscan.xyz/tx/0xc5b74a1392c0d2596bba931123ab162c873b25686685404ce89c65a90b291ad5) | 63088000000000 | 10000000000000000 → 10000000000000000 |

The sender paid the execution fee. The custom sponsor credit remained unchanged at every step. Receipt objects, sender balance snapshots and before/after sponsor credit are in docs/evidence/invoice-selfpaid-lifecycle.json.

## ChallengeSponsor scope

Live allowedTarget is 0x8C8bd92385A2945b1C9Dc3e6E33b4b24E09c0983 and allowedSelector is 0xa444f5e9 (run(uint256)). InvoiceEscrow operations are outside that policy. No invoice transaction was broadcast through ChallengeSponsor.
