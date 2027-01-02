import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeQuote, computeTotals, priceAt, lineNet, buildAcceptance, verifyAcceptance, quoteChecksum, findIssues, saveToBook, LIMITS } from '../src/core.js';
import { renderQuote } from '../src/render.js';

const quote = (over = {}) => normalizeQuote({
  from: { name: 'A', state: '27' }, to: { name: 'B' }, tax: { mode: 'none' }, roundTotal: false,
  items: [{ id: 'f1', name: 'Hours', unit: 'hours', qty: 5000, price: 1000, qtyAdjust: true, qtyMin: 1000, qtyMax: 50000, qtyStep: 1000, breaks: [{ from: 20000, price: 700 }, { from: 10000, price: 800 }], ...over }],
});
const totalAt = (q, qty) => computeTotals(q, { packages: [], addons: [], qty: { f1: qty } }).total;

test('the price follows the quantity, and applies to all of it', () => {
  const q = quote();
  assert.deepEqual([1000, 9000, 10000, 19000, 20000, 50000].map((n) => priceAt(q.items[0], n)), [1000, 1000, 800, 800, 700, 700]);
  assert.deepEqual([9000, 10000, 20000].map((n) => totalAt(q, n)), [9000, 8000, 14000]);
  assert.equal(lineNet(quote({ discount: 1000 }).items[0], 10000), 7200, 'the item discount comes off the lower price');
});

test('breaks are put in order, cleaned and limited', () => {
  const tidy = (breaks) => quote({ breaks }).items[0].breaks;
  assert.deepEqual(tidy([{ from: 3000, price: 5 }, { from: 2000, price: 6, x: 1 }, { from: 3000, price: 9 }, { from: 0, price: 1 }, null, { from: -1 }]), [{ from: 2000, price: 6 }, { from: 3000, price: 5 }]);
  for (const bad of [undefined, 4, 'x', {}]) assert.deepEqual(tidy(bad), []);
  assert.equal(tidy(Array.from({ length: 30 }, (_, i) => ({ from: (i + 1) * 1000, price: 1 }))).length, LIMITS.breaks);
  assert.deepEqual(quote({ qtyAdjust: false }).items[0].breaks, [], 'they need a quantity the client can change');
});

test('an unused option leaves the checksum alone, and a used one changes it', () => {
  const none = quote({ breaks: [] });
  const before = { ...none, items: none.items.map(({ breaks, ...it }) => it) };
  assert.equal(quoteChecksum(none), quoteChecksum(normalizeQuote(before)));
  assert.notEqual(quoteChecksum(none), quoteChecksum(quote()));
});

test('an acceptance at a lower price checks, and one with the old price does not', () => {
  const q = quote();
  const reply = buildAcceptance(q, { packages: [], addons: [], qty: { f1: 10000 } });
  assert.match(reply, /Hours \(10 hours\): ₹80\.00/);
  assert.equal(verifyAcceptance(q, reply).ok, true);
  assert.equal(verifyAcceptance(q, reply.replaceAll('80.00', '100.00').replace(/8000$/, '10000')).ok, false);
});

test('the client sees every price, and the sender is warned about odd ones', () => {
  const page = String(renderQuote(quote()));
  assert.ok(page.includes('₹8.00 each from 10 hours · ₹7.00 each from 20 hours'));
  assert.match(page, /data-price="f1">₹10\.00</);
  const warned = (breaks) => findIssues(quote({ breaks })).warnings.join(' ');
  assert.match(warned([{ from: 60000, price: 1 }]), /never used/);
  assert.match(warned([{ from: 2000, price: 1100 }]), /goes up/);
  assert.doesNotMatch(warned([{ from: 2000, price: 900 }]), /never used|goes up/);
});

test('the price list keeps the breaks', () => {
  const book = { clients: [], items: [] };
  saveToBook(book, 'items', { ...quote().items[0], currency: 'INR' });
  assert.equal(book.items[0].breaks.length, 2);
});
