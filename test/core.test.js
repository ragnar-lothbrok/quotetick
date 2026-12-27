import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mulDiv, allocate, parseScaled, unscale, formatMoney, amountInWords, checkGstin, gstinCheckChar, normalizeQuote,
  computeTotals, defaultSelection, taxScheme, findIssues, sha256, quoteChecksum, buildAcceptance, parseAcceptance, verifyAcceptance,
  checkAcceptance, roomFor, tooManyRows, LIMITS, fitsQty, qtyOf, packageGroupsOf, clientChoices, itemChoices,
} from '../src/core.js';
import { readFileSync } from 'node:fs';
import { sampleQuote } from '../src/sample.js';

const quote = (over = {}) => normalizeQuote({
  from: { name: 'A', state: '27' }, to: { name: 'B', state: '29' }, tax: { mode: 'gst', placeOfSupply: '27' },
  items: [{ id: 'f1', name: 'Work', price: 10000, rate: 1800 }], roundTotal: false, ...over,
});

test('rounds halves up, exactly', () => {
  assert.equal(mulDiv(1, 1, 2), 1);
  assert.equal(mulDiv(149, 1, 100), 1);
  assert.equal(mulDiv(150, 1, 100), 2);
  assert.equal(mulDiv(9007199254740991, 10000, 10000), 9007199254740991);
});

