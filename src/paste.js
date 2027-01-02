// Turns rows copied from a spreadsheet, or a CSV file, into quote items.
import { CURRENCIES, LIMITS, parseScaled } from './core.js';

/** Split pasted text into rows of cells. Tabs win over semicolons, and semicolons over commas. Quoted cells may hold any of them. */
export function splitRows(pasted) {
  const s = String(pasted).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const plain = s.replace(/"[^"]*"/g, '');
  const between = plain.includes('\t') ? '\t' : plain.includes(';') ? ';' : ',';
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === between || c === '\n') { rows.at(-1).push(cell.trim()); cell = ''; if (c === '\n') rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}

// In price lists "Rate" means the price for one, so the tax column has to say that it is tax.
const HEADINGS = {
  name: ['name', 'item', 'item name', 'product', 'service', 'particulars'],
  detail: ['description', 'details', 'detail', 'notes'],
  qty: ['quantity', 'qty', 'nos'],
  unit: ['unit', 'units', 'uom'],
  price: ['price', 'unit price', 'price each', 'rate', 'cost'],
  rate: ['tax', 'tax rate', 'gst', 'gst rate', 'vat', 'vat rate', 'igst'],
  code: ['hsn', 'sac', 'hsn/sac', 'hsn code', 'sac code', 'code'],
  cess: ['cess', 'cess rate'],
  discount: ['discount', 'discount rate', 'disc'],
};
export const PASTE_ORDER = ['name', 'detail', 'qty', 'unit', 'price', 'rate', 'code'];
const plainHeading = (s) => s.toLowerCase().replace(/%|\(.*?\)|\./g, '').replace(/\s+/g, ' ').trim();

/**
 * Read items out of pasted text. Returns { items, problems, ignored }: each problem says which row and why,
 * and `ignored` names the columns that were not understood. An item with no tax rate has `rate` null.
 * With a heading row the columns may be in any order, otherwise they follow PASTE_ORDER.
 */
export function readItems(pasted, currency) {
  const rows = splitRows(pasted);
  const problems = [];
  if (!rows.length) return { items: [], problems, ignored: [] };
  const named = rows[0].map((h) => Object.keys(HEADINGS).find((k) => HEADINGS[k].includes(plainHeading(h))));
  // One word that happens to be a heading is not a heading row; a name column and another one are.
  const hasHead = named.includes('name') && named.filter(Boolean).length > 1 || rows[0].length === 1 && named[0] === 'name' && rows.length > 1;
  const columns = hasHead ? named : PASTE_ORDER;
  const twice = hasHead && columns.find((k, i) => k && columns.indexOf(k) !== i);
  if (twice) return { items: [], problems: [`Two columns look like the ${twice === 'rate' ? 'tax rate' : twice === 'code' ? 'HSN/SAC code' : twice === 'qty' ? 'quantity' : twice}. Rename or remove one.`], ignored: [] };
  if (hasHead && !columns.includes('price')) return { items: [], problems: ['No price column was found. Name it Price or Rate.'], ignored: [] };
  const ignored = hasHead ? rows[0].filter((h, i) => h && !columns[i]) : [];
  const items = [];
  const symbols = new RegExp(`^(?:${CURRENCIES[currency].symbol.trim().replace(/\$/g, '\\$')}|${currency}|Rs\\.?)\\s*`, 'i');
  rows.slice(hasHead ? 1 : 0).forEach((row, i) => {
    const at = `Row ${i + 1 + (hasHead ? 1 : 0)}`;
    const cell = (k) => row[columns.indexOf(k)] ?? '';
    const read = (k, what, digits, most, empty) => {
      const typed = k === 'price' ? cell(k).replace(symbols, '') : cell(k).replace(/\s*%$/, '');
      if (!typed) return empty;
      const n = parseScaled(typed, digits);
      if (n === null || n > most) { problems.push(`${at}: "${cell(k).slice(0, 40)}" is not a ${what} that can be used.`); return empty; }
      return n;
    };
    if (!cell('name')) { problems.push(`${at} has no name.`); return; }
    items.push({
      name: cell('name'), detail: cell('detail'), unit: cell('unit'), code: cell('code'),
      qty: read('qty', 'quantity', 3, LIMITS.qty, 1000), price: read('price', 'price', CURRENCIES[currency].digits, LIMITS.money, 0),
      rate: read('rate', 'tax rate', 2, 10000, null), cess: read('cess', 'cess rate', 2, 50000, 0), discount: read('discount', 'discount', 2, 10000, 0),
    });
  });
  return { items, problems, ignored };
}
