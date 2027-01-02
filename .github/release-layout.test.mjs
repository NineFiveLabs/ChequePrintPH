import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftForTag,standard,sections,formatRelease,historyWithReleases} from './release-layout.mjs';

const raw='### English\n- Fixed spacing.\n- Adjusted margins.\n\n### 简体中文\n- 修正间距。\n- 调整边距。';
const formatted=standard(raw);
assert.equal(standard(formatted),formatted);
assert.equal(standard(raw.replaceAll('\n','\r\n')),formatted);
assert.equal(standard(raw.replace('简体中文','中文')),formatted);
assert.equal(formatted.split('#support').length,3);
assert.equal(formatted.split('<br><sup>').length,3);
assert(formatted.split('<a href=')[0].includes('调整边距'));
for(const bad of [raw.split('### 简体中文')[0],raw+raw,raw.replace('Fixed spacing.','出错。'),
  raw.replace('修正间距。\n- 调整边距。','Missing translation'),raw+'\n\nUnrelated text',
  formatted.replace('en-support.svg','wrong.svg'),formatted.replace('</a><br>','<br>')])
  assert.throws(()=>standard(bad));

const fixture={id:42,tag_name:'standard-v98.7.6',v:'98.7.6',draft:false,prerelease:false,
  body:raw,updated_at:'before',assets:[{id:12,name:'a.exe',size:4,digest:'example'}]};
const pending={...fixture,draft:true};
assert.equal(draftForTag(pending.tag_name,[pending]).id,42);
for(const list of [[],[fixture],[pending,pending],[{...pending,prerelease:true}]])
  assert.throws(()=>draftForTag(pending.tag_name,list));
assert.throws(()=>draftForTag('pro-v1.2.3',[pending]));
for(const draft of [true,false]){
  let live={...fixture,draft},writes=0;
  const api=(id,data)=>{
    assert.equal(id,'42');
    if(data){
      assert.deepEqual(data,{body:formatted});
      live={...live,...data,updated_at:'after'};
      writes++;
    }
    return structuredClone(live);
  };
  const keep=structuredClone(live);
  formatRelease(keep,api,draft);
  formatRelease(keep,api,draft);
  assert.deepEqual(keep,live);
  assert.equal(writes,1);
  assert.equal(keep.draft,draft);
  for(const patch of [{draft:!draft},{assets:[]},{tag_name:'pro-v98.7.6'},{updated_at:'unexpected'},{prerelease:true}])
    assert.throws(()=>formatRelease({...keep,...patch},api,draft));
  assert.equal(writes,1);
}
const log=readFileSync('docs/CHANGELOG.md','utf8');
const plans=[{edition:'standard',keep:fixture}];
const updated=historyWithReleases(log,plans);
assert.equal(historyWithReleases(updated,plans),updated);
assert(updated.includes('### English\n\n- Fixed spacing.\n- Adjusted margins.\n\n---\n\n### 简体中文\n\n- 修正间距。'));
const corrected=historyWithReleases(updated,[{edition:'standard',keep:{...fixture,body:raw.replace('Fixed','Improved')}}]);
assert(corrected.includes('Improved spacing.') && !corrected.includes('Fixed spacing.'));
assert.equal(corrected.split('<!-- release standard-v98.7.6 -->').length,2);
assert(!corrected.slice(0,corrected.indexOf('## Standard V98.7.6')).includes('#support'));
console.log('PASS bilingual layout, draft, conflicts, links, archive compatibility and history');
