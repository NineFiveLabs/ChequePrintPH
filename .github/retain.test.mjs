import assert from 'node:assert/strict';
import {select,retire} from './retain.mjs';
import {canonicalOwner,checkStandard,checkPro} from './sync.mjs';
const repo='NinefiveLabs/ChequePrintPH';
const path='ChequePrintPH/releases/download/standard-v1.2.3/';
const names=['ChequePrintPH-Setup-V1.2.3.exe','SHA256.V1.2.3.txt'];
function verifyUrls(root){
  const assets=names.map(name=>({name,state:'uploaded',size:1,browser_download_url:root+name}));
  checkStandard({assets,v:'1.2.3',tag_name:'standard-v1.2.3'},()=>{throw Error('validated both URLs')});
}
for(const owner of ['NinefiveLabs','NineFiveLabs','ninefivelabs']){
  assert.equal(canonicalOwner(owner+'/ChequePrintPH'),repo);
  assert.throws(()=>verifyUrls('https://github.com/'+owner+'/'+path),/validated both URLs/);
}
for(const bad of [undefined,'NineFiveLabsPro/ChequePrintPH','NineFiveLabs/Other','NineFiveLabs/chequeprintph']){
  assert.notEqual(canonicalOwner(bad),repo);
}
for(const root of ['https://github.com.evil.invalid/NineFiveLabs/'+path,'https://github.com/NineFiveLabsPro/'+path,
  'https://github.com/NineFiveLabs/'+path.toLowerCase(),'https://github.com/NineFiveLabs/'+path.replace('v1','v2')]){
  assert.throws(()=>verifyUrls(root),/Missing or invalid/);
}
const mk=(id,tag_name,extra={})=>({id,tag_name,assets:[],sha:'tag'+id,draft:false,prerelease:false,...extra});
const old=[mk(1,'standard-v1.7.9'),mk(2,'pro-v2.7.9')];
const s=mk(3,'standard-v1.7.10'),p=mk(4,'pro-v2.7.10');
const ignored=[mk(5,'standard-v1.7.8',{draft:true}),mk(6,'pro-v2.7.8',{prerelease:true}),mk(7,'other-v1.0.0'),mk(8,'pro-v2.7.1-beta'),mk(9,'pro-v3.0.0',{draft:true})];
const previous={standard:'1.7.9',pro:'2.7.9'};
const check=(ed,r)=>ed==='pro'?{pro:r.v,proHash:'b'}:{std:r.v,hash:'a'};
for(const [name,add,fail,expected] of [
  ['no update',[],0,[]],['standard only',[s],0,[1]],['pro only',[p],0,[2]],
  ['both',[s,p],0,[1,2]],['standard blocked',[s,p],3,[2]],['pro blocked',[s,p],4,[1]]
]){
  const list=[...old,...ignored,...add],removed=[];
  const state=select(list,previous,(ed,r)=>{if(r.id===fail)throw Error('simulated missing verification');return check(ed,r)});
  for(const plan of state.plans)retire(plan,{verify:()=>{},list:()=>list,ref:t=>list.find(r=>r.tag_name===t).sha,remove:x=>removed.push(x)});
  assert.deepEqual(removed,expected.flatMap(id=>['releases/'+id,'git/refs/tags/'+old[id-1].tag_name]));
  console.log('PASS mock '+name);
}
const list=[...old,s,p];
const [plan]=select(list,previous,check).plans;
for(const override of [{verify(){throw Error('offline')}},{list:()=>[...list,mk(10,'standard-v1.8.0')]},{ref:()=> 'moved'},{list:()=>list.filter(r=>r.id!==1)}]){
  const deleted=[];
  assert.throws(()=>retire(plan,{verify:()=>{},list:()=>list,ref:t=>list.find(r=>r.tag_name===t).sha,remove:x=>deleted.push(x),...override}));
  assert.equal(deleted.length,0);
}
assert.throws(()=>checkStandard({...s,v:'1.7.10'}));
assert.throws(()=>checkPro({...p,v:'2.7.10',body:'notes',assets:[{}]}));
console.log('PASS verification, missing assets and changed releases/tags block removal');
