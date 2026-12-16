import recordedLedger from "../docs/supplement/operator-ledger.json";
import { useEffect, useState } from "react";
import { formatEther, getAddress, parseAbi } from "viem";
import { atlantic } from "../sdk/state";
import { publicRpc, registry } from "../sdk/atlantic";
import deployment from "../deployments.json";
const wallets = [
  "0x6921Fbb65Ad75D15264B6153feD86D439F284F87",
  "0x9a7677Ce5Aa273ec9C74945797B42C5048D0f08f",
];
const abi = parseAbi([
  "function users(address) view returns(uint256,uint256,uint256,uint256)",
  "function maxGasPriceOf(address) view returns(uint256)",
  "function lockedBalanceOf(address) view returns(uint256)",
]);
export function OperatorLedger() {
  const [state, setState] = useState<{
    block: string;
    locked: bigint;
    cap: bigint;
    users: { address: string; credit: bigint; create: bigint; other: bigint }[];
  }>();
  const [error, setError] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    setState(undefined);
    (async () => {
      const c = await atlantic(publicRpc),
        blockNumber = await c.getBlockNumber();
      const args = [getAddress(deployment.InvoiceForgeSponsor)] as const;
      const [cap, locked] = await Promise.all([
        c.readContract({
          address: registry,
          abi,
          functionName: "maxGasPriceOf",
          args,
          blockNumber,
        }),
        c.readContract({
          address: registry,
          abi,
          functionName: "lockedBalanceOf",
          args,
          blockNumber,
        }),
      ]);
      const users = await Promise.all(
        wallets.map(async (address) => {
          const [limit, credit, , used] = await c.readContract({
            address: args[0],
            abi,
            functionName: "users",
            args: [getAddress(address)],
            blockNumber,
          });
          const remaining = limit > used ? limit - used : 0n;
          const estimate = (gas: bigint) =>
            cap === 0n
              ? 0n
              : credit / (gas * cap) < remaining
                ? credit / (gas * cap)
                : remaining;
          return {
            address,
            credit,
            create: estimate(400000n),
            other: estimate(200000n),
          };
        }),
      );
      if (active) setState({ block: String(blockNumber), locked, cap, users });
    })().catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
    };
  }, [version]);
  return (
    <section aria-labelledby="operator-title">
      <div className="sectionhead">
        <h2 id="operator-title">Wallet capacity</h2>
        <button className="quiet" onClick={() => refresh((v) => v + 1)}>
          Refresh capacity
        </button>
      </div>
      <p>
        Plan the next calls using each wallet’s remaining credit. Estimates use
        the current price cap and include reserved gas headroom.
      </p>
      {state ? (
        <>
          <p className="mono">
            Live at block {state.block} · Locked {formatEther(state.locked)}{" "}
            PROS
          </p>
          <div className="features">
            {state.users.map((u, i) => (
              <article key={u.address}>
                <span className="badge">Wallet {i === 0 ? "A" : "B"}</span>
                <h3>{u.other.toString()} standard actions remaining</h3>
                <p>
                  Or {u.create.toString()} invoice creations · Credit{" "}
                  {formatEther(u.credit)} PROS
                </p>
                <p className="mono">
                  {u.address.slice(0, 8)}…{u.address.slice(-6)}
                </p>
              </article>
            ))}
          </div>
          <p>
            Distance from the original 45 PROS funding target:{" "}
            {formatEther(state.locked - 45n * 10n ** 18n)} PROS. The exact
            network water level is not measured here. Capacity also depends on
            policy, registry status and preflight.
          </p>
        </>
      ) : (
        <p role="status">
          {error
            ? "Capacity unavailable. Refresh to retry."
            : "Checking wallet credit…"}
        </p>
      )}
      <div className="detail-summary">
        <div>
          <span>Reserved wallet credit</span>
          <strong>
            {formatEther(BigInt(recordedLedger.totals.reservedWei))} PROS
          </strong>
        </div>
        <div>
          <span>Actual sponsor gas paid</span>
          <strong>
            {formatEther(BigInt(recordedLedger.totals.actualSponsorFeeWei))}{" "}
            PROS
          </strong>
        </div>
        <div>
          <span>Unused reservation</span>
          <strong>
            {formatEther(BigInt(recordedLedger.totals.unusedReservationWei))}{" "}
            PROS
          </strong>
        </div>
      </div>
      <p>
        Recorded through block {recordedLedger.toBlock}:{" "}
        {recordedLedger.rows.length} authorizations;{" "}
        {recordedLedger.blockReconciliation.filter((b) => b.reconciled).length}{" "}
        blocks reconciled. Unused gas headroom stays deducted from wallet
        credit. This receipt report is a saved snapshot; the capacity figures
        above are live.
      </p>
      <p>
        <a href="https://github.com/rajdeblol/invoiceforge/blob/proof/operator-supplement/docs/supplement/README.md">
          Open the operator proof pack ↗
        </a>{" "}
        for actual fees, reserved credit and block-level vault reconciliation.
      </p>
    </section>
  );
}
