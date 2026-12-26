import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mulDiv, allocate, parseScaled, unscale, formatMoney, amountInWords, checkGstin, gstinCheckChar, normalizeQuote,
  computeTotals, defaultSelection, taxScheme, findIssues, sha256, quoteChecksum, buildAcceptance, parseAcceptance, verifyAcceptance,
  checkAcceptance, roomFor, tooManyRows, LIMITS,
} from '../src/core.js';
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
  assert.deepEqual(defaultSelection(q), { package: 'p2', addons: ['a1'] });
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
  assert.deepEqual([ok.ok, ok.selection], [true, sel]);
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
