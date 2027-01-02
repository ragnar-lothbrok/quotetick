import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { build, makeAssets } from '../build.mjs';
import { buildQuoteFile, fileName } from '../src/export.js';
import { normalizeQuote, quoteChecksum } from '../src/core.js';
import { sampleQuote } from '../src/sample.js';

const assets = makeAssets();
const file = (q) => buildQuoteFile(q, assets);
const count = (s, re) => (s.match(re) || []).length;
const hash = (s) => 'sha256-' + createHash('sha256').update(s).digest('base64');

// What is on the page before any script runs (the script itself contains templates such as <img>).
const markup = (out) => out.slice(out.indexOf('<main'), out.indexOf('</main>'));

// Put the same hostile text in every free-text field.
function poison(value, bad) {
  if (Array.isArray(value)) return value.map((v) => poison(v, bad));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, ['id', 'kind', 'mode', 'type', 'currency', 'date', 'validUntil', 'state', 'placeOfSupply', 'accent', 'logo'].includes(k) ? v : poison(v, bad)]));
  return typeof value === 'string' ? bad : value;
}

test('hostile text in any field stays text', () => {
  const clean = file(sampleQuote());
  const attacks = ['</script><script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg onload=alert(1)>', "' onfocus=alert(1) autofocus x='", '<!--<script>', '</textarea></title></style><b>', '\u2028alert(1)//', '${alert(1)}$&$1$`'];
  for (const bad of attacks) {
    const out = file(poison(sampleQuote(), bad));
    assert.equal(count(out, /<script/gi), count(clean, /<script/gi), bad);
    assert.equal(count(out, /<\/script/gi), count(clean, /<\/script/gi), bad);
    const body = markup(out);
    assert.equal(count(body, /<(img|svg|b|script)\b/gi), 0, bad);
    assert.equal(count(out.slice(0, out.indexOf('<main')), /<(img|svg|b)\b/gi), 0, bad);
    // No tag in the page has an event handler attribute.
    for (const tag of body.match(/<[a-z][^>]*>/gi)) assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son\w+=/i, tag);
    const data = JSON.parse(/id="quote-data">(.*?)<\/script>/s.exec(out)[1]);
    assert.deepEqual(data.quote, normalizeQuote(poison(sampleQuote(), bad)), 'the data survives unchanged');
  }
});

test('hostile values in structured fields are dropped', () => {
  const s = sampleQuote();
  s.accent = '#fff;}</style><script>'; s.logo = 'data:image/svg+xml;base64,AAAA'; s.items[0].id = '"><script>'; s.currency = '<b>'; s.date = '<i>'; s.items[1].kind = '<u>';
  const out = file(s);
  assert.equal(count(out, /<script/gi), count(file(sampleQuote()), /<script/gi));
  assert.doesNotMatch(out, /svg\+xml|<b>|<i>|<u>/);
});

