// Money, tax, GSTIN, wording and checksum logic. No DOM in here, so Node can test it.
//
// Units used everywhere:
//   money     integer minor units (paise for INR, cents for USD, whole yen for JPY)
//   quantity  integer thousandths (1.5 -> 1500)
//   percent   integer hundredths of a percent (18% -> 1800)

export const CURRENCIES = {
  INR: { symbol: '₹', digits: 2, major: ['Rupee', 'Rupees'], minor: ['Paisa', 'Paise'], indian: true },
  USD: { symbol: '$', digits: 2, major: ['US Dollar', 'US Dollars'], minor: ['Cent', 'Cents'] },
  EUR: { symbol: '€', digits: 2, major: ['Euro', 'Euros'], minor: ['Cent', 'Cents'] },
  GBP: { symbol: '£', digits: 2, major: ['Pound Sterling', 'Pounds Sterling'], minor: ['Penny', 'Pence'] },
  AED: { symbol: 'AED ', digits: 2, major: ['UAE Dirham', 'UAE Dirhams'], minor: ['Fils', 'Fils'] },
  SGD: { symbol: 'S$', digits: 2, major: ['Singapore Dollar', 'Singapore Dollars'], minor: ['Cent', 'Cents'] },
  AUD: { symbol: 'A$', digits: 2, major: ['Australian Dollar', 'Australian Dollars'], minor: ['Cent', 'Cents'] },
  CAD: { symbol: 'C$', digits: 2, major: ['Canadian Dollar', 'Canadian Dollars'], minor: ['Cent', 'Cents'] },
  JPY: { symbol: '¥', digits: 0, major: ['Yen', 'Yen'], minor: null },
};

export const STATES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
  '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
  '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
  '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka',
  '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry',
  '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
  '97': 'Other Territory',
};
export const OUTSIDE_INDIA = '96';

// Union territories where the local half of the tax is UTGST rather than SGST.
const UTGST_CODES = ['04', '26', '31', '35', '38', '97'];

export const LIMITS = { money: 1e13, qty: 1e9, rows: 200, groups: 20, text: 20000, line: 300, logo: 700000, sent: 200, sentChars: 2500000, book: 500, breaks: 10 };

// ---------- integer arithmetic ----------

/** a * b / d, rounded to the nearest integer with halves going up. Inputs are non-negative integers. */
export function mulDiv(a, b, d) {
  const D = BigInt(d);
  return Number((BigInt(a) * BigInt(b) * 2n + D) / (2n * D));
}

/** Split `amount` in proportion to `weights` so that the parts add up to exactly `amount`. */
export function allocate(amount, weights) {
  const sum = weights.reduce((s, w) => s + BigInt(w), 0n);
  if (sum === 0n) return weights.map(() => 0);
  const parts = weights.map((w, i) => {
    const n = BigInt(amount) * BigInt(w);
    return { i, share: n / sum, rest: n % sum };
  });
  let left = BigInt(amount) - parts.reduce((s, p) => s + p.share, 0n);
  // Largest remainder first; ties go to the earlier row.
  for (const p of [...parts].sort((x, y) => (x.rest === y.rest ? x.i - y.i : x.rest > y.rest ? -1 : 1))) {
    if (left === 0n) break;
    p.share += 1n;
    left -= 1n;
  }
  return parts.map((p) => Number(p.share));
}

/** Parse typed text into an integer scaled by 10^digits. Returns null when it is not a clean non-negative number. */
export function parseScaled(text, digits) {
  const s = String(text ?? '').replace(/[,\s]/g, '');
  const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  const frac = (m[2] || '').replace(/0+$/, '');
  if (frac.length > digits) return null;
  const n = Number((m[1] || '0') + frac.padEnd(digits, '0'));
  return Number.isSafeInteger(n) ? n : null;
}

/** 1500 with 3 digits -> "1.5" */
export function unscale(n, digits) {
  if (!digits) return String(n);
  const s = String(n).padStart(digits + 1, '0');
  const frac = s.slice(-digits).replace(/0+$/, '');
  return s.slice(0, -digits) + (frac ? '.' + frac : '');
}

export function groupDigits(s, indian) {
  if (!indian) return s.replace(/\B(?=(\d{3})+$)/g, ',');
  if (s.length <= 3) return s;
  return s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + s.slice(-3);
}

/** 12345650 INR -> "₹1,23,456.50" */
export function formatMoney(n, code, withSymbol = true) {
  const c = CURRENCIES[code];
  const s = String(Math.abs(n)).padStart(c.digits + 1, '0');
  const whole = c.digits ? s.slice(0, -c.digits) : s;
  const frac = c.digits ? '.' + s.slice(-c.digits) : '';
  return (n < 0 ? '-' : '') + (withSymbol ? c.symbol : '') + groupDigits(whole, c.indian) + frac;
}

export const formatPercent = (bp) => unscale(bp, 2) + '%';

// ---------- amount in words ----------

const ONES = ('Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen ' +
  'Fifteen Sixteen Seventeen Eighteen Nineteen').split(' ');
const TENS = 'x x Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');

