import fs from "node:fs";
import assert from "node:assert/strict";
import { decodeEventLog } from "viem";
import { client, abi, sponsor, identity, snapshot } from "./common";
const p = JSON.parse(
  fs.readFileSync("docs/supplement/same-block.json", "utf8"),
);
assert.equal(p.runtimeCodeHash, (await identity()).runtimeCodeHash);
assert.equal(p.transactions.length, 2);
assert.notEqual(p.transactions[0].sender, p.transactions[1].sender);
const receipts = [];
for (const row of p.transactions) {
  const r = await client.getTransactionReceipt({ hash: row.hash }),
    t = (await client.request({
      method: "eth_getTransactionByHash",
      params: [row.hash],
    })) as any;
  const block = await client.getBlock({ blockNumber: r.blockNumber });
  assert.equal(r.blockHash, block.hash);
  assert.equal(block.transactions[r.transactionIndex], row.hash);
  assert.equal(r.status, "success");
  assert.equal(r.from.toLowerCase(), row.sender.toLowerCase());
  assert.equal(BigInt(t.type), 83n);
  assert.equal(t.payer.toLowerCase(), sponsor.toLowerCase());
  const events = r.logs
    .filter((l) => l.address.toLowerCase() === sponsor.toLowerCase())
    .map((l) => decodeEventLog({ abi, data: l.data, topics: l.topics }))
    .filter((l) => l.eventName === "Authorized");
  assert.equal(events.length, 1);
  assert.equal(events[0].args.sender?.toLowerCase(), r.from.toLowerCase());
  assert.equal(
    events[0].args.reservedWei,
    BigInt(t.gas) * BigInt(t.maxFeePerGas),
  );
  const before = await snapshot(r.from, r.blockNumber - 1n),
    after = await snapshot(r.from, r.blockNumber);
  assert.equal(before.balance, after.balance);
  assert.equal(after.nonce - before.nonce, 1);
  assert.equal(before.credit - after.credit, events[0].args.reservedWei);
  assert.equal(after.used - before.used, 1n);
  receipts.push(r);
}
const same = receipts[0].blockHash === receipts[1].blockHash;
assert.equal(p.sameBlock, same);
console.log(
  "PASS two sponsored senders; same-block inclusion:",
  same,
  "; scheduler parallelism is not measured.",
);
