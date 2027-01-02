// Joins the source files into one page. No dependencies: run "node build.mjs".
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const strip = (f) => read(f).replace(/^import .*?;\n/gms, '').replace(/^export /gm, '');
const hash = (s) => 'sha256-' + createHash('sha256').update(s).digest('base64');
const wrap = (files, last) => {
  const code = `'use strict';(() => {\n${files.map((f) => strip('src/' + f)).join('\n')}\n${last}\n})();`;
  if (/<\/script|<!--/i.test(code)) throw new Error('The script contains text that would end its own element.');
  return code;
};

const SITE = 'https://ragnar-lothbrok.github.io/quotetick/';
// Facts for search engines. This is data, not code: browsers never run it, so the script policy stays as it is.
const ABOUT = {
  '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Quotetick', url: SITE, image: SITE + 'docs/preview.png',
  description: 'Quote and estimate builder with GST. Clients tick packages and add-ons and see the total change.',
  applicationCategory: 'BusinessApplication', operatingSystem: 'Any, in a current web browser', browserRequirements: 'Requires JavaScript', inLanguage: 'en',
  isAccessibleForFree: true, license: 'https://opensource.org/license/mit', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
};
export const PAGES = ['', 'docs/', 'docs/format.html'];
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `<url><loc>${SITE}${p}</loc></url>\n`).join('')}</urlset>\n`;
export const robots = () => `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`;

export function makeAssets() {
  const css = read('src/quote.css');
  const js = wrap(['core.js', 'words.js', 'render.js', 'viewer.js'], 'bootQuoteFile();');
  return { css, js, cssHash: hash(css), jsHash: hash(js) };
}

export function build() {
  const assets = makeAssets();
  const js = wrap(['core.js', 'words.js', 'render.js', 'viewer.js', 'export.js', 'sample.js', 'backup.js', 'paste.js', 'store.js', 'editor.js'],
    `startEditor(${JSON.stringify(assets).replace(/</g, '\\u003c')});`);
  const css = read('docs/theme.css') + read('src/editor.css');
  // A page opened from a blob: address inherits this policy, so it also has to allow the quote file's own script and style.
  const csp = `default-src 'none'; img-src data:; style-src '${hash(css)}' '${assets.cssHash}'; script-src '${hash(js)}' '${assets.jsHash}'; base-uri 'none'; form-action 'none'`;
  const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('docs/favicon.svg')).toString('base64');
  const parts = { CSP: csp, CSS: css, JS: js, ICON: icon, DATA: JSON.stringify(ABOUT).replace(/</g, '\\u003c') };
  return { assets, page: read('src/editor.html').replace(/%%(CSP|CSS|JS|ICON|DATA)%%/g, (_, k) => parts[k]) };
}

if (process.argv[1] && import.meta.url.endsWith('/build.mjs') && process.argv[1].endsWith('build.mjs')) {
  const { buildQuoteFile } = await import('./src/export.js');
  const { sampleQuote } = await import('./src/sample.js');
  const { assets, page } = build();
  mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('dist/index.html', import.meta.url), page);
  writeFileSync(new URL('dist/sample-quote.html', import.meta.url), buildQuoteFile(sampleQuote(new Date(), 365), assets));
  writeFileSync(new URL('dist/sitemap.xml', import.meta.url), sitemap());
  writeFileSync(new URL('dist/robots.txt', import.meta.url), robots());
  // The documentation pages are plain files; they are published next to the editor.
  cpSync(new URL('docs/', import.meta.url), new URL('dist/docs/', import.meta.url), { recursive: true });
  console.log(`dist/index.html ${(page.length / 1024).toFixed(0)} KB`);
}
