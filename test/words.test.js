import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, LANGUAGES } from '../src/words.js';
import { normalizeQuote, quoteChecksum, buildAcceptance, verifyAcceptance, defaultSelection } from '../src/core.js';
import { renderQuote } from '../src/render.js';
import { sampleQuote } from '../src/sample.js';

const sample = (over) => normalizeQuote({ ...sampleQuote(), ...over });
const text = (html) => String(html).replace(/<[^>]*>/g, '\n');

test('each language has every wording, of the same kind', () => {
  assert.deepEqual(Object.keys(WORDS), Object.keys(LANGUAGES));
  for (const [code, words] of Object.entries(WORDS)) {
    assert.deepEqual(Object.keys(words).sort(), Object.keys(WORDS.en).sort(), code);
    assert.equal(words.months.length, 12);
    for (const [key, v] of Object.entries(words)) {
      assert.equal(typeof v, typeof WORDS.en[key], `${code}.${key}`);
      assert.equal(typeof v === 'function' ? v.length : 0, typeof v === 'function' ? WORDS.en[key].length : 0, `${code}.${key}`);
      // Every value handed in must come out again, or the client would miss a price or a date.
      if (typeof v === 'function' && !['replyHelp', 'badQuantity'].includes(key)) for (const a of ['<1>', '<2>'].slice(0, v.length)) assert.ok(v('<1>', '<2>').includes(a), `${code}.${key}`);
    }
    for (const whole of [true, false]) assert.match(words.badQuantity(whole, '<1>', '<2>'), /<1>[\s\S]*<2>/);
  }
});

test('a Hindi quote has Hindi headings and no leftover English ones', () => {
  const q = sample({ language: 'hi' });
  const page = text(renderQuote(q));
  for (const w of ['शामिल', 'कुल', 'भुगतान', 'शर्तें', 'स्वीकार']) assert.ok(page.includes(w), w);
  const typed = JSON.stringify(q);
  const lines = new Set(page.split('\n').map((l) => l.trim()));
  for (const [key, v] of Object.entries(WORDS.en)) if (typeof v === 'string' && !typed.includes(v)) assert.ok(!lines.has(v), `${key} is still in English`);
  assert.match(String(renderQuote(q)), /<article class="ql" lang="hi">/);
});

test('the reply to a Hindi quote stays in English and can be checked', () => {
  const q = sample({ language: 'hi' });
  const reply = buildAcceptance(q, { ...defaultSelection(q) });
  assert.doesNotMatch(reply, /[\u0900-\u097F]/);
  assert.equal(verifyAcceptance(q, reply).ok, true);
});

test('English is the default and leaves the checksum alone', () => {
  const { language, ...without } = sample({});
  assert.equal(language, 'en');
  assert.equal(quoteChecksum(sample({})), quoteChecksum(normalizeQuote(without)));
  assert.notEqual(quoteChecksum(sample({})), quoteChecksum(sample({ language: 'hi' })));
  for (const bad of ['fr', '__proto__', 3, null]) assert.equal(sample({ language: bad }).language, 'en');
});