test('allocate always adds up', () => {
  assert.deepEqual(allocate(100, [1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(allocate(5, [0, 0]), [0, 0]);
  assert.deepEqual(allocate(2, [0, 1, 1]), [0, 1, 1]);
});

test('parses typed numbers and refuses ones it would have to guess', () => {
  assert.equal(parseScaled('1,23,456.50', 2), 12345650);
  assert.equal(parseScaled('.5', 2), 50);
  assert.equal(parseScaled('1.500', 2), 150);
  assert.equal(parseScaled('0.07', 2), 7);
  for (const bad of ['1.234', '-5', 'abc', '1e5', '.', '', '1.2.3', '99999999999999999999']) assert.equal(parseScaled(bad, 2), null, bad);
  assert.equal(unscale(1500, 3), '1.5');
  assert.equal(unscale(7, 2), '0.07');
  assert.equal(unscale(500, 0), '500');
});

test('formats lakh and crore, and western grouping', () => {
  assert.equal(formatMoney(12345650, 'INR'), '₹1,23,456.50');
  assert.equal(formatMoney(1234567890, 'INR'), '₹1,23,45,678.90');
  assert.equal(formatMoney(99999, 'INR'), '₹999.99');
  assert.equal(formatMoney(5, 'INR'), '₹0.05');
  assert.equal(formatMoney(-100000, 'INR'), '-₹1,000.00');
  assert.equal(formatMoney(123456789, 'USD'), '$1,234,567.89');
  assert.equal(formatMoney(1234567, 'JPY'), '¥1,234,567');
});

test('writes amounts in words', () => {
  const w = amountInWords;
  assert.equal(w(0, 'INR'), 'Zero Rupees Only');
  assert.equal(w(100, 'INR'), 'One Rupee Only');
  assert.equal(w(1, 'INR'), 'Zero Rupees and One Paisa Only');
  assert.equal(w(12345650, 'INR'), 'One Lakh Twenty-Three Thousand Four Hundred Fifty-Six Rupees and Fifty Paise Only');
  assert.equal(w(1000000000, 'INR'), 'One Crore Rupees Only');
  assert.equal(w(1e14, 'INR'), 'One Lakh Crore Rupees Only');
  assert.equal(w(10000100, 'INR'), 'One Lakh One Rupees Only');
  assert.equal(w(123456789, 'USD'), 'One Million Two Hundred Thirty-Four Thousand Five Hundred Sixty-Seven US Dollars and Eighty-Nine Cents Only');
  assert.equal(w(1100000, 'JPY'), 'One Million One Hundred Thousand Yen Only');
});

test('GSTIN: shape, state code and check character', () => {
  const s = sampleQuote();
  for (const g of [s.from.gstin, s.to.gstin, s.from.gstin.toLowerCase()]) assert.equal(checkGstin(g).ok, true, g);
  const g = s.from.gstin;
  assert.match(checkGstin(g.slice(0, 14)).reason, /15 characters/);
  assert.match(checkGstin(g.slice(0, 14) + (g[14] === 'A' ? 'B' : 'A')).reason, /check character/);
  assert.match(checkGstin('27AAAA10000A1Z2').reason, /pattern/);
  assert.match(checkGstin('99AAAAA0000A1Z2').reason, /state code/);
  assert.equal(checkGstin('').empty, true);
  assert.equal(checkGstin('25AAAAA0000A1Z' + gstinCheckChar('25AAAAA0000A1Z')).state, '26');
  // Every single-character slip is caught, and so is swapping any two different neighbours.
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < 14; i++) for (const c of chars) if (c !== g[i]) assert.notEqual(gstinCheckChar(g.slice(0, i) + c + g.slice(i + 1, 14)), g[14]);
});

test('GST split: same state, other state, union territory, export and SEZ', () => {
  let t = computeTotals(quote());
  assert.deepEqual([t.scheme.type, t.scheme.local, t.central, t.local, t.integrated, t.total], ['intra', 'SGST', 900, 900, 0, 11800]);
  t = computeTotals(quote({ tax: { mode: 'gst', placeOfSupply: '29' } }));
  assert.deepEqual([t.scheme.type, t.central, t.local, t.integrated, t.total], ['inter', 0, 0, 1800, 11800]);
  assert.equal(taxScheme(quote({ tax: { mode: 'gst', placeOfSupply: '96' } })).type, 'inter');
  assert.equal(taxScheme(quote({ tax: { mode: 'gst', placeOfSupply: '27', forceInter: true } })).type, 'inter');
  for (const [code, local] of [['04', 'UTGST'], ['38', 'UTGST'], ['07', 'SGST'], ['34', 'SGST'], ['01', 'SGST']]) {
    assert.equal(taxScheme(quote({ from: { state: code }, tax: { mode: 'gst', placeOfSupply: code } })).local, local, code);
  }
});

test('CGST and SGST are equal even when half the rate gives half a paisa', () => {
  const items = [{ name: 'x', price: 10, rate: 500 }]; // 2.5% of 10 paise is 0.25 paise each
  let t = computeTotals(quote({ items }));
  assert.deepEqual([t.central, t.local, t.tax], [0, 0, 0]);
  t = computeTotals(quote({ items: [{ name: 'x', price: 20, rate: 500 }] })); // 0.5 paise each rounds up
  assert.deepEqual([t.central, t.local], [1, 1]);
  t = computeTotals(quote({ items: [{ name: 'x', price: 100000, rate: 25 }] })); // 0.25% splits to 0.125%
  assert.deepEqual([t.central, t.local], [125, 125]);
});

test('generic tax and no tax', () => {
  let t = computeTotals(quote({ currency: 'GBP', tax: { mode: 'single', label: 'VAT' }, items: [{ name: 'x', price: 9999, rate: 2000 }] }));
  assert.deepEqual([t.single, t.total], [2000, 11999]);
  t = computeTotals(quote({ tax: { mode: 'none' } }));
  assert.deepEqual([t.tax, t.total], [0, 10000]);
});

test('discounts: line, percent, fixed, and never more than the subtotal', () => {
  const items = [{ id: 'f1', name: 'a', price: 10000, rate: 1800, discount: 1000 }, { id: 'f2', name: 'b', price: 1000, rate: 500 }];
  let t = computeTotals(quote({ items }));
  assert.deepEqual([t.subtotal, t.lines[0].net], [10000, 9000]);
  t = computeTotals(quote({ items, discount: { type: 'percent', value: 1000 } }));
  assert.deepEqual([t.discount, t.lines.map((l) => l.discountShare), t.taxable], [1000, [900, 100], 9000]);
  assert.equal(t.tax, 2 * 729 + 2 * 23); // 9% of 8100 and 2.5% of 900 (22.5 rounds to 23)
  t = computeTotals(quote({ items, discount: { type: 'amount', value: 99999999 } }));
  assert.deepEqual([t.discount, t.taxable, t.total], [10000, 0, 0]);
});

test('add-ons and packages change the total only when chosen', () => {
  const q = quote({ tax: { mode: 'none' }, items: [
    { id: 'f1', name: 'base', price: 1000 }, { id: 'p1', kind: 'package', name: 'S', price: 200 }, { id: 'p2', kind: 'package', name: 'L', price: 500, selected: true },
    { id: 'a1', kind: 'addon', name: 'x', price: 30, selected: true }, { id: 'a2', kind: 'addon', name: 'y', price: 7 }] });
  assert.deepEqual(defaultSelection(q), { packages: ['p2'], addons: ['a1'], qty: {} });
  assert.equal(computeTotals(q).total, 1530);
  assert.equal(computeTotals(q, { package: 'p1', addons: [] }).total, 1200);
  assert.equal(computeTotals(q, { package: 'p1', addons: ['a1', 'a2'] }).total, 1237);
});

test('exactly one package is selected to start with', () => {
  const pk = (a, b) => quote({ items: [{ kind: 'package', name: '1', selected: a }, { kind: 'package', name: '2', selected: b }] }).items.map((i) => i.selected);
  assert.deepEqual(pk(false, false), [true, false]);
  assert.deepEqual(pk(true, true), [true, false]);
  assert.deepEqual(pk(false, true), [false, true]);
});

test('round off goes to the nearest whole unit and is shown separately', () => {
  let t = computeTotals(quote({ roundTotal: true, items: [{ name: 'x', price: 10042, rate: 1800 }] }));
  assert.deepEqual([t.exact, t.roundOff, t.total], [11850, 50, 11900]);
  t = computeTotals(quote({ roundTotal: true, currency: 'JPY', tax: { mode: 'single' }, items: [{ name: 'x', price: 1005, rate: 1000 }] }));
  assert.deepEqual([t.total, t.roundOff], [1106, 0]);
});

test('4,000 random quotes: lines, taxes, rates and milestones add up', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  for (let n = 0; n < 4000; n++) {
    const cut = rnd(10001);
    const cut2 = rnd(10001 - cut);
    const q = quote({
      currency: ['INR', 'USD', 'JPY'][rnd(3)], roundTotal: rnd(2) === 1,
      tax: { mode: ['gst', 'gst', 'single', 'none'][rnd(4)], placeOfSupply: ['27', '29'][rnd(2)] },
      items: Array.from({ length: 1 + rnd(7) }, (_, i) => ({ id: 'i' + i, kind: ['fixed', 'addon', 'package'][rnd(3)], name: 'x', price: rnd(rnd(2) ? 300 : 90000000), qty: rnd(9000), rate: [0, 25, 300, 500, 1200, 1800, 2800, 4000][rnd(8)], discount: rnd(3) ? 0 : rnd(10001), selected: rnd(2) === 1 })),
      discount: { type: ['none', 'percent', 'amount'][rnd(3)], value: rnd(10001) },
      milestones: [cut, cut2, 10000 - cut - cut2].map((percent) => ({ name: 'm', percent })),
    });
    const t = computeTotals(q);
    assert.equal(sum(t.lines.map((l) => l.net)), t.subtotal);
    assert.equal(sum(t.lines.map((l) => l.discountShare)), t.discount);
    assert.equal(t.subtotal - t.discount, t.taxable);
    assert.equal(t.central, t.local);
    assert.equal(t.central + t.local + t.integrated + t.single, t.tax);
    assert.equal(sum(t.lines.map((l) => l.total)), t.exact);
    for (const k of ['taxable', 'central', 'local', 'integrated', 'single', 'tax']) assert.equal(sum(t.byRate.map((r) => r[k])), t[k]);
    assert.equal(t.exact + t.roundOff, t.total);
    assert.equal(sum(t.milestones.map((x) => x.amount)), t.total);
    assert.ok(t.lines.every((l) => l.taxable >= 0 && Number.isSafeInteger(l.total)));
  }
});

test('milestones that do not reach 100% are an error and get no amounts', () => {
  const q = quote({ milestones: [{ name: 'a', percent: 5000 }, { name: 'b', percent: 4000 }] });
  assert.deepEqual(computeTotals(q).milestones, []);
  assert.ok(findIssues(q).errors.some((e) => e.includes('90%')));
});

test('the sample has no errors or warnings', () => {
  assert.deepEqual(findIssues(normalizeQuote(sampleQuote())), { errors: [], warnings: [] });
});

test('warns about a GSTIN that does not fit the state', () => {
  const s = sampleQuote();
  s.from.state = '29';
  assert.ok(findIssues(normalizeQuote(s)).warnings.some((w) => w.includes('Maharashtra')));
});

test('warns when tax is on but an item has no rate', () => {
  const zero = [{ name: 'x', price: 100 }];
  assert.ok(findIssues(quote({ items: zero })).warnings.some((w) => w.includes('0%')));
  assert.ok(!findIssues(quote({ items: zero, tax: { mode: 'none' } })).warnings.some((w) => w.includes('0%')));
});

test('normalising survives junk and is stable', () => {
  for (const junk of [null, 1, 'x', [], { items: 'no' }, { items: [null, 3, { price: -1, qty: 1.5, rate: 1e9 }] }, { from: [], tax: { placeOfSupply: 'constructor' }, currency: '__proto__' }]) {
    const q = normalizeQuote(junk);
    assert.deepEqual(normalizeQuote(q), q);
    computeTotals(q);
  }
  const q = normalizeQuote({ items: [{ id: 'a1' }, { id: 'a1' }, { id: 'x"y' }], validUntil: '2026-02-31', logo: 'https://example.com/x.png', accent: 'red;}' });
  assert.equal(new Set(q.items.map((i) => i.id)).size, 3);
  assert.deepEqual([q.validUntil, q.logo, q.accent], ['', '', '#1f6f54']);
});

test('SHA-256 matches Node', () => {
  for (let i = 0; i < 200; i++) {
    const s = '₹é'.repeat(i) + i;
    assert.equal(sha256(s), createHash('sha256').update(s).digest('hex'));
  }
});

test('checksum changes with any edit and ignores key order', () => {
  const a = normalizeQuote(sampleQuote(new Date(0)));
  const b = structuredClone(a);
  b.items[0].price += 1;
  assert.notEqual(quoteChecksum(a), quoteChecksum(b));
  assert.equal(quoteChecksum(a), quoteChecksum(Object.fromEntries(Object.entries(a).reverse())));
});

test('acceptance summary: matches, survives email quoting, and shows up edits', () => {
  const q = normalizeQuote(sampleQuote());
  const sel = { package: 'p1', addons: ['a2', 'a3'] };
  const text = buildAcceptance(q, sel, { name: 'Ravi', note: 'Thanks', when: '1 Jan 2027' });
  assert.deepEqual(parseAcceptance(text).addons, ['a2', 'a3']);
  const ok = verifyAcceptance(q, text);
  assert.deepEqual([ok.ok, ok.selection], [true, { packages: ['p1'], addons: ['a2', 'a3'], qty: { a3: 6000 } }]);
  assert.equal(verifyAcceptance(q, 'Hi,\r\n' + text.split('\n').map((l) => '> ' + l.replace(/(.{40}\S*) /g, '$1\r\n> ')).join('\r\n')).ok, true);
  assert.equal(verifyAcceptance(q, text.replace(/Total: \S+/, 'Total: ₹1.00')).ok, false);
  assert.equal(verifyAcceptance(q, text.replace(/\/\d+$/, '/100')).ok, false);
  assert.equal(verifyAcceptance(q, text.replace('a2+a3', 'a2+a2')).ok, false);
  assert.equal(verifyAcceptance(q, text.replace('/p1/', '/a1/')).ok, false);
  assert.equal(verifyAcceptance(q, 'hello').ok, false);
  const cheaper = structuredClone(q);
  cheaper.items[2].price = 100;
  const r = verifyAcceptance(q, buildAcceptance(cheaper, sel));
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('checksum')) && r.problems.some((p) => p.includes('total')));
});

