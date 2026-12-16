import { parseAbiItem, formatEther } from "viem";
import {
  client,
  abi,
  sponsor,
  registry,
  wallets,
  identity,
  save,
} from "./common";
const to = await client.getBlockNumber(),
  from = BigInt(process.env.LEDGER_FROM_BLOCK || "34646503");
const event = parseAbiItem(
  "event Authorized(address indexed sender,uint64 indexed nonce,uint256 epoch,uint256 reservedWei)",
);
const logs = [];
for (let start = from; start <= to; start += 1000n) {
  logs.push(
    ...(await client.getLogs({
      address: sponsor,
      event,
      fromBlock: start,
      toBlock: start + 999n < to ? start + 999n : to,
    })),
  );
}
const rows: any[] = [];
for (const log of logs) {
  const receipt = await client.getTransactionReceipt({
    hash: log.transactionHash,
  });
  const tx = (await client.request({
    method: "eth_getTransactionByHash",
    params: [log.transactionHash],
  })) as any;
  const block = await client.getBlock({ blockNumber: receipt.blockNumber });
  if (
    receipt.blockHash !== block.hash ||
    block.transactions[receipt.transactionIndex] !== log.transactionHash
  )
    throw Error("Noncanonical receipt");
  const native =
    BigInt(tx.type) === 83n &&
    tx.payer?.toLowerCase() === sponsor.toLowerCase() &&
    tx.from.toLowerCase() === log.args.sender?.toLowerCase();
  const reserved = log.args.reservedWei!;
  // A direct call to public willPay can emit Authorized without registry sponsorship.
  const fee = native ? receipt.gasUsed * receipt.effectiveGasPrice : 0n;
  if (native && reserved !== BigInt(tx.gas) * BigInt(tx.maxFeePerGas))
    throw Error("Reservation mismatch");
  rows.push({
    hash: log.transactionHash,
    block: receipt.blockNumber,
    sender: log.args.sender,
    reservedWei: reserved,
    actualSponsorFeeWei: fee,
    unusedReservationWei: native ? reserved - fee : null,
    receiptStatus: receipt.status,
    nativeSponsored: native,
    logIndex: log.logIndex,
  });
}
const blocks = [];
for (const number of [
  ...new Set(
    rows.filter((r) => r.nativeSponsored).map((r) => r.block as bigint),
  ),
]) {
  const [before, after] = await Promise.all(
    [number - 1n, number].map((blockNumber) =>
      client.readContract({
        address: registry,
        abi,
        functionName: "lockedBalanceOf",
        args: [sponsor],
        blockNumber,
      }),
    ),
  );
  const expected = rows
    .filter((r) => r.block === number && r.nativeSponsored)
    .reduce((sum, r) => sum + r.actualSponsorFeeWei, 0n);
  blocks.push({
    block: number,
    actualVaultDecreaseWei: before - after,
    authorizedReceiptFeesWei: expected,
    reconciled: before - after === expected,
  });
}
const [locked, cap] = await Promise.all([
  client.readContract({
    address: registry,
    abi,
    functionName: "lockedBalanceOf",
    args: [sponsor],
    blockNumber: to,
  }),
  client.readContract({
    address: registry,
    abi,
    functionName: "maxGasPriceOf",
    args: [sponsor],
    blockNumber: to,
  }),
]);
const users = [];
for (const address of wallets) {
  const [limit, credit, , used] = await client.readContract({
    address: sponsor,
    abi,
    functionName: "users",
    args: [address],
    blockNumber: to,
  });
  const remaining = limit > used ? limit - used : 0n;
  const estimate = (gas: bigint) =>
    cap === 0n
      ? 0n
      : credit / (gas * cap) < remaining
        ? credit / (gas * cap)
        : remaining;
  users.push({
    address,
    creditWei: credit,
    callsRemaining: remaining,
    estimatedCreateCalls: estimate(400000n),
    estimatedOtherCalls: estimate(200000n),
  });
}
const threshold = process.env.WATER_LEVEL_WEI
  ? BigInt(process.env.WATER_LEVEL_WEI)
  : null;
const report = {
  ...(await identity()),
  generatedAt: new Date().toISOString(),
  fromBlock: from,
  toBlock: to,
  lockedBalanceWei: locked,
  lockedPROS: formatEther(locked),
  maxGasPriceWei: cap,
  operationalFundingTargetWei: 45000000000000000000n,
  distanceToFundingTargetWei: locked - 45000000000000000000n,
  waterLevelWei: threshold,
  waterLevelSource: threshold
    ? "operator-provided; independently confirm network parameters"
    : "unknown; 45 PROS is a funding target, not an exact threshold",
  distanceToWaterLevelWei: threshold === null ? null : locked - threshold,
  users,
  rows,
  blockReconciliation: blocks,
  totals: {
    unusedReservationWei: rows.reduce(
      (sum, row) => sum + (row.unusedReservationWei ?? 0n),
      0n,
    ),
    reservedWei: rows.reduce((s, r) => s + r.reservedWei, 0n),
    actualSponsorFeeWei: rows.reduce((s, r) => s + r.actualSponsorFeeWei, 0n),
  },
  limitations: [
    "Estimates assume unchanged policy and selected gas ceiling at current cap.",
    "Reservations are not refunded to wallet credit.",
    "Per-block reconciliation aggregates same-block sponsored fees; unmatched vault movements remain explicit.",
    "Direct willPay events are identified separately and do not prove registry payment.",
  ],
};
save("docs/supplement/operator-ledger.json", report);
console.log(
  "Ledger:",
  rows.length,
  "authorizations;",
  blocks.filter((b) => b.reconciled).length + "/" + blocks.length,
  "blocks reconciled;",
  report.lockedPROS,
  "PROS locked",
);
