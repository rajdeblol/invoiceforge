import assert from "node:assert/strict";
import fs from "node:fs";
import {
  createPublicClient,
  http,
  parseAbi,
  getAddress,
  keccak256,
  type Address,
} from "viem";
import deployment from "../../deployments.json";
export { deployment };
export const sponsor = getAddress(deployment.InvoiceForgeSponsor),
  target = getAddress(deployment.InvoiceEscrow);
export const registry = "0x6971878d08a820dcd2ac83a879752788ade4f6c5" as Address;
export const client = createPublicClient({
  transport: http(
    process.env.PHAROS_RPC_URL || "https://atlantic.dplabs-internal.com",
  ),
});
export const abi = parseAbi([
  "event Authorized(address indexed sender,uint64 indexed nonce,uint256 epoch,uint256 reservedWei)",
  "function users(address) view returns(uint256 limit,uint256 credit,uint256 epoch,uint256 used)",
  "function preview((uint256 chainId,address sender,uint64 nonce,uint64 gasLimit,uint256 maxFeePerGas,uint256 maxPriorityFeePerGas,(address to,uint256 value,bytes data)[] calls,bytes payerData)) view returns(bool)",
  "function lockedBalanceOf(address) view returns(uint256)",
  "function maxGasPriceOf(address) view returns(uint256)",
  "function withdrawalOf(address) view returns(uint256,uint256)",
]);
export const wallets = [
  "0x6921Fbb65Ad75D15264B6153feD86D439F284F87",
  "0x9a7677Ce5Aa273ec9C74945797B42C5048D0f08f",
].map((address) => getAddress(address));
export const json = (v: unknown) =>
  JSON.stringify(v, (_, x) => (typeof x === "bigint" ? String(x) : x), 2);
export function save(path: string, value: unknown) {
  fs.writeFileSync(path, json(value) + "\n");
}
export async function snapshot(
  sender: Address,
  blockNumber: bigint,
  rpc = client,
) {
  const [balance, nonce, user, vault] = await Promise.all([
    rpc.getBalance({ address: sender, blockNumber }),
    rpc.getTransactionCount({ address: sender, blockNumber }),
    rpc.readContract({
      address: sponsor,
      abi,
      functionName: "users",
      args: [sender],
      blockNumber,
    }),
    rpc.readContract({
      address: registry,
      abi,
      functionName: "lockedBalanceOf",
      args: [sponsor],
      blockNumber,
    }),
  ]);
  return { blockNumber, balance, nonce, credit: user[1], used: user[3], vault };
}
export async function identity(rpc = client) {
  if ((await rpc.getChainId()) !== 688689) throw Error("Wrong chain");
  const code = await rpc.getCode({ address: sponsor });
  if (!code) throw Error("Missing sponsor");
  if (
    sponsor.toLowerCase() !== "0x83703de5c96836f880b67b60d1da11092e942a47" ||
    keccak256(code) !==
      "0x99dbb6763c3d5e75e1dee95be13847e9ae5d4b8bcdbd9b950dbef26430d20369"
  ) {
    assert.fail(
      "This supplement is pinned to the audited v2 sponsor and runtime code hash",
    );
  }
  return {
    chainId: 688689,
    sponsor,
    escrow: target,
    runtimeCodeHash: keccak256(code),
  };
}
