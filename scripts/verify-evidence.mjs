import {readFileSync} from 'node:fs';
const rpc=process.env.PHAROS_RPC_URL||'https://atlantic.dplabs-internal.com';
let id=0;
async function call(method,params){const r=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params})});const b=await r.json();if(b.error)throw Error(b.error.message);return b.result;}
if(BigInt(await call('eth_chainId',[]))!==688689n)throw Error('Wrong chain');
const cases=JSON.parse(readFileSync('docs/evidence/challenge-02-ledger-forensics.json'));
for(const key of ['aRevertStep','aDirectWillPayStep','bControlStep']){
 const expected=cases[key].forensics,receipt=await call('eth_getTransactionReceipt',[expected.txHash]);
 if(!receipt||Number(BigInt(receipt.status))!==expected.statusRaw)throw Error('Receipt mismatch');
 const block=await call('eth_getBlockByNumber',[receipt.blockNumber,false]);
 if(block.hash!==receipt.blockHash||block.transactions[Number(BigInt(receipt.transactionIndex))]!==expected.txHash)throw Error('Noncanonical');
 const fee=BigInt(receipt.gasUsed)*BigInt(receipt.effectiveGasPrice);
 if(fee!==BigInt(expected.actualGasFeeWei))throw Error('Fee mismatch');
 console.log(key,expected.txHash,fee.toString(),'ON_CHAIN');
}
