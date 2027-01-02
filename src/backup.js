// One password-protected file holding every draft. Uses the browser's own Web Crypto; nothing is sent anywhere.
import { normalizeQuote, normalizeBook, saveToBook, normalizeReplies, trimSent, quoteChecksum, LIMITS } from './core.js';

export const BACKUP = { format: 'quotetick-backup', version: 1, iterations: 600000, minPassword: 8, maxDrafts: 500 };

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
const fromBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function backupKey(password, salt, iterations) {
  const typed = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, typed, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

function problem(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

/** The backup file as text. `store` is { drafts: { id: quote }, sent: [quote], book: { clients, items }, replies }. */
export async function sealBackup(store, password) {
  if (typeof password !== 'string' || password.length < BACKUP.minPassword) throw problem('short');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await backupKey(password, salt, BACKUP.iterations);
  const plain = new TextEncoder().encode(JSON.stringify({ drafts: Object.values(store.drafts).map((d) => normalizeQuote(d)), sent: store.sent, book: normalizeBook(store.book), replies: normalizeReplies(store.replies, store.sent) }));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  return JSON.stringify({
    format: BACKUP.format, version: BACKUP.version, kdf: 'PBKDF2-SHA-256', iterations: BACKUP.iterations, cipher: 'AES-256-GCM',
    salt: toBase64(salt), iv: toBase64(iv), data: toBase64(data),
  });
}

export const looksLikeBackup = (value) => Boolean(value) && typeof value === 'object' && value.format === BACKUP.format;

/**
 * Open a backup. Resolves to { drafts: [quote], sent: [quote], book, replies }, everything normalised.
 * Rejects with an error whose `code` is 'not-backup' (some other file) or 'locked' (wrong password, or the
 * file was changed or damaged; the two cannot be told apart).
 */
export async function openBackup(fileText, password) {
  let file;
  try { file = JSON.parse(fileText); } catch { throw problem('not-backup'); }
  const sane = looksLikeBackup(file) && file.version === 1 && file.kdf === 'PBKDF2-SHA-256' && file.cipher === 'AES-256-GCM' &&
    Number.isSafeInteger(file.iterations) && file.iterations >= 100000 && file.iterations <= 5000000 &&
    [file.salt, file.iv, file.data].every((s) => typeof s === 'string' && /^[A-Za-z0-9+/]+=*$/.test(s));
  if (!sane) throw problem('not-backup');
  let inside;
  try {
    const key = await backupKey(String(password), fromBase64(file.salt), file.iterations);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(file.iv) }, key, fromBase64(file.data));
    inside = JSON.parse(new TextDecoder().decode(plain));
  } catch { throw problem('locked'); }
  const quotes = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []).map((x) => normalizeQuote(x));
  const sent = quotes(inside?.sent, LIMITS.sent);
  return { drafts: quotes(inside?.drafts, BACKUP.maxDrafts), sent, replies: normalizeReplies(inside?.replies, sent), book: normalizeBook(inside?.book) };
}

/**
 * Add what a backup holds to `store` without replacing anything. A draft that is already here, with exactly
 * the same contents, is skipped. `newId` must return an unused draft id.
 */
export function mergeBackup(store, backup, newId) {
  const have = new Set(Object.values(store.drafts).map((d) => quoteChecksum(normalizeQuote(d))));
  let added = 0;
  let skipped = 0;
  for (const d of backup.drafts) {
    const sum = quoteChecksum(d);
    if (have.has(sum)) { skipped++; continue; }
    have.add(sum);
    store.drafts[newId()] = d;
    added++;
  }
  const sent = new Set(store.sent.map((x) => quoteChecksum(x)));
  store.sent = trimSent([...store.sent, ...backup.sent.filter((x) => !sent.has(quoteChecksum(x)))]);
  store.replies = normalizeReplies({ ...backup.replies, ...store.replies }, store.sent);
  // A saved client or item that is already here stays as it is.
  const here = normalizeBook(store.book);
  let saved = 0;
  for (const what of ['clients', 'items']) for (const row of backup.book?.[what] || []) {
    const before = [...here[what]];
    const result = saveToBook(here, what, row);
    if (result === 'added') saved++; else here[what] = before;
  }
  store.book = here;
  return { added, skipped, saved };
}
