import {createPublicClient, http, parseAbi, type Address} from 'viem';
import {CHAIN} from './native';
export const abi = parseAbi([
 'function budget() view returns (uint256)', 'function feeCap() view returns (uint256)',
 'function epochSeconds() view returns (uint256)', 'function control() view returns (bool)',
 'function ledger() view returns (uint256 available, uint256 committed)',
 'function users(address) view returns (uint256 limit, uint256 credit, uint256 epoch, uint256 used)',
 'struct Call { address to; uint256 value; bytes data; }',
 'struct PaymentContext { uint256 chainId; address sender; uint64 nonce; uint64 gasLimit; uint256 maxFeePerGas; uint256 maxPriorityFeePerGas; Call[] calls; bytes payerData; }',
 'function preview(PaymentContext c) view returns (bool)'
]);
export async function atlantic(url: string) {
 const client = createPublicClient({transport:http(url,{retryCount:0})});
 if(await client.getChainId() !== CHAIN) throw Error('Expected Atlantic chain 688689');
 return client;
}
export async function snapshot(url:string, address:Address, accounts:Address[]) {
 const client=await atlantic(url);
 const block=await client.getBlock();
 const base={address,abi,blockNumber:block.number} as const;
 const [budget,feeCap,duration,paused,ledger]=await Promise.all([
  client.readContract({...base,functionName:'budget'}),client.readContract({...base,functionName:'feeCap'}),
  client.readContract({...base,functionName:'epochSeconds'}),client.readContract({...base,functionName:'control'}),
  client.readContract({...base,functionName:'ledger'})]);
 const users=await Promise.all(accounts.map(async user=>{
  const [balance,[limit,credit,epoch,used]]=await Promise.all([client.getBalance({address:user,blockNumber:block.number}),
   client.readContract({...base,functionName:'users',args:[user]})]);
  const activeUsed=epoch===block.timestamp/duration?used:0n;
  return {user,balance,credit,limit,remainingCalls:limit>activeUsed?limit-activeUsed:0n};
 }));
 return {chainId:CHAIN,sponsor:address,block:block.number,blockHash:block.hash,budget,feeCap,paused,
  unallocatedWei:ledger[0],reservedWei:ledger[1],users};
}
export function json(value:unknown) { return JSON.stringify(value,(_,v)=>typeof v==='bigint'?v.toString():v,2); }