function under1000(n) {
  const out = [];
  if (n >= 100) out.push(ONES[Math.floor(n / 100)], 'Hundred');
  n %= 100;
  if (n >= 20) out.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
  else if (n) out.push(ONES[n]);
  return out.join(' ');
}

export function numberToWords(n, indian) {
  if (n === 0) return 'Zero';
  const scales = indian
    ? [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand']]
    : [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']];
  const out = [];
  for (const [size, name] of scales) {
    const q = Math.floor(n / size);
    // The top scale can itself exceed 999 (for example "One Lakh Crore"), so recurse.
    if (q) out.push(numberToWords(q, indian), name);
    n %= size;
  }
  if (n) out.push(under1000(n));
  return out.join(' ');
}

export function amountInWords(minor, code) {
  const c = CURRENCIES[code];
  const unit = 10 ** c.digits;
  const whole = Math.floor(minor / unit);
  const part = minor % unit;
  let s = `${numberToWords(whole, c.indian)} ${c.major[whole === 1 ? 0 : 1]}`;
  if (part) s += ` and ${numberToWords(part, c.indian)} ${c.minor[part === 1 ? 0 : 1]}`;
  return s + ' Only';
}

// ---------- GSTIN ----------

const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function gstinCheckChar(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = B36.indexOf(first14[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return B36[(36 - (sum % 36)) % 36];
}

/** Checks shape, state code and check character only. It cannot tell whether a GSTIN is registered. */
export function checkGstin(value) {
  const g = String(value ?? '').trim().toUpperCase();
  if (!g) return { ok: false, empty: true, reason: '' };
  if (g.length !== 15) return { ok: false, reason: `A GSTIN has 15 characters; this has ${g.length}.` };
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) {
    return { ok: false, reason: 'This does not follow the usual GSTIN pattern (state code, PAN, entity number, Z, check character).' };
  }
  // 25 (Daman and Diu) still appears on older GSTINs; the territory is now part of 26.
  const state = g.startsWith('25') ? '26' : g.slice(0, 2);
  if (!STATES[state]) return { ok: false, reason: `${state} is not a state code this tool knows.` };
  if (gstinCheckChar(g) !== g[14]) return { ok: false, reason: 'The check character does not match. Look for a typing mistake.' };
  return { ok: true, state };
}

// ---------- quote shape ----------

const LANGUAGE_CODES = ['en', 'hi'];
const text = (v, max = LIMITS.line) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
  // Drop control characters and the invisible marks that can reorder displayed text.
  .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, max);
const int = (v, max, dflt = 0) => (Number.isSafeInteger(v) && v >= 0 ? Math.min(v, max) : dflt);
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
const isoDate = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return '';
  const d = new Date(v + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === v ? v : '';
};
const list = (v) => (Array.isArray(v) ? v.slice(0, LIMITS.rows) : []);
const obj = (v) => (v && typeof v === 'object' ? v : {});

function party(v) {
  v = obj(v);
  return {
    name: text(v.name), contact: text(v.contact), email: text(v.email), phone: text(v.phone),
    address: text(v.address, 1000), state: Object.hasOwn(STATES, v.state) ? v.state : '',
    gstin: text(v.gstin, 20).trim().toUpperCase(),
  };
}

/** Prices that start at a quantity, lowest quantity first. Of two that start at the same quantity the first is kept. */
function priceBreaks(v) {
  const seen = new Set();
  return list(v).map(obj).map((b) => ({ from: int(b.from, LIMITS.qty), price: int(b.price, LIMITS.money) }))
    .filter((b) => b.from > 0 && !seen.has(b.from) && seen.add(b.from)).slice(0, LIMITS.breaks).sort((a, b) => a.from - b.from);
}

/** Turn anything (an imported file, an edited export) into a well-formed quote. Unknown fields are dropped. */
export function normalizeQuote(raw) {
  const r = obj(raw);
  const tax = obj(r.tax);
  const disc = obj(r.discount);
  const taxMode = oneOf(tax.mode, ['gst', 'composition', 'single', 'none'], 'gst');
  // Under reverse charge the client pays the tax, so a price cannot already include it.
  const reverse = taxMode === 'gst' && tax.reverse === true;
  const used = new Set();
  const ident = (v, i, prefix) => {
    let id = typeof v === 'string' && /^[a-z0-9]{1,12}$/.test(v) ? v : prefix + (i + 1);
    for (let n = 1; used.has(id); n++) id = prefix + (i + 1) + 'x' + n;
    used.add(id);
    return id;
  };
  // Extra package groups. Packages with an empty `group` belong to the first group, headed by packageTitle.
  const packageGroups = list(r.packageGroups).slice(0, LIMITS.groups).map(obj)
    .map((g, i) => ({ id: ident(g.id, i, 'g'), title: text(g.title) || 'Choose one' }));
  const groupIds = packageGroups.map((g) => g.id);
  const hasDefault = new Set();
  const items = list(r.items).map(obj).map((it, i) => {
    const kind = oneOf(it.kind, ['fixed', 'addon', 'package'], 'fixed');
    const group = kind === 'package' && groupIds.includes(it.group) ? it.group : '';
    let selected = kind === 'fixed' || it.selected === true;
    if (kind === 'package') {
      selected = selected && !hasDefault.has(group);
      if (selected) hasDefault.add(group);
    }
    const qty = int(it.qty, LIMITS.qty, 1000);
    const adjust = it.qtyAdjust === true;
    return {
      id: ident(it.id, i, 'i'), kind, name: text(it.name), detail: text(it.detail, 2000), code: text(it.code, 12).trim(),
      qty, unit: text(it.unit, 20), price: int(it.price, LIMITS.money),
      discount: int(it.discount, 10000), rate: int(it.rate, 10000), cess: int(it.cess, 50000), selected, group,
      // When the client may change the quantity: lowest, highest and step, all in thousandths.
      qtyAdjust: adjust, qtyMin: adjust ? Math.min(int(it.qtyMin, LIMITS.qty, qty), qty) : 0,
      qtyMax: adjust ? Math.max(int(it.qtyMax, LIMITS.qty, qty), qty) : 0,
      qtyStep: adjust ? int(it.qtyStep, LIMITS.qty, 1000) || 1000 : 0,
      breaks: adjust ? priceBreaks(it.breaks) : [],
    };
  });
  for (const g of ['', ...groupIds]) {
    const first = !hasDefault.has(g) && items.find((it) => it.kind === 'package' && it.group === g);
    if (first) first.selected = true;
  }
  const dtype = oneOf(disc.type, ['none', 'percent', 'amount'], 'none');
  return {
    format: 'quotetick', version: 1,
    number: text(r.number, 60), title: text(r.title), date: isoDate(r.date), validUntil: isoDate(r.validUntil),
    currency: Object.hasOwn(CURRENCIES, r.currency) ? r.currency : 'INR',
    language: oneOf(r.language, LANGUAGE_CODES, 'en'),
    accent: /^#[0-9a-f]{6}$/i.test(r.accent) ? r.accent.toLowerCase() : '#1f6f54',
    logo: typeof r.logo === 'string' && r.logo.length <= LIMITS.logo &&
      /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(r.logo) ? r.logo : '',
    from: party(r.from), to: party(r.to),
    tax: {
      mode: taxMode, label: text(tax.label, 30) || 'VAT',
      placeOfSupply: Object.hasOwn(STATES, tax.placeOfSupply) || tax.placeOfSupply === OUTSIDE_INDIA ? tax.placeOfSupply : '',
      forceInter: tax.forceInter === true, inclusive: tax.inclusive === true && !reverse, reverse,
    },
    scope: text(r.scope, LIMITS.text), packageTitle: text(r.packageTitle) || 'Choose one package', packageGroups, items,
    discount: { type: dtype, value: dtype === 'none' ? 0 : int(disc.value, dtype === 'percent' ? 10000 : LIMITS.money), label: text(disc.label, 80) },
    roundTotal: r.roundTotal !== false,
    milestones: list(r.milestones).map(obj).map((m) => ({ name: text(m.name), due: text(m.due), percent: int(m.percent, 10000) })),
    terms: text(r.terms, LIMITS.text),
  };
}

// ---------- totals ----------

/**
 * A selection is { packages: [ids], addons: [ids], qty: { id: thousandths } }.
 * The older shape with a single `package` id is still read.
 */
export function defaultSelection(q) {
  return {
    packages: q.items.filter((i) => i.kind === 'package' && i.selected).map((i) => i.id),
    addons: q.items.filter((i) => i.kind === 'addon' && i.selected).map((i) => i.id),
    qty: {},
  };
}

export const pickedPackages = (sel) => (Array.isArray(sel.packages) ? sel.packages : sel.package ? [sel.package] : []);

export function isChosen(item, sel) {
  return item.kind === 'fixed' || (item.kind === 'addon' ? sel.addons.includes(item.id) : pickedPackages(sel).includes(item.id));
}

/** The package groups that have something in them, in the order the client sees them. */
export function packageGroupsOf(q) {
  return [{ id: '', title: q.packageTitle }, ...q.packageGroups]
    .map((g) => ({ ...g, items: q.items.filter((i) => i.kind === 'package' && i.group === g.id) }))
    .filter((g) => g.items.length);
}

/** Whether `n` (thousandths) is a quantity the client is allowed to choose for this item. */
export function fitsQty(it, n) {
  return it.qtyAdjust && Number.isSafeInteger(n) && n >= it.qtyMin && n <= it.qtyMax && (n - it.qtyMin) % it.qtyStep === 0;
}

/** The quantity in force: the client's, if the item allows one and it fits, otherwise the sender's. */
export function qtyOf(it, sel) {
  const n = sel.qty && Object.hasOwn(sel.qty, it.id) ? sel.qty[it.id] : null;
  return fitsQty(it, n) ? n : it.qty;
}

/** Whether the quote shows any tax. Under the composition scheme the sender may not collect it. */
export const isTaxed = (q) => q.tax.mode === 'gst' || q.tax.mode === 'single';

/** Which taxes apply: { type: 'intra' | 'inter' | 'single' | 'none' | 'unknown', local: 'SGST' | 'UTGST' } */
export function taxScheme(q) {
  if (q.tax.mode !== 'gst') return { type: isTaxed(q) ? 'single' : 'none' };
  const from = q.from.state;
  const pos = q.tax.placeOfSupply;
  if (!from || !pos) return { type: q.tax.forceInter ? 'inter' : 'unknown' };
  if (q.tax.forceInter || pos !== from) return { type: 'inter' };
  return { type: 'intra', local: UTGST_CODES.includes(from) ? 'UTGST' : 'SGST' };
}

/** The price for one at this quantity. A price break applies to the whole quantity, not only to the part above it. */
export const priceAt = (it, qty) => it.breaks.findLast((b) => qty >= b.from)?.price ?? it.price;

export function lineNet(it, qty = it.qty) {
  const gross = mulDiv(qty, priceAt(it, qty), 1000);
  return gross - mulDiv(gross, it.discount, 10000);
}

/** Every figure on the quote for one selection. `q` must already be normalised. */
export function computeTotals(q, sel = defaultSelection(q)) {
  const scheme = taxScheme(q);
  const chosen = q.items.filter((it) => isChosen(it, sel));
  const qtys = chosen.map((it) => qtyOf(it, sel));
  const nets = chosen.map((it, i) => lineNet(it, qtys[i]));
  // With tax-inclusive prices every amount up to here already contains the tax.
  const inclusive = q.tax.inclusive && scheme.type !== 'none';
  const sum = (arr) => arr.reduce((s, n) => s + n, 0);
  const subtotal = sum(nets);
  const wanted = q.discount.type === 'percent' ? mulDiv(subtotal, q.discount.value, 10000)
    : q.discount.type === 'amount' ? q.discount.value : 0;
  const discount = Math.min(wanted, subtotal);
  const shares = allocate(discount, nets);

  const lines = chosen.map((it, i) => {
    const amount = nets[i] - shares[i];
    const rate = scheme.type === 'none' ? 0 : it.rate;
    const l = { id: it.id, item: it, qty: qtys[i], net: nets[i], discountShare: shares[i], taxable: amount, rate, cessRate: q.tax.mode === 'gst' ? it.cess : 0, central: 0, local: 0, integrated: 0, single: 0, cess: 0 };
    // Before-tax prices: tax = amount x rate / 100.
    // Cess is a second rate on the same taxable value.
    // Tax-inclusive prices: tax = amount x rate / (100 + rate + cess rate), and the taxable value is what is left,
    // so the price that was typed is always the price that is charged.
    const whole = inclusive ? 10000 + rate + l.cessRate : 10000;
    l.cess = mulDiv(amount, l.cessRate, whole);
    if (scheme.type === 'intra') {
      // Each half is worked out at half the rate, so CGST and SGST are always equal.
      l.central = l.local = mulDiv(amount, rate, 2 * whole);
    } else if (scheme.type === 'inter' || scheme.type === 'unknown') l.integrated = mulDiv(amount, rate, whole);
    else if (scheme.type === 'single') l.single = mulDiv(amount, rate, whole);
    l.tax = l.central + l.local + l.integrated + l.single + l.cess;
    if (inclusive) l.taxable = amount - l.tax;
    l.total = l.taxable + l.tax;
    return l;
  });

  const col = (k) => sum(lines.map((l) => l[k]));
  const t = {
    scheme, inclusive, lines, subtotal, discount, taxable: col('taxable'), central: col('central'), local: col('local'),
    integrated: col('integrated'), single: col('single'), cess: col('cess'), tax: col('tax'), reverse: q.tax.reverse,
  };
  // Under reverse charge the client pays the tax to the government, so it is shown but not charged.
  t.exact = t.taxable + (t.reverse ? 0 : t.tax);
  const unit = 10 ** CURRENCIES[q.currency].digits;
  t.total = q.roundTotal ? mulDiv(t.exact, 1, unit) * unit : t.exact;
  t.roundOff = t.total - t.exact;

  const rates = new Map();
  for (const l of lines) {
    const key = l.rate + '/' + l.cessRate;
    const r = rates.get(key) || { rate: l.rate, cessRate: l.cessRate, cess: 0, taxable: 0, central: 0, local: 0, integrated: 0, single: 0, tax: 0 };
    for (const k of ['taxable', 'central', 'local', 'integrated', 'single', 'cess', 'tax']) r[k] += l[k];
    rates.set(key, r);
  }
  t.byRate = [...rates.values()].sort((a, b) => a.rate - b.rate || a.cessRate - b.cessRate);

  const pct = sum(q.milestones.map((m) => m.percent));
  const amounts = pct === 10000 ? allocate(t.total, q.milestones.map((m) => m.percent)) : [];
  t.milestones = amounts.map((amount, i) => ({ ...q.milestones[i], amount }));
  return t;
}

// ---------- checks shown in the editor ----------

export function findIssues(q) {
  const errors = [];
  const warnings = [];
  if (!q.from.name.trim()) errors.push('Add your business name.');
  if (!q.to.name.trim()) errors.push('Add the client name.');
  if (!q.items.length) errors.push('Add at least one item.');
  if (q.items.some((i) => !i.name.trim())) errors.push('Every item needs a name.');
  const groups = packageGroupsOf(q);
  for (const g of groups) {
    if (g.items.length > 1) continue;
    warnings.push(groups.length === 1 ? 'There is only one package, so the client has nothing to choose between.'
      : `"${g.title}" has only one package, so the client has nothing to choose between there.`);
  }
  for (const g of q.packageGroups) {
    if (!q.items.some((i) => i.group === g.id)) warnings.push(`The package group "${g.title}" is empty, so the client will not see it.`);
  }
  for (const it of q.items.filter((i) => i.qtyAdjust)) {
    const name = it.name.trim() || 'an item';
    if ((it.qty - it.qtyMin) % it.qtyStep) errors.push(`The quantity of ${name} cannot be reached from its lowest quantity in steps of ${unscale(it.qtyStep, 3)}.`);
    if (it.qtyMin === it.qtyMax) warnings.push(`The client is allowed to change the quantity of ${name}, but its lowest and highest quantity are the same.`);
    for (const b of it.breaks) if (b.from > it.qtyMax) warnings.push(`The price of ${name} from ${unscale(b.from, 3)} is never used, because the client can choose at most ${unscale(it.qtyMax, 3)}.`);
    if (it.breaks.some((b, i) => b.price > (i ? it.breaks[i - 1].price : it.price))) warnings.push(`The price of ${name} goes up with a larger quantity. Check that this is what you want.`);
  }
  if (q.date && q.validUntil && q.validUntil < q.date) errors.push('The validity date is before the quote date.');
  if (!q.validUntil) warnings.push('There is no validity date.');
  if (q.milestones.length) {
    const p = q.milestones.reduce((s, m) => s + m.percent, 0);
    if (p !== 10000) errors.push(`Payment milestones add up to ${formatPercent(p)}. They need to add up to 100%.`);
  }
  const untaxed = !isTaxed(q) ? 0 : q.items.filter((i) => i.rate === 0).length;
  if (untaxed) warnings.push(`${untaxed === 1 ? 'One item has' : untaxed + ' items have'} a tax rate of 0%. Check that this is what you want.`);
  if (q.tax.mode === 'composition') {
    if (!q.from.gstin) warnings.push('The composition scheme is chosen but your GSTIN is empty.');
    if (q.from.state && q.to.state && q.from.state !== q.to.state) warnings.push('The client is in another state. A business in the composition scheme may not make supplies to other states.');
  }
  if (q.tax.reverse && !q.to.gstin) warnings.push('Reverse charge is on but the client has no GSTIN. In most cases it applies only when the client is registered.');
  if (q.tax.mode === 'gst') {
    if (!q.from.state) errors.push('Choose your state, so the GST split can be worked out.');
    if (!q.tax.placeOfSupply) errors.push('Choose the place of supply, so the GST split can be worked out.');
    if (!q.from.gstin) warnings.push('GST is on but your GSTIN is empty. Only a registered person may collect GST.');
    for (const [who, p] of [['Your', q.from], ["The client's", q.to]]) {
      if (!p.gstin) continue;
      const g = checkGstin(p.gstin);
      if (!g.ok) warnings.push(`${who} GSTIN: ${g.reason}`);
      else if (p.state && g.state !== p.state) warnings.push(`${who} GSTIN belongs to ${STATES[g.state]} but the state chosen is ${STATES[p.state]}.`);
    }
    if (q.items.some((i) => i.code && !/^(\d{4}|\d{6}|\d{8})$/.test(i.code))) warnings.push('HSN/SAC codes normally have 4, 6 or 8 digits.');
  }
  return { errors, warnings };
}

export const roomFor = (rows) => rows.length < LIMITS.rows;

/** True when a file holds more rows than a quote can keep. Importing it would lose some. */
export const tooManyRows = (raw) => [raw?.items, raw?.milestones].some((r) => Array.isArray(r) && r.length > LIMITS.rows);

// ---------- checksum ----------

export function sha256(str) {
  const bytes = new TextEncoder().encode(str);
  const primes = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  const K = primes.map((p) => frac(Math.cbrt(p)));
  const H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)));
  const data = new Uint8Array(((bytes.length + 8) >> 6) * 64 + 64);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(data.length - 8, Math.floor(bytes.length / 536870912));
  view.setUint32(data.length - 4, (bytes.length * 8) >>> 0);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Int32Array(64);
  for (let off = 0; off < data.length; off += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = view.getInt32(off + i * 4);
      else {
        const a = w[i - 15], b = w[i - 2];
        w[i] = (w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10))) | 0;
      }
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

