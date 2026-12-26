# Quotetick

Write a quote with options, send it as one HTML file, and let your client pick what they want.

**[Open the editor](https://ragnar-lothbrok.github.io/quotetick/)** · **[See a sample quote](https://ragnar-lothbrok.github.io/quotetick/sample-quote.html)**

![The Quotetick editor with a made-up sample quote: the form is on the left and the client's view is on the right](docs/screenshot.png)

Quotetick is for freelancers and small agencies. There is no account and no server. Your drafts stay in your browser, and the file you send works offline.

## Quick start

1. Open the editor. It starts with a sample from a made-up studio. Choose **New** for a blank quote.
2. Fill in your business, the client, the scope and the prices. The preview shows what the client will see.
3. Choose **Download quote** and send the HTML file to your client, or put it on any web host.
4. The client opens it, picks a package, ticks add-ons and sees the total change. They can print it, save it as a PDF, or copy a short acceptance summary to send back.
5. Paste that summary into **Check an acceptance**. Quotetick compares it with the copy you downloaded.

Some email services block HTML attachments, and some phone mail apps show them without running scripts. The client can then still read the quote, but not change the options. If that happens, ask them to open the file in a browser, or send a link to it instead.

## What a quote can have

- Business and client details, a logo and an accent colour
- Fixed items, choose-one packages and optional add-ons
- A discount on any item and a discount on the whole quote
- GST, a single tax such as VAT or sales tax, or no tax
- A validity date, payment milestones and terms
- INR with lakh and crore grouping, plus USD, EUR, GBP, AED, SGD, AUD, CAD and JPY
- The total in words

You can save a draft as JSON and import it on another computer. You can also import a quote file you sent earlier.

## How tax works

**You enter the tax rate on each item.** Quotetick does not suggest rates, HSN/SAC codes or a place of supply, and it does not check that yours are right. The rates and codes in the sample are only examples.

With GST switched on, the split follows your state and the place of supply:

| Case | Tax shown |
| --- | --- |
| Both are the same state | CGST and SGST, each at half the rate |
| Both are the same union territory, for the six areas under the UTGST Act | CGST and UTGST, each at half the rate |
| They differ, or the place of supply is outside India | IGST |
| You tick the IGST box, for example for a supply to an SEZ unit | IGST |

The six UTGST areas are Andaman and Nicobar Islands, Chandigarh, Dadra and Nagar Haveli and Daman and Diu, Ladakh, Lakshadweep, and Other Territory. Delhi, Puducherry, and Jammu and Kashmir use SGST.

The GSTIN check looks at the pattern, the state code and the check character. It catches typing mistakes. It cannot tell you whether a GSTIN is registered or who it belongs to; use the [GST portal](https://www.gst.gov.in/) for that.

### Official sources

- [IGST Act, section 7](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapteriv/section7_v1.00.html): inter-State supply, including exports and SEZ supplies
- [IGST Act, section 8](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapteriv/section8_v1.00.html): intra-State supply
- [IGST Act, section 12](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/active/chapterv/section12_v1.00.html): place of supply of services within India, which has many special cases
- [CGST Act, section 15](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter4/section15_v1.00.html): value of a supply and discounts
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

Because each half is rounded separately, CGST plus SGST can differ by a paisa per item from IGST at the full rate. Accounting software that taxes the invoice as a whole can also differ by a few paise.

The tests check these sums on 4,000 generated quotes.

## What the checksum proves

Every exported quote carries a checksum: the first 16 characters of the SHA-256 of everything in the quote. The acceptance summary includes it, along with the options chosen and the total.

**Check an acceptance** first finds your copy of the quote by its checksum. It looks through the last 40 quotes you downloaded in this browser, then at the open draft. It then works out the total again from your own prices, and compares the item lines.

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
- Drafts sit unencrypted in this browser's storage. Clearing site data deletes them, so save a JSON copy of anything you need.
- Browser storage is shared by every page on the same web address. On the hosted editor, that means other projects published under `ragnar-lothbrok.github.io` could read your drafts. To avoid this, build the editor and open your own copy of `dist/index.html`, or host it on your own domain.
- An exported quote contains everything in it as readable text. Anyone with the file can read it.

## Limits

- A quote is not a tax invoice, and Quotetick does not make invoices.
- This is not tax or legal advice. Ask an accountant if you are unsure about a rate, a place of supply or your registration.
- Prices are before tax. Tax-inclusive prices, cess, reverse charge and the composition scheme are not handled.
- There is one group of packages per quote, and clients cannot change quantities.
- **Check an acceptance** remembers the last 40 quotes downloaded in this browser. For an older one, or one sent from another computer, import the file you sent and check again.
- A quote can have up to 200 items (fixed items, packages and add-ons together) and 200 payment milestones.
- The interface is in English only.
- It needs a current browser (2023 or later).

## Development

You need Node 20 or later.

```bash
git clone https://github.com/ragnar-lothbrok/quotetick.git
cd quotetick
npm test
npm run build
```

Then open `dist/index.html` in a browser. That one file is the whole editor. `dist/sample-quote.html` is the sample as a client sees it.

There are no dependencies, for running, building or testing, so there is no `npm install` step and no lockfile. `src/core.js` holds the money, tax and checksum logic. `build.mjs` joins the source files into one page.

## Licence

[MIT](LICENSE)
