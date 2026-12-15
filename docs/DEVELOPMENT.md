# Using and deploying InvoiceForge

## Make an invoice

1. Connect the freelancer wallet on Pharos Atlantic, chain **688689**.
2. Enter a distinct client wallet, due date and milestone amounts.
3. The client obtains tUSD from the test token's public mint function and approves the escrow to spend the invoice amount.
4. The client funds escrow. The freelancer marks a milestone delivered.
5. The client approves the milestone, then either participant releases it.
6. The client can cancel undelivered work after all delivered milestones are settled.

The current token is **InvoiceForge Test USD (tUSD)**, a demonstration token with no monetary or redemption value. Token approval is a self-paid setup transaction. The configured challenge wallets have completed this gasless flow. New wallets need an allocation from the sponsor owner.

Native signing requires a wallet that supports unprefixed `eth_sign`. The app checks the recovered signer before sending. Wallets that reject or prefix this method need the local signer described below.

## Deploy your own contracts

Run `forge build`, set `PRIVATE_KEY_A` and `PRIVATE_KEY_B` in your local environment, then run `node scripts/deploy.mjs`. The script writes and resumes from `deployments.json`. Use a fresh checkout without that manifest when deploying a separate instance.

Deployments use ordinary gas. Policy credit allocations do not fund the registry pool. Fund the pool separately and confirm the network water-level requirement before attempting sponsored calls.

For local signing, create a JSON request containing `sponsor`, `target` and hex-encoded `data`. Set `INVOICEFORGE_SIGNER_KEY` locally, then run:

```sh
npx tsx scripts/send.ts request.json
```

Keep wallet packs and private keys outside the repository. The hosted app does not accept private keys. If submission returns an unresolved transaction hash, look up that hash before retrying.

## Deployment and review notes

- Explorer source verification returns HTTP 403. The organizer's source/bytecode audit passed, and the exact inputs and independent comparison script are public.
- This is a testnet demonstration. It uses tUSD and does not claim production readiness or a security audit of the full application.
- The sponsor vault stays locked through judging. Live balances may change as eligible transactions use it.
