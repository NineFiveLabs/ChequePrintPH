import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {releaseApi} from './sync.mjs';

const actions = [`<!-- actions:start -->
[<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/en-support-dark.svg"><img src="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/en-support.svg" alt="Contact us"></picture>](https://ninefivelabs.github.io/ChequePrintPH/#support)<br><sup>ⓘ　Standard is free. Considering Pro? We recommend messaging us before you apply.</sup>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-section-dark.svg"><img src="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-section.svg" alt="" width="100%"></picture></p>
<!-- actions:end -->`, `<!-- actions:start -->
<a href="https://ninefivelabs.github.io/ChequePrintPH/zh/#support"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-support-dark.svg"><img src="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-support.svg" alt="联系客服"></picture></a><br><sup>ⓘ　标准版可免费下载。打算升级到 Pro？建议申请前先私信我们。</sup>
<!-- actions:end -->`];
const previous = [
  "<a href=\"https://ninefivelabs.github.io/ChequePrintPH/#support\"><picture><source media=\"(max-width: 960px) and (prefers-color-scheme: dark)\" srcset=\"https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/support/compact/standard-mobile-dark.svg\"><source media=\"(max-width: 960px)\" srcset=\"https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/support/compact/standard-mobile.svg\"><source media=\"(prefers-color-scheme: dark)\" srcset=\"https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/support/compact/standard-dark.svg\"><img src=\"https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/support/compact/standard.svg\" alt=\"Contact us / 联系客服 — Standard is free. Considering Pro? We recommend messaging us before you apply. 标准版可免费下载。打算升级到 Pro？建议申请前先私信我们。\"></picture></a>",
  "<a href=\"https://ninefivelabs.github.io/ChequePrintPH/#support\"><img src=\"https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/contact95.svg\" alt=\"Contact us / 联系客服\" width=\"212\" height=\"40\"></a><br><sup>ⓘ　Standard is free. Considering Pro? We recommend messaging us before you apply.<br>　　标准版可免费下载。打算升级到 Pro？建议申请前先私信我们。</sup>"
];
const normalize = s => (s || '').replaceAll('\r\n','\n').trim();