/**
 * Fields added after the first release are left out of the checksum while they are switched off.
 * A quote that uses none of them therefore keeps the checksum it had when it was first sent.
 */
function withoutUnusedOptions(q) {
  const out = { ...q, tax: { ...q.tax } };
  if (!out.tax.inclusive) delete out.tax.inclusive;
  if (!out.tax.reverse) delete out.tax.reverse;
  if (out.language === 'en') delete out.language;
  if (!out.packageGroups.length) delete out.packageGroups;
  out.items = q.items.map((it) => {
    const c = { ...it };
    if (!c.group) delete c.group;
    if (!c.breaks.length) delete c.breaks;
    if (!c.cess) delete c.cess;
    if (!c.qtyAdjust) for (const k of ['qtyAdjust', 'qtyMin', 'qtyMax', 'qtyStep']) delete c[k];
    return c;
  });
  return out;
}

/** First 16 hex digits of the SHA-256 of the whole quote, e.g. "3f2a-91c0-77de-0b14". */
export function quoteChecksum(q) {
  return sha256(stable(withoutUnusedOptions(q))).slice(0, 16).match(/.{4}/g).join('-');
}

/** Quotes with several package groups or client quantities need the longer check code. */
const needsLongCode = (q) => q.items.some((i) => i.group || i.qtyAdjust);
export const qtyText = (qty, unit) => unscale(qty, 3) + (unit ? ' ' + unit : '');

