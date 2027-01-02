import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBook, saveToBook, clientChoices, itemChoices, normalizeQuote, LIMITS } from '../src/core.js';
import { sealBackup, openBackup, mergeBackup } from '../src/backup.js';

const empty = () => ({ clients: [], items: [] });
const draft = (name, items = []) => normalizeQuote({ to: { name }, items });

test('saving a client or item adds it once and then updates it', () => {
  const book = empty();
  assert.equal(saveToBook(book, 'clients', { name: 'Neem & Clay', contact: 'Ravi', state: '29' }), 'added');
  assert.equal(saveToBook(book, 'clients', { name: ' neem & clay ', contact: 'ravi', state: '27' }), 'updated');
  assert.equal(saveToBook(book, 'clients', { name: 'Neem & Clay', contact: 'Meera' }), 'added', 'another contact is another entry');
  assert.deepEqual(book.clients.map((c) => [c.contact, c.state]).sort(), [['ravi', '27'], ['Meera', '']].sort());
  assert.equal(saveToBook(book, 'items', { name: 'Audit', price: 100, currency: 'INR', id: 'f1', selected: true }), 'added');
  assert.equal(saveToBook(book, 'items', { name: 'audit', price: 250, currency: 'INR' }), 'updated');
  assert.equal(saveToBook(book, 'items', { name: 'Audit', price: 300, currency: 'USD' }), 'added', 'each currency has its own price');
  assert.deepEqual(book.items.map((i) => [i.price, i.currency]), [[250, 'INR'], [300, 'USD']]);
  for (const k of ['id', 'kind', 'selected', 'group']) assert.ok(!(k in book.items[0]), k);
});

test('a full list refuses new entries but still updates old ones', () => {
  const book = { clients: Array.from({ length: LIMITS.book }, (_, i) => ({ name: 'C' + i, contact: '' })), items: [] };
  assert.equal(saveToBook(book, 'clients', { name: 'New' }), 'full');
  assert.equal(saveToBook(book, 'clients', { name: 'C7', email: 'x' }), 'updated');
  assert.equal(book.clients.length, LIMITS.book);
});

test('a damaged saved list is cleaned, not trusted', () => {
  for (const bad of [null, 1, 'x', [], { clients: 3, items: { a: 1 } }]) assert.deepEqual(normalizeBook(bad), empty());
  const book = normalizeBook({ clients: [{ name: 'B', extra: 1 }, { name: ' ' }, null, { name: 'A' }, { name: 'b' }], items: [{ name: 'W', price: -5, currency: 'XXX' }] });
  assert.deepEqual(book.clients.map((c) => c.name), ['A', 'b']);
  assert.ok(!('extra' in book.clients[1]));
  assert.deepEqual([book.items[0].price, book.items[0].currency], [0, 'INR']);
  assert.deepEqual(normalizeBook(book), book, 'cleaning twice changes nothing');
});

test('saved entries come first in the lists and are not repeated from drafts', () => {
  const book = empty();
  const other = draft('Zed Ltd', [{ id: 'f1', name: 'Audit', price: 100 }]);
  saveToBook(book, 'clients', other.to);
  saveToBook(book, 'items', { ...other.items[0], currency: 'INR' });
  const drafts = { d1: draft('Me'), d2: other, d3: draft('Abe Ltd', [{ id: 'f1', name: 'Audit', price: 900 }]) };
  assert.deepEqual(clientChoices(drafts, 'd1', book.clients).map((c) => [c.label, Boolean(c.saved)]), [['Zed Ltd', true], ['Abe Ltd', false]]);
  const items = itemChoices(drafts, 'd1', 'INR', book.items);
  assert.deepEqual(items.map((c) => [c.label, Boolean(c.saved)]), [['Audit - ₹1.00', true], ['Audit - ₹9.00', false]]);
  assert.ok(!('currency' in items[0].item));
  assert.deepEqual(itemChoices({}, 'd1', 'USD', book.items), [], 'an item in another currency is not offered');
});

test('a backup carries the saved list, adds what is missing and keeps what is here', async () => {
  const from = { drafts: {}, sent: [], book: empty() };
  saveToBook(from.book, 'clients', { name: 'Old', phone: '1' });
  saveToBook(from.book, 'clients', { name: 'Only there' });
  saveToBook(from.book, 'items', { name: 'Audit', price: 5, currency: 'INR' });
  const backup = await openBackup(await sealBackup(from, 'long enough'), 'long enough');
  const store = { drafts: {}, sent: [], book: empty() };
  saveToBook(store.book, 'clients', { name: 'Old', phone: '2' });
  assert.equal(mergeBackup(store, backup, () => 'dx').saved, 2);
  assert.deepEqual(store.book.clients.map((c) => [c.name, c.phone]), [['Old', '2'], ['Only there', '']]);
  assert.equal(store.book.items[0].price, 5);
  // A backup made before saved lists existed still opens.
  assert.equal(mergeBackup(store, { drafts: [], sent: [] }, () => 'dx').saved, 0);
});