export function sections(body, edition) {
  let s = normalize(body);
  const pro = edition === 'pro';
  assert(pro || edition === 'standard');
  if (pro) {
    assert(/\nPro SHA-256: [a-f0-9]{64}$/i.test(s), 'Missing Pro checksum');
    s = s.replace(/\nPro SHA-256: [a-f0-9]{64}$/i,'').trim();
  } else {
    for (const old of previous) if (s.endsWith(old)) s=s.slice(0,-old.length).trim();
  }
  const split = s.match(/^### English\n([\s\S]+?)\n+### (?:简体中文|中文)\n([\s\S]+)$/);
  assert(split, 'Expected English then Simplified Chinese');
  const pair = split.slice(1).map((part,i) => {
    const start = part.indexOf('<!-- actions:start -->');
    if (start >= 0) {
      const footer = part.slice(start).trim();
      if (!pro) assert.equal(footer,actions[i],'Unexpected Standard actions');
      else {
        assert(footer.endsWith('<!-- actions:end -->'));
        for (const key of ['<!-- actions:start -->','<!-- actions:end -->','#support','</a><br><sup>',
          i?'zh-support.svg':'en-support.svg',i?'/zh/#support':'/ChequePrintPH/#support',
          'Apply%20with%20GitHub','Check%20status','/pro/releases/latest'])
          assert.equal(footer.split(key).length,2,'Invalid Pro action: '+key);
      }
      part = part.slice(0,start);
    } else assert(!pro,'Missing localized Pro actions');
    const notes = part.trim();
    assert(notes.split('\n').every(line=>/^- \S/.test(line)), 'Use bullet points for both languages');
    assert(!/<!--|<\/?(?:a|img|picture|sup)\b|#support|\]\s*\(/i.test(notes),'Unexpected link or markup in notes');
    assert(i ? /\p{Script=Han}/u.test(notes) : /[A-Za-z]/.test(notes) && !/\p{Script=Han}/u.test(notes),
      'Check translated release notes');
    return notes;
  });
  return pair;
}

export function standard(body) {
  const [en,zh]=sections(body,'standard');
  const result='### English\n'+en+'\n\n'+actions[0]+'\n\n### 简体中文\n'+zh+'\n\n'+actions[1];
  assert.deepEqual(sections(result,'standard'),[en,zh]);
  assert(result.split('<a href=')[0].includes('### 简体中文\n'+zh),'Archive would lose Chinese notes');
  return result;
}

// Only change the description of the exact verified release. Refresh the
// timestamp in the retention plan without accepting changes to any assets.
export function formatRelease(keep,api=releaseApi,draft=false) {
  assert(/^standard-v\d+\.\d+\.\d+$/.test(keep.tag_name));
  assert(Number.isSafeInteger(keep.id) && keep.id>0 && keep.draft===draft && keep.prerelease===false);
  const body=standard(keep.body);
  const id=String(keep.id);
  const identity=r=>[r.id,r.tag_name,r.name,r.target_commitish,r.draft,r.prerelease,
    r.assets.map(a=>[a.id,a.name,a.size,a.digest])];
  const live=api(id);
  assert.deepEqual(identity(live),identity(keep));
  assert.equal(live.updated_at,keep.updated_at,'Release changed');
  assert.equal(live.body,keep.body);
  if (body===normalize(live.body)) return;
  api(id,{body});
  const saved=api(id);
  assert.deepEqual(identity(saved),identity(keep));
  assert.equal(normalize(saved.body),body);
  keep.body=saved.body;
  keep.updated_at=saved.updated_at;
}

export function historyWithReleases(history,plans) {
  const entries=[];
  for(const {edition,keep} of plans){
    assert.equal(keep.tag_name,edition+'-v'+keep.v);
    assert(/^\d+\.\d+\.\d+$/.test(keep.v));
    const [en,zh]=sections(keep.body,edition);
    const marker='<!-- release '+keep.tag_name+' -->';
    const title='## '+(edition==='pro'?'Pro':'Standard')+' V'+keep.v;
    const block=marker+'\n'+title+'\n\n### English\n\n'+en+'\n\n---\n\n### 简体中文\n\n'+zh;
    if(history.includes(marker)){
      assert.equal(history.split(marker).length,2,'Duplicate release history');
      const pos=history.indexOf(marker);
      const rest=history.slice(pos);
      const stop=rest.search(/\n\n(?=<!-- release |## V\d)/);
      const current=stop<0?rest.trimEnd():rest.slice(0,stop);
      const prefix=marker+'\n'+title+'\n\n### English\n\n';
      assert(current.startsWith(prefix),'Unexpected history heading');
      const [oldEn,oldZh,...extra]=current.slice(prefix.length).split('\n\n---\n\n### 简体中文\n\n');
      assert(oldZh && !extra.length,'Check history language separator');
      const replaceNotes=(section,notes)=>{
        const previous=section.match(/^- .+(?:\n- .+)*/);
        assert(previous,'Expected history bullets');
        return notes+section.slice(previous[0].length);
      };
      const updated=prefix+replaceNotes(oldEn,en)+'\n\n---\n\n### 简体中文\n\n'+replaceNotes(oldZh,zh);
      history=history.slice(0,pos)+updated+rest.slice(current.length);
    }else entries.push(block);
  }
  const cut=history.indexOf('<!-- release ');
  assert(cut>0,'Missing history marker');
  return entries.length?history.slice(0,cut)+entries.join('\n\n')+'\n\n'+history.slice(cut):history;
}

export function draftForTag(tag,list){
  assert(/^standard-v\d+\.\d+\.\d+$/.test(tag),'Use the exact Standard draft tag');
  const matches=list.filter(r=>r.tag_name===tag);
  assert.equal(matches.length,1,'Expected one matching Standard draft');
  assert(matches[0].draft===true && matches[0].prerelease===false,'Expected a draft, not a published release');
  return matches[0];
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode,value]=process.argv.slice(2);
  if(mode==='--file') process.stdout.write(standard(readFileSync(value,'utf8'))+'\n');
  else {
    assert(mode==='--draft');
    const rows=JSON.parse(execFileSync('gh',['api','--paginate','--slurp',
      'repos/NineFiveLabs/ChequePrintPH/releases?per_page=100'],{encoding:'utf8',maxBuffer:32*1024*1024}));
    const draft=draftForTag(value,rows.flat());
    formatRelease(draft,releaseApi,true);
    console.log('Verified Standard draft layout. Draft remains unpublished.');
  }
}