test('an acceptance is never compared with a different quote', () => {
  const original = normalizeQuote(sampleQuote());
  const text = buildAcceptance(original, defaultSelection(original));
  const other = normalizeQuote({ ...sampleQuote(), number: 'Q-9', title: 'Something else' });
  const edited = normalizeQuote({ ...sampleQuote(), terms: 'New terms' });

  assert.deepEqual([checkAcceptance([other, original], other, text)].map((r) => [r.status, r.source, r.copy.number]), [['match', 'download', original.number]]);
  assert.equal(checkAcceptance([], original, text).source, 'draft');
  assert.equal(checkAcceptance([original], other, text.replace(/Total: \S+/, 'Total: ₹1.00')).status, 'mismatch');

  // Original gone, another draft open: say so, and give no match, no list of differences and no copy.
  assert.deepEqual(checkAcceptance([other], other, text), { status: 'not-found', checksum: quoteChecksum(original), sameNumber: '' });
  // Same total and number but different terms is still not the original.
  assert.deepEqual(checkAcceptance([], edited, text), { status: 'not-found', checksum: quoteChecksum(original), sameNumber: original.number });
  assert.equal(checkAcceptance([], normalizeQuote({ ...sampleQuote(), number: 'Q-2027' }), text).sameNumber, '');
  assert.equal(checkAcceptance([original], original, 'yes please').status, 'no-code');
});

