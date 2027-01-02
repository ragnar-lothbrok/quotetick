import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalizeQuote, findIssues, computeTotals, buildAcceptance, defaultSelection, quoteChecksum, CURRENCIES, LIMITS } from '../src/core.js';
import { BACKUP, sealBackup } from '../src/backup.js';

const read = (name) => readFileSync(new URL('../docs/' + name, import.meta.url), 'utf8');
const pages = readdirSync(new URL('../docs/', import.meta.url)).filter((f) => f.endsWith('.html'));
const format = read('format.html');

test('the example quote is complete, valid and in the current format', () => {
  const example = JSON.parse(read('example-quote.json'));
  assert.deepEqual(normalizeQuote(example), example);
  assert.deepEqual(findIssues(example).errors, []);
  assert.ok(computeTotals(example).total > 0);
});

test('the format page describes every field of a quote', () => {
  const keys = new Set();
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { keys.add(k); walk(x); }
  };
  walk(JSON.parse(read('example-quote.json')));
  assert.ok(keys.size > 30);
  for (const k of keys) assert.ok(format.includes(`<td><code>${k}</code></td>`), `format.html has no row for "${k}"`);
  for (const c of Object.keys(CURRENCIES)) assert.ok(format.includes(c), c);
  for (const n of [LIMITS.rows, LIMITS.sent]) assert.ok(format.includes(String(n)), String(n));
  assert.ok(format.includes(`list, up to ${LIMITS.groups}`));
  // A group has the same field names as other things on the page, so look for its own description.
  assert.ok(format.includes('each with an <code>id</code> and a <code>title</code>'));
});

test('the format page describes the backup file as it is written', async () => {
  const head = JSON.parse(await sealBackup({ drafts: {}, sent: [] }, 'long enough'));
  const section = format.slice(format.indexOf('<h2>The backup file</h2>'));
  assert.ok(section.length > 500);
  for (const [key, value] of Object.entries(head)) {
    assert.ok(section.includes(`<code>${key}</code>`), key);
    if (!['salt', 'iv', 'data'].includes(key)) assert.ok(section.includes(`<code>${value}</code>`), `${key}: ${value}`);
  }
  assert.ok(section.includes(`Up to ${BACKUP.maxDrafts} drafts`));
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes(`at least ${BACKUP.minPassword} characters`) && readme.includes('600,000 rounds'));
  assert.ok(readme.includes('## Decisions made for the owner to confirm'));
});

test('the check code on the format page is the shape the code produces', () => {
  const q = normalizeQuote(JSON.parse(read('example-quote.json')));
  // The example lets the client change a quantity, so it gets the longer code. The page shows that very code.
  const line = buildAcceptance(q, { packages: ['p2'], addons: ['a1', 'a3'], qty: { a3: 9000 } }).split('\n').pop();
  const shape = /^Check code: QT2\/[0-9a-f]{4}(-[0-9a-f]{4}){3}\/[a-z0-9+]+\/[a-z0-9+]+\/[a-z0-9+.]+\/\d+$/;
  assert.match(line, shape);
  assert.ok(line.includes(quoteChecksum(q)));
  const shown = [...format.matchAll(/<pre><code>(Check code: .*?)<\/code><\/pre>/g)].map((m) => m[1]);
  assert.equal(shown[0], line);
  // The shorter code is what a quote without those options still produces.
  const plain = normalizeQuote({ ...q, items: q.items.map((it) => ({ ...it, qtyAdjust: false })) });
  const short = /^Check code: QT1\/[0-9a-f]{4}(-[0-9a-f]{4}){3}\/[a-z0-9]+\/[a-z0-9+]+\/\d+$/;
  assert.match(buildAcceptance(plain, defaultSelection(plain)).split('\n').pop(), short);
  assert.match(shown[1], short);
  assert.ok(format.includes('quotetick.v1') && format.includes('id <code>quote-data</code>'));
});

test('the documentation pages load nothing from outside and carry no private details', () => {
  assert.ok(pages.includes('index.html') && pages.includes('format.html'));
  for (const name of pages) {
    // The page's own address in the head is for search engines. A browser does not load it.
    const page = read(name).replace(/<link rel="canonical" href="https:\/\/ragnar-lothbrok\.github\.io\/quotetick\/docs\/[a-z.]*">/, '');
    assert.doesNotMatch(page, /<script|<iframe|<style|\sstyle=|@import|url\(/i, name);
    for (const [, target] of page.matchAll(/\s(?:src|href)="([^"]*)"/g)) {
      // Links to the source are fine; anything the page loads must be a local file.
      const local = !/^[a-z]+:|^\/\//i.test(target);
      assert.ok(local || target.startsWith('https://github.com/ragnar-lothbrok/quotetick'), `${name}: ${target}`);
      if (local && !target.startsWith('../') ) assert.ok(readFileSync(new URL('../docs/' + target, import.meta.url)).length > 0, target);
    }
    assert.doesNotMatch(page, /[\w.+-]+@[\w-]+\.\w/, name + ' has an email address');
    assert.doesNotMatch(page, /\/Users\/|\/home\//, name + ' has a local path');
  }
  for (const css of ['site.css', 'theme.css']) assert.doesNotMatch(read(css), /@import|url\(/, css);
  assert.doesNotMatch(read('example-quote.json'), /@/);
});
