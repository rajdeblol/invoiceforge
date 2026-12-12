import {ethers} from 'ethers';

import fs from 'node:fs';
if(!process.env.PRIVATE_KEY_A||!process.env.PRIVATE_KEY_B)throw Error('Set PRIVATE_KEY_A and PRIVATE_KEY_B in a local shell environment');
const root='.';
const provider=new ethers.JsonRpcProvider('https://atlantic.dplabs-internal.com',688689,{staticNetwork:true});
const a=new ethers.Wallet(process.env.PRIVATE_KEY_A,provider),b=new ethers.Wallet(process.env.PRIVATE_KEY_B,provider);
const filename=root+'/deployments.json';
const state=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename)): {chainId:688689,transactions:[]};
const save=()=>fs.writeFileSync(filename,JSON.stringify(state,null,2));
async function receipt(tx){const r=await tx.wait();if(r.status!==1)throw Error('Reverted '+tx.hash);state.transactions.push({hash:tx.hash,block:r.blockNumber});save();return r;}
async function deploy(name,args,signer){if(state[name])return new ethers.Contract(state[name],artifact(name).abi,signer);const f=artifact(name);const c=await new ethers.ContractFactory(f.abi,f.bytecode.object,signer).deploy(...args);await receipt(c.deploymentTransaction());state[name]=await c.getAddress();save();return c;}
function artifact(name){return JSON.parse(fs.readFileSync(root+'/out/'+name+'.sol/'+name+'.json'));}
const t=await deploy('TestUSD',[],a);
const escrow=await deploy('InvoiceEscrow',[state.TestUSD],a);
const sponsor=await deploy('InvoiceForgeSponsor',[a.address,ethers.parseEther('.02'),ethers.parseEther('.006'),86400,state.InvoiceEscrow,500000,20000000000n,2],b);
const ops=sponsor.connect(a);
if(!state.configured){
 await receipt(await ops.setVaultPriceCap(20000000000n));
 for(const signature of ['createInvoice(address,uint256[],uint256,bytes32)','fundEscrow(uint256)','markDelivered(uint256,uint256)','approveMilestone(uint256,uint256)','releaseMilestone(uint256,uint256)','cancelInvoice(uint256)']){
 await receipt(await ops.setAllowed(state.InvoiceEscrow,ethers.id(signature).slice(0,10),true));}
 await receipt(await ops.configureUser(a.address,100,ethers.parseEther('.01')));
 await receipt(await ops.configureUser(b.address,100,ethers.parseEther('.01')));
 const reg=new ethers.Contract('0x6971878d08a820dcd2ac83a879752788ade4f6c5',['function lockFor(address) payable'],a);
 await receipt(await reg.lockFor(state.InvoiceForgeSponsor,{value:ethers.parseEther('.003')}));
 state.configured=true;save();
}
console.log(JSON.stringify(state));provider.destroy();
