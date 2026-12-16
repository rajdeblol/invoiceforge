import assert from "node:assert/strict";
import { decodeEventLog } from "viem";
import {
  client as defaultClient,
  abi,
  sponsor,
  snapshot as readSnapshot,
  json,
} from "./common";
import type outcomes from "../../docs/supplement/fee-outcomes.json";
import type pair from "../../docs/supplement/same-block.json";

export function operatorChecks(client = defaultClient) {
  const snapshot = (sender: string, block: bigint) =>
    readSnapshot(sender as `0x${string}`, block, client);
  async function outcome(row: (typeof outcomes.cases)[number]) {
    if (row.name === "above-cap") {
      assert.equal(row.status, "PRE_INCLUSION_REJECTED");
      assert.match(
        row.rpcError ?? "",
        /TX_SPONSOR_GASPRICE_TOO_HIGH|gas.?price.*(high|cap)|160/i,
      );
      assert.equal(
        await client.request({
          method: "eth_getTransactionReceipt",
          params: [row.hash as `0x${string}`],
        }),
        null,
      );
      assert.equal(
        await client.request({
          method: "eth_getTransactionByHash",
          params: [row.hash as `0x${string}`],
        }),
        null,
      );
      for (const k of ["balance", "nonce", "credit", "used", "vault"])
        assert.equal(
          row.before[k as keyof typeof row.before],
          row.after[k as keyof typeof row.after],
        );
      assert.equal(
        json(await snapshot(row.sender, BigInt(row.before.blockNumber))),
        json({ ...row.before }),
      );
      assert.equal(
        json(await snapshot(row.sender, BigInt(row.after.blockNumber))),
        json({ ...row.after }),
      );
      return;
    }
    const r = await client.getTransactionReceipt({
      hash: row.hash as `0x${string}`,
    });
    const t = (await client.request({
      method: "eth_getTransactionByHash",
      params: [row.hash as `0x${string}`],
    })) as any;
    const b = await client.getBlock({ blockNumber: r.blockNumber });
    assert.equal(r.blockNumber, BigInt(row.after.blockNumber));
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
    return String(fee);
  }
  async function sameBlock(p: typeof pair) {
    assert.equal(p.transactions.length, 2);
    assert.notEqual(p.transactions[0].sender, p.transactions[1].sender);
    const receipts = [];
    for (const row of p.transactions) {
      const r = await client.getTransactionReceipt({
          hash: row.hash as `0x${string}`,
        }),
        t = (await client.request({
          method: "eth_getTransactionByHash",
          params: [row.hash as `0x${string}`],
        })) as any;
      const block = await client.getBlock({ blockNumber: r.blockNumber });
      assert.equal(r.blockNumber, BigInt(row.receipt.blockNumber));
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
    return same;
  }
  return { outcome, sameBlock };
}
