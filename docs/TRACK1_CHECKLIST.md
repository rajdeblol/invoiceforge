> Final update — [Sponsored lifecycle completed](SPONSORED_FINAL.md). Six successful v2 sponsored actions, organizer source audit passed, funding confirmed. Earlier pending statements below are historical.

# Track 1 review

The audit used organizer starter commit 1f17005 and its SPONSOR_POLICY_NOTES.md and skills/pharos-sponsored-tx/SKILL.md.

## Active deployment

InvoiceForgeSponsor v2 is **0x83703De5C96836f880B67b60D1DA11092E942A47**. The escrow and tUSD contracts are unchanged. Please fund this new sponsor address, not the previous deployment.

The previous sponsor used timestamps for quota periods and cooldown, and wrote a shared reservation counter. These conflicted with the organizer guidance. V2 removes time-based policy decisions and shared writes. Each sender has persistent credit and a call limit. The owner explicitly resets a sender's allocation with configureUser. There is no automatic daily refill or cooldown. Compatibility getters for epochSeconds, cooldown, nextCallAt and ledger.committed remain but do not drive authorization.

## Checks

| Check | Evidence |
| --- | --- |
| Source and deployed creation bytecode match | scripts/verify-deployment.mjs and docs/evidence/deployment-match-v2.json |
| Runtime matches outside constructor immutable slots | Same script; constructor values checked through exact creation input |
| Eight-field context and selector 0x1e0cf379 | Sponsor unit test |
| Sender must equal msg.sender | Sender mismatch unit test |
| No timestamp, block number, blockhash or external call in willPay path | Source review of willPay, preview and internal libraries |
| Writes are limited to sender slots | testDifferentSendersWriteDisjointSlots |
| Exact credit and one wei below required reservation | testExactCreditAndPlusOne |
| Owner resets quota explicitly | testOwnerReset |
| Registry full exit and owner recovery | RegistryExitTest on Atlantic fork with Cancun execution |
| Real-sender willPay and application preview | docs/evidence/sponsor-v2-preflight.json |
| Funding | Pending; corrected pool currently has zero locked balance |
| Sponsored invoice lifecycle | Not run on v2; waiting for funding |
| Explorer verification | Retried; see verification response files |

The exit fork test rejects partial withdrawal and an unauthorized caller, requests the full balance, rejects an early claim, advances to the ready block, and verifies the owner receives the funds and the withdrawal clears. It does not move live funds. Cancun execution is necessary for the registry's opcodes; our own deployed contracts are compiled for Paris.

## Reproduce

```sh
npm ci
forge build
node scripts/verify-deployment.mjs
node scripts/check-sponsor.mjs
npm test
forge test --match-contract RegistryExitTest --fork-url https://atlantic.dplabs-internal.com --evm-version cancun -vv
```

The fork test is skipped when no registry code is present. Run forge build again with the default Paris settings before comparing the deployment bytecode.

The organizer's email specifies 45 PROS for a 2 gwei cap or 205 PROS for 10 gwei. V2 uses a 2 gwei vault and policy cap. At the recorded check the base fee was 1 gwei, while RPC recommended 10 gwei. The sender caps its fee at the vault limit and refuses to sign if that limit is below the current base fee.

The earlier self-paid invoice receipts and official ChallengeSponsor proofs remain historical evidence. They do not establish sponsored execution by v2.
