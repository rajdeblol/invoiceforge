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

const lifecycle=JSON.parse(readFileSync('docs/evidence/invoice-selfpaid-lifecycle.json'));
for(const entry of lifecycle){
 const receipt=await call('eth_getTransactionReceipt',[entry.hash]);
 const tx=await call('eth_getTransactionByHash',[entry.hash]);
 if(!receipt||BigInt(receipt.status)!==1n||BigInt(tx.type)===83n)throw Error('Expected successful self-paid transaction');
 const block=await call('eth_getBlockByNumber',[receipt.blockNumber,false]);
 if(receipt.blockHash!==block.hash||block.transactions[Number(BigInt(receipt.transactionIndex))]!==entry.hash)throw Error('Noncanonical invoice receipt');
 if(entry.actualFeeWei&&BigInt(receipt.gasUsed)*BigInt(receipt.effectiveGasPrice)!==BigInt(entry.actualFeeWei))throw Error('Invoice fee mismatch');
 console.log(entry.label,entry.hash,'ON_CHAIN / SELF_PAID');
}
