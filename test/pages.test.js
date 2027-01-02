import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build, makeAssets, PAGES, sitemap, robots } from '../build.mjs';
import { themeChoice } from '../src/editor.js';
import { renderTape } from '../src/render.js';
import { computeTotals, normalizeQuote, formatMoney } from '../src/core.js';
import { sampleQuote } from '../src/sample.js';
import { buildQuoteFile } from '../src/export.js';

const SITE = 'https://ragnar-lothbrok.github.io/quotetick/';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
build();
const html = { '': read('dist/index.html'), 'docs/': read('docs/index.html'), 'docs/format.html': read('docs/format.html') };
const meta = (page, name) => new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`).exec(page)?.[1];

test('every public page says what it is to search engines and link previews', () => {
  assert.deepEqual(Object.keys(html), PAGES);
  const titles = new Set(), texts = new Set();
  for (const [path, page] of Object.entries(html)) {
    const title = /<title>(.*?)<\/title>/.exec(page)[1];
    const text = meta(page, 'description');
    assert.ok(title.length <= 60, `${path} title has ${title.length} characters`);
    assert.ok(text.length >= 120 && text.length <= 155, `${path} description has ${text.length} characters`);
    titles.add(title); texts.add(text);
    assert.match(page, /<html lang="en"/);
    assert.ok(page.includes(`<link rel="canonical" href="${SITE}${path}">`), path);
    assert.equal(meta(page, 'og:url'), SITE + path);
    assert.equal(meta(page, 'twitter:card'), 'summary_large_image');
    for (const name of ['og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description']) assert.ok(meta(page, name), `${path} ${name}`);
    for (const name of ['og:image', 'twitter:image']) assert.equal(meta(page, name), SITE + 'docs/preview.png');
    assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="(data:image\/svg\+xml;base64,|favicon\.svg)/);
  }
  assert.equal(titles.size, 3);
  assert.equal(texts.size, 3);
});

test('the link preview picture is 1200 by 630', () => {
  const png = readFileSync(new URL('../docs/preview.png', import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('pages have one main heading and no skipped levels', () => {
  for (const [path, page] of Object.entries(html)) {
    const body = page.replace(/<script.*?<\/script>/gs, '');
    const levels = [...body.matchAll(/<h([1-6])\b/g)].map((m) => +m[1]);
    assert.equal(levels.filter((l) => l === 1).length, 1, path);
    levels.forEach((l, i) => assert.ok(l <= (levels[i - 1] ?? 0) + 1, `${path} heading ${i + 1}`));
    for (const img of body.match(/<img\b[^>]*>/g) ?? []) assert.match(img, /\salt="[^"]+"/);
  }
});

test('the editor describes itself once, truthfully, and keeps its strict policy', () => {
  const page = html[''];
  const blocks = [...page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  assert.equal(blocks.length, 1);
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@type'], 'WebApplication');
  assert.equal(data.offers.price, '0');
  assert.doesNotMatch(blocks[0][1], /"(aggregateRating|review|interactionStatistic|userCount)"/i);
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(page)[1];
  const hash = (tag) => 'sha256-' + createHash('sha256').update(new RegExp(`<${tag}>(.*?)</${tag}>`, 's').exec(page)[1]).digest('base64');
  // Two of each, and nothing else: the editor's own, and those of the quote it opens with "Open as client".
  const { cssHash, jsHash } = makeAssets();
  assert.equal(csp, `default-src 'none'; img-src data:; style-src '${hash('style')}' '${cssHash}'; script-src '${hash('script')}' '${jsHash}'; base-uri 'none'; form-action 'none'`);
});

test('the sitemap lists the public pages and robots.txt points to it', () => {
  assert.equal(read('dist/sitemap.xml'), sitemap());
  assert.equal(read('dist/robots.txt'), robots());
  assert.deepEqual([...sitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), PAGES.map((p) => SITE + p));
  assert.ok(robots().includes(`Sitemap: ${SITE}sitemap.xml`));
  // A quote is between two people, so no quote file asks to be listed.
  assert.match(read('dist/sample-quote.html'), /<meta name="robots" content="noindex/);
});

const css = read('docs/theme.css');
const vars = (block) => Object.fromEntries([...block.matchAll(/(--[a-z0-9-]+): (#[0-9a-f]{3,6});/g)].map((m) => [m[1], m[2]]));
const light = vars(/^:root \{(.*?)\n\}/ms.exec(css)[1]);
const system = vars(/@media \(prefers-color-scheme: dark\) \{(.*?)\n\}/s.exec(css)[1]);
const chosen = vars(/^:root\[data-theme="dark"\][^{]*\{(.*?)\n\}/ms.exec(css)[1]);

test('light and dark both keep text readable', () => {
  assert.ok(Object.keys(system).length > 20);
  assert.deepEqual(system, chosen, 'dark by choice and dark by system are the same colours');
  assert.deepEqual(Object.keys(system), Object.keys(light), 'every colour has a dark value');
  const lum = (hex) => {
    const h = hex.length === 4 ? hex.replace(/[0-9a-f]/g, '$&$&') : hex;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const text = [['ink', 'sheet field paper tint desk'], ['muted', 'sheet field paper tint'], ['link', 'sheet paper field'], ['good', 'field paper sheet'], ['bad', 'field paper sheet bad-field'], ['on-cover', 'cover'], ['on-mark', 'mark'], ['on-go', 'go'], ['paper', 'bad']];
  const control = [['edge', 'sheet field paper'], ['focus', 'sheet field paper desk'], ['focus-cover', 'cover'], ['cover-line', 'cover']];
  for (const [theme, v] of [['light', light], ['dark', chosen]])
    for (const [list, least] of [[text, 4.5], [control, 3]])
      for (const [a, grounds] of list) for (const b of grounds.split(' ')) assert.ok(ratio(v['--' + a], v['--' + b]) >= least, `${theme}: ${a} on ${b} is ${ratio(v['--' + a], v['--' + b]).toFixed(2)}`);
});

test('each page has a colour switch, and the editor reads back only a known choice', () => {
  assert.match(html[''], /<select id="theme"><option value="auto">.*?<option value="light">.*?<option value="dark">/);
  for (const p of ['docs/', 'docs/format.html']) for (const id of ['auto', 'light', 'dark']) assert.match(html[p], new RegExp(`id="theme-${id}"[^>]*><label for="theme-${id}"`));
  for (const id of ['light', 'dark']) assert.ok(css.includes(`:has(#theme-${id}:checked)`) && css.includes(`[data-theme="${id}"]`));
  assert.deepEqual(['light', 'dark', 'auto', undefined, '<b>', 1].map(themeChoice), ['light', 'dark', 'auto', 'auto', 'auto', 'auto']);
});

test('the tape lists the chosen lines and ends at the subtotal', () => {
  const q = normalizeQuote(sampleQuote());
  const t = computeTotals(q);
  const tape = String(renderTape(q, t));
  assert.deepEqual([...tape.matchAll(/data-line="(.*?)"/g)].map((m) => m[1]), t.lines.map((l) => l.id));
  const sums = [...tape.matchAll(/Running total <\/span>(.*?)<\/span>/g)].map((m) => m[1]);
  assert.equal(sums.at(-1), formatMoney(t.lines.reduce((n, l) => n + l.net, 0), q.currency));
  const out = buildQuoteFile(sampleQuote(), makeAssets());
  assert.ok(out.includes(`data-ql="running">${formatMoney(t.total, q.currency)}<`));
});