// ---------- reuse between drafts ----------

/** The saved clients and the price list, rebuilt field by field from whatever was stored. */
export function normalizeBook(raw) {
  const r = obj(raw);
  const rows = (v, make, key) => {
    const seen = new Map();
    for (const x of (Array.isArray(v) ? v : []).map((e) => make(obj(e)))) if (x.name.trim()) seen.set(key(x), x);
    return [...seen.values()].slice(0, LIMITS.book).sort((a, b) => (a.name + '\n' + (a.contact ?? '')).localeCompare(b.name + '\n' + (b.contact ?? '')));
  };
  return { clients: rows(r.clients, party, clientKey), items: rows(r.items, bookItem, bookItemKey) };
}
const tidy = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
const clientKey = (p) => tidy(p.name) + '\n' + tidy(p.contact);
const bookItemKey = (it) => it.currency + '\n' + tidy(it.name);
function bookItem(raw) {
  const q = normalizeQuote({ currency: raw.currency, items: [{ ...raw, kind: 'fixed' }] });
  const { id, kind, selected, group, ...item } = q.items[0];
  return { ...item, currency: q.currency };
}

/** Save a client ("clients") or an item ("items"). One with the same name is replaced. Returns 'added', 'updated' or 'full'. */
export function saveToBook(book, what, value) {
  const [make, key] = what === 'clients' ? [party, clientKey] : [bookItem, bookItemKey];
  const row = make(obj(value));
  const at = book[what].findIndex((x) => key(x) === key(row));
  if (at < 0 && book[what].length >= LIMITS.book) return 'full';
  if (at < 0) book[what].push(row); else book[what][at] = row;
  book[what].sort((a, b) => (a.name + '\n' + (a.contact ?? '')).localeCompare(b.name + '\n' + (b.contact ?? '')));
  return at < 0 ? 'added' : 'updated';
}

