import fs from 'node:fs';
import {createPublicClient,http,encodeDeployData,keccak256} from 'viem';
const d=JSON.parse(fs.readFileSync('deployments.json'));
const client=createPublicClient({transport:http(process.env.PHAROS_RPC_URL||'https://atlantic.dplabs-internal.com')});
if(await client.getChainId()!==688689)throw Error('Wrong chain');
const results=[];
for(const name of ['InvoiceEscrow','InvoiceForgeSponsor']){
 const art=JSON.parse(fs.readFileSync('out/'+name+'.sol/'+name+'.json'));
 let deploy;
 for(const t of d.transactions){const r=await client.getTransactionReceipt({hash:t.hash});if(r.contractAddress?.toLowerCase()===d[name].toLowerCase()){deploy=await client.getTransaction({hash:t.hash});break;}}
 if(!deploy)throw Error('Missing creation transaction');
 const args=name==='InvoiceEscrow'?[d.TestUSD]:d.sponsorConstructor;
 const expected=encodeDeployData({abi:art.abi,bytecode:art.bytecode.object,args});
 if(deploy.input.toLowerCase()!==expected.toLowerCase())throw Error(name+' creation bytecode mismatch');
 const code=await client.getCode({address:d[name]});
 let local=art.deployedBytecode.object.slice(2),remote=code.slice(2);
 for(const refs of Object.values(art.deployedBytecode.immutableReferences||{}))for(const {start,length} of refs){
 local=local.slice(0,start*2)+'0'.repeat(length*2)+local.slice((start+length)*2);
 remote=remote.slice(0,start*2)+'0'.repeat(length*2)+remote.slice((start+length)*2);
 }
 if(local!==remote)throw Error(name+' runtime mismatch');
 results.push({contract:name,address:d[name],creationHash:deploy.hash,creationMatch:true,runtimeMatchExceptConstructorImmutables:true,runtimeCodeHash:keccak256(code)});
}
console.log(JSON.stringify(results,null,2));
