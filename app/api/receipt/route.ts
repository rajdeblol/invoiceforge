import {isHash} from 'viem';
import {receiptEvidence,publicRpc} from '../../../sdk/atlantic';
export async function GET(request:Request){
 const hash=new URL(request.url).searchParams.get('hash')||'';
 if(!isHash(hash)) return Response.json({error:'Enter a 32-byte transaction hash.'},{status:400});
 try{return Response.json(await receiptEvidence(process.env.PHAROS_RPC_URL||publicRpc,hash));}
 catch{return Response.json({error:'Receipt unavailable. Check the hash and Atlantic inclusion, then retry.'},{status:422});}
}