test('a quote holds 200 rows, and going over is reported rather than hidden', () => {
  const rows = (n) => Array.from({ length: n }, () => ({ name: 'x' }));
  assert.equal(LIMITS.rows, 200);
  assert.deepEqual([roomFor(rows(199)), roomFor(rows(200))], [true, false]);
  assert.deepEqual([tooManyRows({ items: rows(200) }), tooManyRows({ items: rows(201) }), tooManyRows({ milestones: rows(201) }), tooManyRows(null)], [false, true, true, false]);
});

// ---------- tax-inclusive prices ----------

test('tax-inclusive prices: the tax is worked back out and the typed price is what is charged', () => {
  const at = (over, tax = {}) => computeTotals(quote({ tax: { mode: 'gst', placeOfSupply: '29', inclusive: true, ...tax }, ...over }));
  const round = at({ items: [{ name: 'x', price: 11800, rate: 1800 }] });
  assert.deepEqual([round.subtotal, round.taxable, round.integrated, round.total, round.inclusive], [11800, 10000, 1800, 11800, true]);
  // 1.00 at 18%: 100 x 18 / 118 = 15.25, so 15 paise of tax and 85 of value.
  const odd = at({ items: [{ name: 'x', price: 100, rate: 1800 }] });
  assert.deepEqual([odd.taxable, odd.integrated, odd.total], [85, 15, 100]);
  // Same price within one state: each half is 100 x 9 / 118 = 7.63, so 8 + 8, and 84 of value.
  const local = at({ items: [{ name: 'x', price: 100, rate: 1800 }] }, { placeOfSupply: '27' });
  assert.deepEqual([local.taxable, local.central, local.local, local.total], [84, 8, 8, 100]);
  const single = computeTotals(quote({ tax: { mode: 'single', label: 'VAT', inclusive: true }, items: [{ name: 'x', price: 12000, rate: 2000 }] }));
  assert.deepEqual([single.taxable, single.single, single.total], [10000, 2000, 12000]);
  // The same quote without the switch adds tax on top.
  assert.equal(computeTotals(quote({ tax: { mode: 'gst', placeOfSupply: '29' }, items: [{ name: 'x', price: 11800, rate: 1800 }] })).total, 13924);
  // With no tax at all the switch does nothing.
  const none = computeTotals(quote({ tax: { mode: 'none', inclusive: true }, items: [{ name: 'x', price: 11800, rate: 1800 }] }));
  assert.deepEqual([none.inclusive, none.tax, none.total], [false, 0, 11800]);
});

