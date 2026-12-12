import {readFileSync} from 'node:fs';
import {getAddress,isHex,type Hex} from 'viem';
import {privateKeyToAccount} from 'viem/accounts';
import {guardedSend} from '../sdk/guardedSend';
const key=process.env.INVOICEFORGE_SIGNER_KEY;
if(!key||!/^0x[0-9a-f]{64}$/i.test(key))throw Error('Set INVOICEFORGE_SIGNER_KEY locally.');
const request=JSON.parse(readFileSync(process.argv[2],'utf8'));
if(!isHex(request.data))throw Error('Expected hex calldata');
const account=privateKeyToAccount(key as Hex);
const receipt=await guardedSend(process.env.PHAROS_RPC_URL||'https://atlantic.dplabs-internal.com',
 account.address,getAddress(request.sponsor),getAddress(request.target),request.data,account);
console.log(receipt.transactionHash);
