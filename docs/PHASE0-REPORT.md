# InvoiceForge Phase 0 report

Chain ID 688689. Organizer starter tag v0.20.0, commit 9e5d8d65ab04525ca082cc3f1d99bc3fba689e9d.

Both official broadcast scripts returned allPassed=true. The control receipt was reused by the second script.

| Case | Label | Receipt | Actual gas fee (wei) | Sender delta (wei) |
|---|---|---|---|---|
| C identity spoof | ON_CHAIN | [0xf6dd4f39e2bed35fa7371056d11736fe28b0aec6af02fff9263f3d41124ed084](https://atlantic.pharosscan.xyz/tx/0xf6dd4f39e2bed35fa7371056d11736fe28b0aec6af02fff9263f3d41124ed084) | 29120000000000 | -29120000000000 |
| A target tamper | ON_CHAIN | [0xc5e5591f333d949d1c46f9cdef81ce38ffbc7b1e4f3e32bef1592abc65081e08](https://atlantic.pharosscan.xyz/tx/0xc5e5591f333d949d1c46f9cdef81ce38ffbc7b1e4f3e32bef1592abc65081e08) | 27399000000000 | -27399000000000 |
| Application revert | ON_CHAIN | [0xf7d54f48bdb7ad0f9ad5cb0991e47e1817285f141b78537d74eb13bc9e51c0c0](https://atlantic.pharosscan.xyz/tx/0xf7d54f48bdb7ad0f9ad5cb0991e47e1817285f141b78537d74eb13bc9e51c0c0) | 34233000000000 | 0 |
| Direct willPay | ON_CHAIN | [0x365a4fe0470888f8fd33987e3f070f38ab5cc18248db2a94a7d149c6a5e69dcd](https://atlantic.pharosscan.xyz/tx/0x365a4fe0470888f8fd33987e3f070f38ab5cc18248db2a94a7d149c6a5e69dcd) | 29950000000000 | -29950000000000 |
| B control | CONTROL / ON_CHAIN | [0xa8c5b9a38402db299b37d5d74b957b681bae3cd786a9ab5001bac6ccd7919238](https://atlantic.pharosscan.xyz/tx/0xa8c5b9a38402db299b37d5d74b957b681bae3cd786a9ab5001bac6ccd7919238) | 34266000000000 | 0 |

## Quota evidence

Raw evidence includes remaining budget with block tags before and after each operation. A’s denied tamper did not spend its budget. The approved application revert spent its reservation. B’s budget remained independent of A’s operations.

## Remaining brief requirements

Exact-budget and budget-plus-one checkPayment calls passed at a stated block, captured in evidence/exact-budget.json as PRE_BROADCAST. These use gasLimit=1 to isolate the budget comparison and do not prove executable transaction acceptance. Both receipt-backed official boundaries and B control passed. Phase 0 evidence gate is complete with this limitation explicitly recorded.

## Reproduction

Clone https://github.com/code-tsao/pharos-sponsored-tx-challenge-starter-kit and checkout v0.20.0. Run npm ci, supply assigned wallet keys in a local ignored environment, then run npm run preflight, npm run challenge:01 -- --broadcast, and npm run challenge:02 -- --broadcast. Fresh reviewer accounts need sponsor grants from the organizer. Existing receipts can be checked read-only without keys.