const clientLabel = (p) => [p.name, p.contact].map((s) => s.trim()).filter(Boolean).join(', ');
export const itemLabel = (it, currency) => `${it.name.trim()} - ${formatMoney(it.price, currency)}${it.unit ? ` (${it.unit})` : ''}`;

/** Saved clients, then clients found in the other drafts, one entry per distinct set of details. `drafts` is { id: quote }. */
export function clientChoices(drafts, currentId, saved = []) {
  const seen = new Set(saved.map(stable));
  const kept = saved.map((p, i) => ({ key: 'saved.' + i, label: clientLabel(p), party: { ...p }, saved: true }));
  const out = [];
  for (const [id, d] of Object.entries(drafts)) {
    if (id === currentId || !d.to.name.trim() || seen.has(stable(d.to))) continue;
    seen.add(stable(d.to));
    out.push({ key: id, label: clientLabel(d.to), party: { ...d.to } });
  }
  return [...kept, ...out.sort((a, b) => a.label.localeCompare(b.label))];
}

/**
 * Saved items, then named items found in the other drafts that use the same currency, one entry per distinct item.
 * The copy has no id and is not selected, so the caller decides where it goes.
 */
export function itemChoices(drafts, currentId, currency, saved = []) {
  const kept = [];
  saved.forEach(({ currency: money, ...item }, i) => { if (money === currency) kept.push({ key: 'saved.' + i, label: itemLabel(item, currency), item, saved: true }); });
  const seen = new Set(kept.map((c) => stable(c.item)));
  const out = [];
  for (const [id, d] of Object.entries(drafts)) {
    if (id === currentId || d.currency !== currency) continue;
    for (const it of d.items) {
      const { id: itemId, kind, selected, group, ...item } = it;
      if (!item.name.trim() || seen.has(stable(item))) continue;
      seen.add(stable(item));
      out.push({ key: id + '.' + itemId, label: itemLabel(item, currency), item });
    }
  }
  return [...kept, ...out.sort((a, b) => a.label.localeCompare(b.label)).slice(0, LIMITS.rows)];
}

