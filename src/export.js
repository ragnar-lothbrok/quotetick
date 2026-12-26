import { normalizeQuote, quoteChecksum } from './core.js';
import { renderQuote, esc } from './render.js';

/** JSON that is safe inside a <script> element: no character that could end the element survives. */
export function scriptJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

/**
 * Build the file the client receives.
 * `assets` is made by build.mjs: { css, js, cssHash, jsHash }. The hashes go into a content security
 * policy, so the browser runs only the script that shipped with the tool and refuses all network requests.
 */
export function buildQuoteFile(raw, assets) {
  const q = normalizeQuote(raw);
  const title = [q.title || 'Quote', q.number, q.from.name].filter(Boolean).join(' - ');
  return [
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src '${assets.cssHash}'; script-src '${assets.jsHash}'; base-uri 'none'; form-action 'none'">\n`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="referrer" content="no-referrer">\n<meta name="robots" content="noindex">\n',
    `<title>${esc(title)}</title>\n<style>`, assets.css, '</style>\n</head>\n<body>\n',
    '<noscript><p class="ql-noscript">Scripts are off here, so you can read this quote but not change the options. Open the file in a web browser to choose.</p></noscript>\n',
    '<main id="quote">', String(renderQuote(q)), '</main>\n',
    '<script type="application/json" id="quote-data">', scriptJson({ checksum: quoteChecksum(q), quote: q }), '<\/script>\n',
    '<script>', assets.js, '<\/script>\n</body>\n</html>\n',
  ].join('');
}

export function fileName(q, ext) {
  const base = [q.number, q.to.name].join(' ').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${base || 'quote'}.${ext}`;
}
