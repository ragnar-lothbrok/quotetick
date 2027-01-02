# Contributing to Quotetick

Thanks for wanting to help. Quotetick is open source under the [MIT licence](LICENSE), and contributions are accepted under the same licence.

## What you need

- Node 20 or later
- Git
- A current browser

Nothing else. The project has no dependencies, and it should stay that way unless there is a very good reason.

## Set up

```bash
git clone https://github.com/ragnar-lothbrok/quotetick.git
cd quotetick
npm test
npm run build
```

Open `dist/index.html` in a browser to use the editor you just built. Run `npm run build` again after each change; there is no watch mode.

## Tests

There is one suite, run with `npm test`. It uses Node's built-in test runner.

- `test/core.test.js`: money, rounding, tax splits, discounts, GSTIN, amount in words, checksum and the acceptance check.
- `test/export.test.js`: the exported file, script injection, and the content security policy.
- `test/backup.test.js`: the password-protected backup file, and restoring from it.
- `test/book.test.js`, `test/replies.test.js`, `test/breaks.test.js`, `test/paste.test.js`: saved clients and items, client replies, price breaks, and pasted rows.
- `test/store.test.js`: quote numbers, revisions, and two open tabs.
- `test/gst-extras.test.js`: cess, reverse charge and the composition scheme.
- `test/words.test.js`: every language has every wording, and nothing is left in English.
- `test/docs.test.js`: the documentation pages agree with the code and load nothing from outside.

There are no automated browser tests. If you change anything a person can see, also check it by hand:

- the editor at desktop width and at phone width (about 375 pixels)
- an exported quote: tick options, copy the summary, print it
- the browser console, which should stay empty

## Code layout

`src/core.js` holds all the logic and no browser code. `src/render.js` makes the markup, with its wording from `src/words.js`. `src/viewer.js` runs inside an exported quote, and `src/editor.js` runs the editor. `src/backup.js` makes and opens backup files. `build.mjs` joins them into one page. The README has the full table.

## Conventions

These are the rules the code already follows.

- **Money is whole numbers.** Amounts are in minor units (paise, cents), quantities in thousandths, percentages in hundredths of a percent. Never use decimals for money. Round with `mulDiv` and share out with `allocate`, so totals always add up.
- **All markup goes through the `html` tag** in `src/render.js`, which escapes every value. Do not build markup by joining strings, and do not add inline `style` attributes or inline event handlers: the content security policy blocks them.
- **No network requests,** in the editor or in an exported quote.
- **The build joins files into one scope.** Keep each `import` on one line at the top of the file, use named exports only, and do not reuse a top-level name in two source files.
- **Anything that reads a quote calls `normalizeQuote` first.** New fields need a default and a limit there, plus a line in `docs/format.html` and `docs/example-quote.json`. A test fails if they drift. A new field must also be left out of the checksum while it is at its default (see `withoutUnusedOptions` in `src/core.js`), so quotes that were already sent keep their checksum.
- **Tax rules need an official source.** Link the government page in the README. Quotetick never suggests a tax rate.
- **Wording is plain.** Sentence case, no jargon, and messages that say what to do next.
- **Style:** two spaces, single quotes, semicolons, modern JavaScript modules.
- **Commits:** one short line in the imperative, such as "Warn about 0% rates". One change per commit.

## Proposing a change

1. For anything large, open an issue first and describe what you want to do.
2. Create a branch from `main`.
3. Make the change and add or update tests. A bug fix needs a test that failed before the fix.
4. Run `npm test` and `npm run build`, and do the hand checks above if the change is visible.
5. Open a pull request. Say what changed, why, and how you tested it.

A reviewer will look for these things:

- the tests pass, and new behaviour has a test
- sums still add up, and no decimals are used for money
- user text is still escaped, and nothing loads from outside
- the README and the documentation pages match the new behaviour
- no new dependency

## Sample data

Use invented data only: in tests, samples, screenshots, issues and pull requests.

- Never include real personal data, real client names, real quotes or real GSTINs.
- Never commit secrets, keys or `.env` files. Quotetick needs none.
- For a sample GSTIN, use a made-up PAN such as `AAAAA0000A` and work out the last character with `gstinCheckChar` from `src/core.js`.

## Reporting a problem

Open an issue with the steps to reproduce it and what you expected. If the problem needs a quote to show it, save the draft as JSON and replace the details with invented ones first.
