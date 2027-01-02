import test from 'node:test';
import assert from 'node:assert/strict';
import { BACKUP, sealBackup, openBackup, mergeBackup, looksLikeBackup } from '../src/backup.js';
import { normalizeQuote, quoteChecksum, LIMITS } from '../src/core.js';
import { sampleQuote } from '../src/sample.js';

const sample = (over = {}) => normalizeQuote({ ...sampleQuote(new Date(2027, 0, 4)), ...over });
const store = () => ({ current: 'da', drafts: { da: sample(), db: sample({ number: 'Q-2', title: 'Second quote' }) }, sent: [sample({ number: 'Q-sent' })] });
const code = async (promise) => { try { await promise; return 'opened'; } catch (e) { return e.code; } };
const secret = 'kite-flying-41';

test('a backup opens with its password and gives back every draft', async () => {
  const file = await sealBackup(store(), secret);
  const back = await openBackup(file, secret);
  assert.deepEqual(back.drafts, Object.values(store().drafts));
  assert.deepEqual(back.sent, store().sent);
  const head = JSON.parse(file);
  assert.deepEqual([head.format, head.version, head.kdf, head.cipher, head.iterations], ['quotetick-backup', 1, 'PBKDF2-SHA-256', 'AES-256-GCM', 600000]);
  assert.ok(looksLikeBackup(head) && !looksLikeBackup(sample()) && !looksLikeBackup(null));
});

test('nothing in the file can be read without the password', async () => {
  const file = await sealBackup(store(), secret);
  for (const text of ['Neem', 'Paper Kite', 'Q-2027-014', '27AAAAA0000A1Z2', secret]) assert.ok(!file.includes(text), text);
  assert.ok(!Buffer.from(JSON.parse(file).data, 'base64').toString('latin1').includes('Neem'));
  // The same drafts and password never give the same file twice.
  const again = JSON.parse(await sealBackup(store(), secret));
  assert.notEqual(again.salt, JSON.parse(file).salt);
  assert.notEqual(again.data, JSON.parse(file).data);
});

test('a wrong password or a changed file is refused', async () => {
  const file = await sealBackup(store(), secret);
  assert.equal(await code(openBackup(file, secret + ' ')), 'locked');
  assert.equal(await code(openBackup(file, '')), 'locked');
  const head = JSON.parse(file);
  const flip = (s) => (s[10] === 'A' ? 'B' : 'A');
  for (const key of ['data', 'iv', 'salt']) {
    const changed = { ...head, [key]: head[key].slice(0, 10) + flip(head[key]) + head[key].slice(11) };
    assert.equal(await code(openBackup(JSON.stringify(changed), secret)), 'locked', key);
  }
  assert.equal(await code(openBackup(JSON.stringify({ ...head, iterations: 600001 }), secret)), 'locked');
});

test('other files, weak settings and short passwords are refused', async () => {
  const head = JSON.parse(await sealBackup(store(), secret));
  for (const other of ['', 'hello', '[]', 'null', JSON.stringify(sample()), JSON.stringify({ ...head, format: 'something' }), JSON.stringify({ ...head, version: 2 }),
    JSON.stringify({ ...head, iterations: 1000 }), JSON.stringify({ ...head, iterations: 1e9 }), JSON.stringify({ ...head, cipher: 'none' }), JSON.stringify({ ...head, data: '<script>' }), JSON.stringify({ ...head, salt: 5 })]) {
    assert.equal(await code(openBackup(other, secret)), 'not-backup', other.slice(0, 40));
  }
  assert.equal(BACKUP.minPassword, 8);
  for (const weak of ['', '1234567', undefined, 12345678]) assert.equal(await code(sealBackup(store(), weak)), 'short');
  assert.equal(await code(sealBackup(store(), '12345678')), 'opened');
});

test('restoring adds drafts and never replaces or removes one', async () => {
  const mine = store();
  const edited = sample({ number: 'Q-2', title: 'Second quote, edited here' });
  mine.drafts.db = edited;
  const theirs = { drafts: [sample(), sample({ number: 'Q-2', title: 'Second quote' }), sample({ number: 'Q-3' }), sample({ number: 'Q-3' })], sent: [sample({ number: 'Q-sent' }), sample({ number: 'Q-other' })] };
  let n = 0;
  const result = mergeBackup(mine, theirs, () => 'dnew' + ++n);
  assert.deepEqual(result, { added: 2, skipped: 2, saved: 0 });
  assert.deepEqual(Object.keys(mine.drafts), ['da', 'db', 'dnew1', 'dnew2']);
  assert.equal(mine.drafts.db, edited);
  assert.deepEqual([mine.drafts.dnew1.title, mine.drafts.dnew2.number], ['Second quote', 'Q-3']);
  assert.deepEqual(mine.sent.map((x) => x.number), ['Q-sent', 'Q-other']);
  assert.equal(mine.current, 'da');
  // The list of sent copies stays within its limit, and the ones already here come first.
  const many = { drafts: [], sent: Array.from({ length: LIMITS.sent + 20 }, (_, i) => sample({ number: 'S' + i })) };
  mergeBackup(mine, many, () => 'x');
  assert.equal(mine.sent.length, LIMITS.sent);
  assert.equal(mine.sent[0].number, 'Q-sent');
});

test('what comes out of a backup is normalised like any imported quote', async () => {
  const odd = { drafts: { d1: { ...sample(), title: 'x'.repeat(900), items: [{ name: '<b>', price: -5, kind: 'nonsense' }], extra: 'dropped' } }, sent: [] };
  const back = await openBackup(await sealBackup(odd, secret), secret);
  assert.equal(back.drafts[0].title.length, 300);
  assert.deepEqual([back.drafts[0].items[0].kind, back.drafts[0].items[0].price, 'extra' in back.drafts[0]], ['fixed', 0, false]);
  assert.equal(quoteChecksum(back.drafts[0]), quoteChecksum(normalizeQuote(odd.drafts.d1)));
});