test('tax-inclusive prices: a discount comes off the inclusive price', () => {
  const t = computeTotals(quote({ tax: { mode: 'gst', placeOfSupply: '29', inclusive: true }, discount: { type: 'percent', value: 1000 },
    items: [{ name: 'a', price: 11800, rate: 1800 }, { name: 'b', price: 10500, rate: 500 }] }));
  assert.deepEqual([t.subtotal, t.discount, t.total], [22300, 2230, 20070]);
  assert.deepEqual(t.lines.map((l) => [l.taxable, l.integrated]), [[9000, 1620], [9000, 450]]);
});

test('2,000 random tax-inclusive quotes: the total is the typed prices less discount, and the halves are equal', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let run = 0; run < 2000; run++) {
    const q = quote({
      tax: { mode: ['gst', 'gst', 'single'][rnd(3)], placeOfSupply: ['27', '29'][rnd(2)], inclusive: true },
      discount: [{ type: 'none' }, { type: 'percent', value: rnd(10001) }, { type: 'amount', value: rnd(500000) }][rnd(3)],
      items: Array.from({ length: 1 + rnd(6) }, (_, i) => ({ id: 'f' + i, name: 'n', qty: 1 + rnd(9000), price: rnd(10000000), discount: rnd(3) ? 0 : rnd(10001), rate: [0, 25, 500, 1200, 1800, 2800][rnd(6)] })),
    });
    const t = computeTotals(q);
    assert.equal(t.total, t.subtotal - t.discount);
    assert.equal(t.taxable + t.tax, t.total);
    assert.equal(t.central, t.local);
    for (const l of t.lines) {
      assert.ok(l.taxable >= 0 && l.tax >= 0);
      assert.equal(l.taxable + l.tax, l.net - l.discountShare);
      // Adding tax back onto the taxable value lands within a paisa a tax of the typed price.
      assert.ok(Math.abs(mulDiv(l.taxable, l.rate, 10000) - l.tax) <= 2, `${l.taxable} ${l.rate} ${l.tax}`);
    }
    assert.equal(t.byRate.reduce((s, r) => s + r.tax, 0), t.tax);
  }
});

