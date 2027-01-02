// A made-up quote. The businesses do not exist and the GSTINs use a PAN number (0000) that is not issued.
export function sampleQuote(today = new Date(), validDays = 21) {
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const later = new Date(today.getTime() + validDays * 86400000);
  return {
    number: 'Q-2027-014', title: 'Website redesign for Neem & Clay', date: iso(today), validUntil: iso(later),
    currency: 'INR', accent: '#1f6f54', logo: '',
    from: { name: 'Paper Kite Studio', contact: 'Asha Example', email: 'hello@paperkite.example', phone: '',
      address: '12 Sample Lane\nPune 411001', state: '27', gstin: '27AAAAA0000A1Z2' },
    to: { name: 'Neem & Clay Pottery', contact: 'Ravi Example', email: 'ravi@neemclay.example', phone: '',
      address: '4 Placeholder Road\nBengaluru 560001', state: '29', gstin: '29BBBBB0000B1ZP' },
    tax: { mode: 'gst', placeOfSupply: '29', label: 'VAT', forceInter: false },
    scope: 'A new website that shows your pottery well on a phone and lets customers ask about custom orders.\n\nWhat you get:\n- A design you approve before any building starts\n- Up to eight pages, written with you\n- A one-hour handover so you can edit the site yourself\n\nPhotography, hosting fees and domain renewal are not included unless you add them below.',
    packageTitle: 'Choose a package',
    items: [
      { id: 'f1', kind: 'fixed', name: 'Discovery and planning', detail: 'Two calls and a written site plan', code: '998314', qty: 1000, unit: '', price: 1500000, discount: 0, rate: 1800 },
      { id: 'f2', kind: 'fixed', name: 'Copy editing', detail: 'Editing the text you provide', code: '998314', qty: 7500, unit: 'hours', price: 120000, discount: 0, rate: 1800 },
      { id: 'p1', kind: 'package', name: 'Essential', detail: 'Up to five pages and a contact form', code: '998314', qty: 1000, unit: '', price: 4500000, discount: 0, rate: 1800 },
      { id: 'p2', kind: 'package', name: 'Shopfront', detail: 'Up to eight pages, a product gallery and an enquiry form', code: '998314', qty: 1000, unit: '', price: 7250000, discount: 0, rate: 1800, selected: true },
      { id: 'a1', kind: 'addon', name: 'Product photography', detail: 'Half a day, twenty edited photos', code: '998382', qty: 1000, unit: '', price: 1850000, discount: 0, rate: 1800, selected: true },
      { id: 'a2', kind: 'addon', name: 'Printed care cards', detail: 'Set of 500', code: '4911', qty: 1000, unit: '', price: 649950, discount: 0, rate: 500 },
      { id: 'a3', kind: 'addon', name: 'Monthly updates', detail: 'Up to two hours a month, for as many months as you choose', code: '998313', qty: 6000, unit: 'months', price: 250000, discount: 1000, rate: 1800, qtyAdjust: true, qtyMin: 3000, qtyMax: 12000, qtyStep: 1000, breaks: [{ from: 12000, price: 225000 }] },
    ],
    discount: { type: 'percent', value: 500, label: 'First project discount' },
    roundTotal: true,
    milestones: [
      { name: 'Advance', due: 'On acceptance', percent: 4000 },
      { name: 'Design approved', due: 'About week 3', percent: 3000 },
      { name: 'Site goes live', due: 'About week 7', percent: 3000 },
    ],
    terms: 'Work starts when the advance is received.\nTwo rounds of changes are included at the design stage. Further rounds are charged at ₹1,200 an hour.\nYou own the finished website and its content once the last payment is made.',
  };
}
