# Quotetick

Quotetick is a quote and proposal builder for freelancers and small agencies. You write a quote with packages and optional add-ons, download it as one HTML file and send it to your client. The client opens the file, ticks what they want, watches the total change, and sends back a short acceptance summary.

It runs entirely in the browser. There is no account, no server and nothing to install, and the file you send works offline.

**[Open the editor](https://ragnar-lothbrok.github.io/quotetick/)** · **[See a sample quote](https://ragnar-lothbrok.github.io/quotetick/sample-quote.html)** · **[Documentation](https://ragnar-lothbrok.github.io/quotetick/docs/)**

![The Quotetick editor with a made-up sample quote: the form is on the left and the client's view is on the right](docs/screenshot.png)

## Features

- **Options the client can choose.** Fixed items, one or more choose-one groups of packages and any number of optional add-ons. Totals, tax and payment amounts update as the client ticks.
- **Quantities the client can set.** Let the client choose the number of hours, months or pages, between a lowest and a highest that you set.
- **Prices before or including tax.** Type prices before tax, or type the final price and have the tax worked back out.
- **Indian GST.** CGST and SGST (or UTGST) within a state, IGST across states, a rate per item, optional HSN/SAC codes, and a GSTIN check for typing mistakes.
- **Other tax setups.** A single named tax such as VAT or sales tax, or no tax at all.
- **Money that adds up.** Sums are done in whole paise with one rounding rule. Lines, taxes and milestones always add up to the total.
- **Indian number formatting.** Lakh and crore grouping for INR, the total in words, and eight other currencies.
- **Discounts, validity date, payment milestones and terms.**
- **One file to send.** The exported quote is a single HTML file with no outside requests. The client can print it or save it as a PDF.
- **An acceptance check.** Paste the client's summary back into the editor to compare it with your own copy.
- **Drafts stay with you.** Drafts are kept in your browser, and you can save and import them as JSON.
- **Reuse.** Copy a client's details or an item from any other draft.
- **Backup.** Save every draft in one password-protected file and restore it in another browser.

## Quick start

1. Open the editor. It starts with a sample from a made-up studio. Choose **New** for a blank quote.
2. Fill in your business, the client, the scope and the prices. The preview shows what the client will see.
3. Choose **Download quote** and send the HTML file to your client, or put it on any web host.
4. The client opens it, picks a package, ticks add-ons and sees the total change. They can print it, save it as a PDF, or copy a short acceptance summary to send back.
5. Paste that summary into **Check an acceptance**. Quotetick compares it with the copy you downloaded.

Some email services block HTML attachments, and some phone mail apps show them without running scripts. The client can then still read the quote, but not change the options. If that happens, ask them to open the file in a browser, or send a link to it instead.

## What a quote can have

- Business and client details, a logo and an accent colour
- Fixed items, choose-one packages in one or more groups, and optional add-ons
- A quantity the client may change on any item, within your limits
- Prices typed before tax or including tax
- A discount on any item and a discount on the whole quote
- GST, a single tax such as VAT or sales tax, or no tax
- A validity date, payment milestones and terms
- INR with lakh and crore grouping, plus USD, EUR, GBP, AED, SGD, AUD, CAD and JPY
- The total in words

You can save a draft as JSON and import it on another computer. You can also import a quote file you sent earlier.

### Copying from other drafts

The client section has a list of the clients in your other drafts. Pick one to copy the details in. Each item section has a list of the items in your other drafts that use the same currency. Nothing extra is stored for this: the lists are read from the drafts you already have, so deleting a draft removes its client and items from the lists.

### Backing up every draft

**More → Back up all drafts** saves every draft, and the copies kept for checking acceptances, in one file locked with a password of at least 8 characters. **More → Restore a backup** opens it in another browser or on another computer. Restoring adds the drafts next to the ones already there. It never replaces or deletes one, and it skips a draft that is already there with exactly the same contents.

**A forgotten password cannot be recovered.** There is no reset, because nothing but the password can open the file. The password is not stored. A short or common password can be guessed by anyone who gets hold of the file, so choose a long one.

## How tax works

**You enter the tax rate on each item.** Quotetick does not suggest rates, HSN/SAC codes or a place of supply, and it does not check that yours are right. The rates and codes in the sample are only examples.

With GST switched on, the split follows your state and the place of supply:

| Case | Tax shown |
| --- | --- |
| Both are the same state | CGST and SGST, each at half the rate |
| Both are the same union territory, for the six areas under the UTGST Act | CGST and UTGST, each at half the rate |
| They differ, or the place of supply is outside India | IGST |
| You tick the IGST box, for example for a supply to an SEZ unit | IGST |

### Prices that include tax

Tick **The prices I type already include tax** if you quote final prices. The tax is then worked back out of each item, following [rule 35 of the CGST Rules](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter4/rule35_v1.00.html):

    tax = amount × rate ÷ (100 + rate)

The taxable value is the amount less that tax. Discounts come off the tax-inclusive price before the tax is worked out. With CGST and SGST, each half is worked out separately so the two stay equal. The quote shows the subtotal with tax included, then how much of it is taxable value and how much is tax.

The six UTGST areas are Andaman and Nicobar Islands, Chandigarh, Dadra and Nagar Haveli and Daman and Diu, Ladakh, Lakshadweep, and Other Territory. Delhi, Puducherry, and Jammu and Kashmir use SGST.

The GSTIN check looks at the pattern, the state code and the check character. It catches typing mistakes. It cannot tell you whether a GSTIN is registered or who it belongs to; use the [GST portal](https://www.gst.gov.in/) for that.

### Official sources

- [IGST Act, section 7](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapteriv/section7_v1.00.html): inter-State supply, including exports and SEZ supplies
- [IGST Act, section 8](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapteriv/section8_v1.00.html): intra-State supply
- [IGST Act, section 12](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapterv/section12_v1.00.html): place of supply of services within India, which has many special cases
- [CGST Act, section 15](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter4/section15_v1.00.html): value of a supply and discounts
- [CGST Rules, rule 35](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter4/rule35_v1.00.html): working the tax out of a value that includes it
- [CGST Act, section 32](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter7/section32_v1.00.html): only a registered person may collect GST
- [CGST Act, section 170](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter21/section170_v1.00.html): rounding to the nearest rupee
- [UTGST Act](https://www.indiacode.nic.in/bitstream/123456789/2252/1/A2017-14.pdf): the areas where UTGST applies
- [State codes](https://einvoice1.gst.gov.in/Others/MasterCodes) on the e-invoice portal

## How rounding works

All money is held as whole paise (or cents, or yen), never as decimals. There is one rounding rule: **round to the nearest paisa, with exactly half going up.** It is used in this order:

1. Item amount = quantity × price, rounded. The item discount is rounded and taken off.
2. The discount on the whole quote is worked out on the subtotal of the chosen items, rounded once, then shared across those items by value. The shares are whole paise and always add up to the discount. Leftover paise go to the items with the largest remainders.
3. Tax is worked out on each item after its share of the discount, and rounded. CGST and SGST are each worked out at half the rate, so they are always equal.
4. If you leave rounding on, the total goes to the nearest whole rupee and the difference is shown as "Round off". This is a presentation choice. Section 170 is about tax and other sums payable under the Act, not about quotes.
5. Milestones share out the final total in the same way as step 2, so they always add up to it.

With tax-inclusive prices, step 3 runs the other way: the tax is worked out of each item's amount and rounded, and the taxable value is what is left. The price you typed is never changed by rounding. Working the tax forward again from that taxable value can differ from the tax shown by a paisa per item.

Because each half is rounded separately, CGST plus SGST can differ by a paisa per item from IGST at the full rate. Accounting software that taxes the invoice as a whole can also differ by a few paise.

The tests check these sums on 4,000 generated quotes with prices before tax and 2,000 with prices including tax.

## What the checksum proves

Every exported quote carries a checksum: the first 16 characters of the SHA-256 of everything in the quote. The acceptance summary includes it, along with the options chosen and the total.

**Check an acceptance** first finds your copy of the quote by its checksum. It looks through the last 40 quotes you downloaded in this browser, then at the open draft. It makes sure the summary has one package from each group and that every quantity the client chose is within your limits. It then works out the total again from your own prices, and compares the item lines.

What this does:

- When it has a copy with the same checksum, it shows any option, amount or total in the summary that does not agree with that copy.
- When it has no copy with that checksum, it says the original was not found and compares nothing. That happens if the client has an earlier version, if the file was changed, or if this browser no longer has your copy. If you have a quote with the same number, it points that out.

What it does not do:

- **It is not a digital signature.** It does not prove who sent the summary, or that they agreed to anything.
- It does not stop anyone editing the file. A client has the whole file and could change the prices, the wording and the checksum shown on screen. The warning inside the file catches accidental changes, not a determined person.
- It does not cover the note or the name the client types.

Rely on your own copy, not on the file that comes back. If the amount matters, get a signed agreement.

## Privacy and safety

- The editor and the exported quote make no network requests of their own. A browser content security policy in both pages blocks them.
- Text you type is escaped before it goes into the file, and the policy lets only Quotetick's own script run. The tests put script injection attempts in every text field.
- Drafts sit unencrypted in this browser's storage. Clearing site data deletes them, so save a JSON copy or a backup of anything you need.
- A backup file is locked with AES-256-GCM, using a key made from your password by PBKDF2 with 600,000 rounds. The browser's built-in Web Crypto does the work. The file is only as safe as the password.
- Browser storage is shared by every page on the same web address. On the hosted editor, that means other projects published under `ragnar-lothbrok.github.io` could read your drafts. To avoid this, build the editor and open your own copy of `dist/index.html`, or host it on your own domain.
- An exported quote contains everything in it as readable text. Anyone with the file can read it.

## Limits

- A quote is not a tax invoice, and Quotetick does not make invoices.
- This is not tax or legal advice. Ask an accountant if you are unsure about a rate, a place of supply or your registration.
- Cess, reverse charge and the composition scheme are not handled.
- A quote can have up to 21 groups of packages.
- A quantity the client changes must be a number between your lowest and highest, in the steps you set. There are no price breaks by quantity.
- There is no saved address book or price list. Clients and items are copied from other drafts.
- A backup with a forgotten password cannot be opened by anyone.
- **Check an acceptance** remembers the last 40 quotes downloaded in this browser. For an older one, or one sent from another computer, import the file you sent and check again.
- A quote can have up to 200 items (fixed items, packages and add-ons together) and 200 payment milestones.
- The interface is in English only.
- It needs a current browser (2023 or later).

## Development

### Requirements

- Node 20 or later. The automated checks run on Node 22.
- A current browser to open the result.

There are no dependencies, for running, building or testing, so there is no `npm install` step and no lockfile.

### Set up, test and build

```bash
git clone https://github.com/ragnar-lothbrok/quotetick.git
cd quotetick
npm test
npm run build
```

`npm test` runs every test with Node's built-in test runner. `npm run build` writes three things into `dist/`:

- `dist/index.html`: the whole editor in one file. Open it in a browser.
- `dist/sample-quote.html`: the sample as a client sees it.
- `dist/docs/`: a copy of the documentation pages.

### Configuration

There is none. Quotetick has no settings file, no environment variables and no keys. Everything a quote needs is typed into the editor.

### Project layout

| Path | What it holds |
| --- | --- |
| `src/core.js` | Money, tax, GSTIN, amount in words, checksum and acceptance logic. No browser code, so the tests can run it directly. |
| `src/render.js` | Turns a quote into markup. All text is escaped here. |
| `src/viewer.js` | The script inside an exported quote: options, totals, copy and print. |
| `src/export.js` | Builds the exported HTML file. |
| `src/editor.js`, `src/editor.html`, `src/editor.css` | The editor page. |
| `src/quote.css` | The look of a quote, on screen and in print. |
| `src/sample.js` | The made-up sample quote. |
| `src/backup.js` | The password-protected backup file. |
| `build.mjs` | Joins the source files into one page. |
| `test/` | The tests. |
| `docs/` | The documentation pages and the screenshot. |
| `.github/workflows/ci.yml` | Runs the tests and publishes `dist/` to GitHub Pages. |

### Stand-ins and outside services

Quotetick talks to no outside service, so nothing in it is a stand-in for a real integration. In particular it does not look up GSTINs on the GST portal, send email, take payments or collect signatures. "Open in email" only opens the client's own mail program with the summary filled in.

The file format and the check code are described in the [documentation](https://ragnar-lothbrok.github.io/quotetick/docs/format.html).

## Decisions made for the owner to confirm

These were product choices with more than one reasonable answer. Each took the cautious option and is easy to change.

1. **Tax-inclusive prices: the typed price wins.** When working the tax back out leaves a paisa over, the paisa goes to the taxable value. The amount the client pays is exactly the price typed. The other option was to round the taxable value first and let the total move by a paisa. To change it, see the `inclusive` branch of `computeTotals` in `src/core.js`.
2. **Tax-inclusive prices: discounts come off the inclusive price.** A 10% discount on a ₹1,180 item takes off ₹118, and the tax is worked out on the remaining ₹1,062.
3. **The tax-inclusive switch is for the whole quote**, not per item, and it is off unless ticked.
4. **Client quantities: off unless ticked, and whole numbers by default.** When switched on for an item, the lowest quantity starts at 1, the highest at the quantity on the quote, and the step at 1. The sender widens the range.
5. **Client quantities: a typed quantity outside the limits is not used.** The quote keeps the last quantity that fits, says so next to the box, and the acceptance check refuses a summary with a quantity outside the limits.
6. **Package groups: exactly one package per group.** There is no "none of these" choice. A sender who wants one adds a package priced at zero.
7. **The longer check code (`QT2`) is used only when it is needed.** A quote with one group and no client quantities still gets the first version, and keeps the checksum it had before these options existed, so summaries for quotes already sent still check.
8. **No saved address book or price list.** Clients and items are copied from other drafts instead, so the browser stores nothing it did not store before. A separate saved list would keep a client's details after their draft is deleted, which is a change to what the tool keeps and was left for the owner to decide.
9. **Backup: no password recovery.** A recovery route would need either a copy of the key somewhere or a weaker lock. The dialog says plainly that a forgotten password means the file cannot be opened.
10. **Backup: at least 8 characters, typed twice, and no strength meter.**
11. **Backup: restoring only adds.** It never replaces or deletes a draft, and it does not change which draft is open. The other option was a full replace.
12. **Backup: 600,000 rounds of PBKDF2-SHA-256 and AES-256-GCM**, both from the browser's own Web Crypto, with no added library.

## Contributing

Changes are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Licence

[MIT](LICENSE)
