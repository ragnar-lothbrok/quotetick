import { STATES, OUTSIDE_INDIA, formatMoney, formatPercent, unscale, amountInWords, computeTotals, isTaxed, defaultSelection, lineNet, quoteChecksum, qtyText, qtyOf, priceAt, pickedPackages, packageGroupsOf } from './core.js';

// Every value placed in a page goes through html``. It escapes whatever it is given, unless the
// value is itself the result of html``. There is no other way to get markup into the output.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"'`]/g, (c) => ESC[c]);
const put = (v) => (v instanceof Safe ? v.s : Array.isArray(v) ? v.map(put).join('') : v === false || v == null ? '' : esc(v));
export function html(parts, ...values) {
  return new Safe(parts.reduce((out, p, i) => out + put(values[i - 1]) + p));
}

/** Plain text to paragraphs, with "- " lines as bullets. */
export function rich(textValue) {
  const blocks = [];
  let para = [];
  let bullets = [];
  const flush = () => {
    if (para.length) blocks.push(html`<p>${para.join('\n')}</p>`);
    if (bullets.length) blocks.push(html`<ul>${bullets.map((b) => html`<li>${b}</li>`)}</ul>`);
    para = []; bullets = [];
  };
  for (const line of textValue.split('\n')) {
    const b = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (b) { if (para.length) flush(); bullets.push(b[1]); }
    else if (!line.trim()) flush();
    else { if (bullets.length) flush(); para.push(line); }
  }
  flush();
  return blocks;
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const showDate = (iso) => (iso ? `${Number(iso.slice(8))} ${MONTHS[iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}` : '');
export const stateName = (code) => (code === OUTSIDE_INDIA ? 'Outside India' : STATES[code] || '');

/** "1 to 12 months, in steps of 0.5" */
export function qtyRange(it) {
  return `${unscale(it.qtyMin, 3)} to ${qtyText(it.qtyMax, it.unit)}${it.qtyStep === 1000 ? '' : ', in steps of ' + unscale(it.qtyStep, 3)}`;
}

/** The box where the client types a quantity. */
function qtyBox(it, qty) {
  return html`<span class="ql-qty"><label><span class="ql-qty-word">Quantity</span> <input type="text" inputmode="decimal" aria-label="Quantity of ${it.name}" data-qty="${it.id}" value="${unscale(qty, 3)}" size="6" maxlength="14" autocomplete="off"></label>
    <span class="ql-muted ql-small">${qtyRange(it)}</span><span class="ql-qty-msg" data-qty-msg="${it.id}" role="status"></span></span>`;
}

function partyBlock(heading, p, gst) {
  return html`<div class="ql-party"><h2>${heading}</h2><p class="ql-strong">${p.name}</p>
    ${p.contact && html`<p>${p.contact}</p>`}${p.address && html`<p class="ql-lines">${p.address}</p>`}
    ${gst && p.state && html`<p>${stateName(p.state)} (${p.state})</p>`}
    ${gst && p.gstin && html`<p>GSTIN ${p.gstin}</p>`}
    ${p.email && html`<p>${p.email}</p>`}${p.phone && html`<p>${p.phone}</p>`}</div>`;
}

function optionCard(q, it, sel) {
  const single = it.kind === 'package';
  const m = (n) => formatMoney(n, q.currency);
  const checked = single ? pickedPackages(sel).includes(it.id) : sel.addons.includes(it.id);
  const qty = qtyOf(it, sel);
  return html`<div class="ql-option"><label class="ql-pick"><input type="${single ? 'radio' : 'checkbox'}" name="${single ? 'ql-package' + (it.group && '-' + it.group) : 'ql-addon'}" value="${it.id}"${checked && html` checked`}>
    <span class="ql-option-text"><span class="ql-strong">${it.name}</span>${it.detail && html`<span class="ql-muted ql-lines">${it.detail}</span>`}
    <span class="ql-muted ql-small">${metaText(q, it)}</span></span>
    <span class="ql-option-price" data-amount="${it.id}">${m(lineNet(it, qty))}</span></label>${it.qtyAdjust && qtyBox(it, qty)}</div>`;
}

function taxNote(q, it) {
  if (!isTaxed(q)) return '';
  return `${q.tax.inclusive ? 'includes ' : ''}${q.tax.mode === 'gst' ? 'GST' : q.tax.label} ${formatPercent(it.rate)}${q.tax.mode === 'gst' && it.cess ? ` + cess ${formatPercent(it.cess)}` : ''}`;
}

const breakTexts = (q, it) => it.breaks.map((b) => `${formatMoney(b.price, q.currency)} each from ${qtyText(b.from, it.unit)}`);

function metaText(q, it) {
  const bits = [];
  if (it.qtyAdjust) bits.push(`${formatMoney(it.price, q.currency)} each`, ...breakTexts(q, it));
  else if (it.qty !== 1000 || it.unit) bits.push(`${qtyText(it.qty, it.unit)} × ${formatMoney(it.price, q.currency)}`);
  if (it.discount) bits.push(`${formatPercent(it.discount)} off`);
  if (taxNote(q, it)) bits.push(taxNote(q, it));
  if (it.code && q.tax.mode === 'gst') bits.push(`HSN/SAC ${it.code}`);
  return bits.join(' · ');
}

/** Every chosen line with the sum so far, like the paper strip from an adding machine. */
export function renderTape(q, t) {
  const m = (n) => formatMoney(n, q.currency);
  let sum = 0;
  return html`<ol class="ql-tape">${t.lines.map((l) => {
    sum += l.net;
    return html`<li data-line="${l.id}"><span class="ql-tape-name">${l.item.name || 'Item without a name'}${l.item.qtyAdjust && ` (${qtyText(l.qty, l.item.unit)})`}</span><span class="ql-tape-add">+ ${m(l.net)}</span><span class="ql-tape-sum"><span class="ql-sr">Running total </span>${m(sum)}</span></li>`;
  })}</ol>`;
}

/** The part of the page that changes when the client ticks something. */
export function renderFigures(q, sel) {
  const t = computeTotals(q, sel);
  const m = (n) => formatMoney(n, q.currency);
  const row = (label, n, cls = '') => html`<div class="ql-row ${cls}"><dt>${label}</dt><dd>${m(n)}</dd></div>`;
  const s = t.scheme;
  const columns = s.type === 'intra' ? [['CGST', 'central'], [s.local, 'local']]
    : s.type === 'single' ? [[q.tax.label, 'single']] : s.type === 'none' ? [] : [['IGST', 'integrated']];
  if (t.lines.some((l) => l.cessRate)) columns.push(['Cess', 'cess']);
  const half = (r, key) => (key === 'cess' ? formatPercent(r.cessRate) : s.type === 'intra' ? unscale(r.rate * 5, 3) + '%' : formatPercent(r.rate));
  return html`<section class="ql-totals"><h2>Total for your selection</h2>${t.lines.length > 0 && renderTape(q, t)}<dl>
    ${row(t.inclusive ? 'Subtotal, tax included' : 'Subtotal', t.subtotal)}
    ${t.discount > 0 && row(q.discount.label || 'Discount', -t.discount)}
    ${(t.discount > 0 || t.inclusive) && !t.reverse && columns.length > 0 && row(t.inclusive ? 'Of which taxable value' : 'Taxable value', t.taxable)}
    ${!t.reverse && columns.map(([label, key]) => row(t.inclusive ? `Of which ${label}` : label, t[key]))}
    ${t.roundOff !== 0 && row('Round off', t.roundOff)}
    ${row('Total', t.total, 'ql-grand')}</dl>
    <p class="ql-words">${amountInWords(t.total, q.currency)}</p>
    ${t.reverse && html`<p class="ql-reverse"><strong>Tax is payable by you under reverse charge.</strong> It is not in the total. On this selection it comes to ${m(t.tax)}, which you pay to the government yourself.</p>`}</section>
    ${columns.length > 0 && t.lines.length > 0 && html`<section><h2>${t.reverse ? 'Tax you pay under reverse charge' : 'Tax by rate'}</h2><div class="ql-scroll" tabindex="0" role="region" aria-label="Tax by rate"><table class="ql-tax"><thead><tr><th>Rate</th><th>Taxable value</th>${columns.map(([label]) => html`<th>${label}</th>`)}<th>Total tax</th></tr></thead>
    <tbody>${t.byRate.map((r) => html`<tr><td>${formatPercent(r.rate)}</td><td>${m(r.taxable)}</td>${columns.map(([, key]) => html`<td>${m(r[key])}<span class="ql-muted ql-small"> at ${half(r, key)}</span></td>`)}<td>${m(r.tax)}</td></tr>`)}</tbody></table></div></section>`}
    ${t.milestones.length > 0 && html`<section><h2>Payments</h2><ol class="ql-milestones">${t.milestones.map((x) => html`<li><span><span class="ql-strong">${x.name}</span>${x.due && html`<span class="ql-muted">${x.due}</span>`}</span><span class="ql-muted">${formatPercent(x.percent)}</span><span class="ql-amount">${m(x.amount)}</span></li>`)}</ol></section>`}`;
}

/** The whole quote as markup. `q` must already be normalised. */
export function renderQuote(q, sel = defaultSelection(q)) {
  const gst = q.tax.mode === 'gst';
  const indian = gst || q.tax.mode === 'composition';
  const m = (n) => formatMoney(n, q.currency);
  const of = (kind) => q.items.filter((i) => i.kind === kind);
  const fixed = of('fixed');
  const addons = of('addon');
  return html`<article class="ql">
  <header class="ql-head"><div class="ql-brand">${q.logo && html`<img src="${q.logo}" alt="">`}<span class="ql-brand-name">${q.from.name}</span></div>
    <dl class="ql-meta"><div class="ql-number"><dt>Quote</dt><dd>${q.number || '—'}</dd></div>${q.date && html`<div><dt>Date</dt><dd>${showDate(q.date)}</dd></div>`}${q.validUntil && html`<div><dt>Valid until</dt><dd>${showDate(q.validUntil)}</dd></div>`}</dl></header>
  <div data-ql="notice" role="status"></div>
  <h1>${q.title || 'Quote'}</h1>
  <div class="ql-parties">${partyBlock('From', q.from, indian)}${partyBlock('For', q.to, indian)}</div>
  ${q.tax.mode === 'composition' && html`<p class="ql-strong">Composition taxable person, not eligible to collect tax on supplies.</p>`}
  ${gst && q.tax.placeOfSupply && html`<p class="ql-muted">Place of supply: ${stateName(q.tax.placeOfSupply)} (${q.tax.placeOfSupply})</p>`}
  ${q.scope.trim() && html`<section class="ql-prose"><h2>Scope</h2>${rich(q.scope)}</section>`}
  ${fixed.length > 0 && html`<section><h2>Included</h2><table class="ql-items"><thead><tr><th>Item</th><th>Quantity</th><th>Price</th><th>Amount</th></tr></thead>
  <tbody>${fixed.map((it) => html`<tr><td><span class="ql-strong">${it.name}</span>${it.detail && html`<span class="ql-muted ql-lines">${it.detail}</span>`}<span class="ql-muted ql-small">${[...breakTexts(q, it), it.discount && `${formatPercent(it.discount)} off`, taxNote(q, it), gst && it.code && `HSN/SAC ${it.code}`].filter(Boolean).join(' · ')}</span></td>
  <td data-label="Quantity">${it.qtyAdjust ? qtyBox(it, qtyOf(it, sel)) : qtyText(it.qty, it.unit)}</td><td data-label="Price"${it.breaks.length > 0 && html` data-price="${it.id}"`}>${m(priceAt(it, qtyOf(it, sel)))}</td><td data-label="Amount" class="ql-amount" data-amount="${it.id}">${m(lineNet(it, qtyOf(it, sel)))}</td></tr>`)}</tbody></table></section>`}
  ${packageGroupsOf(q).map((g) => html`<fieldset><legend>${g.title}</legend>${g.items.map((it) => optionCard(q, it, sel))}</fieldset>`)}
  ${addons.length > 0 && html`<fieldset><legend>Optional add-ons</legend>${addons.map((it) => optionCard(q, it, sel))}</fieldset>`}
  ${isTaxed(q) && html`<p class="ql-muted ql-small">${q.tax.inclusive ? 'Item prices include tax.' : 'Item prices are before tax.'}</p>`}
  <p class="ql-running" aria-live="polite"><span>Running total</span> <strong data-ql="running">${m(computeTotals(q, sel).total)}</strong></p>
  <div data-ql="figures">${renderFigures(q, sel)}</div>
  ${q.terms.trim() && html`<section class="ql-prose"><h2>Terms</h2>${rich(q.terms)}</section>`}
  <section class="ql-accept" data-ql="accept" hidden><h2>Reply to this quote</h2>
    <p>Choose your options above${q.items.some((i) => i.qtyAdjust) && ', set the quantities you want'}, pick a reply, add your name, then send this summary back. Nothing is sent until you send it yourself.</p>
    <div class="ql-reply" role="radiogroup" aria-label="Your reply">${[['accept', 'Accept'], ['changes', 'Ask for changes'], ['decline', 'Decline']].map(([v, label], i) => html`<label><input type="radio" name="ql-reply" value="${v}"${i === 0 && html` checked`}><span>${label}</span></label>`)}</div>
    <div class="ql-fields"><label>Your name<input type="text" data-ql="name" maxlength="120" autocomplete="name"></label><label><span data-ql="note-label">Note (optional)</span><textarea data-ql="note" rows="2" maxlength="1000"></textarea></label></div>
    <label>Summary to send<textarea readonly rows="12" data-ql="summary"></textarea></label>
    <div class="ql-actions"><button type="button" class="ql-primary" data-ql="copy">Copy summary</button><a class="ql-button" data-ql="mail" hidden>Open in email</a><button type="button" class="ql-button" data-ql="print">Print or save as PDF</button></div>
    <p data-ql="copied" role="status"></p>
    <p class="ql-muted ql-small">This summary records your reply. It is not a digital signature.</p></section>
  <footer class="ql-foot"><p>This is a quote, not a tax invoice.${isTaxed(q) && ' Tax is shown at the rates entered by the sender.'}</p><p>Checksum ${quoteChecksum(q)}</p></footer>
</article>`;
}

/** Black or white, whichever reads better on the accent colour. */
export function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff';
}