// ---------- acceptance summary ----------

export function buildAcceptance(q, sel, { name = '', note = '', when = '' } = {}) {
  const t = computeTotals(q, sel);
  const m = (n) => formatMoney(n, q.currency);
  const one = (s) => s.replace(/\s+/g, ' ').trim();
  const out = [
    `Acceptance of quote ${one(q.number) || '(no number)'}${q.title ? ' - ' + one(q.title) : ''}`,
    `From: ${one(q.from.name)}`,
    `Client: ${one(q.to.name)}`,
    '',
    'Selected:',
    ...t.lines.map((l) => `- ${one(l.item.name)}${l.item.qtyAdjust ? ` (${one(qtyText(l.qty, l.item.unit))})` : ''}: ${m(l.net)}`),
    '',
    `Subtotal: ${m(t.subtotal)}`,
  ];
  if (t.discount) out.push(`Discount: -${m(t.discount)}`);
  if (t.scheme.type !== 'none') out.push(`${t.reverse ? 'Tax the client pays directly (reverse charge), not in the total' : t.inclusive ? 'Tax included in the prices' : 'Tax'}: ${m(t.tax)}`);
  if (t.roundOff) out.push(`Round off: ${m(t.roundOff)}`);
  out.push(`Total: ${m(t.total)}`);
  if (t.milestones.length) out.push('', 'Payments:', ...t.milestones.map((x) => `- ${one(x.name)} (${formatPercent(x.percent)}): ${m(x.amount)}`));
  out.push('');
  if (one(name)) out.push(`Accepted by: ${one(name)}`);
  if (when) out.push(`Date: ${when}`);
  if (one(note)) out.push(`Note: ${one(note)}`);
  const packages = pickedPackages(sel);
  const addons = sel.addons.join('+') || '-';
  if (needsLongCode(q)) {
    const qty = t.lines.filter((l) => l.item.qtyAdjust).map((l) => `${l.id}.${l.qty}`).join('+') || '-';
    out.push(`Check code: QT2/${quoteChecksum(q)}/${packages.join('+') || '-'}/${addons}/${qty}/${t.total}`);
  } else out.push(`Check code: QT1/${quoteChecksum(q)}/${packages[0] || '-'}/${addons}/${t.total}`);
  return out.join('\n');
}

