# Sponsored invoice lifecycle — final proof

InvoiceForgeSponsor v2 executed six successful native 0x53 actions. The participant paid no gas for these actions. Mint and token approval were separate self-paid setup transactions.

The organizer confirmed an exact 5,062-byte source/deployed-bytecode match for commit b77de65 and funded the pool with 45 PROS in [block 34648609](https://atlantic.pharosscan.xyz/tx/0x1fb814372f34308b383a3493bf10ad75c71c593b257e07a9346dcaf052ddc6c3). The explorer verification badge remains unavailable due to HTTP 403.

| Action | Receipt | Block | Gas fee (wei) | Wallet credit before → after (wei) |
|---|---|---|---|---|
| create | [0x65517705…](https://atlantic.pharosscan.xyz/tx/0x655177056b1ec0e630e5349b4a82d2b5ee4bab52eb79ed64110f13443995ab03) | 34687621 | 259599000000000 | 10000000000000000 → 9200000000000000 |
| fund | [0x5a15c728…](https://atlantic.pharosscan.xyz/tx/0x5a15c728cd08f5b4d6c13cb285f0ca75da7c990393da9d1c2d6efc6debc7dd6e) | 34687632 | 130659000000000 | 10000000000000000 → 9600000000000000 |
| deliver | [0xca3d01af…](https://atlantic.pharosscan.xyz/tx/0xca3d01afec2c1b5fdd6e82732c9b857654dd73574b7be5502bb7e2e4e7e03c7d) | 34687644 | 78278000000000 | 9200000000000000 → 8800000000000000 |
| approve | [0xa4e88afa…](https://atlantic.pharosscan.xyz/tx/0xa4e88afa76ef9466c0d1974161e92d827dc743a463d07366b6e72c9ba8a7b29a) | 34687660 | 61145000000000 | 9600000000000000 → 9200000000000000 |
| release | [0xc59a7e6c…](https://atlantic.pharosscan.xyz/tx/0xc59a7e6c631c598cbcf1d3e12b0f1e93d43ea9516abe33b3f83cd9ac93485792) | 34687671 | 82117000000000 | 8800000000000000 → 8400000000000000 |
| cancel remainder | [0x30a2f67b…](https://atlantic.pharosscan.xyz/tx/0x30a2f67b2b92a0ad128d88b90c0bf23185a4153d01ba3e8da1c4f58748008ac6) | 34687683 | 83921000000000 | 9200000000000000 → 8800000000000000 |

Total sponsor gas charged was 695719000000000 wei. Remaining locked balance immediately after the run was 44999304281000000000 wei. No withdrawal was requested.

Verify with `node scripts/verify-sponsored.mjs`. Full records are in [invoice-sponsored-v2.json](evidence/invoice-sponsored-v2.json). Keep the vault locked until judging finishes. The organizer requests return of remaining funds to 0xAD03fE9B8b61a5b8a840F092E993370e214cEC6B afterwards. No return transfer has been made.
