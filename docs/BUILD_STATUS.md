> Final update — [Sponsored lifecycle completed](SPONSORED_FINAL.md). Six successful v2 sponsored actions, organizer source audit passed, funding confirmed. Earlier pending statements below are historical.

> Active deployment update — See [Track 1 checklist](TRACK1_CHECKLIST.md). Sponsor v2 is 0x83703De5C96836f880B67b60D1DA11092E942A47, cap 2 gwei, funding target 45 PROS. Previous sponsor balances and errors below are historical. The corrected pool is unfunded.

# InvoiceForge status

Deployed on Atlantic. See deployments.json for exact contract addresses and confirmed deployment/configuration receipts.

Completed: Phase 0 isolation and ledger boundary runs, Account B control, exact-budget and plus-one policy probes, escrow lifecycle logic, sponsor policy, SDK signing and preflight, wallet dashboard, independent receipt verifier and submission evidence package.

Verified: four Foundry tests and five SDK tests, production build and live verification of three official Phase 0 receipts.

Blocked: native custom-sponsor invoice creation received TX_SPONSOR_BELOW_WATER_LEVEL (164). The locked vault has 0.005 native test tokens. No invoice lifecycle receipt is claimed. Network funding eligibility must be met before that lifecycle can be exercised.

Explorer source verification is pending because the attempted public API path returned 404. A supported explorer verification endpoint or organizer tooling is required.

The deployed asset is InvoiceForge Test USD (tUSD). It is a permissionless test token, with no redemption value. It is not Circle USDC.

Dashboard wallet operations require raw eth_sign support. Wallets that prefix or refuse raw digest signatures get an error and should use a local signer through the SDK.

Self-paid create → fund → deliver → approve → release → cancel-remainder lifecycle now has confirmed Atlantic receipts. Explorer form was prepared with exact Standard JSON compiler inputs. Source creation bytecode plus constructor arguments match both canonical deployment transactions. Terms acceptance was explicitly approved. Both browser submissions failed at the verification API with Failed to fetch. Direct multipart requests returned HTTP 403 Forbidden. Explorer verification remains pending a functioning supported submission path.
