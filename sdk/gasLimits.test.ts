import {expect,test} from "vitest";
import {encodeFunctionData,parseAbi} from "viem";
import {invoiceGasLimit} from "./gasLimits";
test("uses the published v2 gas ceilings",()=>{
 expect(invoiceGasLimit(encodeFunctionData({abi:parseAbi(["function createInvoice(address,uint256[],uint256,bytes32)"]),functionName:"createInvoice",args:["0x0000000000000000000000000000000000000001",[40n,60n],1n,("0x"+"00".repeat(32)) as `0x${string}`]}))).toBe(400000n);
 expect(invoiceGasLimit(encodeFunctionData({abi:parseAbi(["function fundEscrow(uint256)"]),functionName:"fundEscrow",args:[1n]}))).toBe(200000n);
 expect(()=>invoiceGasLimit("0xdeadbeef")).toThrow("Unsupported");
});
