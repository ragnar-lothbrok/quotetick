import { CURRENCIES, STATES, OUTSIDE_INDIA, LIMITS, normalizeQuote, findIssues, parseScaled, unscale, formatMoney, quoteChecksum, checkAcceptance, roomFor, tooManyRows, clientChoices, itemChoices, qtyText, computeTotals, isTaxed, defaultSelection, saveToBook, itemLabel, REPLIES, trimSent, normalizeReplies } from './core.js';
import { html, renderTape, showDate } from './render.js';
import { LANGUAGES } from './words.js';
import { mountQuote } from './viewer.js';
import { buildQuoteFile, fileName } from './export.js';
import { sampleQuote } from './sample.js';
import { BACKUP, sealBackup, openBackup, mergeBackup, looksLikeBackup } from './backup.js';
import { readItems } from './paste.js';
import { themeChoice, readStore, takeOver, nextNumber, nextRevision } from './store.js';

export function startEditor(assets) {
  const KEY = 'quotetick.v1';
  const byId = (id) => document.getElementById(id);
  const form = byId('form');
  const preview = byId('preview');
  const shadow = preview.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(assets.css);
  shadow.adoptedStyleSheets = [sheet];
  const page = document.createElement('div');
  shadow.append(page);

  let store = readStore(null);
  let q;

  // ---------- storage ----------
  function load() {
    try {
      store = readStore(JSON.parse(localStorage.getItem(KEY)));
    } catch { say('Saved drafts could not be read, so this is a fresh start.', true); }
    if (!store.drafts[store.current]) store.current = Object.keys(store.drafts)[0] || '';
    if (!store.current) addDraft(sampleQuote());
    q = store.drafts[store.current];
  }
  let following = false; // true while showing what another tab saved, which must not be saved back
  function save() {
    if (following) return true;
    store.drafts[store.current] = q;
    try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch {
      say('This browser could not save the draft. Use More, then Save draft as JSON, to keep a copy.', true);
      return false;
    }
  }
  function freshId() {
    let id;
    do { id = 'd' + Math.random().toString(36).slice(2, 9); } while (store.drafts[id]);
    return id;
  }
  function addDraft(raw) {
    const id = freshId();
    store.drafts[id] = normalizeQuote(raw);
    store.current = id;
    q = store.drafts[id];
  }
  let undo = null; // the store as it was before the last removal, until something else changes
  function dropUndo() { undo = null; byId('undo').hidden = true; }
  /** Remove something, and offer to put it back. */
  function removing(message, run) {
    store.drafts[store.current] = q;
    const before = JSON.stringify(store);
    run();
    say(message);
    undo = before;
    byId('undo').hidden = false;
  }
  const numbers = () => [...Object.values(store.drafts), ...store.sent].map((x) => x.number);
  function say(message, bad = false) {
    byId('status-text').textContent = message;
    byId('status').className = bad ? 'bad' : '';
  }
  const localIso = (days = 0) => { const d = new Date(); d.setDate(d.getDate() + days); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const blank = () => ({
    number: nextNumber(q?.number || '', numbers()),
    date: localIso(), validUntil: localIso(15), currency: q?.currency || 'INR', from: q?.from, logo: q?.logo, accent: q?.accent, language: q?.language,
    tax: { ...q?.tax, placeOfSupply: '', forceInter: false }, items: [{ kind: 'fixed' }], milestones: [], terms: q?.terms, roundTotal: q?.roundTotal,
  });

  // ---------- form ----------
  const digits = () => CURRENCIES[q.currency].digits;
  const scale = { money: () => digits(), qty: () => 3, pct: () => 2, cess: () => 2 };
  const cap = { money: LIMITS.money, qty: LIMITS.qty, pct: 10000, cess: 50000 };
  const get = (path) => path.split('.').reduce((o, k) => o[k], q);
  const set = (path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], q)[last] = v; };

  const field = (label, path, { cls = '', type = 'text', hint = '', max = 300 } = {}) => html`<label class="${cls}">${label}<input type="${type}" data-p="${path}" value="${get(path)}" maxlength="${max}">${hint && html`<span class="hint">${hint}</span>`}</label>`;
  const number = (label, path, kind, cls = 'w2') => html`<label class="${cls}">${label}<input type="text" inputmode="decimal" class="num" data-p="${path}" data-n="${kind}" value="${unscale(get(path), scale[kind]())}"></label>`;
  const area = (label, path, rows, hint = '') => html`<label class="w6">${label}<textarea data-p="${path}" rows="${rows}">${'\n'}${get(path)}</textarea>${hint && html`<span class="hint">${hint}</span>`}</label>`;
  const select = (label, path, options, cls = '') => html`<label class="${cls}">${label}<select data-p="${path}">${options.map(([v, l]) => html`<option value="${v}"${get(path) === v && html` selected`}>${l}</option>`)}</select></label>`;
  const check = (label, path) => html`<label class="check w6"><input type="checkbox" data-p="${path}"${get(path) && html` checked`}><span>${label}</span></label>`;
  const stateOptions = (extra = []) => [['', 'Choose'], ...Object.entries(STATES).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => [c, `${n} (${c})`]), ...extra];

  function partyFields(key, title, gst) {
    return html`<section><h2>${title}</h2><div class="grid">
      ${field(key === 'from' ? 'Business name' : 'Client name', key + '.name')}${field('Contact person', key + '.contact')}
      ${field('Email', key + '.email', { type: 'email' })}${field('Phone', key + '.phone', { type: 'tel' })}
      ${area('Address', key + '.address', 2)}
      ${gst && select(key === 'from' ? 'Your state' : 'Client state', key + '.state', stateOptions())}
      ${gst && field(key === 'from' ? 'Your GSTIN' : 'Client GSTIN (optional)', key + '.gstin', { max: 20 })}
      ${key === 'to' && copyPicker('client', 'Fill in from a saved client or another draft', clientChoices(store.drafts, store.current, store.book.clients))}</div>
      ${key === 'to' && html`<div class="row-actions"><button type="button" data-act="save-client">Save this client</button></div>`}
      ${key === 'from' && html`<div class="grid"><div><label>Logo<input type="file" data-logo accept="image/png,image/jpeg,image/webp,image/gif"></label>${q.logo && html`<div class="logo"><img src="${q.logo}" alt="Current logo"><button type="button" data-act="remove-logo">Remove logo</button></div>`}</div>
      <label>Accent colour<input type="color" data-p="accent" value="${q.accent}"></label></div>`}</section>`;
  }

  // Saved clients or items, and ones found in the other drafts. Choosing one copies it into this draft.
  const copyPicker = (what, label, choices, extra = '') => {
    const part = (name, rows) => rows.length > 0 && html`<optgroup label="${name}">${rows.map((c) => html`<option value="${c.key}">${c.label}</option>`)}</optgroup>`;
    return choices.length > 0 && html`<label class="w6">${label}<select data-copy="${what}" data-kind="${extra}"><option value="">Choose</option>${part('Saved', choices.filter((c) => c.saved))}${part('From other drafts', choices.filter((c) => !c.saved))}</select></label>`;
  };

  function itemFields(it, i) {
    const p = `items.${i}.`;
    const what = { fixed: 'item', addon: 'add-on', package: 'package' }[it.kind];
    return html`<div class="item" data-item="${it.id}"><div class="grid">
      ${field('Name', p + 'name', { cls: 'w4' })}
      ${number(q.tax.inclusive && isTaxed(q) ? 'Price each, with tax' : 'Price each', p + 'price', 'money')}
      ${field('Description', p + 'detail', { cls: 'w6', max: 2000 })}
      ${number('Quantity', p + 'qty', 'qty')}${field('Unit (optional)', p + 'unit', { cls: 'w2', max: 20 })}${number('Discount %', p + 'discount', 'pct')}
      ${isTaxed(q) && number('Tax rate %', p + 'rate', 'pct')}${q.tax.mode === 'gst' && html`${field('HSN/SAC (optional)', p + 'code', { cls: 'w2', max: 12 })}${cessOpen() && number('Cess %', p + 'cess', 'cess')}`}
      ${check('The client can change the quantity', p + 'qtyAdjust')}
      ${it.qtyAdjust && html`${number('Lowest quantity', p + 'qtyMin', 'qty')}${number('Highest quantity', p + 'qtyMax', 'qty')}${number('In steps of', p + 'qtyStep', 'qty')}
        ${it.breaks.map((b, n) => html`<div class="break">${number('From quantity', `${p}breaks.${n}.from`, 'qty')}${number('Price each', `${p}breaks.${n}.price`, 'money')}<button type="button" data-act="remove-break" data-i="${i}" data-n="${n}" aria-label="Remove the price from ${unscale(b.from, 3)}">Remove</button></div>`)}
        <div class="w6"><button type="button" data-act="add-break" data-i="${i}">Add a lower price for more</button></div>`}</div>
      <div class="item-foot">${it.kind === 'fixed' ? html`<span></span>` : html`<label class="check"><input type="checkbox" data-pick="${i}"${it.selected && html` checked`}><span>${it.kind === 'package' ? 'Selected to start with' : 'Ticked to start with'}</span></label>`}
      <div><button type="button" data-act="save-item" data-i="${i}" aria-label="Save ${it.name || what} to the price list">Save to price list</button><button type="button" data-act="up" data-i="${i}" aria-label="Move ${it.name || what} up">Move up</button><button type="button" data-act="remove-item" data-i="${i}" aria-label="Remove ${it.name || what}">Remove</button></div></div></div>`;
  }

  const rowsOf = (kind, groupId = '') => q.items.map((it, i) => [it, i]).filter(([it]) => it.kind === kind && (it.group || '') === groupId);
  const copyItem = (kind) => html`<div class="grid">${copyPicker('item', 'Or copy one from the price list or another draft', itemChoices(store.drafts, store.current, q.currency, store.book.items), kind)}</div>`;

  const pasteButton = (kind) => html`<button type="button" data-act="paste" data-kind="${kind}">Paste from a spreadsheet</button>`;

  function group(kind, title, add, hint) {
    return html`<section><h2>${title}</h2>${hint && html`<p class="hint">${hint}</p>`}${rowsOf(kind).map(([it, i]) => itemFields(it, i))}
      <div class="row-actions"><button type="button" data-act="add-item" data-kind="${kind}">${add}</button>${pasteButton(kind)}</div>${copyItem(kind)}</section>`;
  }

  function packageSections() {
    const first = rowsOf('package');
    const more = q.packageGroups.length > 0;
    return html`<section><h2>Packages</h2><p class="hint">${more ? 'The client picks exactly one package from each group.' : 'The client picks exactly one of these.'}</p>
      ${(first.length > 0 || more) && html`<div class="grid">${field(more ? 'Heading of the first group' : 'Heading', 'packageTitle', { cls: 'w6' })}</div>`}
      ${first.map(([it, i]) => itemFields(it, i))}
      <div class="row-actions"><button type="button" data-act="add-item" data-kind="package" data-group="">Add a package</button>${pasteButton('package')}</div>${copyItem('package')}
      ${q.packageGroups.map((g, n) => html`<div class="pgroup" data-group-box="${g.id}"><div class="grid">${field('Heading of this group', `packageGroups.${n}.title`, { cls: 'w6' })}</div>
        ${rowsOf('package', g.id).map(([it, i]) => itemFields(it, i))}
        <div class="row-actions"><button type="button" data-act="add-item" data-kind="package" data-group="${g.id}">Add a package to this group</button><button type="button" data-act="remove-group" data-i="${n}">Remove this group and its packages</button></div></div>`)}
      ${first.length > 0 && html`<div class="row-actions pgroup"><button type="button" data-act="add-group">Add another group of packages</button><span class="hint">For a second choice, such as a hosting plan next to a design package.</span></div>`}</section>`;
  }

  const cessOpen = () => q.tax.mode === 'gst' && (cessFor === store.current || q.items.some((it) => it.cess > 0));
  let cessFor = ''; // the draft whose cess boxes are open, even if every rate is still 0
  function renderForm() {
    const active = document.activeElement?.dataset?.p;
    const gst = q.tax.mode === 'gst';
    const indian = gst || q.tax.mode === 'composition';
    form.innerHTML = String(html`<p class="sheet-name">Your copy<span>Fill this in. The client's sheet and the running total follow as you type.</span></p>
      <section class="issues" id="issues" aria-live="polite"></section>
      <section><h2>Quote</h2><div class="grid">${field('Title', 'title', { cls: 'w4' })}${field('Quote number', 'number', { cls: 'w2', max: 60 })}
        ${field('Date', 'date', { type: 'date', cls: 'w2' })}${field('Valid until', 'validUntil', { type: 'date', cls: 'w2' })}${select('Currency', 'currency', Object.keys(CURRENCIES).map((c) => [c, c]), 'w2')}
        ${select('Language of the quote', 'language', Object.entries(LANGUAGES), 'w2')}</div>
        ${q.language !== 'en' && html`<p class="hint">The headings and buttons on the client's quote are in ${LANGUAGES[q.language]}. What you type is not translated, and the summary the client sends back stays in English. This ${LANGUAGES[q.language]} wording has not been checked by a language reviewer, so read it before you send.</p>`}</section>
      ${partyFields('from', 'Your business', indian)}${partyFields('to', 'Client', indian)}
      <section><h2>Tax</h2><div class="grid">${select('Tax type', 'tax.mode', [['gst', 'Indian GST'], ['composition', 'Indian GST, composition scheme'], ['single', 'VAT, sales tax or other single tax'], ['none', 'No tax']], 'w6')}
        ${gst && html`${select('Place of supply', 'tax.placeOfSupply', stateOptions([[OUTSIDE_INDIA, 'Outside India (96)']]), 'w6')}${check('Use IGST even within one state (for example, a supply to an SEZ unit)', 'tax.forceInter')}
          ${check('The client pays the tax under reverse charge', 'tax.reverse')}
          <label class="check w6"><input type="checkbox" data-cess${cessOpen() && html` checked`}><span>Some items carry cess as a percentage</span></label>`}
        ${q.tax.mode === 'single' && field('Name of the tax', 'tax.label', { max: 30 })}
        ${isTaxed(q) && !q.tax.reverse && check('The prices I type already include tax', 'tax.inclusive')}
        ${check('Round the total to a whole ' + CURRENCIES[q.currency].major[0].toLowerCase(), 'roundTotal')}</div>
        ${isTaxed(q) && html`<p class="hint">You enter the rate on each item. Quotetick does not know which rate or place of supply is right for your work.</p>`}
        ${q.tax.mode === 'composition' && html`<p class="hint">No tax is added. The quote carries the words "Composition taxable person, not eligible to collect tax on supplies".</p>`}
        ${(q.tax.mode === 'composition' || q.tax.reverse || cessOpen()) && html`<p class="hint">How Quotetick handles cess, reverse charge and the composition scheme has not been reviewed by a tax professional. Check with yours before you send the quote.</p>`}
        ${isTaxed(q) && q.tax.inclusive && !q.tax.reverse && html`<p class="hint">The tax is worked back out of each price. The taxable value is whatever is left, so the client pays exactly the price you typed.</p>`}</section>
      <section><h2>Scope</h2><div class="grid">${area('What you will do', 'scope', 8, 'Leave a blank line between paragraphs. Start a line with "- " for a bullet.')}</div></section>
      ${group('fixed', 'Included items', 'Add an item', '')}
      ${packageSections()}
      ${group('addon', 'Optional add-ons', 'Add an add-on', 'The client can tick any number of these.')}
      <section><h2>Discount on the whole quote</h2><div class="grid">${select('Type', 'discount.type', [['none', 'No discount'], ['percent', 'Percentage'], ['amount', 'Fixed amount']], 'w2')}
        ${q.discount.type !== 'none' && html`${number(q.discount.type === 'percent' ? 'Percent' : 'Amount', 'discount.value', q.discount.type === 'percent' ? 'pct' : 'money')}${field('Label', 'discount.label', { cls: 'w2', max: 80 })}`}</div>
        ${q.discount.type !== 'none' && html`<p class="hint">${q.tax.inclusive && isTaxed(q) ? 'Taken off the tax-inclusive prices and shared across the chosen items by value. Tax is worked out on what is left.' : 'Taken off before tax and shared across the chosen items by value.'}</p>`}</section>
      <section><h2>Payment milestones</h2>${q.milestones.map((x, i) => html`<div class="item"><div class="grid">${field('Milestone', `milestones.${i}.name`, { cls: 'w2' })}${field('When', `milestones.${i}.due`, { cls: 'w2' })}${number('Share %', `milestones.${i}.percent`, 'pct')}</div>
        <div class="item-foot"><span></span><div><button type="button" data-act="remove-milestone" data-i="${i}" aria-label="Remove ${x.name || 'milestone'}">Remove</button></div></div></div>`)}
        <div class="row-actions"><button type="button" data-act="add-milestone">Add a milestone</button></div></section>
      <section><h2>Terms</h2><div class="grid">${area('Terms', 'terms', 5)}</div></section>`);
    if (active) form.querySelector(`[data-p="${CSS.escape(active)}"]`)?.focus();
  }

  function issues() {
    const { errors, warnings } = findIssues(normalizeQuote(q));
    const bad = form.querySelectorAll('[aria-invalid=true]').length;
    // Normalising would quietly widen the limits to fit, so look at what was typed.
    for (const it of q.items) {
      if (it.qtyAdjust && (it.qty < it.qtyMin || it.qty > it.qtyMax)) errors.push(`The quantity of ${it.name.trim() || 'an item'} is outside the lowest and highest quantity you set for the client.`);
      const starts = it.breaks.map((b) => b.from);
      if (starts.includes(0) || new Set(starts).size < starts.length) errors.push(`Each lower price of ${it.name.trim() || 'an item'} needs its own quantity to start from.`);
    }
    if (bad) errors.unshift(`${bad === 1 ? 'One number' : bad + ' numbers'} could not be read. Look for the red field${bad === 1 ? '' : 's'}.`);
    return { errors, warnings };
  }
  let timer;
  let doomed = ''; // the draft the delete dialog was opened for
  function update(now = false) {
    clearTimeout(timer);
    const run = () => {
      const clean = normalizeQuote(q);
      const { errors, warnings } = issues();
      byId('issues').innerHTML = String(errors.length + warnings.length === 0 ? html`<p>Ready to send.</p>` : html`<h2>${errors.length ? 'Before you send this' : 'Worth a look'}</h2><ul>${errors.map((e) => html`<li class="err">${e}</li>`)}${warnings.map((w) => html`<li>${w}</li>`)}</ul>`);
      const top = preview.scrollTop;
      mountQuote(page, clean, { onChoice: (sel) => drawTape(clean, sel) });
      drawTape(clean, defaultSelection(clean));
      preview.scrollTop = top;
      drawDrafts();
      save();
    };
    if (now) run(); else timer = setTimeout(run, 200);
  }
  function drawTape(clean, sel) {
    const t = computeTotals(clean, sel);
    const m = (n) => formatMoney(n, clean.currency);
    byId('tape').innerHTML = String(html`<h2>Running total</h2>
      ${t.total === 0 ? html`<p>Nothing on the tape yet. Each price you add, and each box the client ticks, prints a line here.</p>` : renderTape(clean, t)}
      <dl>${t.discount > 0 && html`<div><dt>${clean.discount.label || 'Discount'}</dt><dd>${m(-t.discount)}</dd></div>`}
      ${t.scheme.type !== 'none' && html`<div><dt>${t.reverse ? 'Tax, paid by the client directly' : t.inclusive ? 'Tax, included' : 'Tax'}</dt><dd>${m(t.tax)}</dd></div>`}
      ${t.roundOff !== 0 && html`<div><dt>Round off</dt><dd>${m(t.roundOff)}</dd></div>`}
      <div class="tape-total"><dt>Total</dt><dd>${m(t.total)}</dd></div></dl>`);
  }
  function applyTheme() {
    if (store.theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = store.theme;
    byId('theme').value = store.theme;
  }
  function drawDrafts() {
    byId('draft').innerHTML = String(html`${Object.entries(store.drafts).map(([id, d]) => html`<option value="${id}"${id === store.current && html` selected`}>${[d.number, d.to.name || d.title].filter(Boolean).join(' - ') || 'Untitled quote'}</option>`)}`);
  }
  const redraw = () => { renderForm(); update(true); };

  // ---------- editing ----------
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    const el = e.target;
    const path = el.dataset.p;
    dropUndo();
    if (!path || el.tagName === 'SELECT') return;
    if (el.dataset.n) {
      const n = el.value.trim() === '' ? 0 : parseScaled(el.value, scale[el.dataset.n]());
      const ok = n !== null && n <= cap[el.dataset.n];
      el.setAttribute('aria-invalid', String(!ok));
      if (ok) set(path, n);
    } else set(path, el.type === 'checkbox' ? el.checked : el.value);
    update();
  });
  form.addEventListener('change', async (e) => {
    const el = e.target;
    dropUndo();
    if (el.dataset.logo !== undefined) return readLogo(el.files[0]);
    if (el.dataset.pick) {
      const it = q.items[el.dataset.pick];
      if (it.kind === 'package') q.items.forEach((x) => { if (x.kind === 'package' && x.group === it.group) x.selected = x === it; });
      else it.selected = el.checked;
      return redraw();
    }
    if (el.dataset.copy) return copyFrom(el);
    if (el.dataset.cess !== undefined) {
      cessFor = el.checked ? store.current : '';
      if (!cessFor) q.items.forEach((it) => { it.cess = 0; });
      return redraw();
    }
    if (el.type === 'checkbox' && el.dataset.p) {
      // Ticking a box can show or hide other fields.
      if (el.checked && el.dataset.p.endsWith('.qtyAdjust')) {
        const it = q.items[el.dataset.p.split('.')[1]];
        it.qtyMin = it.qty >= 1000 && it.qty % 1000 === 0 ? 1000 : it.qty;
        it.qtyMax = it.qty;
        it.qtyStep = 1000;
      }
      if (el.checked && el.dataset.p === 'tax.reverse') q.tax.inclusive = false;
      return redraw();
    }
    if (el.tagName !== 'SELECT') return;
    if (el.dataset.p === 'currency') {
      // Prices are stored in minor units, so keep the typed figure when the number of decimals changes.
      const change = CURRENCIES[el.value].digits - digits();
      const conv = (n) => Math.min(LIMITS.money, change < 0 ? Math.round(n / 10 ** -change) : n * 10 ** change);
      if (change) { q.items.forEach((it) => { it.price = conv(it.price); it.breaks.forEach((b) => { b.price = conv(b.price); }); }); if (q.discount.type === 'amount') q.discount.value = conv(q.discount.value); }
    }
    if (el.dataset.p === 'tax.mode' && el.value !== 'gst') q.tax.reverse = false;
    if (el.dataset.p === 'discount.type') q.discount.value = 0;
    set(el.dataset.p, el.value);
    if (el.dataset.p === 'to.state' && !q.tax.placeOfSupply) q.tax.placeOfSupply = el.value;
    redraw();
  });
  /** Start a draft from an earlier version, under the next revision number. */
  function revise(from) {
    const number = nextRevision(from.number, numbers());
    const clean = normalizeQuote(from);
    // Keep the validity as long as it was, counted from today.
    const days = clean.date && clean.validUntil ? Math.max(0, Math.round((new Date(clean.validUntil) - new Date(clean.date)) / 864e5)) : null;
    addDraft({ ...clean, number, date: localIso(), validUntil: days === null ? clean.validUntil : localIso(days) });
    say(`This is a new draft${number && `, ${number}`}. The earlier version is not changed.`);
    redraw();
  }
  function copyFrom(el) {
    if (el.dataset.copy === 'client') {
      const found = clientChoices(store.drafts, store.current, store.book.clients).find((c) => c.key === el.value);
      if (!found) return;
      q.to = found.party;
      if (!q.tax.placeOfSupply) q.tax.placeOfSupply = q.to.state;
      say(`Copied the details of ${found.party.name}. Check that the place of supply is still right.`);
      return redraw();
    }
    const found = itemChoices(store.drafts, store.current, q.currency, store.book.items).find((c) => c.key === el.value);
    if (!found) return;
    if (!roomFor(q.items)) return say(`A quote can have up to ${LIMITS.rows} items.`, true);
    const kind = el.dataset.kind;
    const id = newId(kind);
    q.items.push({ ...found.item, id, kind, group: '', selected: kind === 'fixed' });
    q = store.drafts[store.current] = normalizeQuote(q);
    say(`Copied ${found.item.name}. Check its price and tax rate.`);
    redraw();
    form.querySelector(`[data-item="${id}"] input`).focus();
  }
  async function readLogo(file) {
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 480 / bmp.width, 200 / bmp.height);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/png');
      if (url.length > LIMITS.logo) throw new Error('large');
      q.logo = url; say('Logo added.'); redraw();
    } catch { say('That image could not be used. Try a PNG or JPEG.', true); }
  }

  const sentBy = (sum) => store.sent.find((x) => quoteChecksum(x) === sum);
  /** Write down the answer to a sent quote. */
  function note(copy, reply) {
    store.replies = normalizeReplies({ ...store.replies, [quoteChecksum(copy)]: { on: localIso(), ...reply } }, store.sent);
    return save();
  }
  function drawSent(message = '') {
    const rows = store.sent.map((x) => ({ x, sum: quoteChecksum(x), reply: store.replies[quoteChecksum(x)] || { status: 'waiting' } }));
    const count = (s) => rows.filter((r) => r.reply.status === s).length;
    byId('sent-list').innerHTML = String(rows.length === 0 ? html`<p class="hint">Nothing sent yet. Each quote you download is listed here, so you can follow the reply.</p>` : html`<p>${Object.entries(REPLIES).filter(([k]) => count(k)).map(([k, label]) => `${label}: ${count(k)}`).join(' · ')}</p>
      <ul class="ledger">${rows.map(({ x, sum, reply }) => html`<li><span><strong>${x.number || 'No number'}</strong> ${x.to.name}<br><span class="hint">${[x.title, formatMoney(reply.total ?? computeTotals(x).total, x.currency), x.date && showDate(x.date),
        reply.status === 'waiting' && x.validUntil && x.validUntil < localIso() && 'past its valid date'].filter(Boolean).join(' · ')}</span>${reply.status !== 'waiting' && html`<br><span class="hint">${REPLIES[reply.status]}${reply.on && ' on ' + showDate(reply.on)}${reply.note && ': ' + reply.note}</span>`}</span>
        <label><span class="sr">Reply to ${x.number || x.to.name}</span><select data-reply="${sum}">${Object.entries(REPLIES).map(([k, label]) => html`<option value="${k}"${k === reply.status && html` selected`}>${label}</option>`)}</select></label>
        <button type="button" data-act="sent-open" data-sum="${sum}" aria-label="Revise ${x.number || x.to.name}">Revise</button>
        <button type="button" data-act="sent-remove" data-sum="${sum}" aria-label="Remove ${x.number || x.to.name} from the list">Remove</button></li>`)}</ul>`);
    byId('sent-msg').textContent = message;
  }
  let pasteKind = 'fixed';
  function drawPaste() {
    const typed = byId('paste-rows').value;
    const { items, problems, ignored } = readItems(typed, q.currency);
    const over = q.items.length + items.length - LIMITS.rows;
    if (over > 0) problems.unshift(`A quote can have up to ${LIMITS.rows} items. This is ${over} too many.`);
    byId('paste-out').innerHTML = String(!typed.trim() ? '' : problems.length ? html`<p class="err">Nothing will be added until this is put right:</p><ul>${problems.slice(0, 8).map((x) => html`<li>${x}</li>`)}${problems.length > 8 && html`<li>And ${problems.length - 8} more.</li>`}</ul>`
      : html`<div class="scroll"><table><thead><tr><th>Name</th><th>Quantity</th><th>Price each</th>${isTaxed(q) && html`<th>Tax</th>`}</tr></thead><tbody>${items.slice(0, 6).map((it) => html`<tr><td>${it.name}</td><td>${qtyText(it.qty, it.unit)}</td><td>${formatMoney(it.price, q.currency)}</td>${isTaxed(q) && html`<td>${it.rate === null ? 'not given' : unscale(it.rate, 2) + '%'}</td>`}</tr>`)}</tbody></table></div>
        ${items.length > 6 && html`<p class="hint">And ${items.length - 6} more.</p>`}${ignored.length > 0 && html`<p class="hint">Columns left out: ${ignored.join(', ')}.</p>`}`);
    byId('paste-go').textContent = items.length && !problems.length ? `Add ${items.length === 1 ? 'one item' : items.length + ' items'}` : 'Add items';
    byId('paste-go').disabled = !items.length || problems.length > 0;
  }
  function drawBook(note = '') {
    const list = (what, title, empty, label) => html`<h3>${title}</h3>${store.book[what].length ? html`<ul class="ledger">${store.book[what].map((x, i) => html`<li><span>${label(x)}</span><button type="button" data-act="forget" data-list="${what}" data-i="${i}" aria-label="Remove ${x.name}">Remove</button></li>`)}</ul>` : html`<p class="hint">${empty}</p>`}`;
    byId('book-list').innerHTML = String(html`${list('clients', 'Clients', 'None yet. Fill in a client on a quote and choose Save this client.', (p) => [p.name, p.contact].filter((s) => s.trim()).join(', '))}
      ${list('items', 'Price list', 'None yet. Choose Save to price list under any item.', (it) => itemLabel(it, it.currency))}`);
    byId('book-msg').textContent = note;
  }

  // ---------- actions ----------
  function download(name, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function blocked() {
    const { errors } = issues();
    if (errors.length) { say('Not ready yet: ' + errors[0], true); show('edit'); byId('issues').scrollIntoView({ block: 'center' }); }
    return errors.length > 0;
  }
  function show(view) {
    document.querySelector('.work').dataset.show = view;
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  }
  const newId = (kind) => { const l = { fixed: 'f', package: 'p', addon: 'a' }[kind]; let n = 1; while (q.items.some((i) => i.id === l + n)) n++; return l + n; };

  const actions = {
    new() { addDraft(blank()); say('Started a new quote with your business details.'); redraw(); },
    duplicate() { addDraft({ ...q, number: nextNumber(q.number, numbers()) }); say('Duplicated, with the next quote number. You are editing the copy.'); redraw(); },
    revise() { revise(q); },
    undo() {
      if (!undo) return;
      store = readStore(JSON.parse(undo));
      q = store.drafts[store.current];
      dropUndo(); save(); drawBook(); drawSent(); redraw(); say('Put back.');
    },
    sample() { addDraft(sampleQuote()); say('Added the sample quote.'); redraw(); },
    import() { byId('import-file').click(); },
    'save-json'() { const c = normalizeQuote(q); download(fileName(c, 'json'), 'application/json', JSON.stringify(c, null, 2)); },
    delete() { doomed = store.current; byId('confirm-text').textContent = `"${byId('draft').selectedOptions[0].textContent}" will be removed from this browser. You can undo this until you change something else.`; byId('confirm').returnValue = ''; byId('confirm').showModal(); },
    export() {
      if (blocked()) return;
      const c = normalizeQuote(q);
      download(fileName(c, 'html'), 'text/html', buildQuoteFile(c, assets));
      const sum = quoteChecksum(c);
      store.sent = trimSent([c, ...store.sent.filter((x) => quoteChecksum(x) !== sum)]);
      store.replies = normalizeReplies(store.replies, store.sent);
      if (save()) say(`Downloaded. Its checksum is ${sum}, and a copy is kept under Sent quotes for checking the reply.`);
    },
    open() {
      if (blocked()) return;
      const url = URL.createObjectURL(new Blob([buildQuoteFile(q, assets)], { type: 'text/html' }));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
    verify() { byId('verdict').textContent = ''; byId('verify').showModal(); },
    'run-verify'() {
      const r = checkAcceptance(store.sent, normalizeQuote(q), byId('pasted').value);
      // A reply to a quote you downloaded is noted in the list of sent quotes.
      const status = { match: 'accepted', changes: 'changes', declined: 'declined' }[r.status];
      const noted = status && r.source === 'download' && note(r.copy, { status, total: r.total ?? null, note: r.note ?? '' });
      const line = noted && html`<p>Marked as "${REPLIES[status]}" under Sent quotes.</p>`;
      const said = r.note ? html`<p>They wrote: ${r.note}</p>` : html`<p>They did not write anything with it.</p>`;
      const against = r.source === 'download' ? 'a quote you downloaded' : 'the draft that is open';
      byId('verdict').innerHTML = String({
        match: () => html`<strong class="good">This matches ${against}.</strong><p>${r.copy.number} for ${r.copy.to.name}: ${formatMoney(r.total, r.copy.currency)}</p><ul>${r.lines.map((l) => html`<li>${l.item.name}${l.item.qtyAdjust && ` (${qtyText(l.qty, l.item.unit)})`}</li>`)}</ul>${line}`,
        changes: () => html`<strong>The client wants changes to ${against}.</strong><p>${r.copy.number} for ${r.copy.to.name}</p>${said}${line}`,
        declined: () => html`<strong>The client declined ${against}.</strong><p>${r.copy.number} for ${r.copy.to.name}</p>${said}${line}`,
        mismatch: () => html`<strong class="bad">This does not match ${against}.</strong><ul>${r.problems.map((x) => html`<li>${x}</li>`)}</ul>`,
        'no-code': () => html`<strong class="bad">No check code was found.</strong><p>Paste the whole summary, including the last line that starts with "Check code".</p>`,
        'not-found': () => html`<strong class="bad">The original quote was not found, so nothing was compared.</strong>
          <p>No downloaded quote in this browser has the checksum ${r.checksum}, and neither does the open draft.</p>
          ${r.sameNumber && html`<p>You do have a quote numbered ${r.sameNumber}, but its contents are different. The client may have an earlier version, or the file or check code may have been changed.</p>`}
          <p>This browser keeps up to ${LIMITS.sent} downloads. If you have the file you sent, import it from the More menu and check again.</p>`,
      }[r.status]());
    },
    'save-client'() {
      if (!q.to.name.trim()) return say('Add the client name first.', true);
      const result = saveToBook(store.book, 'clients', q.to);
      if (result === 'full') return say(`The list is full at ${LIMITS.book} clients. Remove one first.`, true);
      renderForm();
      if (save()) say(`${result === 'added' ? 'Saved' : 'Updated the saved details of'} ${q.to.name.trim()}. They stay in this browser until you remove them under More, Saved clients and items.`);
    },
    'save-item'(b) {
      const it = q.items[Number(b.dataset.i)];
      if (!it.name.trim()) return say('Give the item a name first.', true);
      const result = saveToBook(store.book, 'items', { ...it, currency: q.currency });
      if (result === 'full') return say(`The price list is full at ${LIMITS.book} items. Remove one first.`, true);
      renderForm();
      if (save()) say(`${result === 'added' ? 'Added' : 'Updated'} ${it.name.trim()} in the price list at ${formatMoney(it.price, q.currency)}.`);
    },
    sent() { drawSent(); byId('sent').showModal(); },
    'sent-open'(b) {
      byId('sent').close();
      revise(sentBy(b.dataset.sum));
    },
    'sent-remove'(b) {
      const gone = sentBy(b.dataset.sum);
      removing(`Removed ${gone.number || 'a quote'} from the sent quotes.`, () => {
        store.sent = store.sent.filter((x) => x !== gone);
        store.replies = normalizeReplies(store.replies, store.sent);
      });
      save(); drawSent(`Removed ${gone.number || 'the quote'} from this list. A reply to it can no longer be checked here. To put it back, close this and choose Undo.`);
    },
    book() { drawBook(); byId('book').showModal(); },
    'forget'(b) {
      const gone = store.book[b.dataset.list][Number(b.dataset.i)];
      removing(`Removed ${gone.name} from the saved list.`, () => store.book[b.dataset.list].splice(Number(b.dataset.i), 1));
      save(); drawBook(`Removed ${gone.name}. Quotes that use it are not changed. To put it back, close this and choose Undo.`); renderForm();
    },
    'remove-logo'() { removing('Removed the logo.', () => { q.logo = ''; }); redraw(); },
    'add-item'(b) {
      if (!roomFor(q.items)) return say(`A quote can have up to ${LIMITS.rows} items.`, true);
      const kind = b.dataset.kind;
      const id = newId(kind);
      const last = q.items.at(-1);
      const groupId = b.dataset.group || '';
      q.items.push({ ...normalizeQuote({ items: [{ id, kind, rate: last ? last.rate : 0 }] }).items[0], group: groupId });
      if (kind === 'package') q.items.at(-1).selected = q.items.filter((i) => i.kind === kind && i.group === groupId).length === 1;
      redraw();
      form.querySelector(`[data-item="${id}"] input`).focus();
    },
    paste(b) {
      pasteKind = b.dataset.kind;
      byId('paste-where').textContent = { fixed: 'the included items', package: 'the packages', addon: 'the optional add-ons' }[pasteKind];
      byId('paste-rows').value = '';
      drawPaste();
      byId('paste').showModal();
    },
    'run-paste'() {
      const { items, problems } = readItems(byId('paste-rows').value, q.currency);
      if (!items.length || problems.length || q.items.length + items.length > LIMITS.rows) return drawPaste();
      const last = q.items.at(-1);
      const first = newId(pasteKind);
      for (const it of items) q.items.push(normalizeQuote({ items: [{ ...it, id: newId(pasteKind), kind: 'fixed', rate: it.rate ?? last?.rate ?? 0 }] }).items[0]);
      for (const it of q.items.slice(-items.length)) Object.assign(it, { kind: pasteKind, selected: pasteKind === 'fixed' });
      q = store.drafts[store.current] = normalizeQuote(q);
      byId('paste').close();
      say(`Added ${items.length === 1 ? 'one item' : items.length + ' items'}. ${isTaxed(q) && items.some((it) => it.rate === null) ? 'Some had no tax rate, so check the rate on each.' : 'Check the prices.'}`);
      redraw();
      form.querySelector(`[data-item="${first}"] input`).focus();
    },
    'remove-item'(b) {
      const gone = q.items[Number(b.dataset.i)];
      removing(`Removed ${gone.name.trim() || 'an item'}.`, () => { q.items.splice(Number(b.dataset.i), 1); q = store.drafts[store.current] = normalizeQuote(q); });
      redraw();
    },
    'add-break'(b) {
      const it = q.items[Number(b.dataset.i)];
      if (it.breaks.length >= LIMITS.breaks) return say(`An item can have up to ${LIMITS.breaks} lower prices.`, true);
      const last = it.breaks.at(-1);
      it.breaks.push({ from: last ? last.from + it.qtyStep : it.qtyMax, price: (last || it).price });
      redraw();
      form.querySelector(`[data-p="items.${b.dataset.i}.breaks.${it.breaks.length - 1}.from"]`).focus();
    },
    'remove-break'(b) { removing('Removed a lower price.', () => q.items[Number(b.dataset.i)].breaks.splice(Number(b.dataset.n), 1)); redraw(); },
    up(b) {
      const i = Number(b.dataset.i);
      let j = i - 1;
      while (j >= 0 && (q.items[j].kind !== q.items[i].kind || q.items[j].group !== q.items[i].group)) j--;
      if (j < 0) return;
      [q.items[i], q.items[j]] = [q.items[j], q.items[i]];
      redraw();
      form.querySelector(`[data-act="up"][data-i="${j}"]`).focus();
    },
    'add-milestone'() {
      if (!roomFor(q.milestones)) return say(`A quote can have up to ${LIMITS.rows} milestones.`, true);
      const used = q.milestones.reduce((s, m) => s + m.percent, 0);
      q.milestones.push({ name: '', due: '', percent: Math.max(0, 10000 - used) });
      redraw();
      form.querySelector(`[data-p="milestones.${q.milestones.length - 1}.name"]`).focus();
    },
    'remove-milestone'(b) { removing('Removed a milestone.', () => q.milestones.splice(Number(b.dataset.i), 1)); redraw(); },
    'add-group'() {
      if (q.packageGroups.length >= LIMITS.groups) return say(`A quote can have up to ${LIMITS.groups + 1} groups of packages.`, true);
      let n = 1;
      while ([...q.items, ...q.packageGroups].some((x) => x.id === 'g' + n)) n++;
      q.packageGroups.push({ id: 'g' + n, title: 'Choose one' });
      redraw();
      form.querySelector(`[data-p="packageGroups.${q.packageGroups.length - 1}.title"]`).focus();
    },
    'remove-group'(b) {
      removing(`Removed the group "${q.packageGroups[Number(b.dataset.i)].title}" and its packages.`, () => {
        const [gone] = q.packageGroups.splice(Number(b.dataset.i), 1);
        q.items = q.items.filter((it) => it.group !== gone.id);
        q = store.drafts[store.current] = normalizeQuote(q);
      });
      redraw();
    },
    backup() {
      for (const id of ['backup-pass', 'backup-pass2']) byId(id).value = '';
      byId('backup-msg').textContent = '';
      byId('backup').showModal();
    },
    async 'run-backup'() {
      const note = (text) => { byId('backup-msg').textContent = text; };
      const typed = byId('backup-pass').value;
      if (typed.length < BACKUP.minPassword) return note(`Use at least ${BACKUP.minPassword} characters.`);
      if (typed !== byId('backup-pass2').value) return note('The two passwords are not the same.');
      update(true);
      try {
        note('Locking the file. This takes a moment.');
        const count = Object.keys(store.drafts).length;
        download(`quotetick-backup-${localIso()}.json`, 'application/json', await sealBackup(store, typed));
        byId('backup').close();
        say(`Backup saved with ${count === 1 ? 'one draft' : count + ' drafts'}. Keep the password somewhere safe: the file cannot be opened without it.`);
      } catch { note('This browser could not make the backup.'); }
    },
    restore() {
      byId('restore-pass').value = '';
      byId('restore-file').value = '';
      byId('restore-msg').textContent = '';
      byId('restore').showModal();
    },
    async 'run-restore'() {
      const note = (text) => { byId('restore-msg').textContent = text; };
      const file = byId('restore-file').files[0];
      if (!file) return note('Choose the backup file first.');
      if (file.size > 3e7) return note('That file is too large to be a Quotetick backup.');
      note('Opening the file. This takes a moment.');
      try {
        const backup = await openBackup(await file.text(), byId('restore-pass').value);
        update(true);
        const { added, skipped, saved } = mergeBackup(store, backup, freshId);
        byId('restore').close();
        const kept = save();
        redraw();
        if (kept) say(`${added === 1 ? 'One draft was' : added + ' drafts were'} added from the backup.${skipped ? ` ${skipped === 1 ? 'One was' : skipped + ' were'} already here and left alone.` : ''}${saved ? ` ${saved} saved ${saved === 1 ? 'client or item was' : 'clients and items were'} added too.` : ''}`);
      } catch (e) {
        note(e.code === 'not-backup' ? 'That file is not a Quotetick backup.' : 'The file could not be opened. Either the password is wrong or the file has been changed or damaged.');
      }
    },
  };
  document.addEventListener('click', (e) => {
    const menu = document.querySelector('.menu');
    const b = e.target.closest?.('button');
    if (menu.open && (b || !menu.contains(e.target))) menu.open = false;
    if (b?.dataset.view) show(b.dataset.view);
    else if (b && Object.hasOwn(actions, b.dataset.act || '')) {
      if (b.dataset.act !== 'undo') dropUndo();
      actions[b.dataset.act](b);
    }
  });
  byId('draft').addEventListener('change', (e) => {
    // Read the choice first: saving the open draft redraws this list with the old one selected.
    const chosen = e.target.value;
    update(true);
    if (!store.drafts[chosen]) return;
    store.current = chosen; q = store.drafts[chosen]; say(''); redraw();
  });
  byId('sent').addEventListener('change', (e) => {
    const sum = e.target.dataset.reply;
    if (!sum) return;
    note(sentBy(sum), { status: e.target.value, total: null, note: '' });
    drawSent('Saved.');
    byId('sent').querySelector(`[data-reply="${sum}"]`).focus();
  });
  byId('paste-rows').addEventListener('input', drawPaste);
  byId('theme').addEventListener('change', (e) => { store.theme = themeChoice(e.target.value); applyTheme(); save(); });
  byId('confirm').addEventListener('close', (e) => {
    if (e.target.returnValue !== 'yes') return;
    removing('Draft deleted.', () => {
      delete store.drafts[doomed];
      if (!store.drafts[store.current]) store.current = Object.keys(store.drafts)[0] || '';
      q = store.drafts[store.current];
      if (!q) addDraft(blank());
    });
    redraw();
  });
  byId('import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 3e6) throw new Error('size');
      let body = await file.text();
      // DOMParser builds an inert document: scripts in an imported file never run.
      if (/^\s*</.test(body)) body = new DOMParser().parseFromString(body, 'text/html').getElementById('quote-data').textContent;
      let data = JSON.parse(body);
      if (looksLikeBackup(data)) return say('That is a backup file. Open it from More, then Restore a backup.', true);
      if (data && data.quote) data = data.quote;
      if (!data || data.format !== 'quotetick') throw new Error('format');
      if (tooManyRows(data)) return say(`That file has more than ${LIMITS.rows} items or milestones, so it was not imported.`, true);
      addDraft(data); say(`Imported ${file.name} as a new draft.`); redraw();
    } catch { say('That file is not a Quotetick draft or quote.', true); }
  });
  // Enter in a password box runs the action, where it would otherwise just close the dialog.
  // A typed password does not stay in the page once its dialog is closed.
  for (const [dialog, ids, act] of [['backup', ['backup-pass', 'backup-pass2'], 'run-backup'], ['restore', ['restore-pass'], 'run-restore']]) {
    for (const id of ids) byId(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); actions[act](); } });
    byId(dialog).addEventListener('close', () => { for (const id of ids) byId(id).value = ''; });
  }
  window.addEventListener('pagehide', () => save());
  // Another tab saved. Without this, the next save here would bring back what it deleted and lose what it added.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    let theirs;
    try { theirs = readStore(JSON.parse(e.newValue)); } catch { return; }
    const typing = document.hasFocus();
    store.drafts[store.current] = q;
    store = takeOver(store, theirs, typing);
    q = store.drafts[store.current];
    dropUndo();
    following = true;
    if (typing) drawDrafts(); else redraw();
    following = false;
    applyTheme();
    if (byId('sent').open) drawSent();
    if (byId('book').open) drawBook();
  });

  load();
  applyTheme();
  redraw();
}
