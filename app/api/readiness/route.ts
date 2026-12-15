import {createPublicClient,http,parseAbi,encodeFunctionData} from "viem";
import d from "../../../deployments.json";
import abi from "../../../sdk/InvoiceForgeSponsor.json";
export async function GET(){
try{
 const c=createPublicClient({transport:http("https://atlantic.dplabs-internal.com",{retryCount:0})});
 const block=await c.getBlock(),sender=d.sponsorConstructor[0] as `0x${string}`;
 const data=encodeFunctionData({abi:parseAbi(["function createInvoice(address,uint256[],uint256,bytes32)"]),functionName:"createInvoice",args:["0x9a7677Ce5Aa273ec9C74945797B42C5048D0f08f",[40000000n,60000000n],block.timestamp+86400n,("0x"+"00".repeat(32)) as `0x${string}`]});
 const context={chainId:688689n,sender,nonce:BigInt(await c.getTransactionCount({address:sender})),gasLimit:450000n,maxFeePerGas:2000000000n,maxPriorityFeePerGas:0n,calls:[{to:d.InvoiceEscrow,value:0n,data}],payerData:"0x"};
 const result=await c.simulateContract({address:d.InvoiceForgeSponsor as `0x${string}`,abi,functionName:"willPay",args:[context],account:sender,blockNumber:block.number});
 await c.call({account:sender,to:d.InvoiceEscrow as `0x${string}`,data,blockNumber:block.number});
 return Response.json({block:String(block.number),policyApproved:result.result,applicationApproved:true,baseFeeFits:(block.baseFeePerGas??0n)<=2000000000n,sender,note:"Read-only sample invoice preview. Funding and withdrawal checks are separate."});
}catch{return Response.json({error:"Preview unavailable or declined. Refresh to retry."},{status:422})}
}
