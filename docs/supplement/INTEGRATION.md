# Use the InvoiceForge payer

Allow about 20 minutes for the walkthrough. This is an integration target, not a measured onboarding claim. The deployed policy sponsors only its configured invoice escrow and selectors, for wallets configured by the operator. It is not an open faucet for arbitrary contracts.

## 1. Install and inspect

```sh
git clone --branch proof/operator-supplement https://github.com/rajdeblol/invoiceforge.git
cd invoiceforge
npm ci
```

Node 22+ is required. Foundry is needed only for Solidity tests and bytecode comparison. The example uses the same `sdk/guardedSend.ts` and `sdk/native.ts` as the app.

## 2. Preview without a private key

```sh
npx tsx scripts/operator/integration.ts
```

This simulates creating a 1 tUSD invoice using the existing configured creator and client. It does not create an invoice or spend gas. Expect `ready: true`, a pinned block, and an empty issues list when current policy and registry conditions allow the call. A failed preview reports the reason and should be resolved before sending.

## 3. Send from an eligible wallet

Use an activated wallet that the operator has configured with quota. Keep its key in your local shell environment as `INVOICEFORGE_SIGNER_KEY`; never paste it into source. Optionally set `INVOICE_CLIENT` to a different client address.

```sh
npx tsx scripts/operator/integration.ts --send
```

This creates one unfunded invoice; it does not move tUSD. It uses a 400,000 gas ceiling for create, the lower of the RPC suggestion and registry price cap, then runs policy and application preflight before signing native type `0x53`. Other invoice actions use 200,000 gas. Signing requires a wallet capable of signing the native transaction digest.

The script prints the receipt hash, block and fee. If broadcast is unresolved, inspect the printed hash before retrying. A successful preview is not a guarantee: state and inclusion conditions may change.

## 4. Verify the payer

```sh
npx tsx scripts/operator/ledger.ts
```

Open `docs/supplement/operator-ledger.json`. Find the transaction hash, confirm `nativeSponsored`, inspect reserved credit and actual fee, and check its block reconciliation. The sponsor reserves `gasLimit × maxFeePerGas`; unused reservation stays deducted from wallet credit. The registry charges the receipt's actual gas fee.

To review existing evidence without requesting a wallet or sending anything:

```sh
npx tsx scripts/operator/verify-outcomes.ts
npx tsx scripts/operator/verify-same-block.ts
node scripts/verify-sponsored.mjs
```

For another dApp, use the codec/preflight pattern with your own audited target policy after this challenge. Changing the immutable target of the current sponsor requires a new deployment; this supplement makes no such change.
