// Controlled negative tests. Intentionally bypasses guardedSend; never import into the app.
import fs from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import { encodeFunctionData, parseAbi, keccak256, type Hex } from "viem";
import { signSponsored } from "../../sdk/native";
import {
  client,
  abi,
  sponsor,
  target,
  registry,
  save,
  snapshot,
  identity,
} from "./common";
const path = process.env.PROOF_OUTPUT || "docs/supplement/fee-outcomes.json";
if (!process.argv.includes("--broadcast"))
  throw Error(
    "Use --broadcast to spend testnet gas on exactly two included negative tests.",
  );
if (fs.existsSync(path) && !process.argv.includes("--resume"))
  throw Error("Proof file exists; inspect hashes and use --resume.");
const key = process.env.PRIVATE_KEY_A as Hex;
if (!key) throw Error("Set PRIVATE_KEY_A locally");
const account = privateKeyToAccount(key);
const cap = await client.readContract({
  address: registry,
  abi,
  functionName: "maxGasPriceOf",
  args: [sponsor],
});
if (cap !== 2000000000n) throw Error("Expected audited 2 gwei cap");
const exit = await client.readContract({
  address: registry,
  abi,
  functionName: "withdrawalOf",
  args: [sponsor],
});
if (exit[0] !== 0n) throw Error("Vault exiting");
const proof: any = fs.existsSync(path)
  ? JSON.parse(fs.readFileSync(path, "utf8"))
  : { ...(await identity()), createdAt: new Date().toISOString(), cases: [] };
save(path, proof);
if (proof.cases.length) {
  const row = proof.cases[0];
  if (
    row.name !== "above-cap" ||
    proof.cases.length !== 1 ||
    row.status !== "RPC_ERROR"
  )
    throw Error(
      "Automatic resume only supports the recorded admission rejection",
    );
  row.transactionLookup = await client.request({
    method: "eth_getTransactionByHash",
    params: [row.hash],
  });
  row.receiptLookup = await client.request({
    method: "eth_getTransactionReceipt",
    params: [row.hash],
  });
  row.after = await snapshot(account.address, await client.getBlockNumber());
  row.recheckedAt = new Date().toISOString();
  save(path, proof);
  if (row.transactionLookup !== null || row.receiptLookup !== null)
    throw Error("Unexpected inclusion");
  for (const k of ["balance", "nonce", "credit", "used", "vault"])
    if (String(row.before[k]) !== String(row.after[k]))
      throw Error("Recheck state changed: " + k);
  row.status = "PRE_INCLUSION_REJECTED";
  save(path, proof);
}
const badCall = encodeFunctionData({
  abi: parseAbi(["function markDelivered(uint256,uint256)"]),
  functionName: "markDelivered",
  args: [(1n << 256n) - 1n, 0n],
});
for (const [name, data, maxFee] of [
  ["above-cap", badCall, cap + 1n],
  ["policy-decline", "0xffffffff", cap],
  ["approved-target-revert", badCall, cap],
] as const) {
  if (proof.cases.some((r: any) => r.name === name)) continue;
  const before = await snapshot(account.address, await client.getBlockNumber());
  const nonce = BigInt(
    await client.getTransactionCount({
      address: account.address,
      blockTag: "pending",
    }),
  );
  if (nonce !== BigInt(before.nonce)) throw Error("Pending transactions exist");
  const tx = { nonce, sponsor, target, data, gas: 200000n, maxFee, tip: 0n };
  const context = {
    chainId: 688689n,
    sender: account.address,
    nonce,
    gasLimit: tx.gas,
    maxFeePerGas: maxFee,
    maxPriorityFeePerGas: 0n,
    calls: [{ to: target, value: 0n, data }],
    payerData: "0x" as Hex,
  };
  const approved = await client.readContract({
    address: sponsor,
    abi,
    functionName: "preview",
    args: [context],
  });
  if (approved !== (name === "approved-target-revert"))
    throw Error("Unexpected preview");
  if (name === "approved-target-revert") {
    let reverted = false;
    try {
      await client.call({ account: account.address, to: target, data });
    } catch {
      reverted = true;
    }
    if (!reverted) throw Error("Negative target unexpectedly succeeded");
  }
  const raw = await signSponsored(tx, account),
    hash = keccak256(raw);
  const record: any = {
    name,
    status: "PREPARED",
    hash,
    hashMeaning: "Locally computed signed-envelope hash until inclusion",
    sender: account.address,
    gasLimit: tx.gas,
    maxFeePerGas: maxFee,
    previewApproved: approved,
    before,
  };
  proof.cases.push(record);
  save(path, proof);
  try {
    const returned = await client.sendRawTransaction({
      serializedTransaction: raw,
    });
    if (returned !== hash) throw Error("Hash mismatch");
    record.status = "BROADCAST";
    save(path, proof);
  } catch (error: any) {
    record.rpcError = error.details || error.shortMessage || error.message;
    record.status = "RPC_ERROR";
    save(path, proof);
    if (
      name !== "above-cap" ||
      !/TX_SPONSOR_GASPRICE_TOO_HIGH|gas.?price.*(high|cap)|160/i.test(
        record.rpcError,
      )
    )
      throw Error("Unexpected RPC error; inspect proof before retry");
    record.transactionLookup = await client.request({
      method: "eth_getTransactionByHash",
      params: [hash],
    });
    record.receiptLookup = await client.request({
      method: "eth_getTransactionReceipt",
      params: [hash],
    });
    record.after = await snapshot(
      account.address,
      await client.getBlockNumber(),
    );
    save(path, proof);
    if (
      record.transactionLookup ||
      record.receiptLookup ||
      record.after.nonce !== before.nonce ||
      record.after.balance !== before.balance ||
      record.after.credit !== before.credit ||
      record.after.vault !== before.vault
    )
      throw Error("Rejection state changed");
    record.status = "PRE_INCLUSION_REJECTED";
    save(path, proof);
    continue;
  }
  const receipt = await client.waitForTransactionReceipt({
    hash,
    timeout: 60000,
  });
  record.receipt = receipt;
  record.before = await snapshot(account.address, receipt.blockNumber - 1n);
  record.after = await snapshot(account.address, receipt.blockNumber);
  record.status = "ON_CHAIN";
  save(path, proof);
  if (name === "above-cap" || receipt.status !== "reverted")
    throw Error("Unexpected inclusion result");
  console.log(name, hash, String(receipt.blockNumber));
}
console.log("Saved", path);
