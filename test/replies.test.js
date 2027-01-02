import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReply, buildAcceptance, checkAcceptance, defaultSelection, normalizeQuote, normalizeReplies, trimSent, quoteChecksum, LIMITS } from '../src/core.js';
import { sealBackup, openBackup, mergeBackup } from '../src/backup.js';
import { renderQuote } from '../src/render.js';
import { sampleQuote } from '../src/sample.js';

const q = normalizeQuote(sampleQuote());
const sel = defaultSelection(q);
const other = normalizeQuote({ to: { name: 'Someone' } });

test('accepting still produces exactly the summary it always did', () => {
  const by = { name: 'Ravi', note: 'Thanks', when: '2 Jan 2027' };
  assert.equal(buildReply(q, sel, by), buildAcceptance(q, sel, by));
});

test('a request for changes names the quote and carries the words back', () => {
  const sentText = buildReply(q, sel, { kind: 'changes', name: 'Ravi', note: 'Please split\n\nthe advance: (half and half)', when: '2 Jan 2027' });
  assert.match(sentText, /^Changes wanted to quote Q-2027-014 - Website redesign/);
  const r = checkAcceptance([q], other, sentText);
  assert.deepEqual([r.status, r.source, r.copy], ['changes', 'download', q]);
  assert.equal(r.note, 'Please split the advance: (half and half)');
  // An email client may quote the text and wrap its lines.
  const mailed = sentText.replace('split the', 'split\nthe').replace('/changes', '/\nchanges').split('\n').map((l) => '> ' + l).join('\r\n');
  assert.deepEqual([checkAcceptance([q], other, mailed).status, checkAcceptance([q], other, mailed).note], ['changes', r.note]);
  assert.equal(checkAcceptance([], q, sentText).source, 'draft');
});

test('a decline is read, with or without a reason', () => {
  const bare = checkAcceptance([q], other, buildReply(q, sel, { kind: 'decline' }));
  assert.deepEqual([bare.status, bare.note], ['declined', '']);
  assert.equal(checkAcceptance([q], other, buildReply(q, sel, { kind: 'decline', note: '(too soon)' })).note, '(too soon)');
  assert.equal(checkAcceptance([other], other, buildReply(q, sel, { kind: 'decline' })).status, 'not-found');
  // Neither is ever taken for an acceptance.
  for (const kind of ['changes', 'decline']) assert.doesNotMatch(buildReply(q, sel, { kind }), /QT[12]\/|Accept/);
});

test('the quote offers the three replies, with accept chosen', () => {
  const page = String(renderQuote(q));
  assert.deepEqual([...page.matchAll(/name="ql-reply" value="(\w+)"( checked)?/g)].map((m) => m[1] + (m[2] || '')), ['accept checked', 'changes', 'decline']);
});

test('only known answers about kept quotes are remembered', () => {
  const sum = quoteChecksum(q);
  const good = { status: 'accepted', on: '2027-01-02', total: 5, note: 'x' };
  assert.deepEqual(normalizeReplies({ [sum]: good, 'aaaa-bbbb-cccc-dddd': good }, [q]), { [sum]: good });
  for (const bad of [null, 3, { [sum]: 1 }, { [sum]: { status: 'maybe' } }, { [sum]: { status: 'waiting' } }]) assert.deepEqual(normalizeReplies(bad, [q]), {});
  assert.deepEqual(normalizeReplies({ [sum]: { status: 'declined', on: 'soon', total: 9, note: 4 } }, [q]), { [sum]: { status: 'declined', on: '', total: null, note: '4' } });
});

test('sent copies are limited by number and by size, and the newest is always kept', () => {
  assert.equal(trimSent(Array(LIMITS.sent + 5).fill(other)).length, LIMITS.sent);
  const big = { ...other, logo: 'x'.repeat(LIMITS.sentChars / 2) };
  assert.equal(trimSent([big, big, big]).length, 1);
  assert.equal(trimSent([{ ...big, logo: 'x'.repeat(LIMITS.sentChars * 2) }, other]).length, 1);
});

test('a backup carries the answers, and an answer already here wins', async () => {
  const sums = [quoteChecksum(q), quoteChecksum(other)];
  const from = { drafts: {}, sent: [q, other], replies: { [sums[0]]: { status: 'accepted', on: '', total: 1, note: '' }, [sums[1]]: { status: 'declined', on: '', total: null, note: 'no' } } };
  const backup = await openBackup(await sealBackup(from, 'long enough'), 'long enough');
  const store = { drafts: {}, sent: [q], replies: { [sums[0]]: { status: 'changes', on: '', total: null, note: 'mine' } } };
  mergeBackup(store, backup, () => 'dx');
  assert.deepEqual(sums.map((s) => store.replies[s].status), ['changes', 'declined']);
});
