Hi Code,

InvoiceForge's public repository is ready for review:
https://github.com/rajdeblol/invoiceforge

I audited the sponsor against the starter kit guidance and deployed a corrected version. The earlier version used timestamp-based limits and a shared reservation counter. The new version uses explicit per-wallet allocations and only writes sender-specific slots during willPay.

Please review and fund the new InvoiceForgeSponsor address:
0x83703De5C96836f880B67b60D1DA11092E942A47

The vault cap is 2 gwei. The current locked balance is zero, and I am requesting the 45 PROS funding level you specified. The previous address, 0x331579E4816D315850272EfD589161A5890bc61C, is no longer the active sponsor.

Review details and reproduction commands:
https://github.com/rajdeblol/invoiceforge/blob/main/docs/TRACK1_CHECKLIST.md

The repository includes creation-bytecode and runtime comparisons, successful real-sender willPay and application previews, quota boundary tests, and a SponsorRegistry full-exit test against an Atlantic fork. The exit test verifies partial-withdrawal rejection, authorization, the claim delay and recovery to the owner.

Explorer source verification still returns HTTP 403. Exact verification inputs and a reproducible bytecode comparison script are included.

The self-paid invoice lifecycle and official Phase 0 evidence are complete. I will record and publish the custom sponsored lifecycle after funding.

Best,
Raj Deb