// ---------- quantities the client can change ----------

const hours = (over = {}) => quote({ tax: { mode: 'none' }, items: [
  { id: 'f1', name: 'Support', unit: 'hours', qty: 4000, price: 1000, qtyAdjust: true, qtyMin: 2000, qtyMax: 10000, qtyStep: 500, ...over },
  { id: 'a1', kind: 'addon', name: 'Extra', unit: 'days', qty: 1000, price: 700, qtyAdjust: true, qtyMin: 1000, qtyMax: 3000, qtyStep: 1000 },
  { id: 'f2', name: 'Setup', price: 50 }] });

test('client quantities: only allowed values count, and only on items that allow them', () => {
  const q = hours();
  const [it, , fixed] = q.items;
  assert.deepEqual([2000, 2500, 10000].map((n) => fitsQty(it, n)), [true, true, true]);
  assert.deepEqual([1500, 10500, 2250, 2.5, -1, NaN, '3000'].map((n) => fitsQty(it, n)), [false, false, false, false, false, false, false]);
  assert.equal(fitsQty(fixed, 1000), false);
  assert.equal(computeTotals(q).total, 4050);
  assert.equal(computeTotals(q, { addons: [], qty: { f1: 2500 } }).total, 2550);
  assert.equal(computeTotals(q, { addons: ['a1'], qty: { f1: 10000, a1: 3000 } }).total, 12150);
  // Out of range, off the step, or aimed at an item that is not adjustable: the sender's quantity stays.
  assert.equal(computeTotals(q, { addons: [], qty: { f1: 99000 } }).total, 4050);
  assert.equal(computeTotals(q, { addons: [], qty: { f1: 2250 } }).total, 4050);
  assert.equal(computeTotals(q, { addons: [], qty: { f2: 9000 } }).total, 4050);
  assert.equal(qtyOf(it, { qty: { toString: 1 } }), 4000);
});

test('client quantities: limits always contain the starting quantity', () => {
  const lim = (over) => { const it = hours(over).items[0]; return [it.qtyMin, it.qty, it.qtyMax, it.qtyStep]; };
  assert.deepEqual(lim({ qtyMin: 6000 }), [4000, 4000, 10000, 500]);
  assert.deepEqual(lim({ qtyMax: 3000 }), [2000, 4000, 4000, 500]);
  assert.deepEqual(lim({ qtyMin: -1, qtyMax: 'x', qtyStep: 0 }), [4000, 4000, 4000, 1000]);
  const off = quote({ items: [{ name: 'Work', qty: 1000, qtyAdjust: false, qtyMin: 5, qtyMax: 9, qtyStep: 3 }] }).items[0];
  assert.deepEqual([off.qtyAdjust, off.qtyMin, off.qtyMax, off.qtyStep], [false, 0, 0, 0]);
  assert.ok(findIssues(hours({ qty: 4250 })).errors.some((e) => e.includes('steps of 0.5')));
  assert.ok(findIssues(hours({ qtyMin: 4000, qtyMax: 4000 })).warnings.some((w) => w.includes('lowest and highest')));
  assert.deepEqual(findIssues(hours()).errors, []);
});

