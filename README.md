# Quotetick

Quotetick is a free quote and estimate builder with GST, for freelancers, consultants and small agencies. A fixed PDF quote means a new version every time the client wants something added or dropped. With Quotetick you write one quote with packages and optional add-ons and send it as a single HTML file. The client ticks what they want, watches the total change, and sends back a short acceptance summary.

It runs entirely in the browser. There is no account, no server and nothing to install, and the file you send works offline.

**[Open the editor](https://ragnar-lothbrok.github.io/quotetick/)** · **[See a sample quote](https://ragnar-lothbrok.github.io/quotetick/sample-quote.html)** · **[Documentation](https://ragnar-lothbrok.github.io/quotetick/docs/)**

![The Quotetick editor with a made-up sample quote: the sender's yellow copy on the left, the running-total tape in the middle and the client's sheet on the right](docs/screenshots/desktop-light.png)

The editor looks like an estimate book. Your copy is the yellow carbon sheet and the client gets the white one. A paper tape between them adds up every chosen line, and follows along as boxes are ticked. It comes in light and dark:

| Dark | On a phone, as the client sees it |
| --- | --- |
| ![The same editor in dark colours](docs/screenshots/desktop-dark.png) | <img src="docs/screenshots/phone.png" width="260" alt="A quote on a phone: two add-ons ticked, with the running total at the foot of the screen"> |

## Features

- **Options the client can choose.** Fixed items, one or more choose-one groups of packages and any number of optional add-ons. Totals, tax and payment amounts update as the client ticks.
- **A running total.** Each chosen line is listed with the sum so far, for you beside the form and for the client on the quote.
- **Quantities the client can set.** Let the client choose the number of hours, months or pages, between a lowest and a highest that you set.
- **Lower prices for more.** Set a lower price from a quantity upwards, such as ₹2,500 a month, or ₹2,250 from 12 months.
- **Prices before or including tax.** Type prices before tax, or type the final price and have the tax worked back out.
- **Indian GST.** CGST and SGST (or UTGST) within a state, IGST across states, a rate per item, optional HSN/SAC codes, and a GSTIN check for typing mistakes.
- **Cess, reverse charge and the composition scheme.** Each is off unless you choose it. None has been reviewed by a tax professional.
- **Other tax setups.** A single named tax such as VAT or sales tax, or no tax at all.
- **Money that adds up.** Sums are done in whole paise with one rounding rule. Lines, taxes and milestones always add up to the total.
- **Indian number formatting.** Lakh and crore grouping for INR, the total in words, and eight other currencies.
- **Discounts, validity date, payment milestones and terms.**
- **One file to send.** The exported quote is a single HTML file with no outside requests. The client can print it or save it as a PDF.
- **Three ways to reply.** The client can accept, ask for changes or decline, and sends back a short text either way.
- **A reply check.** Paste that text into the editor. An acceptance is compared with your own copy, line by line.
- **A list of sent quotes.** See which ones are waiting, accepted, need changes or were declined, and revise any of them.
- **Numbers and revisions.** A new quote takes the next number. A revision of Q-14 becomes Q-14 R2, dated today.
- **Hindi quotes.** The headings and buttons on the client's quote can be in Hindi. The wording has not been checked by a language reviewer yet.
- **Undo.** Anything you remove can be put back until you change something else, including a whole draft.
- **Drafts stay with you.** Drafts are kept in your browser, and you can save and import them as JSON.
- **Paste from a spreadsheet.** Copy rows from a spreadsheet or a CSV file and add them as items in one go.
- **Saved clients and a price list.** Keep the clients and items you use often, or copy them from any other draft.
- **Light and dark.** The editor follows your system, or you can choose. The quote itself stays white paper.
- **Backup.** Save every draft in one password-protected file and restore it in another browser.

## Quick start

1. Open the editor. It starts with a sample from a made-up studio. Choose **New** for a blank quote.
2. Fill in your business, the client, the scope and the prices. The preview shows what the client will see.
3. Choose **Download quote** and send the HTML file to your client, or put it on any web host.
4. The client opens it, picks a package, ticks add-ons and sees the total change. They can print it, save it as a PDF, or copy a short summary to send back. They can also ask for changes or decline.
5. Paste that summary into **Check a reply**. Quotetick compares it with the copy you downloaded.

Some email services block HTML attachments, and some phone mail apps show them without running scripts. The client can then still read the quote, but not change the options. If that happens, ask them to open the file in a browser, or send a link to it instead.

## What a quote can have

- Business and client details, a logo and an accent colour
- Fixed items, choose-one packages in one or more groups, and optional add-ons
- A quantity the client may change on any item, within your limits, with lower prices for larger quantities
- Prices typed before tax or including tax
- A discount on any item and a discount on the whole quote
- GST, a single tax such as VAT or sales tax, or no tax
- A validity date, payment milestones and terms
- INR with lakh and crore grouping, plus USD, EUR, GBP, AED, SGD, AUD, CAD and JPY
- The total in words

You can save a draft as JSON and import it on another computer. You can also import a quote file you sent earlier.

### Saved clients, a price list, and copying from other drafts

Choose **Save this client** in the client section, or **Save to price list** under an item, to keep it for later quotes. Each list in the form then offers your saved entries first, followed by the clients and items found in your other drafts. An item is offered only on a quote in the same currency.

Saving a client with the same name and contact person, or an item with the same name and currency, updates the saved entry. Quotes that already use it do not change. **More → Saved clients and items** shows everything saved and lets you remove it.

Saved entries stay in this browser until you remove them, even after the draft they came from is deleted. Clients and items that you have not saved are only read from your drafts, so they go when the draft goes.

### Following the replies

**More → Sent quotes** lists every quote you downloaded, newest first, with its total and the reply. When you paste a client's text into **Check a reply**, the entry is marked for you: accepted if everything agrees with your copy, or changes wanted or declined, with what the client wrote. You can also set it by hand, for a reply that came by phone. **Revise** starts a new draft from what you sent, under the next revision number, and leaves the sent quote as it was.

A request for changes or a decline is only a message. Its check code shows which quote it is about, and nothing is compared.

### Pasting items from a spreadsheet

**Paste from a spreadsheet** sits next to the add button for included items, packages and add-ons. Copy the rows, paste them, and check the list it shows before you add them.

With a heading row, the columns can be in any order. These headings are understood, among others: Name or Item or Particulars, Description, Quantity or Qty, Unit, Price or Rate, Tax rate or GST, HSN/SAC, and Discount. **A column called Rate is read as the price**, as it is in most price lists. Columns it does not know, such as a line total, are left out, and it names them. Without a heading row the order is name, description, quantity, unit, price, tax rate, HSN/SAC.

If any cell cannot be read, nothing is added, and each problem is listed with its row. An item with no tax rate gets the rate of the last item on the quote, so check it.

### Numbers, revisions and undo

**New** and **Duplicate** fill in the next quote number: the last run of digits goes up by one, and a number you have already used is skipped. Change it if you number your quotes in another way. **More → Make a revision** keeps the number and adds R2, then R3, and so on. The revision is dated today and stays valid for as many days as the first version was.

When you remove an item, a group, a milestone, a saved entry or a draft, **Undo** appears next to the message. It works until you change something else.

You can have the editor open in two tabs. Each keeps its own open draft, and what you save in one appears in the other.

### A quote in Hindi

Set **Language of the quote** to Hindi, and the headings, buttons, dates and messages your client sees are in Hindi. What you type is not translated, so write your items and terms in the language your client reads. The summary the client sends back stays in English, so that **Check a reply** can read it.

**The Hindi wording has not been checked by a language reviewer.** Read the preview before you send. All of it is in one file, `src/words.js`, so corrections are easy to make.

### Backing up every draft

**More → Back up all drafts** saves every draft, your saved clients and items, and the copies kept for checking acceptances, in one file locked with a password of at least 8 characters. **More → Restore a backup** opens it in another browser or on another computer. Restoring adds the drafts next to the ones already there. It never replaces or deletes one, and it skips a draft that is already there with exactly the same contents. Saved clients and items are added in the same way.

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

### Cess, reverse charge and the composition scheme

These three are off unless you choose them. **Their handling has not been reviewed by a tax professional**, and the editor says so when one is on.

- **Cess.** Tick **Some items carry cess** and a cess rate appears on each item. It is a second percentage on the same taxable value, with its own line in the totals.
- **Reverse charge.** The tax is worked out and shown, but it is not in the total, because the client pays it to the government. The quote says this next to the total. Prices cannot include tax at the same time. You decide whether reverse charge applies: [section 9 of the CGST Act](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter3/section9_v1.00.html) sets out when it does.
- **Composition scheme.** No tax is added, and the quote carries the words that [rule 5 of the CGST Rules](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/rules/cgst_rules/active/chapter2/rule5_v1.00.html) asks for on a bill of supply. You get a warning if the client is in another state, because [section 10](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter3/section10_v1.00.html) does not allow supplies to other states under the scheme.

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

1. Item amount = quantity × price, rounded. If the item has lower prices for larger quantities, the price for the chosen quantity applies to all of it, not only to the part above the limit. The item discount is rounded and taken off.
2. The discount on the whole quote is worked out on the subtotal of the chosen items, rounded once, then shared across those items by value. The shares are whole paise and always add up to the discount. Leftover paise go to the items with the largest remainders.
3. Tax is worked out on each item after its share of the discount, and rounded. CGST and SGST are each worked out at half the rate, so they are always equal.
4. If you leave rounding on, the total goes to the nearest whole rupee and the difference is shown as "Round off". This is a presentation choice. Section 170 is about tax and other sums payable under the Act, not about quotes.
5. Milestones share out the final total in the same way as step 2, so they always add up to it.

With tax-inclusive prices, step 3 runs the other way: the tax is worked out of each item's amount and rounded, and the taxable value is what is left. The price you typed is never changed by rounding. Working the tax forward again from that taxable value can differ from the tax shown by a paisa per item.

Because each half is rounded separately, CGST plus SGST can differ by a paisa per item from IGST at the full rate. Accounting software that taxes the invoice as a whole can also differ by a few paise.

The tests check these sums on 4,000 generated quotes with prices before tax and 2,000 with prices including tax.

## What the checksum proves

Every exported quote carries a checksum: the first 16 characters of the SHA-256 of everything in the quote. The acceptance summary includes it, along with the options chosen and the total.

**Check a reply** first finds your copy of the quote by its checksum. It looks through the quotes you downloaded in this browser, then at the open draft. It makes sure the summary has one package from each group and that every quantity the client chose is within your limits. It then works out the total again from your own prices, and compares the item lines.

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
- Cess is a percentage of the taxable value. Cess charged per unit, or on the retail price, is not handled.
- The handling of cess, reverse charge and the composition scheme has not been reviewed by a tax professional. Check it with yours.
- A quote can have up to 21 groups of packages.
- A quantity the client changes must be a number between your lowest and highest, in the steps you set. It can have up to 10 lower prices, each starting at a quantity.
- You can save up to 500 clients and 500 items. They are not shared between browsers, except through a backup.
- A backup with a forgotten password cannot be opened by anyone.
- **Sent quotes** keeps the newest 200 downloads in this browser, or fewer if they have large logos, so that they do not crowd out your drafts. For an older one, or one sent from another computer, import the file you sent and check again.
- A quote can have up to 200 items (fixed items, packages and add-ons together) and 200 payment milestones.
- The editor is in English only. The client's quote can be in English or Hindi.
- The Hindi wording has not been checked by a language reviewer.
- A Hindi quote does not show the total in words.
- It needs a current browser (2023 or later).

## Architecture and design

Quotetick is two web pages and a build script. There is no server and no database. The editor page is served as a static file, and after it has loaded nothing leaves the browser: both pages carry a content security policy that blocks every network request.

### Architecture diagram

```mermaid
flowchart LR
  subgraph repo["Source repository"]
    src["Source files in src"]
    build["Build script build.mjs"]
    ci["GitHub Actions workflow"]
  end
  pages["GitHub Pages, static files only"]
  subgraph sender["Sender's browser, nothing leaves it"]
    editor["Editor page"]
    storage["Browser localStorage"]
    disk["Files on the sender's disk"]
  end
  channel["Email or chat, sent by hand"]
  subgraph client["Client's browser, nothing leaves it"]
    quote["Quote file, works offline"]
  end
  src --> build
  build --> ci
  ci -->|"publishes dist"| pages
  pages -->|"page is loaded once"| editor
  editor -->|"saves drafts and sent copies"| storage
  storage -->|"read when the page opens"| editor
  editor -->|"quote file, draft JSON, backup"| disk
  disk -->|"import or restore"| editor
  disk -->|"sender attaches the quote file"| channel
  channel -->|"client opens the file"| quote
  quote -->|"client copies the acceptance summary"| channel
  channel -->|"sender pastes the summary"| editor
```

- **Editor page**: the form, the live preview, drafts, export, import, backup and the acceptance check. Code in `src/editor.js`, `src/editor.html` and `src/editor.css`, with the colours and type in `docs/theme.css`, which the documentation pages share.
- **Quote file**: the single HTML file the client opens. It holds the quote as markup, the quote data and a small script for options, quantities, totals, copy and print. Built by `src/export.js`; its script is `src/viewer.js` and its look is `src/quote.css`.
- **Shared logic**: money, tax, GSTIN, words, checksum and acceptance in `src/core.js`; markup and escaping in `src/render.js`. Both pages use the same two files, so the preview and the sent file cannot differ.
- **Backup**: the password-protected file of all drafts, in `src/backup.js`.
- **Store**: what is kept in the browser, quote numbers, and keeping two open tabs in step, in `src/store.js`.
- **Paste**: reads rows copied from a spreadsheet, in `src/paste.js`.
- **Sample**: the made-up quote the editor starts with, in `src/sample.js`.
- **Build script**: `build.mjs` joins the source files into `dist/index.html`, writes `dist/sample-quote.html`, `dist/sitemap.xml` and `dist/robots.txt`, and copies `docs/` into `dist/docs/`.
- **GitHub Actions workflow**: `.github/workflows/ci.yml` runs the tests and the build, then publishes `dist/` to GitHub Pages from the `main` branch.
- **GitHub Pages**: outside the project. It only hands out the static files. It receives nothing from either browser.
- **Browser localStorage**: where drafts are kept, under one key. See the data model below.
- **Email or chat**: outside the project. Quotetick sends nothing itself; the sender and the client pass the file and the summary by hand.

### Main flows

Writing and sending a quote:

```mermaid
sequenceDiagram
  actor Sender
  participant Editor as Editor page
  participant Store as localStorage
  participant Disk as Sender's disk
  Sender->>Editor: Fill in the form
  Editor->>Editor: normalizeQuote, findIssues, computeTotals
  Editor->>Store: Save the draft
  Editor-->>Sender: Preview and any warnings
  Sender->>Editor: Download quote
  Editor->>Editor: buildQuoteFile and quoteChecksum
  Editor->>Store: Keep a copy in the sent list
  Editor->>Disk: One HTML file
  Sender->>Disk: Attach the file to an email or message
```

The client chooses, and the sender checks the reply:

```mermaid
sequenceDiagram
  actor Client
  participant Quote as Quote file
  actor Sender
  participant Editor as Editor page
  participant Store as localStorage
  Client->>Quote: Open the file
  Quote->>Quote: Compare the stored checksum with the data
  Client->>Quote: Pick packages, tick add-ons, set quantities
  Quote->>Quote: computeTotals and redraw the figures
  Client->>Quote: Accept, ask for changes or decline
  Quote-->>Client: Summary ending in a check code
  Client->>Sender: Send the summary by email or chat
  Sender->>Editor: Paste the summary into Check a reply
  Editor->>Store: Find the sent copy with the same checksum
  Editor->>Editor: checkAcceptance works the total out again
  Editor->>Store: Note the reply next to the sent copy
  Editor-->>Sender: Match, mismatch with reasons, changes wanted, declined, or original not found
```

### Data model

There is no database. Everything is one structure, the quote, held as a plain object and written as JSON.

```mermaid
erDiagram
  STORE ||--o{ QUOTE : "drafts, by draft id"
  STORE ||--o{ QUOTE : "sent, newest 200 downloads"
  STORE ||--o{ PARTY : "saved clients, up to 500"
  STORE ||--o{ ITEM : "price list, up to 500"
  QUOTE ||--|| PARTY : "from"
  QUOTE ||--|| PARTY : "to"
  QUOTE ||--|| TAX : "tax"
  QUOTE ||--|| DISCOUNT : "discount"
  QUOTE ||--o{ ITEM : "items, up to 200"
  QUOTE ||--o{ PACKAGE_GROUP : "packageGroups, up to 20"
  QUOTE ||--o{ MILESTONE : "milestones, up to 200"
  PACKAGE_GROUP ||--o{ ITEM : "group, packages only"
  STORE {
    string current "id of the open draft"
    string theme "auto, light or dark"
  }
  QUOTE {
    string format "always quotetick"
    int version
    string number
    string title
    string date
    string validUntil
    string currency
    string language "en or hi"
    string accent
    string logo "image as a data address"
    string scope
    string packageTitle
    boolean roundTotal
    string terms
  }
  PARTY {
    string name
    string contact
    string email
    string phone
    string address
    string state "GST state code"
    string gstin
  }
  TAX {
    string mode "gst, composition, single or none"
    string label
    string placeOfSupply
    boolean forceInter
    boolean inclusive
    boolean reverse
  }
  ITEM {
    string id PK "used in the check code"
    string kind "fixed, package or addon"
    string name
    string detail
    string code "HSN or SAC"
    int qty "thousandths"
    string unit
    int price "minor units"
    int discount "hundredths of a percent"
    int rate "hundredths of a percent"
    int cess "hundredths of a percent"
    boolean selected
    string group FK "empty for the first group"
    boolean qtyAdjust
    int qtyMin
    int qtyMax
    int qtyStep
    list breaks "lower prices, up to 10"
  }
  PACKAGE_GROUP {
    string id PK
    string title
  }
  DISCOUNT {
    string type "none, percent or amount"
    int value
    string label
  }
  MILESTONE {
    string name
    string due
    int percent "shares add up to 10000"
  }
```

Totals, tax lines and the checksum are never stored. They are worked out from the quote each time it is shown.

Where state is kept:

- **In the editor**: in memory while the page is open, and in the browser's localStorage under the key `quotetick.v1`. That one entry holds the id of the open draft, every draft, a copy of each of the newest quotes downloaded (up to 200) with the reply you noted, the clients and items you saved, and your choice of light or dark colours. On the documentation pages that choice is not saved.
- **In the quote file**: the quote data sits inside the file. The client's choices live only in the page while it is open. Nothing is saved, and reloading the file starts again from the sender's defaults.
- **Nowhere else**: not in the URL, not in cookies, and not on any server.

Files written and read:

| File | Written by | Read by | What it is |
| --- | --- | --- | --- |
| Quote file, `.html` | Download quote | The client's browser; the editor's import | The quote as markup, the quote data with its checksum, a style sheet and a script |
| Draft, `.json` | Save draft as JSON | The editor's import | One quote object |
| Backup, `.json` | Back up all drafts | Restore a backup | Every draft, sent copy, and saved client and item, locked with a password |
| Reply, plain text | The quote file | Check a reply | An acceptance with the chosen items and amounts, a request for changes, or a decline. Each ends in a check code |

Anything read back in, whether from storage, a file or a backup, goes through `normalizeQuote` first: unknown fields are dropped and missing or invalid ones get their default. The fields, limits, checksum, check code and backup file are described one by one on the [file format page](https://ragnar-lothbrok.github.io/quotetick/docs/format.html).

### Design decisions

- **No server.** A quote holds prices and client details. With no server there is nothing to host, pay for or leak, and the tool keeps working if the hosted page goes away.
- **The quote is one self-contained HTML file.** It can be attached, hosted anywhere or kept for years, and it opens offline. Its content security policy allows only its own script and style, named by their hashes.
- **Money is whole numbers.** Amounts are in minor units, quantities in thousandths and percentages in hundredths of a percent, with one rounding rule, so every line, tax and milestone adds up to the total exactly.
- **One way to make markup.** Every value goes through the `html` tag in `src/render.js`, which escapes it. Text typed by the sender cannot become markup or script in the client's browser.
- **The editor preview runs the client's code.** The preview mounts the same renderer and viewer script as the exported file, inside a shadow root, so what the sender sees is what the client gets.
- **Everything read is normalised first.** Storage, imported files and backups are all treated as untrusted and rebuilt field by field, so a damaged or edited file cannot put the editor in a bad state.
- **The checksum is worked out by the tool's own SHA-256.** It gives the same answer straight away in the editor, in a file opened from disk and in the tests, without depending on what a browser allows for local files.
- **The acceptance check trusts only the sender's copy.** The summary carries a checksum, the choices and a total. The editor finds its own copy by checksum and works the total out again from its own prices, and compares with nothing if it has no such copy.
- **Newer options stay out of the checksum while unused.** Tax-inclusive prices, package groups, client quantities, price breaks, cess, reverse charge and the language are left out when switched off, so quotes sent before those options existed still check.
- **No dependencies and no bundler.** The build joins a handful of files into one page. There is nothing to install, audit or keep up to date.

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

`npm test` runs every test with Node's built-in test runner. `npm run build` writes these into `dist/`:

- `dist/index.html`: the whole editor in one file. Open it in a browser.
- `dist/sample-quote.html`: the sample as a client sees it.
- `dist/docs/`: a copy of the documentation pages.
- `dist/sitemap.xml` and `dist/robots.txt`: for search engines.

### Configuration

There is none. Quotetick has no settings file, no environment variables and no keys. Everything a quote needs is typed into the editor.

### Project layout

| Path | What it holds |
| --- | --- |
| `src/core.js` | Money, tax, GSTIN, amount in words, checksum and acceptance logic. No browser code, so the tests can run it directly. |
| `src/words.js` | The fixed wording of a quote, in English and Hindi. |
| `src/render.js` | Turns a quote into markup. All text is escaped here. |
| `src/viewer.js` | The script inside an exported quote: options, totals, copy and print. |
| `src/export.js` | Builds the exported HTML file. |
| `src/editor.js`, `src/editor.html`, `src/editor.css` | The editor page. |
| `src/quote.css` | The look of a quote, on screen and in print. |
| `docs/theme.css` | The colours, type and spacing of the editor and the documentation pages, light and dark. |
| `src/store.js` | What the browser keeps, quote numbers, and keeping two open tabs in step. |
| `src/paste.js` | Reads rows copied from a spreadsheet. |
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
6. **Price breaks: the lower price applies to the whole quantity.** The other option was to charge each part at its own price, which is harder for a client to check.
7. **Package groups: exactly one package per group.** There is no "none of these" choice. A sender who wants one adds a package priced at zero.
8. **The longer check code (`QT2`) is used only when it is needed.** A quote with one group and no client quantities still gets the first version, and keeps the checksum it had before these options existed, so summaries for quotes already sent still check.
9. **Saved clients and the price list: nothing is saved unless you ask.** An entry is kept only when you choose to save it, because it stays after its draft is deleted. The other option was to save every client automatically.
10. **Backup: no password recovery.** A recovery route would need either a copy of the key somewhere or a weaker lock. The dialog says plainly that a forgotten password means the file cannot be opened.
11. **Backup: at least 8 characters, typed twice, and no strength meter.**
12. **Backup: restoring only adds.** It never replaces or deletes a draft, and it does not change which draft is open. The other option was a full replace.
13. **Backup: 600,000 rounds of PBKDF2-SHA-256 and AES-256-GCM**, both from the browser's own Web Crypto, with no added library.
14. **Cess, reverse charge and composition are built but off.** A tax professional should review them. Until then the editor says they are not reviewed.
15. **The Hindi wording is built but not reviewed.** A Hindi speaker should read `src/words.js`. Until then the editor says so when Hindi is chosen.
16. **A revision is numbered R2, R3 and so on**, and a new quote takes the next free number. Both can be typed over.

## Contributing

Changes are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Licence

[MIT](LICENSE)
