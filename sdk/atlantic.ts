import {formatEther,formatGwei,getAddress,parseAbi,toEventSelector,type Address,type Hash} from 'viem';
import {atlantic,json} from './state';
import {reconcile} from './reconcile';

export const registry='0x6971878d08a820dcd2ac83a879752788ade4f6c5';
export const publicRpc='https://atlantic.dplabs-internal.com';
export const explorer='https://atlantic.pharosscan.xyz';
export const exampleHash='0x98194c209c926cd5da13969250a9243640976eae68cb434ea7277188c33818fc';
const sponsors=[
 {name:'FaucetSponsor',role:'Personal wallet warmup',address:getAddress('0x0873e89858d3b08da1b7bd63a8846a12ffdb1356')},
 {name:'TargetedSponsor',role:'Assigned challenge accounts',address:getAddress('0x78e4f60a08118f57b63f063bac296cc38a4ada66')}
];
const registryAbi=parseAbi(['function paused() view returns (bool)','function lockedBalanceOf(address) view returns (uint256)','function maxGasPriceOf(address) view returns (uint256)']);

export async function networkOverview(url:string){
 const client=await atlantic(url);
 const block=await client.getBlock();
 const base={address:registry,abi:registryAbi,blockNumber:block.number} as const;
 const pools=await Promise.all(sponsors.map(async sponsor=>{
  const args=[sponsor.address] as const;
  const [locked,cap]=await Promise.all([client.readContract({...base,functionName:'lockedBalanceOf',args}),client.readContract({...base,functionName:'maxGasPriceOf',args})]);
  return {...sponsor,lockedPHRS:formatEther(locked),capGwei:formatGwei(cap)};
 }));
 const paused=await client.readContract({...base,functionName:'paused'});
 return {height:block.number.toString(),hash:block.hash,observedAt:new Date(Number(block.timestamp)*1000).toISOString(),paused,pools};
}

export async function receiptEvidence(url:string,hash:Hash){
 const client=await atlantic(url);
 const [receipt,raw]=await Promise.all([client.getTransactionReceipt({hash}),client.request({method:'eth_getTransactionByHash',params:[hash]})]);
 const block=await client.getBlock({blockNumber:receipt.blockNumber});
 if(!raw || raw.hash!==hash.toLowerCase() || raw.blockHash!==block.hash || block.hash!==receipt.blockHash || block.transactions[receipt.transactionIndex]!==raw.hash) throw Error('Canonical inclusion could not be verified.');
 const payer=(raw as typeof raw & {payer?:Address}).payer;
 const fee=receipt.gasUsed*receipt.effectiveGasPrice;
 const result={hash,source:'ON_CHAIN',block:block.number,blockHash:block.hash,execution:receipt.status,
  sender:receipt.from,target:receipt.to,transactionType:raw.type,declaredPayer:payer??null,executionFeeWei:fee,
  gasUsed:receipt.gasUsed,settlement:'unverified',balanceEvidence:null as null|Record<string,unknown>};
 if(!payer||!block.number||BigInt(raw.type??0)!==83n) return JSON.parse(json(result));
 const vault=(blockNumber:bigint)=>client.readContract({address:registry,abi:registryAbi,functionName:'lockedBalanceOf',args:[payer],blockNumber});
 const balance=(blockNumber:bigint)=>client.getBalance({address:receipt.from,blockNumber});
 try{
  const [s0,s1,v0,v1]=await Promise.all([balance(block.number-1n),balance(block.number),vault(block.number-1n),vault(block.number)]);
  const approval=receipt.logs.some(l=>l.address.toLowerCase()===payer.toLowerCase() &&
    l.topics[0]===toEventSelector('Authorized(address,uint64,uint256,uint256)') && l.topics[1]?.slice(-40).toLowerCase()===receipt.from.slice(2).toLowerCase() && BigInt(l.topics[2]??'0x0')===BigInt(raw.nonce));
  result.balanceEvidence={senderBefore:s0,senderAfter:s1,vaultBefore:v0,vaultAfter:v1,transactionsInBlock:block.transactions.length,
   assessment:reconcile({fee,value:BigInt(raw.value),senderDelta:s1-s0,vaultDelta:v1-v0,singleTransaction:block.transactions.length===1,hasApproval:approval})};
  result.settlement=String(result.balanceEvidence.assessment);
 }catch{result.balanceEvidence={availability:'Historical state unavailable from this RPC'};}
 return JSON.parse(json(result));
}
