// What the editor keeps in the browser, and the rules for changing it. No DOM in here, so Node can test it.
import { normalizeQuote, normalizeBook, normalizeReplies } from './core.js';

/** The saved colour choice: light, dark, or auto to follow the system. */
export const themeChoice = (v) => (['light', 'dark'].includes(v) ? v : 'auto');

/** Rebuild the store from whatever was saved. Anything that is not a store gives an empty one. */
export function readStore(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const drafts = {};
  for (const [id, d] of Object.entries(s.drafts && typeof s.drafts === 'object' ? s.drafts : {})) if (/^d[a-z0-9]+$/.test(id)) drafts[id] = normalizeQuote(d);
  const sent = (Array.isArray(s.sent) ? s.sent : []).map((x) => normalizeQuote(x));
  return { current: typeof s.current === 'string' ? s.current : '', drafts, sent, replies: normalizeReplies(s.replies, sent), book: normalizeBook(s.book), theme: themeChoice(s.theme) };
}

/**
 * Another tab has saved. Take over what it saved, but keep this tab's choice of open draft.
 * With `keepOpen` the open draft stays as it is here, because someone is typing in this tab.
 * A draft that is open here is never lost, even if the other tab deleted it.
 */
export function takeOver(mine, theirs, keepOpen) {
  const open = mine.drafts[mine.current];
  const drafts = { ...theirs.drafts };
  if (open && (keepOpen || !drafts[mine.current])) drafts[mine.current] = open;
  return { ...theirs, drafts, current: mine.current };
}

/** The number after this one: the last run of digits goes up by one, keeping its zeros, until it is not in use. */
export function nextNumber(number, used) {
  const m = /^(.*?)(\d+)(\D*)$/s.exec(number.replace(/\s+R\d+$/i, ''));
  if (!m) return '';
  const taken = new Set(used.map((n) => n.trim()));
  let n = BigInt(m[2]);
  let out;
  do { n += 1n; out = (m[1] + String(n).padStart(m[2].length, '0') + m[3]).trim(); } while ([...taken].some((t) => t === out || t.startsWith(out + ' R')));
  return out.slice(0, 60);
}

/** The next revision of a quote: "Q-14" gives "Q-14 R2", and "Q-14 R2" gives "Q-14 R3". */
export function nextRevision(number, used) {
  const base = number.trim().replace(/\s+R\d+$/i, '').slice(0, 54);
  if (!base) return '';
  const taken = new Set(used.map((n) => n.trim().toUpperCase()));
  let n = 2;
  while (taken.has(`${base} R${n}`.toUpperCase())) n++;
  return `${base} R${n}`;
}