const NO_CHANGES_YET = '(not written yet)';
const NO_REASON = '(none given)';
/** The client's other two answers. They carry the checksum, so the sender can see which quote they are about. */
export function buildReply(q, sel, { kind = 'accept', name = '', note = '', when = '' } = {}) {
  if (kind === 'accept') return buildAcceptance(q, sel, { name, note, when });
  const one = (s) => s.replace(/\s+/g, ' ').trim();
  const changes = kind === 'changes';
  const t = computeTotals(q, sel);
  const m = (n) => formatMoney(n, q.currency);
  const out = [
    `${changes ? 'Changes wanted to' : 'Declined:'} quote ${one(q.number) || '(no number)'}${q.title ? ' - ' + one(q.title) : ''}`,
    `From: ${one(q.from.name)}`, `Client: ${one(q.to.name)}`, '',
    `${changes ? 'What to change' : 'Reason'}: ${one(note) || (changes ? NO_CHANGES_YET : NO_REASON)}`,
  ];
  if (changes) out.push('', 'Ticked at the moment:', ...t.lines.map((l) => `- ${one(l.item.name)}${l.item.qtyAdjust ? ` (${one(qtyText(l.qty, l.item.unit))})` : ''}: ${m(l.net)}`), `Total: ${m(t.total)}`);
  out.push('');
  if (one(name)) out.push(`Sent by: ${one(name)}`);
  if (when) out.push(`Date: ${when}`);
  out.push(`Check code: QTR/${quoteChecksum(q)}/${changes ? 'changes' : 'declined'}`);
  return out.join('\n');
}

/** Read the check code out of a pasted summary, even if an email client quoted or wrapped it. */
export function parseAcceptance(pasted) {
  const flat = String(pasted ?? '').replace(/^[>\s]+/gm, '').replace(/\s+/g, '');
  const ids = (s) => (s === '-' ? [] : s.split('+'));
  const long = /QT2\/([0-9a-f]{4}(?:-[0-9a-f]{4}){3})\/([a-z0-9+]+|-)\/([a-z0-9+]+|-)\/([a-z0-9+.]+|-)\/(\d{1,16})/.exec(flat);
  if (long) {
    const qty = {};
    for (const pair of ids(long[4])) {
      const p = /^([a-z0-9]+)\.(\d{1,10})$/.exec(pair);
      if (!p || Object.hasOwn(qty, p[1])) return null;
      qty[p[1]] = Number(p[2]);
    }
    return { version: 2, checksum: long[1], packages: ids(long[2]), addons: ids(long[3]), qty, total: Number(long[5]) };
  }
  const m = /QT1\/([0-9a-f]{4}(?:-[0-9a-f]{4}){3})\/([a-z0-9]+|-)\/([a-z0-9+]+|-)\/(\d{1,16})/.exec(flat);
  if (!m) return null;
  return { version: 1, checksum: m[1], packages: ids(m[2]), addons: ids(m[3]), qty: {}, total: Number(m[4]) };
}

