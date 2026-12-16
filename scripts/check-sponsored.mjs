import assert from "node:assert/strict";
import { parseAbi } from "viem";
export async function checkSponsored(c, d, e) {
  const [r, t] = await Promise.all([
    c.getTransactionReceipt({ hash: e.hash }),
    c.request({ method: "eth_getTransactionByHash", params: [e.hash] }),
  ]);
  assert.ok(t && r && t.payer && t.type, "Missing transaction fields");
  assert.equal(r.from.toLowerCase(), e.receipt.from.toLowerCase());
  assert.equal(r.to?.toLowerCase(), d.InvoiceEscrow.toLowerCase());
  assert.equal(r.blockNumber, BigInt(e.receipt.blockNumber));
  assert.equal(t.hash, e.hash);
  assert.equal(t.blockHash, r.blockHash);
  const b = await c.getBlock({ blockNumber: r.blockNumber });
  if (
    r.status !== "success" ||
    r.blockHash !== b.hash ||
    b.transactions[r.transactionIndex] !== e.hash ||
    BigInt(t.type) !== 83n ||
    t.payer?.toLowerCase() !== d.InvoiceForgeSponsor.toLowerCase()
  )
    assert.fail("Receipt mismatch " + e.label);
  const fee = r.gasUsed * r.effectiveGasPrice;
  if (
    fee !== BigInt(e.actualFeeWei) ||
    BigInt(e.balanceAfter) !== BigInt(e.balanceBefore) ||
    BigInt(e.vaultBefore) - BigInt(e.vaultAfter) !== fee
  )
    assert.fail("Recorded balance mismatch");
  const abi = parseAbi([
    "function lockedBalanceOf(address) view returns(uint256)",
  ]);
  const [before, after] = await Promise.all(
    [r.blockNumber - 1n, r.blockNumber].map((blockNumber) =>
      c.readContract({
        address: "0x6971878d08a820dcd2ac83a879752788ade4f6c5",
        abi,
        functionName: "lockedBalanceOf",
        args: [d.InvoiceForgeSponsor],
        blockNumber,
      }),
    ),
  );
  const [s0, s1] = await Promise.all(
    [r.blockNumber - 1n, r.blockNumber].map((blockNumber) =>
      c.getBalance({ address: r.from, blockNumber }),
    ),
  );
  if (s0 !== s1) assert.fail("Historical sender balance changed");
  if (before - after !== fee) assert.fail("Historical vault delta mismatch");
  return {
    step: e.label,
    hash: e.hash,
    block: String(r.blockNumber),
    feeWei: String(fee),
    historicalVaultDeltaMatches: true,
    senderSnapshotUnchanged: true,
    historicalSenderDeltaZero: true,
  };
}
