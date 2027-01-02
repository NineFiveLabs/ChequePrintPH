import assert from 'node:assert/strict';
import {ensureStandardLatest} from './sync.mjs';
const list=[
  {id:1,tag_name:'standard-v1.9.9'},
  {id:2,tag_name:'standard-v1.10.0'},
  {id:3,tag_name:'pro-v3.0.0'},
  {id:4,tag_name:'standard-v2.0.0',prerelease:true},
  {id:5,tag_name:'standard-v3.0.0',draft:true}
];
for(const initial of [1,2,3]){
  let id=initial,writes=0;
  function api(path,body){
    if(body){
      assert.deepEqual(body,{make_latest:'true'});
      assert.equal(path,'2');
      id=Number(path);
      writes++;
    }else assert.equal(path,'latest');
    return {id};
  }
  assert.equal(ensureStandardLatest(list,'1.10.0',api),'standard-v1.10.0');
  assert.equal(id,2);
  assert.equal(writes,initial===2?0:1);
}
console.log('Latest selection and Pro regression tests passed');

import {readFileSync} from 'node:fs';
import {checkReleaseDocument} from './release-preservation.mjs';
import {proDigest,render} from './sync.mjs';
const hash='a'.repeat(64),proHash='b'.repeat(64);
assert.equal(proDigest({body:'SHA-256: '+proHash.toUpperCase()}),proHash);
assert.throws(()=>proDigest({body:''}));
assert.throws(()=>proDigest({body:'SHA-256: '+hash},proHash));
for(const path of ['README.md','site/index.html','site/zh/index.html']){
  const sample=render(readFileSync(path,'utf8'),{std:'1.10.9',pro:'2.11.8',hash,proHash,size:'123 KiB'});
  assert(sample.includes('https://chequeprintph-access.msft-xyz.workers.dev/pro/releases/latest'));
  assert.deepEqual(sample.match(/\b[a-f0-9]{64}\b/gi),path==='README.md'?[hash,proHash,hash,proHash]:[hash,proHash]);
  assert(sample.includes('ChequePrintPH-Pro-Setup-V2.11.8.exe'));
  const link='https://raw.githubusercontent.com/NinefiveLabs/ChequePrintPH/main/docs/checksums/Pro-V2.11.8.txt';
  if(path.startsWith('README')){
    assert.equal(sample.split(']('+link+')').length,3);
    const marker='<a name="zh-cn"></a>';
    const missing=sample.split(marker)[0];
    assert.throws(()=>render(missing,{std:'1.10.9',pro:'2.11.8',hash,proHash,size:'123 KiB'}));
    assert.throws(()=>render(sample.replace('name="zh-checksum"','name="missing"'),{std:'1.10.9',pro:'2.11.8',hash,proHash,size:'123 KiB'}));
    assert.throws(()=>render(sample+'\n'+'https://github.com/NinefiveLabsPro/ChequePrintPH-Pro/releases/download/pro-v2.11.8/ChequePrintPH-Pro-Setup-V2.11.8.exe',{std:'1.10.9',pro:'2.11.8',hash,proHash,size:'123 KiB'}),/Unexpected direct Pro asset link/);
  }
  assert(!sample.replace(']('+link+')','').includes('/download/pro-'));
  const original=readFileSync(path,'utf8');
  checkReleaseDocument(path,original,sample,{std:'1.10.9',pro:'2.11.8',hash,proHash,size:'123 KiB'});
  const normalize=t=>t.replace(/\b[a-f0-9]{64}\b/gi,'#').replace(/[0-9.]+ KiB/g,'SIZE').replace(/\d+\.\d+\.\d+/g,'VERSION');
  assert.equal(normalize(sample),normalize(original));
  for(const m of original.matchAll(/releases\/tag\/(?:standard|pro)-v(\d+\.\d+\.\d+)/g)){
    if(!['1.10.9','2.11.8'].includes(m[1]))assert(!sample.includes(m[1]),'Stale version in '+path);
  }
}
