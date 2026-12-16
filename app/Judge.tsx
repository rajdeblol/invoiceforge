import {ReviewReport} from "./ReviewReport";
import {useState} from "react";
import {parseUnits,formatEther} from "viem";
import history from "../docs/evidence/invoice-sponsored-v2.json";
import {Pool} from "./Pool";
const repo="https://github.com/rajdeblol/invoiceforge/blob/main/";
const checks=[
["Native 0x53","Confirmed on reference app","sdk/native.ts","docs/evidence/b-control.json"],
["Wallet isolation","On-chain Phase 0 + local v2 tests","test/Sponsor.t.sol","docs/evidence/challenge-01-isolation.json"],
["Quota boundaries","Read-only policy checks + local tests","test/Sponsor.t.sol","docs/evidence/exact-budget.json"],
["Preflight guard","Real-sender simulation passed","sdk/preflight.ts","docs/evidence/sponsor-v2-funded-preflight.json"],
["Source matches deployment","Creation and runtime checked","scripts/verify-deployment.mjs","docs/evidence/deployment-match-v2.json"],
["Registry exit","Atlantic fork test passed","test/RegistryExit.t.sol","docs/TRACK1_CHECKLIST.md"],
["Custom sponsored lifecycle","Six native 0x53 actions confirmed","contracts/InvoiceForgeSponsor.sol","docs/SPONSORED_FINAL.md"],
];
export function Playground(){
 const [credit,setCredit]=useState("0.001"),[gas,setGas]=useState("450000"),[price,setPrice]=useState("2");
 let cost=0n,reason="";
 try{
 const g=BigInt(gas),p=parseUnits(price,9),c=parseUnits(credit,18);cost=g*p;
 if(g<=0n||p<=0n||c<0n)reason="Enter positive gas and price, and a non-negative credit.";
 else if(g>500000n)reason="Gas limit exceeds 500,000.";
 else if(p>2000000000n)reason="Fee exceeds the 2 gwei policy cap.";
 else if(cost>6000000000000000n)reason="Reservation exceeds the fee limit.";
 else if(cost>c)reason="Reservation exceeds this wallet’s credit.";
 }catch{reason="Enter valid whole-number gas and decimal amounts."}
 return <section className="allowance"><span className="badge neutral">Local simulation · No transactions sent</span><h2>Try the quota boundary</h2><p>Explore the fee and credit rules. This example assumes an allowed call, an unpaused sponsor and remaining calls. It does not check registry funding.</p>
 <div className="features">{[["Wallet credit (PROS)",credit,setCredit],["Gas limit",gas,setGas],["Max fee (gwei)",price,setPrice]].map(([label,value,set])=><label key={String(label)}>{String(label)}<input inputMode="decimal" value={String(value)} onChange={e=>(set as (s:string)=>void)(e.target.value)}/></label>)}</div>
 <div className="actions"><button onClick={()=>{setGas("450000");setPrice("2");setCredit("0.0009")}}>Exact credit</button><button className="quiet" onClick={()=>{setGas("450000");setPrice("2");setCredit("0.000899999999999999")}}>Reservation 1 wei over credit</button></div>
 <div className="alertbar" role="status"><strong>{reason?"Declined":"Fee and credit checks pass"}</strong><p>{reason||"The reservation fits exactly within the configured limits."}</p><p>Maximum reservation · {formatEther(cost)} PROS</p></div></section>
}
export default function Judge(){
 const [reports,setReports]=useState<Record<string,string>>({}),[busy,setBusy]=useState<string>();
 async function verify(hash:string){
 setBusy(hash);setReports(r=>({...r,[hash]:"Checking current RPC…"}));
 try{const response=await fetch("/api/receipt?hash="+hash);const r=await response.json();if(!response.ok)throw Error(r.error);setReports(old=>({...old,[hash]:"Canonical inclusion verified · "+r.execution+" · Fee "+formatEther(BigInt(r.executionFeeWei))+" PROS · Payer attribution "+r.settlement}));}
 catch(e){setReports(r=>({...r,[hash]:e instanceof Error?e.message:"Verification unavailable"}));}finally{setBusy(undefined)}
 }
 return <div className="judge-panel">
 <div className="alertbar">Custom sponsored lifecycle complete. Organizer source audit passed. Explorer verification badge remains unavailable.</div>
 <ReviewReport/>
 <section><h2>Review InvoiceForge in 90 seconds</h2><p>Start with the film, inspect a boundary, then verify the receipts against Atlantic.</p><video controls playsInline preload="metadata" poster="/demo/poster.jpg" style={{width:"100%",borderRadius:12}}><source src="/demo/invoiceforge.mp4" type="video/mp4"/><track kind="captions" src="/demo/captions.vtt" srcLang="en" label="English" default/></video></section>
 <section><h2>Requirement → implementation → proof</h2>{checks.map(([title,status,code,proof])=><article className="proof-reference" key={title}><h3>{title}</h3><p>{status}</p><div className="actions"><a href={repo+code}>Source ↗</a><a href={repo+proof}>Evidence ↗</a></div></article>)}<p>Reproduce locally</p><pre>npm ci{"\n"}npm test{"\n"}forge build{"\n"}node scripts/verify-deployment.mjs{"\n"}node scripts/check-sponsor.mjs{"\n"}node scripts/verify-sponsored.mjs</pre><a href={repo+"docs/TRACK1_CHECKLIST.md"}>Full checklist and fork-test command ↗</a></section>
 <section><span className="badge neutral">Operator supplement · Same audited v2</span><h2>Three fee outcomes, one payer</h2>
 <div className="features">
 <article><h3>Rejected before inclusion</h3><p>Price above the registry cap. No receipt found; recorded nonce, native balance and credit remained unchanged.</p><a href="https://github.com/rajdeblol/invoiceforge/blob/main/docs/supplement/fee-outcomes.json">Admission observation ↗</a></article>
 <article><h3>Policy declined · Sender paid</h3><p>Disallowed selector. Included failure; wallet credit and sponsor vault unchanged.</p><a href="https://atlantic.pharosscan.xyz/tx/0xa681db6ff39a300898d8a144e59dab6f5d7eedf6752ed4e3ed9fdf3f1d36ab37">View receipt ↗</a></article>
 <article><h3>Target reverted · Sponsor paid</h3><p>Allowed selector, invalid invoice. Sponsor paid the actual fee; reserved credit remained deducted.</p><a href="https://atlantic.pharosscan.xyz/tx/0x6a2c27dcedaff65545e81eba23027976d0b69b196835d2dbd357afdc5d413e03">View receipt ↗</a></article>
 </div><p>Two successful wallets also shared block 34764504. This confirms same-block inclusion; parallel scheduling was not measured.</p>
 <a href="https://github.com/rajdeblol/invoiceforge/blob/main/docs/supplement/README.md">Read and reproduce the supplement ↗</a>
 <pre>npx tsx scripts/operator/verify-outcomes.ts{ "\n" }npx tsx scripts/operator/verify-same-block.ts{ "\n" }npx tsx scripts/operator/ledger.ts</pre></section>
 <Playground/>
 <section><h2>Verify recorded transactions</h2><p>These invoice actions used v2 sponsorship. Verification reads current RPC data; uncertain gas attribution remains unverified.</p>
 {[{label:"Account B sponsored control",hash:"0xa8c5b9a38402db299b37d5d74b957b681bae3cd786a9ab5001bac6ccd7919238"},...history.filter(r=>!["mint","token approval"].includes(r.label))].map(r=><article key={r.hash} className="proof-reference"><div className="sectionhead"><h3>{r.label}</h3><button disabled={!!busy} className="quiet" onClick={()=>verify(r.hash)}>{busy===r.hash?"Verifying…":"Verify receipt"}</button></div><a className="mono" href={"https://atlantic.pharosscan.xyz/tx/"+r.hash}>{r.hash} ↗</a><p role="status">{reports[r.hash]}</p></article>)}</section>
 <Pool refresh={()=>{}}/>
 </div>
}