test('client quantities: the acceptance carries them and the check refuses ones outside the limits', () => {
  const q = hours();
  const sel = { packages: [], addons: ['a1'], qty: { f1: 2500, a1: 2000 } };
  const text = buildAcceptance(q, sel);
  assert.ok(text.includes('- Support (2.5 hours): ₹25.00') && text.includes('- Extra (2 days): ₹14.00') && text.includes('- Setup: ₹0.50'));
  assert.ok(text.endsWith(`Check code: QT2/${quoteChecksum(q)}/-/a1/f1.2500+a1.2000/3950`));
  const ok = verifyAcceptance(q, text);
  assert.deepEqual([ok.ok, ok.total, ok.selection.qty], [true, 3950, { f1: 2500, a1: 2000 }]);
  const refused = (changed) => { const r = verifyAcceptance(q, changed); assert.equal(r.ok, false, changed.split('\n').pop()); return r.problems.join(' '); };
  assert.match(refused(text.replace('f1.2500', 'f1.99000')), /outside the limits.*Support \(99 hours\)/);
  assert.match(refused(text.replace('f1.2500', 'f1.2250')), /outside the limits/);
  assert.match(refused(text.replace('f1.2500+a1.2000', 'a1.2000')), /not for the items/);
  assert.match(refused(text.replace('f1.2500+a1.2000', 'f1.2500+a1.2000+f2.5000')), /not for the items/);
  assert.match(refused(text.replace('/-/a1/f1.2500+a1.2000/', '/-/-/f1.2500+a1.2000/')), /not for the items/);
  // A valid quantity with the wrong total, and readable lines that do not agree with the code.
  assert.match(refused(text.replace('f1.2500', 'f1.3000')), /total in the check code/);
  assert.match(refused(text.replace('(2.5 hours)', '(1 hours)')), /missing or changed/);
  assert.equal(parseAcceptance(text.replace('f1.2500+a1.2000', 'f1.2500+f1.2000')), null);
  // An unticked add-on carries no quantity.
  assert.ok(buildAcceptance(q, { packages: [], addons: [], qty: { a1: 3000 } }).endsWith('/-/-/f1.4000/4050'));
});

// ---------- more than one group of packages ----------

const tiers = () => quote({ tax: { mode: 'none' }, packageTitle: 'Design', packageGroups: [{ id: 'g1', title: 'Hosting' }, { id: 'g2', title: 'Empty' }], items: [
  { id: 'p1', kind: 'package', name: 'Basic', price: 100 }, { id: 'p2', kind: 'package', name: 'Full', price: 300, selected: true },
  { id: 'h1', kind: 'package', group: 'g1', name: 'Shared', price: 10 }, { id: 'h2', kind: 'package', group: 'g1', name: 'Own server', price: 40 },
  { id: 'x1', kind: 'package', group: 'nope', name: 'Stray', price: 1 }, { id: 'f1', name: 'Fixed', price: 5, group: 'g1' }] });

test('package groups: one package per group is chosen, to start with and in the total', () => {
  const q = tiers();
  assert.deepEqual(packageGroupsOf(q).map((g) => [g.title, g.items.map((i) => i.id)]), [['Design', ['p1', 'p2', 'x1']], ['Hosting', ['h1', 'h2']]]);
  assert.deepEqual(q.items.map((i) => i.group), ['', '', 'g1', 'g1', '', '']);
  assert.deepEqual(defaultSelection(q).packages, ['p2', 'h1']);
  assert.equal(computeTotals(q).total, 315);
  assert.equal(computeTotals(q, { packages: ['p1', 'h2'], addons: [] }).total, 145);
  const both = quote({ packageGroups: [{ id: 'g1', title: 'B' }], items: [
    { kind: 'package', name: '1', selected: true }, { kind: 'package', name: '2', selected: true },
    { kind: 'package', group: 'g1', name: '3', selected: true }, { kind: 'package', group: 'g1', name: '4', selected: true }] });
  assert.deepEqual(both.items.map((i) => i.selected), [true, false, true, false]);
  assert.ok(findIssues(q).warnings.some((w) => w.includes('"Empty" is empty')));
  assert.equal(quote({ packageGroups: Array.from({ length: 60 }, () => ({ title: 'g' })) }).packageGroups.length, LIMITS.groups);
  const clash = quote({ packageGroups: [{ id: 'same', title: 'a' }, { id: 'same', title: 'b' }], items: [{ id: 'same', name: 'x' }] });
  assert.equal(new Set([...clash.packageGroups, ...clash.items].map((x) => x.id)).size, 3);
});