/** Compare a pasted summary with your own copy of the quote. */
export function verifyAcceptance(q, pasted) {
  const p = parseAcceptance(pasted);
  if (!p) return { ok: false, problems: ['No check code was found in the pasted text.'] };
  const problems = [];
  if (p.checksum !== quoteChecksum(q)) problems.push('The checksum differs, so the client was looking at a different version of this quote.');
  const groups = packageGroupsOf(q);
  const adds = q.items.filter((i) => i.kind === 'addon').map((i) => i.id);
  // Exactly one package from every group, and nothing else.
  const validPkg = p.packages.length === groups.length &&
    groups.every((g) => p.packages.filter((id) => g.items.some((i) => i.id === id)).length === 1);
  if (!validPkg || p.addons.some((a, i) => !adds.includes(a) || p.addons.indexOf(a) !== i)) {
    problems.push('The selection includes something that is not in your copy.');
    return { ok: false, problems };
  }
  const sel = { packages: p.packages, addons: p.addons, qty: p.qty };
  // A quantity for every chosen item the client may adjust, none for anything else, and each within its limits.
  const adjustable = q.items.filter((i) => i.qtyAdjust && isChosen(i, sel));
  if (Object.keys(p.qty).length !== adjustable.length || adjustable.some((i) => !Object.hasOwn(p.qty, i.id))) {
    problems.push('The quantities in the check code are not for the items the client could adjust in your copy.');
    return { ok: false, problems };
  }
  const outside = adjustable.filter((i) => !fitsQty(i, p.qty[i.id]));
  if (outside.length) {
    problems.push('A quantity is outside the limits in your copy: ' + outside.map((i) => `${i.name} (${qtyText(p.qty[i.id], i.unit)})`).join('; '));
    return { ok: false, problems };
  }
  const t = computeTotals(q, sel);
  const total = formatMoney(t.total, q.currency);
  if (p.total !== t.total) problems.push(`The total in the check code is ${formatMoney(p.total, q.currency)}, but your copy gives ${total}.`);
  // The readable part can be edited separately from the check code, so compare that too.
  const flat = (s) => s.replace(/^[>\s]+/gm, '').replace(/\s+/g, '');
  const body = flat(String(pasted));
  const expected = buildAcceptance(q, sel).split('\n').filter((l) => l && !l.startsWith('Check code:'));
  const missing = expected.filter((l) => !body.includes(flat(l)));
  if (missing.length) problems.push('These lines from your copy are missing or changed in the pasted text: ' + missing.join('; '));
  return { ok: !problems.length, problems, selection: sel, total: t.total, lines: t.lines };
}

// ---------- quotes already sent ----------

export const REPLIES = { waiting: 'Waiting', accepted: 'Accepted', changes: 'Changes wanted', declined: 'Declined' };

/** The newest copies that fit: at most LIMITS.sent of them, and not so many that they crowd out the drafts. */
export function trimSent(sent) {
  let room = LIMITS.sentChars;
  return sent.slice(0, LIMITS.sent).filter((x, i) => { room -= JSON.stringify(x).length; return i === 0 || room >= 0; });
}

/** What is known about each sent quote, by checksum. Entries for quotes that are no longer kept are dropped. */
export function normalizeReplies(raw, sent) {
  const out = {};
  for (const sum of sent.map(quoteChecksum)) {
    const r = obj(Object.hasOwn(obj(raw), sum) ? raw[sum] : null);
    if (!Object.hasOwn(REPLIES, r.status) || r.status === 'waiting') continue;
    out[sum] = { status: r.status, on: isoDate(r.on), total: r.status === 'accepted' && Number.isSafeInteger(r.total) && r.total >= 0 ? r.total : null, note: text(r.note, 1000) };
  }
  return out;
}

/**
 * Find the quote a pasted summary belongs to, then check it.
 * A summary is only ever compared with a copy that has the same checksum. If there is none, the status is
 * 'not-found' and nothing is compared, because differences from some other quote would mean nothing.
 */
export function checkAcceptance(sent, draft, pasted) {
  const reply = /QTR\/([0-9a-f]{4}(?:-[0-9a-f]{4}){3})\/(changes|declined)/.exec(String(pasted ?? '').replace(/^[>\s]+/gm, '').replace(/\s+/g, ''));
  const code = parseAcceptance(pasted) || (reply && { checksum: reply[1], reply: reply[2] });
  if (!code) return { status: 'no-code' };
  const has = (x) => quoteChecksum(x) === code.checksum;
  const kept = sent.find(has);
  const copy = kept || (has(draft) ? draft : null);
  if (copy && code.reply) {
    const said = /^[>\s]*(?:What to change|Reason): *([^]*?)\n[>\s]*\n/m.exec(String(pasted).replace(/\r\n?/g, '\n') + '\n\n');
    const note = text(said ? said[1].replace(/\n[>\s]*/g, ' ') : '', 1000).trim();
    return { status: code.reply, source: kept ? 'download' : 'draft', copy, note: [NO_CHANGES_YET, NO_REASON].includes(note) ? '' : note };
  }
  if (copy) {
    const result = verifyAcceptance(copy, pasted);
    return { status: result.ok ? 'match' : 'mismatch', source: kept ? 'download' : 'draft', copy, ...result };
  }
  const flat = (v) => v.replace(/^[>\s]+/gm, '').replace(/\s+/g, '');
  const body = flat(String(pasted));
  const namesake = [...sent, draft].find((x) => x.number.trim() && [x.title ? '-' + x.title : '', ''].some((title) => body.includes(flat(`Acceptance of quote ${x.number}${title}From:`))));
  return { status: 'not-found', checksum: code.checksum, sameNumber: namesake ? namesake.number : '' };
}
