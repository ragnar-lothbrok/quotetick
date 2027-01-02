import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeQuote, computeTotals, findIssues, quoteChecksum, buildAcceptance, verifyAcceptance, defaultSelection, isTaxed } from '../src/core.js';
import { renderQuote } from '../src/render.js';

const quote = (tax = {}, item = {}, over = {}) => normalizeQuote({
  from: { name: 'A', state: '27', gstin: '27AAAAA0000A1Z2' }, to: { name: 'B', state: '27' }, roundTotal: false,
  tax: { mode: 'gst', placeOfSupply: '27', ...tax }, items: [{ id: 'f1', name: 'Work', price: 100000, rate: 2800, ...item }], ...over,
});
const pick = (t, ...keys) => keys.map((k) => t[k]);

test('cess is a second tax on the same taxable value', () => {
  assert.deepEqual(pick(computeTotals(quote({}, { cess: 1200 })), 'taxable', 'central', 'local', 'cess', 'tax', 'total'), [100000, 14000, 14000, 12000, 40000, 140000]);
  // Worked back out of a price that includes both: 140000 / 1.40.
  assert.deepEqual(pick(computeTotals(quote({ inclusive: true }, { cess: 1200, price: 140000 })), 'taxable', 'central', 'cess', 'total'), [100000, 14000, 12000, 140000]);
  assert.equal(computeTotals(quote({ mode: 'single' }, { cess: 1200 })).cess, 0, 'cess belongs to GST only');
});

test('items with the same GST rate and different cess are listed apart', () => {
  const q = quote({}, {}, { items: [{ name: 'a', price: 100, rate: 2800 }, { name: 'b', price: 100, rate: 2800, cess: 500 }, { name: 'c', price: 200, rate: 2800, cess: 500 }] });
  assert.deepEqual(computeTotals(q).byRate.map((r) => pick(r, 'rate', 'cessRate', 'taxable', 'cess')), [[2800, 0, 100, 0], [2800, 500, 300, 15]]);
});

test('every line, tax and total still adds up with cess, before and including tax', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 1500; i++) {
    const q = quote({ inclusive: i % 2 === 1, placeOfSupply: i % 3 ? '27' : '29' }, {}, { discount: { type: 'percent', value: rnd(3000) },
      items: Array.from({ length: 1 + rnd(5) }, (_, n) => ({ name: 'x' + n, price: 1 + rnd(999999), qty: 1 + rnd(9000), rate: rnd(2801), cess: rnd(3000) })) });
    const t = computeTotals(q);
    assert.equal(t.taxable + t.central + t.local + t.integrated + t.cess, t.total);
    assert.equal(t.byRate.reduce((s, r) => s + r.tax + r.taxable, 0), t.total);
    if (t.inclusive) assert.equal(t.total, t.subtotal - t.discount, 'the typed price is the price charged');
  }
});

test('under reverse charge the tax is shown but not charged', () => {
  const q = quote({ reverse: true, inclusive: true });
  assert.equal(q.tax.inclusive, false);
  assert.deepEqual(pick(computeTotals(q), 'tax', 'total'), [28000, 100000]);
  const page = String(renderQuote(q));
  assert.match(page, /Tax is payable by you under reverse charge\./);
  assert.match(page, /it comes to ₹280\.00/);
  assert.match(page, /Tax you pay under reverse charge/);
  assert.doesNotMatch(page, /<dt>CGST<\/dt>/, 'no tax line sits in the sum');
  const reply = buildAcceptance(q, defaultSelection(q));
  assert.match(reply, /reverse charge\), not in the total: ₹280\.00\nTotal: ₹1,000\.00/);
  assert.equal(verifyAcceptance(q, reply).ok, true);
  assert.match(findIssues(q).warnings.join(' '), /client has no GSTIN/);
  assert.equal(quote({ mode: 'single', reverse: true }).tax.reverse, false);
});

test('the composition scheme adds no tax and carries the required words', () => {
  const q = quote({ mode: 'composition' }, { cess: 1200 });
  assert.equal(isTaxed(q), false);
  assert.deepEqual(pick(computeTotals(q), 'tax', 'total'), [0, 100000]);
  const page = String(renderQuote(q));
  // The wording comes from rule 5(1)(f) of the CGST Rules.
  assert.match(page, /composition taxable person, not eligible to collect tax on supplies/i);
  assert.match(page, /GSTIN 27AAAAA0000A1Z2/);
  assert.doesNotMatch(page, /CGST|IGST|Cess|before tax/);
  const away = normalizeQuote({ ...q, to: { name: 'B', state: '29' } });
  assert.match(findIssues(away).warnings.join(' '), /may not make supplies to other states/);
  assert.deepEqual(findIssues(q).errors, []);
});

test('switched off, none of this changes a checksum', () => {
  const q = quote();
  const old = { ...q, tax: { ...q.tax }, items: q.items.map(({ cess, ...it }) => it) };
  delete old.tax.reverse;
  assert.equal(quoteChecksum(q), quoteChecksum(normalizeQuote(old)));
  assert.equal(new Set([q, quote({ reverse: true }), quote({}, { cess: 1 }), quote({ mode: 'composition' })].map(quoteChecksum)).size, 4);
});
