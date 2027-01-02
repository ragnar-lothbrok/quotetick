import { normalizeQuote, buildReply, quoteChecksum, parseScaled, fitsQty, lineNet, priceAt, qtyOf, qtyText, formatMoney, computeTotals } from './core.js';
import { renderQuote, renderFigures, readableOn, showDate, qtyRange } from './render.js';

const localToday = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/** Put a live quote inside `root` (an element or a shadow root). */
export function mountQuote(root, q, { expectedChecksum = '', onChoice = () => {} } = {}) {
  root.innerHTML = String(renderQuote(q));
  const $ = (name) => root.querySelector(`[data-ql="${name}"]`);
  const article = root.querySelector('.ql');
  article.style.setProperty('--accent', q.accent);
  article.style.setProperty('--on-accent', readableOn(q.accent));

  const notices = [];
  if (expectedChecksum && expectedChecksum !== quoteChecksum(q)) notices.push('The contents of this file have changed since it was exported. Ask the sender for a fresh copy before you rely on it.');
  if (q.validUntil && q.validUntil < localToday()) notices.push(`This quote was valid until ${showDate(q.validUntil)}. Ask the sender whether it still stands.`);
  $('notice').textContent = notices.join(' ');

  const qty = {}; // the last quantity the client typed that fits, per item
  const selection = () => ({
    packages: [...root.querySelectorAll('input[type="radio"][name^="ql-package"]:checked')].map((e) => e.value),
    addons: [...root.querySelectorAll('input[name="ql-addon"]:checked')].map((e) => e.value),
    qty,
  });
  const onTape = () => new Set([...root.querySelectorAll('[data-line]')].map((e) => e.dataset.line));
  const redraw = () => {
    const before = onTape();
    const sel = selection();
    $('figures').innerHTML = String(renderFigures(q, sel));
    $('running').textContent = formatMoney(computeTotals(q, sel).total, q.currency);
    root.querySelectorAll('[data-line]').forEach((e) => e.classList.toggle('ql-new', !before.has(e.dataset.line)));
    onChoice(sel);
    refresh();
  };
  const summary = $('summary');
  const refresh = () => {
    const kind = root.querySelector('input[name="ql-reply"]:checked').value;
    $('note-label').textContent = { accept: 'Note (optional)', changes: 'What would you like changed?', decline: 'Reason (optional)' }[kind];
    summary.value = buildReply(q, selection(), { kind, name: $('name').value, note: $('note').value, when: showDate(localToday()) });
    if (/^[^\s@?&,;:<>"]+@[^\s@?&,;:<>"]+$/.test(q.from.email)) {
      const subject = `${{ accept: 'Acceptance of', changes: 'Changes wanted to', decline: 'Declined:' }[kind]} quote ${q.number}`;
      $('mail').href = `mailto:${encodeURIComponent(q.from.email).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary.value.replace(/\n/g, '\r\n'))}`;
      $('mail').hidden = false;
    }
  };
  $('accept').hidden = false;
  refresh();

  article.addEventListener('change', (e) => {
    if (/^ql-(package|addon)/.test(e.target.name)) redraw();
    else if (e.target.name === 'ql-reply') refresh();
  });
  article.addEventListener('input', (e) => {
    if (e.target === $('name') || e.target === $('note')) return refresh();
    const it = q.items.find((i) => i.qtyAdjust && i.id === e.target.dataset.qty);
    if (!it) return;
    const typed = parseScaled(e.target.value, 3);
    const ok = fitsQty(it, typed);
    if (ok) qty[it.id] = typed;
    const inForce = qtyOf(it, { qty });
    e.target.setAttribute('aria-invalid', String(!ok));
    root.querySelector(`[data-qty-msg="${it.id}"]`).textContent = ok ? '' : `Enter ${it.qtyStep === 1000 ? 'a whole number' : 'a quantity'} from ${qtyRange(it)}. The total still uses ${qtyText(inForce, it.unit)}.`;
    root.querySelector(`[data-amount="${it.id}"]`).textContent = formatMoney(lineNet(it, inForce), q.currency);
    const each = root.querySelector(`[data-price="${it.id}"]`);
    if (each) each.textContent = formatMoney(priceAt(it, inForce), q.currency);
    redraw();
  });
  $('print').addEventListener('click', () => window.print());
  $('copy').addEventListener('click', async () => {
    let done = false;
    try { await navigator.clipboard.writeText(summary.value); done = true; } catch {
      // Some browsers block the clipboard API for files opened from disk.
      summary.focus(); summary.select();
      try { done = document.execCommand('copy'); } catch { /* handled below */ }
    }
    $('copied').textContent = done ? 'Copied. Paste it into an email or message to the sender.' : 'Copying was blocked. The text is selected, so copy it by hand.';
    if (!done) { summary.focus(); summary.select(); }
  });
}

/** Entry point for an exported file. */
export function bootQuoteFile() {
  const data = JSON.parse(document.getElementById('quote-data').textContent);
  mountQuote(document.getElementById('quote'), normalizeQuote(data.quote), { expectedChecksum: String(data.checksum || 'missing') });
}
