import {networkOverview,publicRpc} from '../../../sdk/atlantic';
export const dynamic='force-dynamic';
export async function GET(){
 try{return Response.json(await networkOverview(process.env.PHAROS_RPC_URL||publicRpc),{headers:{'Cache-Control':'public, s-maxage=30, stale-while-revalidate=30'}});}
 catch{return Response.json({error:'Atlantic RPC is unavailable. Retry shortly.'},{status:503});}
}
