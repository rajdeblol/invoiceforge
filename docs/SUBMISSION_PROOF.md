# InvoiceForge submission proof

## Current v2 result

InvoiceForgeSponsor **0x83703De5C96836f880B67b60D1DA11092E942A47** completed six native 0x53 invoice actions successfully. Create, fund, deliver, approve, release and refund receipts are in the [final sponsored proof pack](SPONSORED_FINAL.md).

The organizer approved the source/deployed-bytecode match at commit b77de65 and locked 45 PROS at a 2 gwei cap. Funding is confirmed in [block 34648609](https://atlantic.pharosscan.xyz/tx/0x1fb814372f34308b383a3493bf10ad75c71c593b257e07a9346dcaf052ddc6c3).

| Result | Evidence |
| --- | --- |
| 100 tUSD funded, 40 released, 60 refunded | [Six successful sponsored receipts](SPONSORED_FINAL.md) |
| Sender balances unchanged | [Independent historical balance checks](evidence/sponsored-verification.json) |
| Sponsor paid 0.000695719 PROS | [Receipt and registry balance reconciliation](evidence/invoice-sponsored-v2.json) |
| No pending withdrawal; vault retained for judging | [Post-run registry snapshot](evidence/sponsor-v2-funded-preflight.json) |
| Public source matches deployment | [Deployment comparison](evidence/deployment-match-v2.json) |
| Registry full exit and owner recovery | [Track 1 checklist](TRACK1_CHECKLIST.md) |

Remaining locked balance immediately after the recorded run was 44.999304281 PROS. Read the live panel for current values.

## Phase 0 requirements

The official ChallengeSponsor tests are separate from the custom v2 run.

- [Account B control](evidence/b-control.json) succeeded with sponsor-paid gas.
- [Identity spoof and altered call](evidence/challenge-01-isolation.json) declined sponsorship with unchanged quotas.
- [Exact budget and +1 wei](evidence/exact-budget.json) are policy eth_call checks at block 34510766. They use gasLimit=1 and do not prove executable transaction acceptance.
- [Ledger forensics](evidence/challenge-02-ledger-forensics.json) demonstrates quota spending on an approved application revert and independent B accounting.

The [earlier self-paid invoice run](evidence/invoice-selfpaid-lifecycle.json) remains available as supplemental evidence.

## Independently verify

```sh
npm ci
node scripts/verify-sponsored.mjs
node scripts/verify-evidence.mjs
forge build
node scripts/verify-deployment.mjs
node scripts/check-sponsor.mjs
```

Receipt verification is read-only and requires no private keys.

## Scope

The test token has no monetary or redemption value. Mint and token approval are self-paid setup transactions. Sponsor credit reserves the worst-case fee without automatically reconciling unused headroom; actual registry settlement is independently verified.

The deployed escrow has no delivery-rejection or timeout path. Delivered, unapproved work can remain locked if the client does not approve. dueDate is informational after creation. This limitation is not fixed by the successful happy-path receipts.

Explorer source verification returns HTTP 403; the organizer independently approved the source/bytecode audit. Inputs and response records are in verification/.

A successful preflight is not binding. State may change before inclusion. Registry admission rejection produces no included receipt or execution fee; an included sponsor decline charges the sender, and an approved application revert charges the sponsor.
