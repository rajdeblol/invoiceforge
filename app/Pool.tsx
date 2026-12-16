import { OperatorLedger } from "./OperatorLedger";
import { useEffect, useState } from "react";
import { formatEther, formatGwei, parseAbi, getAddress } from "viem";
import { atlantic } from "../sdk/state";
import { registry, publicRpc } from "../sdk/atlantic";
import deployment from "../deployments.json";
const vault = parseAbi([
  "function lockedBalanceOf(address) view returns(uint256)",
  "function maxGasPriceOf(address) view returns(uint256)",
  "function withdrawalOf(address) view returns(uint256,uint256)",
  "function paused() view returns(bool)",
]);
export function Pool({ refresh }: { refresh: () => void }) {
  const [data, setData] = useState<{
    locked: bigint;
    cap: bigint;
    paused: boolean;
    block: bigint;
    withdrawal: readonly [bigint,bigint];
  }>();
  const [preview,setPreview]=useState<string>("Checking sample invoice preflight…");
  const [error, fail] = useState(false);
  const [version, reload] = useState(0);
  useEffect(() => {
    let stale = false;
    setPreview("Checking sample invoice preflight…");
    fetch("/api/readiness").then(async r=>{const v=await r.json();if(!r.ok)throw Error(v.error);if(!stale)setPreview("Block "+v.block+" · Policy "+(v.policyApproved?"approved":"declined")+" · Invoice simulation passed · Fee cap "+(v.baseFeeFits?"covers":"below")+" base fee. Sample uses the configured creator wallet; this is not your transaction.");}).catch(()=>{if(!stale)setPreview("Sample preflight unavailable or declined. Refresh to retry.");});
    async function read() {
      const client = await atlantic(publicRpc);
      const block = await client.getBlockNumber();
      const base = {
        address: registry,
        abi: vault,
        blockNumber: block,
      } as const;
      const args = [getAddress(deployment.InvoiceForgeSponsor)] as const;
      const [locked, cap, paused,withdrawal] = await Promise.all([
        client.readContract({ ...base, functionName: "lockedBalanceOf", args }),
        client.readContract({ ...base, functionName: "maxGasPriceOf", args }),
        client.readContract({ ...base, functionName: "paused" }),
        client.readContract({...base,functionName:"withdrawalOf",args}),
      ]);
      if (!stale) setData({ locked, cap, paused, block,withdrawal });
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
        Track 1 · Organizer-funded · Sponsored lifecycle confirmed
      </div>
      {data ? (
        <div role="status"><p>Pending withdrawal · {formatEther(data.withdrawal[0])} PROS {data.withdrawal[0]>0n?"— sponsorship unavailable":""}</p>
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
      <p role="status">{preview}</p>
      <div className="features">
        <article>
          <span className="badge waiting">Funded by organizer</span>
          <h3>Funding target · 45 PROS at 2 gwei</h3>
          <p>
            The organizer specified 45 PROS at a 2 gwei vault cap, or 205 PROS at 10 gwei. This corrected deployment uses 2 gwei. The organizer funded this final address with 45 PROS.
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
        Create → fund → deliver → approve → release and refund completed with InvoiceForgeSponsor’s custom policy. The final proof pack includes receipts, quota snapshots and gas attribution.
      </p>
      <OperatorLedger />
    </>
  );
}
