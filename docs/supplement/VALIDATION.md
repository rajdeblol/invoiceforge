# Validation record

Checked on 16 December 2026 against Atlantic chain 688689.

- `npm test`: 12 Solidity tests and 6 TypeScript tests passed. The optional registry-exit fork test was skipped in this run; no live vault exit was attempted.
- Production build and TypeScript compilation passed.
- `node scripts/verify-deployment.mjs`: escrow and v2 sponsor creation bytecode matched; runtime code matched with constructor immutables accounted for.
- A separate clean checkout installed from `package-lock.json` with `npm ci`.
- In that checkout, the keyless integration preview passed at block 34764716.
- Both supplement verifiers passed against RPC: the three fee outcomes and two successful senders in block 34764504.
- All six original lifecycle receipts passed `node scripts/verify-sponsored.mjs` again.
- Full operator scan through block 34764606 found nine authorizations and reconciled all eight relevant blocks.
- Changed files were checked against the local team keys; none were present.

The supplement branch starts at `81346eb4b141c8acb2a1f432e73fdf3ad1b3b803`. Contracts and `deployments.json` have no changes from that base. That was the frozen base during supplement validation; the user subsequently authorized merging the supplement into `main`. The organizer's audit referenced `b77de65`; the sponsor's current runtime hash is pinned by the operator scripts.

The 20-minute integration walkthrough is a target for a new developer, not a measured usability result. Same-block receipts do not establish parallel scheduling. The saved admission error cannot be independently regenerated with a read-only RPC request; its hash remains absent and its recorded block states are checked.

The separate clean checkout also passed the production build. Browser review confirmed the supplement cards, live A/B capacity, saved reservation/fee totals and working Quota navigation. The initial preview used Vercel login protection. The user subsequently authorized production deployment from `main`; the GitHub proof pack is public.