test('package groups: the check wants exactly one package from every group', () => {
  const q = tiers();
  const text = buildAcceptance(q, { packages: ['p1', 'h2'], addons: [] });
  assert.ok(text.endsWith(`Check code: QT2/${quoteChecksum(q)}/p1+h2/-/-/145`));
  assert.deepEqual([verifyAcceptance(q, text).ok, verifyAcceptance(q, text).total], [true, 145]);
  for (const bad of ['p1', 'p1+p2', 'h1+h2', 'p1+h2+h1', 'p1+p1', 'p1+f1', '-']) {
    const r = verifyAcceptance(q, text.replace('/p1+h2/', `/${bad}/`));
    assert.deepEqual([r.ok, r.problems[0]], [false, 'The selection includes something that is not in your copy.'], bad);
  }
  // The short code cannot describe this quote.
  assert.equal(verifyAcceptance(q, text.replace(/QT2\/(\S+?)\/p1\+h2\/-\/-\/145/, 'QT1/$1/p1/-/145')).ok, false);
});

// ---------- quotes sent before these options existed ----------

test('a quote that uses none of the newer options keeps its checksum and its short check code', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/quote-before-options.json', import.meta.url), 'utf8'));
  assert.equal('inclusive' in old.tax || 'packageGroups' in old || 'qtyAdjust' in old.items[0], false);
  const q = normalizeQuote(old);
  assert.equal(quoteChecksum(q), '5427-4031-5fc2-03a4');
  const sent = buildAcceptance(q, defaultSelection(q));
  assert.ok(sent.endsWith('Check code: QT1/5427-4031-5fc2-03a4/p2/a1/12891500'));
  assert.ok(sent.includes('\nTax: ₹19,665.00\n') && sent.includes('- Shopfront: ₹72,500.00'));
  assert.equal(checkAcceptance([q], normalizeQuote({}), sent).status, 'match');
  // Switching any of the options on is an edit like any other.
  for (const change of [(c) => { c.tax.inclusive = true; }, (c) => { c.items[0].qtyAdjust = true; }, (c) => { c.packageGroups = [{ id: 'g1', title: 'More' }]; }]) {
    const c = structuredClone(old);
    change(c);
    assert.notEqual(quoteChecksum(normalizeQuote(c)), '5427-4031-5fc2-03a4');
  }
});

// ---------- copying from other drafts ----------

test('clients and items can be picked from the other drafts, once each', () => {
  const draft = (to, items, currency = 'INR') => quote({ to, items, currency });
  const drafts = {
    d1: draft({ name: 'Open one', state: '29' }, [{ id: 'f1', name: 'Mine', price: 1 }]),
    d2: draft({ name: 'Neem & Clay', contact: 'Ravi', state: '29' }, [{ id: 'f1', name: 'Audit', price: 250000, unit: 'day', rate: 1800 }, { id: 'a1', kind: 'addon', name: 'Photos', price: 900, selected: true }]),
    d3: draft({ name: 'Neem & Clay', contact: 'Ravi', state: '29' }, [{ id: 'f9', name: 'Audit', price: 250000, unit: 'day', rate: 1800 }, { id: 'f2', name: '', price: 5 }]),
    d4: draft({ name: 'Abroad Ltd' }, [{ id: 'f1', name: 'Dollar work', price: 100 }], 'USD'),
    d5: draft({ name: '  ' }, []),
  };
  const clients = clientChoices(drafts, 'd1');
  assert.deepEqual(clients.map((c) => c.label), ['Abroad Ltd', 'Neem & Clay, Ravi']);
  assert.equal(clients[1].party.state, '29');
  assert.notEqual(clients[1].party, drafts.d2.to);
  const items = itemChoices(drafts, 'd1', 'INR');
  assert.deepEqual(items.map((c) => c.label), ['Audit - ₹2,500.00 (day)', 'Photos - ₹9.00']);
  assert.deepEqual(['id', 'kind', 'selected', 'group'].filter((k) => k in items[0].item), []);
  assert.equal(items[0].item.rate, 1800);
  assert.deepEqual(itemChoices(drafts, 'd1', 'USD').map((c) => c.label), ['Dollar work - $1.00']);
  assert.deepEqual(clientChoices({ d1: drafts.d1 }, 'd1'), []);
});
