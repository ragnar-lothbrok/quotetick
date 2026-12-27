import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalizeQuote, findIssues, computeTotals, buildAcceptance, defaultSelection, quoteChecksum, CURRENCIES, LIMITS } from '../src/core.js';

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
});

test('the check code on the format page is the shape the code produces', () => {
  const q = normalizeQuote(JSON.parse(read('example-quote.json')));
  const line = buildAcceptance(q, defaultSelection(q)).split('\n').pop();
  const shape = /^Check code: QT1\/[0-9a-f]{4}(-[0-9a-f]{4}){3}\/[a-z0-9]+\/[a-z0-9+]+\/\d+$/;
  assert.match(line, shape);
  assert.ok(line.includes(quoteChecksum(q)));
  assert.match(/<pre><code>(Check code: .*?)<\/code><\/pre>/.exec(format)[1], shape);
  assert.ok(format.includes('quotetick.v1') && format.includes('id <code>quote-data</code>'));
});

test('the documentation pages load nothing from outside and carry no private details', () => {
  assert.ok(pages.includes('index.html') && pages.includes('format.html'));
  for (const name of pages) {
    const page = read(name);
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
  assert.doesNotMatch(read('site.css'), /@import|url\(/);
  assert.doesNotMatch(read('example-quote.json'), /@/);
});
