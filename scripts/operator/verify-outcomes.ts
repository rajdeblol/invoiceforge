import fs from "node:fs";
import assert from "node:assert/strict";
import { decodeEventLog } from "viem";
import { client, abi, sponsor, identity, snapshot, json } from "./common";
const p = JSON.parse(
  fs.readFileSync(
    process.argv[2] || "docs/supplement/fee-outcomes.json",
    "utf8",
  ),
);
assert.equal(p.runtimeCodeHash, (await identity()).runtimeCodeHash);
assert.equal(p.sponsor.toLowerCase(), sponsor.toLowerCase());
assert.deepEqual(
  p.cases.map((x: any) => x.name),
  ["above-cap", "policy-decline", "approved-target-revert"],
);
for (const row of p.cases) {
  if (row.name === "above-cap") {
    assert.equal(row.status, "PRE_INCLUSION_REJECTED");
    assert.match(
      row.rpcError,
      /TX_SPONSOR_GASPRICE_TOO_HIGH|gas.?price.*(high|cap)|160/i,
    );
    assert.equal(
      await client.request({
        method: "eth_getTransactionReceipt",
        params: [row.hash],
      }),
      null,
    );
    assert.equal(
      await client.request({
        method: "eth_getTransactionByHash",
        params: [row.hash],
      }),
      null,
    );
    for (const k of ["balance", "nonce", "credit", "used", "vault"])
      assert.equal(row.before[k], row.after[k]);
    assert.equal(
      json(await snapshot(row.sender, BigInt(row.before.blockNumber))),
      json({ ...row.before }),
    );
    assert.equal(
      json(await snapshot(row.sender, BigInt(row.after.blockNumber))),
      json({ ...row.after }),
    );
    console.log(
      "PASS above-cap: captured admission error; no inclusion observed. RPC error is a recorded observation, not an on-chain event.",
    );
    continue;
  }
  const r = await client.getTransactionReceipt({ hash: row.hash });
  const t = (await client.request({
    method: "eth_getTransactionByHash",
    params: [row.hash],
  })) as any;
  const b = await client.getBlock({ blockNumber: r.blockNumber });
  assert.equal(b.hash, r.blockHash);
  assert.equal(b.transactions[r.transactionIndex], row.hash);
  assert.equal(BigInt(t.type), 83n);
  assert.equal(t.payer.toLowerCase(), sponsor.toLowerCase());
  assert.equal(r.status, "reverted");
  assert.equal(r.from.toLowerCase(), row.sender.toLowerCase());
  assert.equal(t.value, "0x0");
  const before = await snapshot(r.from, r.blockNumber - 1n),
    after = await snapshot(r.from, r.blockNumber);
  const events = r.logs
    .filter((l) => l.address.toLowerCase() === sponsor.toLowerCase())
    .map((l) => decodeEventLog({ abi, data: l.data, topics: l.topics }))
    .filter((e) => e.eventName === "Authorized");
  const fee = r.gasUsed * r.effectiveGasPrice;
  // Exact historical deltas deliberately fail if other activity makes attribution ambiguous.
  assert.equal(after.nonce - before.nonce, 1);
  if (row.name === "policy-decline") {
    assert.equal(events.length, 0);
    assert.equal(before.balance - after.balance, fee);
    assert.equal(before.vault, after.vault);
    assert.equal(before.credit, after.credit);
    assert.equal(before.used, after.used);
  } else {
    assert.equal(events.length, 1);
    const args = events[0].args;
    assert.equal(args.sender?.toLowerCase(), r.from.toLowerCase());
    assert.equal(args.nonce, BigInt(t.nonce));
    assert.equal(args.reservedWei, BigInt(t.gas) * BigInt(t.maxFeePerGas));
    assert.equal(before.balance, after.balance);
    assert.equal(before.vault - after.vault, fee);
    assert.equal(before.credit - after.credit, args.reservedWei);
    assert.equal(after.used - before.used, 1n);
  }
  console.log("PASS", row.name, row.hash, "actual fee", String(fee));
}
