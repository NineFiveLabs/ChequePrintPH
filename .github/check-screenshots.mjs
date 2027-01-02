import {checkReleaseDocument} from './release-preservation.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

for (const [cwd, file] of [['.', 'README.md'], ['.', 'README.zh-CN.md'], ['site', 'index.html'], ['site', 'zh/index.html']]) {
  const original = execFileSync('git', ['show', 'HEAD:' + file], {cwd, encoding: 'utf8'});
  const output = readFileSync(cwd + '/' + file, 'utf8');
  const links = text => text.match(/[^\s"'()<>]*\.png(?:\?[^\s"'()<>]*)?/gi) || [];
  assert.deepEqual(links(output), links(original), 'Release sync changed screenshot links in ' + file);
}
console.log('Screenshot links and cache keys preserved.');

// Release sync may refresh version data, but must preserve the bilingual README layout.
const layout = text => text
  .replace(/\b[a-f0-9]{64}\b/gi, '{sha256}')
  .replace(/\b\d+(?:\.\d+)? KiB/g, '{size}')
  .replace(/([vV])\d+\.\d+\.\d+/g, '$1{version}');
assert.equal(layout(readFileSync('README.md','utf8')),
  layout(execFileSync('git',['show','HEAD:README.md'],{encoding:'utf8'})),
  'Release sync changed the README layout');
console.log('Bilingual README layout preserved.');
const readme=readFileSync('README.md','utf8');
for(const edition of ['standard','pro']){
  const version=readme.split('releases/tag/'+edition+'-v')[1]?.match(/^\d+\.\d+\.\d+/)?.[0];
  const link=edition==='pro'?'https://raw.githubusercontent.com/NinefiveLabs/ChequePrintPH/main/docs/checksums/Pro-V'+version+'.txt':
    'https://github.com/NinefiveLabs/ChequePrintPH/releases/download/standard-v'+version+'/SHA256.V'+version+'.txt';
  assert(version && readme.includes(link), 'Check '+edition+' checksum link');
}

if (process.env.GITHUB_ACTIONS === 'true') {
  const {data} = JSON.parse(readFileSync(process.env.RUNNER_TEMP + '/releases.json.plan', 'utf8'));
  for (const [cwd, file] of [['.', 'README.md'], ['.', 'README.zh-CN.md'], ['site', 'index.html'], ['site', 'zh/index.html']]) {
    const path = cwd === '.' ? file : cwd + '/' + file;
    const head = execFileSync('git', ['show', 'HEAD:' + file], {cwd, encoding: 'utf8'});
    checkReleaseDocument(path, head, readFileSync(path, 'utf8'), data);
  }
  // Include staged changes. Only the two homepages may change on gh-pages.
  execFileSync('git', ['diff', '--quiet', 'HEAD', '--', '.', ':(exclude)index.html',
    ':(exclude)zh/index.html'], {cwd: 'site'});
  execFileSync('git', ['diff', '--quiet', 'HEAD', '--', 'docs/PRIVACY.md', 'assets',
    '.github/ISSUE_TEMPLATE', 'screenshots']);
  for (const path of ['docs/PRIVACY.md', 'site/support95.js', 'site/language95.js',
    'site/style.css', 'site/checksums.js']) assert(readFileSync(path).length, 'Empty ' + path);
  console.log('Release fields, support, privacy and bilingual site preserved.');
}
