'use client';
import {useState} from 'react';
import {formatEther} from 'viem';
import {exampleHash,explorer} from '../sdk/atlantic';
type Report={hash:string;execution:string;executionFeeWei:string;sender:string;declaredPayer:string|null;settlement:string;block:string;balanceEvidence:Record<string,unknown>|null};
export default function ProofReader(){
 const [hash,setHash]=useState(''),[report,setReport]=useState<Report>(),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function lookup(value:string){
  setHash(value);setReport(undefined);setBusy(true);setError('');
  try{const response=await fetch('/api/receipt?hash='+encodeURIComponent(value.trim()));const body=await response.json();if(!response.ok)throw Error(body.error);setReport(body);}
  catch(e){setError(e instanceof Error?e.message:'Lookup failed');}finally{setBusy(false);}
 }
 return <div className="workbench proof"><form onSubmit={e=>{e.preventDefault();lookup(hash)}}><fieldset disabled={busy}><h2>Receipt lookup</h2><label>Atlantic transaction hash<input required value={hash} onChange={e=>{setHash(e.target.value);setReport(undefined);setError('')}} placeholder="0x…"/></label><div className="actions"><button>{busy?'Verifying…':'Verify receipt'} →</button><button className="text-link" type="button" onClick={()=>lookup(exampleHash)}>Load public example</button></div>{error&&<p role="alert" className="problem">{error}</p>}</fieldset></form>
 <aside className="result" aria-live="polite"><div className="eyebrow">Execution record</div>{report?<><h2>Execution {report.execution}</h2><dl>{Object.entries({'Block':report.block,'Execution fee':formatEther(BigInt(report.executionFeeWei))+' PROS','Sender':report.sender,'Declared payer':report.declaredPayer??'Unspecified','Settlement attribution':report.settlement}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><a href={explorer+'/tx/'+report.hash}>Open in explorer ↗</a><details><summary>Evidence JSON</summary><pre>{JSON.stringify(report,null,2)}</pre></details></>:<><div className="scope" aria-hidden="true"><i/><i/><i/></div><h3>{busy?'Checking inclusion…':'Awaiting a receipt'}</h3><p>Look up a mined transaction to inspect block inclusion and fee attribution.</p></>}</aside></div>
}
