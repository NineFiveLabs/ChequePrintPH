import assert from 'node:assert/strict';

// Independent allowlist for the published layout. Compare against this run's
// checked-out HEAD, never a saved template that could erase newer site edits.
export function checkReleaseDocument(path,before,after,data) {
  if(path!=='README.md')return checkSection(path,before,after,data,path==='site/zh/index.html');
  const marker='<a name="zh-cn"></a>';
  const prev=before.split(marker), next=after.split(marker);
  assert.equal(prev.length,2);
  assert.equal(next.length,2);
  for(const i of [0,1])checkSection(path,prev[i],next[i],data,i===1);
}
function checkSection(path, before, after, {std, pro, size, hash, proHash}, zh) {
  const md = path === 'README.md';
  const requireField = (ok, message) => assert(ok, path + ': ' + message);
  for (const v of [std, pro]) requireField(/^\d+\.\d+\.\d+$/.test(v), 'Invalid version');
  for (const h of [hash, proHash]) requireField(/^[a-f0-9]{64}$/i.test(h), 'Invalid digest');
  requireField(/^\d+(?:\.\d+)? KiB$/.test(size), 'Invalid installer size');

  const digests = [hash, proHash];
  let sizes = 0, hashes = 0;
  const expected = before
    .replace(/(standard-v|ChequePrintPH-Setup-V|SHA256\.V|Standard V|标准版 V|"softwareVersion":"|Standard <em>V|Standard \| V|标准版 \| V)\d+\.\d+\.\d+/g,
      (_, label) => label + std)
    .replace(/(pro-v|Pro-V|Pro V|ChequePrintPH-Pro-Setup-V|Pro <em>V|Pro \| V|专业版 \| V|专业版 V)\d+\.\d+\.\d+/g,
      (_, label) => label + pro)
    .replace(/(V\d+\.\d+\.\d+|Free to use(?:<\/b>)?|免费使用(?:<\/b>)?)(\s+·\s+)\d+(?:\.\d+)? KiB/g,
      (_, label, separator) => { sizes++; return label + separator + size; })
    .replace(/(^|<code>)[a-f0-9]{64}(?=$|<\/code>)/gim,
      (_, start) => start + digests[hashes++]);
  requireField(hashes === 2 && sizes === (md ? 1 : 2), 'Review checksum or size layout');
  requireField(after === expected, 'Unexpected changes outside planned release fields or stale metadata');

  const support = 'href="https://ninefivelabs.github.io/ChequePrintPH/' + (zh ? 'zh/' : '') + '#support"';
  requireField(after.split(support).length - 1 === (md ? 2 : 1), 'Check support links');
  const access = 'https://chequeprintph-access.msft-xyz.workers.dev/';
  const required = ['docs/PRIVACY.md', access + '#:~:text=Apply%20with%20GitHub',
    access + '#:~:text=Check%20status', access + 'pro/releases/latest',
    'standard-v' + std + '/ChequePrintPH-Setup-V' + std + '.exe'];
  if (!md) required.push('id="siteLang"', 'language95.js', 'support95.js', 'checksums.js', 'style.css');
  for (const item of required) requireField(after.includes(item), 'Missing ' + item);
}
