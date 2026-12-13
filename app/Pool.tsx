import { useEffect, useState } from "react";
import { formatEther, formatGwei, parseAbi, getAddress } from "viem";
import { atlantic } from "../sdk/state";
import { registry, publicRpc } from "../sdk/atlantic";
import deployment from "../deployments.json";
const vault = parseAbi([
  "function lockedBalanceOf(address) view returns(uint256)",
  "function maxGasPriceOf(address) view returns(uint256)",
  "function paused() view returns(bool)",
]);
export function Pool({ refresh }: { refresh: () => void }) {
  const [data, setData] = useState<{
    locked: bigint;
    cap: bigint;
    paused: boolean;
    block: bigint;
  }>();
  const [error, fail] = useState(false);
  const [version, reload] = useState(0);
  useEffect(() => {
    let stale = false;
    async function read() {
      const client = await atlantic(publicRpc);
      const block = await client.getBlockNumber();
      const base = {
        address: registry,
        abi: vault,
        blockNumber: block,
      } as const;
      const args = [getAddress(deployment.InvoiceForgeSponsor)] as const;
      const [locked, cap, paused] = await Promise.all([
        client.readContract({ ...base, functionName: "lockedBalanceOf", args }),
        client.readContract({ ...base, functionName: "maxGasPriceOf", args }),
        client.readContract({ ...base, functionName: "paused" }),
      ]);
      if (!stale) setData({ locked, cap, paused, block });
    }
    read().catch(() => {
      if (!stale) fail(true);
    });
    return () => {
      stale = true;
    };
  }, [version]);
  return (
    <>
      <div className="sectionhead">
        <h2>Sponsor pool</h2>
        <button
          className="quiet"
          disabled={!data && !error}
          onClick={() => {
            setData(undefined);
            fail(false);
            reload((v) => v + 1);
            refresh();
          }}
        >
          Refresh status
        </button>
      </div>
      <p className="mono">
        InvoiceForgeSponsor{" "}
        <a
          href={
            "https://atlantic.pharosscan.xyz/address/" +
            deployment.InvoiceForgeSponsor
          }
        >
          {deployment.InvoiceForgeSponsor} ↗
        </a>
      </p>
      <div className="alertbar">
        Track 1 funding email sent · Awaiting funding
      </div>
      {data ? (
        <div role="status">
          <div className="detail-summary">
            <div>
              <span>Locked balance</span>
              <strong>{formatEther(data.locked)} PHRS</strong>
            </div>
            <div>
              <span>Max gas price</span>
              <strong>{formatGwei(data.cap)} gwei</strong>
            </div>
            <div>
              <span>Registry · Block {String(data.block)}</span>
              <strong>{data.paused ? "Paused" : "Unpaused"}</strong>
            </div>
          </div>
        </div>
      ) : error ? (
        <p role="alert" className="problem">
          Pool data unavailable. Refresh to try again.
        </p>
      ) : (
        <div role="status" className="skeleton">
          Checking the sponsor pool…
        </div>
      )}
      <div className="features">
        <article>
          <span className="badge waiting">Funding pending</span>
          <h3>Water level · ~400 tokens at 20 gwei</h3>
          <p>
            The last sponsored invoice was rejected because the pool was below
            the network’s water level. The funding estimate is approximately 400
            native tokens at 20 gwei, supplied by the project team and not
            independently confirmed by this dashboard. Your wallet credit is
            separate from this balance.
          </p>
        </article>
        <article>
          <span className="badge positive">Preflight enabled</span>
          <h3>Checked before each signature</h3>
          <p>
            We check the fee cap, available funds, sponsor rules and invoice
            action. Passing these checks does not guarantee network acceptance.
          </p>
        </article>
      </div>
      <p>
        After funding, we will run create → fund → deliver → approve → release
        with InvoiceForgeSponsor’s custom policy, then publish the sponsored
        receipts and gas attribution.
      </p>
    </>
  );
}
