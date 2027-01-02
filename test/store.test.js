import test from 'node:test';
import assert from 'node:assert/strict';
import { readStore, takeOver, nextNumber, nextRevision } from '../src/store.js';

test('anything that is not a saved store gives an empty one', () => {
  const empty = { current: '', drafts: {}, sent: [], replies: {}, book: { clients: [], items: [] }, theme: 'auto' };
  for (const bad of [null, undefined, 3, 'x', [], { drafts: 4, sent: 'no', current: 9, theme: 'pink' }]) assert.deepEqual(readStore(bad), empty);
  const s = readStore({ current: 'da', drafts: { da: { title: 'Kept' }, 'bad id': {}, __proto__x: {} }, theme: 'dark' });
  assert.deepEqual([Object.keys(s.drafts), s.drafts.da.title, s.theme], [['da'], 'Kept', 'dark']);
  assert.deepEqual(readStore(JSON.parse(JSON.stringify(s))), s, 'saving and reading changes nothing');
});

const store = (current, drafts) => readStore({ current, drafts: Object.fromEntries(Object.entries(drafts).map(([k, title]) => [k, { title }])) });
const titles = (s) => Object.fromEntries(Object.entries(s.drafts).map(([k, d]) => [k, d.title]));

test('a second tab does not bring back or lose drafts', () => {
  const mine = store('da', { da: 'Typing here', db: 'Old', dgone: 'Deleted there' });
  const theirs = store('db', { da: 'Before', db: 'New', dnew: 'Added there' });
  const typing = takeOver(mine, theirs, true);
  assert.deepEqual(titles(typing), { da: 'Typing here', db: 'New', dnew: 'Added there' });
  assert.equal(typing.current, 'da', 'each tab keeps its own open draft');
  assert.equal(takeOver(mine, theirs, false).drafts.da.title, 'Before', 'an idle tab shows what the other one wrote');
  // The open draft survives even if the other tab deleted it.
  assert.equal(takeOver(mine, store('db', { db: 'x' }), false).drafts.da.title, 'Typing here');
});

test('the next number keeps its shape and skips numbers in use', () => {
  assert.equal(nextNumber('Q-2027-014', []), 'Q-2027-015');
  assert.equal(nextNumber('Q-2027-014', ['Q-2027-015', ' Q-2027-016 ']), 'Q-2027-017');
  assert.equal(nextNumber('099', []), '100');
  assert.equal(nextNumber('INV/9/A', []), 'INV/10/A');
  assert.equal(nextNumber('Q-14 R2', []), 'Q-15', 'a revision does not count as a number');
  assert.equal(nextNumber('Q-14', ['Q-15 R2']), 'Q-16');
  assert.equal(nextNumber('Draft', []), '');
  assert.equal(nextNumber('', []), '');
  assert.equal(nextNumber('9'.repeat(20), []), '1' + '0'.repeat(20));
});

test('revisions count up from the first version', () => {
  assert.equal(nextRevision('Q-14', []), 'Q-14 R2');
  assert.equal(nextRevision('Q-14 R2', ['Q-14', 'Q-14 R2']), 'Q-14 R3');
  assert.equal(nextRevision('Q-14', ['Q-14 r2']), 'Q-14 R3');
  assert.equal(nextRevision('  ', []), '');
  assert.ok(nextRevision('x'.repeat(60), []).endsWith(' R2'), 'the revision is never cut off');
});
