import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

for (const [cwd, file] of [['.', 'README.md'], ['site', 'index.html'], ['site', 'zh/index.html']]) {
  const original = execFileSync('git', ['show', 'HEAD:' + file], {cwd, encoding: 'utf8'});
  const output = readFileSync(cwd + '/' + file, 'utf8');
  const links = text => text.match(/[^\s"'()<>]*\.png(?:\?[^\s"'()<>]*)?/gi) || [];
  assert.deepEqual(links(output), links(original), 'Release sync changed screenshot links in ' + file);
}
console.log('Screenshot links and cache keys preserved.');
