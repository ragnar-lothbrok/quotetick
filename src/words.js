// The fixed wording of a quote, in each language a client can get it in. What the sender types is never translated.
// The Hindi has not been checked by a language reviewer yet.
const months = (s) => s.split(' ');

export const LANGUAGES = { en: 'English', hi: 'Hindi' };

export const WORDS = {
  en: {
    months: months('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'),
    quote: 'Quote', date: 'Date', validUntil: 'Valid until', from: 'From', to: 'For', outside: 'Outside India',
    place: (s) => `Place of supply: ${s}`, composition: 'Composition taxable person, not eligible to collect tax on supplies.',
    scope: 'Scope', included: 'Included', item: 'Item', quantity: 'Quantity', quantityOf: (s) => `Quantity of ${s}`, price: 'Price', amount: 'Amount',
    range: (a, b) => `${a} to ${b}`, steps: (s) => `, in steps of ${s}`, each: (s) => `${s} each`, eachFrom: (s, n) => `${s} each from ${n}`, off: (s) => `${s} off`,
    includes: (s) => `includes ${s}`, cess: 'Cess', plusCess: (s) => ` + cess ${s}`,
    addons: 'Optional add-ons', pricesWith: 'Item prices include tax.', pricesBefore: 'Item prices are before tax.',
    running: 'Running total', unnamed: 'Item without a name', totalFor: 'Total for your selection',
    subtotal: 'Subtotal', subtotalWith: 'Subtotal, tax included', discount: 'Discount', taxable: 'Taxable value', ofWhich: (s) => `Of which ${s}`, ofTaxable: 'Of which taxable value',
    roundOff: 'Round off', total: 'Total', reverse: 'Tax is payable by you under reverse charge.',
    reverseMore: (s) => `It is not in the total. On this selection it comes to ${s}, which you pay to the government yourself.`,
    byRate: 'Tax by rate', byRateReverse: 'Tax you pay under reverse charge', rate: 'Rate', totalTax: 'Total tax', at: (s) => `at ${s}`,
    payments: 'Payments', terms: 'Terms', reply: 'Reply to this quote',
    replyHelp: (qty) => `Choose your options above${qty ? ', set the quantities you want' : ''}, pick a reply, add your name, then send this summary back. Nothing is sent until you send it yourself.`,
    yourReply: 'Your reply', accept: 'Accept', changes: 'Ask for changes', decline: 'Decline', yourName: 'Your name',
    note: 'Note (optional)', noteChanges: 'What would you like changed?', noteDecline: 'Reason (optional)',
    summary: 'Summary to send', copy: 'Copy summary', mail: 'Open in email', print: 'Print or save as PDF', notSignature: 'This summary records your reply. It is not a digital signature.',
    copied: 'Copied. Paste it into an email or message to the sender.', notCopied: 'Copying was blocked. The text is selected, so copy it by hand.',
    notInvoice: 'This is a quote, not a tax invoice.', ratesBySender: 'Tax is shown at the rates entered by the sender.', checksum: 'Checksum',
    changed: 'The contents of this file have changed since it was exported. Ask the sender for a fresh copy before you rely on it.',
    expired: (s) => `This quote was valid until ${s}. Ask the sender whether it still stands.`,
    badQuantity: (whole, range, used) => `Enter ${whole ? 'a whole number' : 'a quantity'} from ${range}. The total still uses ${used}.`,
    noScript: 'Scripts are off here, so you can read this quote but not change the options. Open the file in a web browser to choose.',
  },
  hi: {
    months: months('जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'),
    quote: 'कोटेशन', date: 'तारीख', validUntil: 'कब तक मान्य', from: 'प्रेषक', to: 'ग्राहक', outside: 'भारत के बाहर',
    place: (s) => `आपूर्ति का स्थान: ${s}`, composition: 'कंपोज़िशन करदाता, आपूर्ति पर कर लेने के पात्र नहीं। (Composition taxable person, not eligible to collect tax on supplies.)',
    scope: 'काम का विवरण', included: 'शामिल', item: 'मद', quantity: 'मात्रा', quantityOf: (s) => `${s} की मात्रा`, price: 'दर', amount: 'राशि',
    range: (a, b) => `${a} से ${b}`, steps: (s) => `, ${s} के अंतर से`, each: (s) => `${s} प्रति इकाई`, eachFrom: (s, n) => `${n} या अधिक पर ${s} प्रति इकाई`, off: (s) => `${s} छूट`,
    includes: (s) => `${s} शामिल`, cess: 'उपकर', plusCess: (s) => ` + उपकर ${s}`,
    addons: 'वैकल्पिक सेवाएँ', pricesWith: 'मदों की दरों में कर शामिल है।', pricesBefore: 'मदों की दरें कर से पहले की हैं।',
    running: 'अब तक का कुल', unnamed: 'बिना नाम की मद', totalFor: 'आपके चुनाव का कुल',
    subtotal: 'उप-योग', subtotalWith: 'उप-योग, कर सहित', discount: 'छूट', taxable: 'कर योग्य मूल्य', ofWhich: (s) => `इसमें ${s}`, ofTaxable: 'इसमें कर योग्य मूल्य',
    roundOff: 'पूर्णांकन', total: 'कुल', reverse: 'रिवर्स चार्ज के तहत कर आपको देना है।',
    reverseMore: (s) => `यह कुल में शामिल नहीं है। इस चुनाव पर यह ${s} है, जो आप खुद सरकार को देंगे।`,
    byRate: 'दर के अनुसार कर', byRateReverse: 'रिवर्स चार्ज के तहत आपका कर', rate: 'कर की दर', totalTax: 'कुल कर', at: (s) => `${s} पर`,
    payments: 'भुगतान', terms: 'शर्तें', reply: 'इस कोटेशन का जवाब दें',
    replyHelp: (qty) => `ऊपर अपने विकल्प चुनें${qty ? ', मात्रा भरें' : ''}, जवाब चुनें, अपना नाम लिखें और यह सारांश वापस भेजें। जब तक आप खुद न भेजें, कुछ भी नहीं भेजा जाता। सारांश अंग्रेज़ी में रहता है ताकि भेजने वाला उसकी जाँच कर सके।`,
    yourReply: 'आपका जवाब', accept: 'स्वीकार', changes: 'बदलाव चाहिए', decline: 'अस्वीकार', yourName: 'आपका नाम',
    note: 'टिप्पणी (वैकल्पिक)', noteChanges: 'आप क्या बदलवाना चाहते हैं?', noteDecline: 'कारण (वैकल्पिक)',
    summary: 'भेजने के लिए सारांश', copy: 'सारांश कॉपी करें', mail: 'ईमेल में खोलें', print: 'प्रिंट करें या PDF सहेजें', notSignature: 'यह सारांश आपका जवाब दर्ज करता है। यह डिजिटल हस्ताक्षर नहीं है।',
    copied: 'कॉपी हो गया। इसे ईमेल या संदेश में चिपकाकर भेजें।', notCopied: 'कॉपी नहीं हो सका। पाठ चुना हुआ है, इसे खुद कॉपी करें।',
    notInvoice: 'यह कोटेशन है, टैक्स इनवॉइस नहीं।', ratesBySender: 'कर भेजने वाले की भरी दरों पर दिखाया गया है।', checksum: 'जाँच संख्या',
    changed: 'निर्यात के बाद इस फ़ाइल की सामग्री बदल गई है। इस पर भरोसा करने से पहले भेजने वाले से नई प्रति माँगें।',
    expired: (s) => `यह कोटेशन ${s} तक मान्य था। भेजने वाले से पूछें कि यह अब भी लागू है या नहीं।`,
    badQuantity: (whole, range, used) => `${range} के बीच ${whole ? 'पूर्ण संख्या' : 'मात्रा'} भरें। कुल में अभी ${used} ही गिना गया है।`,
    noScript: 'यहाँ स्क्रिप्ट बंद हैं, इसलिए आप कोटेशन पढ़ सकते हैं पर विकल्प नहीं बदल सकते। चुनने के लिए फ़ाइल को वेब ब्राउज़र में खोलें।',
  },
};
export const wordsFor = (q) => WORDS[q.language];