test('the file has a policy that allows only its own script and style', () => {
  const out = file(sampleQuote());
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(out)[1];
  assert.match(csp, /default-src 'none'/);
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
  assert.ok(csp.includes(hash(/<style>(.*?)<\/style>/s.exec(out)[1])));
  assert.ok(csp.includes(hash(/<script>(.*?)<\/script>/s.exec(out)[1])));
  assert.doesNotMatch(markup(out), /\s(src|href)="(?!data:)/i);
  assert.doesNotMatch(markup(out), /\sstyle="/);
  assert.doesNotMatch(assets.js, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//);
});

test('the file carries the checksum of its own contents', () => {
  const data = JSON.parse(/id="quote-data">(.*?)<\/script>/s.exec(file(sampleQuote()))[1]);
  assert.equal(data.checksum, quoteChecksum(normalizeQuote(data.quote)));
});

test('the quote can be read with scripts off', () => {
  const out = file(sampleQuote());
  const body = out.slice(out.indexOf('<main'), out.indexOf('</main>'));
  for (const s of ['Neem &amp; Clay', 'Discovery and planning', 'Total for your selection', 'not a tax invoice', 'IGST']) assert.ok(body.includes(s), s);
});

test('editor page: scripts parse and hashes match the policy', () => {
  const { page } = build();
  const js = /<script>(.*?)<\/script>/s.exec(page)[1];
  new Function(js);
  new Function(assets.js);
  assert.ok(page.includes(hash(js)));
  assert.doesNotMatch(js, /^\s*(import|export) /m);
});

test('file names are safe', () => {
  assert.equal(fileName({ number: '../Q/1', to: { name: 'Caf\u00e9 & Co' } }, 'html'), 'Q-1-Cafe-Co.html');
  assert.equal(fileName({ number: '', to: { name: '' } }, 'json'), 'quote.json');
});

// A quote that uses every newer option: two groups of packages, client quantities and tax-inclusive prices.
function optionsQuote(change = (q) => q) {
  const s = sampleQuote();
  s.tax.inclusive = true;
  s.packageGroups = [{ id: 'g1', title: 'Hosting plan' }];
  s.items.push({ id: 'h1', kind: 'package', group: 'g1', name: 'Shared hosting', price: 30000, rate: 1800 }, { id: 'h2', kind: 'package', group: 'g1', name: 'Own server', price: 90000, rate: 1800, selected: true });
  s.items[1] = { ...s.items[1], qtyAdjust: true, qtyMin: 5000, qtyMax: 10000, qtyStep: 500 };
  return change(s);
}

test('package groups are separate choices on the page', () => {
  const body = markup(file(optionsQuote()));
  assert.equal(count(body, /type="radio" name="ql-package" /g), 2);
  assert.equal(count(body, /type="radio" name="ql-package-g1" /g), 2);
  assert.equal(count(body, /type="radio" name="ql-package[^>]* checked/g), 2);
  assert.ok(body.indexOf('<legend>Choose a package</legend>') < body.indexOf('<legend>Hosting plan</legend>'));
  assert.ok(body.indexOf('<legend>Hosting plan</legend>') < body.indexOf('<legend>Optional add-ons</legend>'));
  // An empty group is not shown.
  assert.ok(!markup(file(optionsQuote((s) => { s.packageGroups.push({ id: 'g2', title: 'Nothing in here' }); return s; }))).includes('Nothing in here'));
});

test('an item the client may adjust has a quantity box with its limits, and others do not', () => {
  const body = markup(file(optionsQuote()));
  assert.equal(count(body, /<input type="text" inputmode="decimal" aria-label="Quantity of [^"]+" data-qty="/g), 2);
  assert.match(body, /data-qty="f2" value="7\.5"/);
  assert.ok(body.includes('5 to 10 hours, in steps of 0.5'));
  assert.match(body, /data-qty="a3" value="6"/);
  assert.ok(body.includes('3 to 12 months<'));
  for (const id of ['f1', 'f2', 'p1', 'a3', 'h2']) assert.equal(count(body, new RegExp(`data-amount="${id}"`, 'g')), 1, id);
  assert.ok(body.includes('set the quantities you want'));
  const plain = markup(file(optionsQuote((s) => { s.items.forEach((it) => { it.qtyAdjust = false; }); return s; })));
  assert.equal(count(plain, /data-qty=/g), 0);
  assert.ok(!plain.includes('set the quantities you want'));
});

test('tax-inclusive prices are labelled as such, and the figures add up on the page', () => {
  const body = markup(file(optionsQuote()));
  for (const s of ['Item prices include tax.', 'Subtotal, tax included', 'Of which taxable value', 'Of which IGST', 'includes GST 18%']) assert.ok(body.includes(s), s);
  assert.ok(!body.includes('Item prices are before tax.'));
  const before = markup(file(sampleQuote()));
  assert.ok(before.includes('Item prices are before tax.') && !before.includes('Of which') && !before.includes('includes GST'));
});

test('hostile text in the newer fields stays text', () => {
  for (const bad of ['</script><script>alert(1)</script>', '"><img src=x onerror=alert(1)>', "' onfocus=alert(1) x='"]) {
    const out = file(optionsQuote((s) => { s.packageGroups[0].title = bad; s.items[1].unit = bad; s.items.at(-1).group = bad; s.packageGroups.push({ id: bad, title: 'x' }); return s; }));
    const body = markup(out);
    assert.equal(count(out, /<script/gi), count(file(sampleQuote()), /<script/gi), bad);
    assert.equal(count(body, /<(img|script)\b/gi), 0, bad);
    for (const tag of body.match(/<[a-z][^>]*>/gi)) assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son\w+=/i, tag);
    assert.doesNotMatch(body, /name="ql-package-[^"]*[^a-z0-9"-]/);
  }
});
