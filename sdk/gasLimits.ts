import {toFunctionSelector,type Hex} from "viem";
const limits=new Map<string,bigint>([
 ["createInvoice(address,uint256[],uint256,bytes32)",400000n],
 ["fundEscrow(uint256)",200000n],
 ["markDelivered(uint256,uint256)",200000n],
 ["approveMilestone(uint256,uint256)",200000n],
 ["releaseMilestone(uint256,uint256)",200000n],
 ["cancelInvoice(uint256)",200000n],
].map(([signature,gas])=>[toFunctionSelector(String(signature)),BigInt(gas)]));
/** Matches the recorded v2 lifecycle. Preflight rejects calls that exceed these ceilings. */
export function invoiceGasLimit(data:Hex):bigint {
 const limit=limits.get(data.slice(0,10));
 if(!limit)throw Error("Unsupported invoice action");
 return limit;
}
