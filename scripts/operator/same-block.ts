// One bounded pair; no retries to chase a block. Creates two unfunded test invoices.
import fs from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import {
  encodeFunctionData,
  parseAbi,
  keccak256,
  stringToHex,
  pad,
  type Hex,
} from "viem";
import { signSponsored } from "../../sdk/native";
import {
  client,
  abi,
  sponsor,
  target,
  registry,
  identity,
  save,
} from "./common";
const file = "docs/supplement/same-block.json";
if (!process.argv.includes("--broadcast"))
  throw Error("Pass --broadcast for two unfunded test invoices");
if (fs.existsSync(file))
  throw Error("Pair already recorded; inspect it instead of rerunning");
const accounts = [process.env.PRIVATE_KEY_A, process.env.PRIVATE_KEY_B].map(
  (k) => {
    if (!k) throw Error("Set PRIVATE_KEY_A and PRIVATE_KEY_B");
    return privateKeyToAccount(k as Hex);
  },
);
const cap = await client.readContract({
  address: registry,
  abi,
  functionName: "maxGasPriceOf",
  args: [sponsor],
});
if (cap !== 2000000000n) throw Error("Unexpected cap");
const block = await client.getBlock();
const transactions = [];
for (let i = 0; i < 2; i++) {
  const account = accounts[i],
    nonce = await client.getTransactionCount({
      address: account.address,
      blockTag: "pending",
    });
  const data = encodeFunctionData({
    abi: parseAbi([
      "function createInvoice(address,uint256[],uint256,bytes32)",
    ]),
    functionName: "createInvoice",
    args: [
      accounts[1 - i].address,
      [1n],
      block.timestamp + 86400n,
      pad(stringToHex("Same-block proof: unfunded")),
    ],
  });
  const tx = {
    nonce: BigInt(nonce),
    sponsor,
    target,
    data,
    gas: 400000n,
    maxFee: cap,
    tip: 0n,
  };
  const approved = await client.readContract({
    address: sponsor,
    abi,
    functionName: "preview",
    args: [
      {
        chainId: 688689n,
        sender: account.address,
        nonce: tx.nonce,
        gasLimit: tx.gas,
        maxFeePerGas: cap,
        maxPriorityFeePerGas: 0n,
        calls: [{ to: target, value: 0n, data }],
        payerData: "0x",
      },
    ],
  });
  if (!approved) throw Error("Policy declines pair");
  await client.call({ account: account.address, to: target, data });
  const raw = await signSponsored(tx, account);
  transactions.push({ sender: account.address, raw, hash: keccak256(raw) });
}
const proof: any = {
  ...(await identity()),
  createdAt: new Date().toISOString(),
  claim:
    "Same-block inclusion only. No scheduler parallelism claim; createInvoice writes shared escrow count.",
  transactions: transactions.map(({ sender, hash }) => ({
    sender,
    hash,
    status: "PREPARED",
  })),
};
save(file, proof);
const sent = await Promise.allSettled(
  transactions.map((t) =>
    client.sendRawTransaction({ serializedTransaction: t.raw }),
  ),
);
for (let i = 0; i < 2; i++) {
  proof.transactions[i].broadcast =
    sent[i].status === "fulfilled" ? "accepted" : "unresolved";
}
save(file, proof);
for (const row of proof.transactions) {
  row.receipt = await client.waitForTransactionReceipt({
    hash: row.hash,
    timeout: 60000,
  });
  row.status = "ON_CHAIN";
  save(file, proof);
}
proof.sameBlock =
  proof.transactions[0].receipt.blockHash ===
  proof.transactions[1].receipt.blockHash;
save(file, proof);
console.log(
  "Same-block observed:",
  proof.sameBlock,
  proof.transactions.map((t: any) => ({
    hash: t.hash,
    block: String(t.receipt.blockNumber),
    status: t.receipt.status,
  })),
);
