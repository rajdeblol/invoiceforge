'use client';
import {useState,type FormEvent} from 'react';
import {createPublicClient,createWalletClient,custom,defineChain,http,getAddress,parseUnits,encodeFunctionData,keccak256,stringToHex,type Address,type EIP1193Provider} from 'viem';
import escrowAbi from '../sdk/InvoiceEscrow.json';
const chain=defineChain({id:688689,name:'Atlantic',nativeCurrency:{name:'PROS',symbol:'PROS',decimals:18},rpcUrls:{default:{http:['https://atlantic.dplabs-internal.com']}},testnet:true});
const reader=createPublicClient({chain,transport:http()});
type Invoice={id:number;creator:Address;client:Address;total:bigint;due:bigint;funded:boolean;cancelled:boolean;milestones:{amount:bigint;delivered:boolean;approved:boolean;released:boolean}[]};
export default function Page(){
 const [account,setAccount]=useState<Address>(),[address,setAddress]=useState(''),[items,setItems]=useState<Invoice[]>([]),[message,setMessage]=useState('Connect a wallet and enter a deployed InvoiceEscrow address.'),[busy,setBusy]=useState(false);
 async function wallet(){
 const ethereum=(window as Window&{ethereum?:EIP1193Provider}).ethereum;if(!ethereum)throw Error('Install an Ethereum wallet.');
 const client=createWalletClient({chain,transport:custom(ethereum)});const [user]=await client.requestAddresses();
 if(await client.getChainId()!==688689)await client.switchChain({id:688689});setAccount(user);return {client,user};
 }
 async function load(){
 const target=getAddress(address);const count=await reader.readContract({address:target,abi:escrowAbi,functionName:'count'}) as bigint;
 if(count>200n)throw Error('This view supports up to 200 invoices.');
 const records=await Promise.all(Array.from({length:Number(count)},async(_,index)=>{
 const id=index+1;
 const [invoice,milestones]=await Promise.all([reader.readContract({address:target,abi:escrowAbi,functionName:'invoices',args:[BigInt(id)]}),reader.readContract({address:target,abi:escrowAbi,functionName:'getMilestones',args:[BigInt(id)]})]);
 const [creator,client,total,due,,funded,cancelled]=invoice as [Address,Address,bigint,bigint,string,boolean,boolean];
 return {id,creator,client,total,due,funded,cancelled,milestones:milestones as Invoice['milestones']};
 }));setItems(records);
 }
 async function create(event:FormEvent<HTMLFormElement>){
 event.preventDefault();setBusy(true);
 try{
 const form=new FormData(event.currentTarget),{client,user}=await wallet();
 const target=getAddress(address);
 const token=await reader.readContract({address:target,abi:escrowAbi,functionName:'token'}) as Address;
 const decimals=await reader.readContract({address:token,abi:[{type:'function',name:'decimals',inputs:[],outputs:[{type:'uint8'}],stateMutability:'view'}],functionName:'decimals'}) as number;
 const amounts=String(form.get('amounts')).split(',').map(x=>parseUnits(x.trim(),decimals));
 const data=encodeFunctionData({abi:escrowAbi,functionName:'createInvoice',args:[getAddress(String(form.get('client'))),amounts,BigInt(Math.floor(new Date(String(form.get('due'))).getTime()/1000)),keccak256(stringToHex(String(form.get('description'))))]});
 await reader.call({to:target,account:user,data});
 setMessage('Review the self-paid creation transaction in your wallet.');
 const hash=await client.sendTransaction({account:user,to:target,data});
 const receipt=await reader.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw Error('Creation reverted.');
 setMessage('Invoice created · '+hash);await load();
 }catch(e){setMessage(e instanceof Error?e.message:'Request failed');}finally{setBusy(false);}
 }
 return <><div className="page-head"><div className="eyebrow">Milestone payments / Atlantic</div><h1>Work delivered.<br/>Payment secured.</h1><p>Track invoices from funding to delivery, approval and release.</p></div><div className="sectionhead"><h2>Workspace</h2><button onClick={()=>wallet().catch(e=>setMessage(e.message))}>{account?account.slice(0,6)+'…'+account.slice(-4):'Connect wallet'}</button></div>
 <label>InvoiceEscrow address<input value={address} onChange={e=>setAddress(e.target.value)} placeholder="0x…"/></label><button className="quiet" onClick={()=>load().catch(e=>setMessage(e.message))}>Load invoices</button>
 <p aria-live="polite" className="problem">{message}</p>
 <div className="workbench"><form onSubmit={create}><fieldset disabled={busy}><h2>New invoice</h2><label>Client wallet<input name="client" required placeholder="0x…"/></label><label>Milestone amounts (comma-separated)<input name="amounts" required placeholder="100, 250, 150"/></label><label>Due date<input name="due" type="date" required/></label><label>Work description<input name="description" required/></label><button>Create invoice →</button></fieldset></form><aside className="result"><div className="eyebrow">Build status</div><h3>Phase 0 verified</h3><p>Two official boundary runs and Account B control passed. Invoice contracts currently have local test evidence.</p><dl><div><dt>Sponsorship</dt><dd>NOT_RUN for InvoiceForge</dd></div><div><dt>USDC funding</dt><dd>Token approval required before escrow funding</dd></div></dl></aside></div>
 <section className="evidence"><h2>Invoices</h2>{!items.length&&<p>Load a deployed escrow to see its invoices.</p>}{items.map(i=><details key={i.id}><summary>Invoice #{i.id} · {i.cancelled?'Cancelled':i.funded?'Funded':'Awaiting funding'}</summary><p className="mono">Creator {i.creator}<br/>Client {i.client}</p>{i.milestones.map((m,index)=><div className="row" key={index}>Milestone {index+1} · {m.released?'Paid':m.approved?'Approved':m.delivered?'Delivered':'Pending'}</div>)}</details>)}</section></>;
}
