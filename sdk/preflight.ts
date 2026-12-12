import { getAddress, parseAbi, type Address } from 'viem';
import { registry } from './atlantic';
import { CHAIN, type SponsoredCall } from './native';
import { atlantic } from './state';

const policy = parseAbi([
 'struct Call {address to;uint256 value;bytes data;}',
 'struct Context {uint256 chainId;address sender;uint64 nonce;uint64 gasLimit;uint256 maxFeePerGas;uint256 maxPriorityFeePerGas;Call[] calls;bytes payerData;}',
 'function willPay(Context) returns (bool)'
]);
const vault = parseAbi(['function paused() view returns (bool)','function lockedBalanceOf(address) view returns (uint256)','function maxGasPriceOf(address) view returns (uint256)']);
export async function preflight(url:string,sender:Address,tx:SponsoredCall){
 const client=await atlantic(url);
 const block=await client.getBlock();
 const blockNumber=block.number;
 const common={address:registry,abi:vault,blockNumber} as const;
 const [locked,cap,paused,code]=await Promise.all([
  client.readContract({...common,functionName:'lockedBalanceOf',args:[tx.sponsor]}),
  client.readContract({...common,functionName:'maxGasPriceOf',args:[tx.sponsor]}),
  client.readContract({...common,functionName:'paused'}),client.getCode({address:tx.target,blockNumber})
 ]);
 const issues:string[]=[];
 const reserve=tx.gas*tx.maxFee;
 if(paused)issues.push('Registry is paused.');
 if(locked<reserve)issues.push('Vault is below the maximum call fee.');
 if(tx.maxFee>cap)issues.push('Requested fee ceiling exceeds the vault gas price cap.');
 if(!code||code==='0x')issues.push('Target has no contract code.');
 if(tx.gas<=0n||tx.maxFee<=0n||tx.tip<0n||tx.tip>tx.maxFee)issues.push('Invalid gas or fee parameters.');
 const pending=await client.readContract({address:registry,abi:parseAbi(['function withdrawalOf(address) view returns(uint256,uint256)']),functionName:'withdrawalOf',args:[tx.sponsor],blockNumber});
 if(pending[0]>0n)issues.push('Vault has a pending withdrawal.');
 const ctx={chainId:BigInt(CHAIN),sender:getAddress(sender),nonce:tx.nonce,gasLimit:tx.gas,maxFeePerGas:tx.maxFee,
  maxPriorityFeePerGas:tx.tip,calls:[{to:tx.target,value:0n,data:tx.data}],payerData:'0x' as const};
 if(!issues.length){
  const [authorization,body]=await Promise.allSettled([
   client.simulateContract({address:tx.sponsor,abi:policy,functionName:'willPay',args:[ctx],account:sender,blockNumber,gas:tx.gas}),
   client.call({account:sender,to:tx.target,data:tx.data,gas:tx.gas,blockNumber})
  ]);
  if(authorization.status==='rejected'||!authorization.value.result) issues.push('Sponsor simulation denied or reverted.');
  if(body.status==='rejected') issues.push('Application simulation failed.');
 }
 return {evidence:'PRE_BROADCAST',block:blockNumber,blockHash:block.hash,maximumFeeWei:reserve,ready:issues.length===0,issues};
}
