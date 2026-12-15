import fs from 'node:fs';
import {createPublicClient,http,parseAbi} from 'viem';
const c=createPublicClient({transport:http(process.env.PHAROS_RPC_URL||'https://atlantic.dplabs-internal.com')});
const d=JSON.parse(fs.readFileSync('deployments.json')),records=JSON.parse(fs.readFileSync('docs/evidence/invoice-sponsored-v2.json'));
const rows=[];
for(const e of records.filter(r=>r.paymentMode==='SPONSORED')){
 const [r,t]=await Promise.all([c.getTransactionReceipt({hash:e.hash}),c.request({method:'eth_getTransactionByHash',params:[e.hash]})]);
 const b=await c.getBlock({blockNumber:r.blockNumber});
 if(r.status!=='success'||r.blockHash!==b.hash||b.transactions[r.transactionIndex]!==e.hash||BigInt(t.type)!==83n||t.payer?.toLowerCase()!==d.InvoiceForgeSponsor.toLowerCase())throw Error('Receipt mismatch '+e.label);
 const fee=r.gasUsed*r.effectiveGasPrice;
 if(fee!==BigInt(e.actualFeeWei)||BigInt(e.balanceAfter)!==BigInt(e.balanceBefore)||BigInt(e.vaultBefore)-BigInt(e.vaultAfter)!==fee)throw Error('Recorded balance mismatch');
 const abi=parseAbi(['function lockedBalanceOf(address) view returns(uint256)']);
 const [before,after]=await Promise.all([r.blockNumber-1n,r.blockNumber].map(blockNumber=>c.readContract({address:'0x6971878d08a820dcd2ac83a879752788ade4f6c5',abi,functionName:'lockedBalanceOf',args:[d.InvoiceForgeSponsor],blockNumber})));
 const [s0,s1]=await Promise.all([r.blockNumber-1n,r.blockNumber].map(blockNumber=>c.getBalance({address:r.from,blockNumber})));
 if(s0!==s1)throw Error('Historical sender balance changed');
 if(before-after!==fee)throw Error('Historical vault delta mismatch');
 rows.push({step:e.label,hash:e.hash,block:String(r.blockNumber),feeWei:String(fee),historicalVaultDeltaMatches:true,senderSnapshotUnchanged:true,historicalSenderDeltaZero:true});
}
if(rows.length!==6)throw Error('Expected six sponsored invoice actions');
console.log(JSON.stringify(rows,null,2));
