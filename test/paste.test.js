import test from 'node:test';
import assert from 'node:assert/strict';
import { splitRows, readItems } from '../src/paste.js';

const only = (items, ...keys) => items.map((it) => keys.map((k) => it[k]));

test('rows copied from a spreadsheet are read by their headings, in any order', () => {
  const r = readItems('Rate\tParticulars\tQty\tGST %\tHSN/SAC\tAmount\n₹1,200.50\tCopy editing\t7.5\t18%\t998314\t9003.75\nRs. 500\tHosting\t\t\t\t500\n', 'INR');
  assert.deepEqual(r.problems, []);
  assert.deepEqual(only(r.items, 'name', 'price', 'qty', 'rate', 'code'), [['Copy editing', 120050, 7500, 1800, '998314'], ['Hosting', 50000, 1000, null, '']]);
  assert.deepEqual(r.ignored, ['Amount'], 'a line total is not mistaken for the price of one');
});

test('without headings the columns are read in the documented order', () => {
  const r = readItems('Design,"Logo, and a ""mark""",2,days,4000,18,998391\r\nAudit,,1,,2500', 'INR');
  assert.deepEqual(r.problems, []);
  assert.deepEqual(only(r.items, 'name', 'detail', 'qty', 'unit', 'price', 'rate', 'code'), [['Design', 'Logo, and a "mark"', 2000, 'days', 400000, 1800, '998391'], ['Audit', '', 1000, '', 250000, null, '']]);
});

test('quoted cells keep their line breaks, and semicolons and tabs separate too', () => {
  assert.deepEqual(splitRows('"a\nb";"c;d"\n\n;e'), [['a\nb', 'c;d'], ['', 'e']]);
  assert.deepEqual(splitRows('a, b\tc'), [['a, b', 'c']]);
  assert.deepEqual(splitRows('\ufeff5" pipe,2'), [['5" pipe', '2']]);
  assert.deepEqual(splitRows(' \n,,\n'), []);
});

test('a cell that cannot be read is reported with its row, never guessed', () => {
  const r = readItems('Name\tPrice\tQty\nA\tabout 500\t1\n\t20\t1\nC\t-5\t1e3\nD\t1.005\t1', 'INR');
  assert.deepEqual(r.problems, ['Row 2: "about 500" is not a price that can be used.', 'Row 3 has no name.', 'Row 4: "1e3" is not a quantity that can be used.', 'Row 4: "-5" is not a price that can be used.', 'Row 5: "1.005" is not a price that can be used.']);
  assert.match(readItems('Name\tQty\nA\t1', 'INR').problems[0], /No price column/);
  assert.match(readItems('Name\tPrice\tRate\nA\t1\t2', 'INR').problems[0], /Two columns/);
  assert.match(readItems('Name\tPrice\tGST\nA\t1\t101', 'INR').problems[0], /tax rate/);
});

test('the currency decides the symbol and the decimals', () => {
  assert.equal(readItems('A,,1,,$1200', 'USD').items[0].price, 120000);
  assert.equal(readItems('A,,1,,¥1200', 'JPY').items[0].price, 1200);
  assert.equal(readItems('A,,1,,12.5', 'JPY').problems.length, 1);
  assert.equal(readItems('A,,1,,$5', 'INR').problems.length, 1, 'another currency is not silently read as rupees');
});
