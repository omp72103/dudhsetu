import { createContext, useContext } from 'react';

const D = {
  appTag: ['गाव ते संघ, एक सेतू', 'Village to Sangh, one bridge'],
  dashboard: ['डॅशबोर्ड', 'Dashboard'], receipt: ['दूध स्वीकृती', 'Milk receipt'], societies: ['संस्था', 'Societies'],
  routes: ['मार्ग व तफावत', 'Routes & gain/loss'], rates: ['दर पत्रक', 'Rate charts'], billing: ['संस्था बिल', 'Society bills'],
  deductions: ['कपात', 'Deductions'], feed: ['पशुखाद्य', 'Cattle feed'], loans: ['कर्ज', 'Loans'], reports: ['अहवाल', 'Reports'],
  notices: ['सूचना', 'Notices'], settings: ['सेटिंग्ज', 'Settings'], staff: ['कर्मचारी', 'Staff'], audit: ['बदल नोंद', 'Audit log'],
  passbook: ['पासबुक', 'Passbook'], logout: ['बाहेर पडा', 'Log out'],
  morning: ['सकाळ', 'Morning'], evening: ['संध्याकाळ', 'Evening'], cow: ['गाय', 'Cow'], buffalo: ['म्हैस', 'Buffalo'],
  date: ['दिनांक', 'Date'], shift: ['पाळी', 'Shift'], society: ['संस्था', 'Society'], route: ['मार्ग', 'Route'],
  qty: ['दूध (लि.)', 'Milk (L)'], fat: ['फॅट', 'FAT'], snf: ['एस.एन.एफ', 'SNF'], degree: ['डिग्री (CLR)', 'Degree (CLR)'],
  rate: ['दर', 'Rate'], amount: ['रक्कम', 'Amount'], cans: ['कॅन', 'Cans'], temp: ['तापमान °C', 'Temp °C'],
  save: ['जतन करा', 'Save'], cancel: ['रद्द', 'Cancel'], edit: ['बदला', 'Edit'], del: ['काढा', 'Delete'], add: ['नवीन', 'Add new'],
  search: ['शोधा: कोड किंवा नाव', 'Search: code or name'], reject: ['नाकारा', 'Reject'], rejected: ['नाकारले', 'Rejected'],
  reason: ['कारण', 'Reason'], total: ['एकूण', 'Total'], litres: ['लिटर', 'Litres'], avg: ['सरासरी', 'Average'],
  todayMilk: ['आजचे दूध', "Today's milk"], reported: ['दूध आले', 'Reported'], pending: ['बाकी संस्था', 'Pending societies'],
  quality: ['गुणवत्ता', 'Quality'], payable: ['देय रक्कम', 'Payable'], feedDue: ['पशुखाद्य येणे', 'Feed due'], loanDue: ['कर्ज येणे', 'Loan due'],
  top: ['सर्वाधिक दूध', 'Top societies'], falling: ['घटते दूध', 'Falling milk'], last7: ['मागील 7 दिवस', 'Last 7 days'],
  gainLoss: ['तफावत', 'Gain / loss'], generate: ['बिल तयार करा', 'Generate bills'], period: ['कालावधी', 'Period'],
  gross: ['एकूण रक्कम', 'Gross'], bonus: ['बोनस', 'Bonus'], net: ['निव्वळ देय', 'Net payable'], print: ['प्रिंट', 'Print'],
  share: ['WhatsApp', 'WhatsApp'], exportCsv: ['Excel (CSV)', 'Excel (CSV)'], noData: ['माहिती नाही', 'No data'],
  login: ['प्रवेश', 'Log in'], role: ['भूमिका', 'Role'], admin: ['संघ प्रशासन', 'Sangh admin'], supervisor: ['मार्ग पर्यवेक्षक', 'Route supervisor'],
  accountant: ['लेखापाल', 'Accountant'], secretary: ['संस्था सचिव', 'Society secretary'], pin: ['पिन', 'PIN'],
  subsidy: ['अनुदान अहवाल', 'Subsidy report'], dailySheet: ['दैनिक पाळी पत्रक', 'Daily shift sheet'], ledger: ['संस्था खतावणी', 'Society ledger'],
  qualityReport: ['गुणवत्ता अहवाल', 'Quality report'], outstanding: ['येणे बाकी', 'Outstanding'], from: ['पासून', 'From'], to: ['पर्यंत', 'To'],
  saved: ['जतन झाले ✓', 'Saved ✓'], entries: ['नोंदी', 'Entries'],
};

// Dairy-society mode (Dudh Dairy model): same screens, farmer-member wording.
const SOCIETY = {
  receipt: ['दूध संकलन', 'Milk collection'], societies: ['सभासद', 'Members'], society: ['सभासद', 'Member'],
  billing: ['सभासद बिल', 'Member bills'], pending: ['बाकी सभासद', 'Pending members'], top: ['सर्वाधिक दूध देणारे', 'Top members'],
  admin: ['डेअरी प्रशासन', 'Dairy admin'], supervisor: ['संकलन कर्मचारी', 'Collection staff'], secretary: ['सभासद पासबुक', 'Member passbook'],
  ledger: ['सभासद खतावणी', 'Member ledger'], appTag: ['गावची डेअरी – पूर्ण डिजिटल', 'Village dairy, fully digital'],
};
const EXTRA = {
  sales: ['दूध विक्री', 'Milk sales'], customers: ['ग्राहक', 'Customers'], employees: ['कर्मचारी', 'Employees'], sanghs: ['संघ व संघ दर', 'Sangh & sangh rates'],
  kapat: ['कपात नियम', 'Kapat rules'], feedSales: ['पशुखाद्य विक्री', 'Feed sales'], fda: ['FDA गुणवत्ता अहवाल', 'FDA quality report'],
  users: ['वापरकर्ते व पासबुक', 'Users & passbook logins'], messages: ['संदेश इतिहास', 'Message history'], trash: ['हटवलेल्या नोंदी', 'Deleted records'],
  modeSangh: ['दूध संघ', 'Milk union (sangh)'], modeSociety: ['दूध संस्था / डेअरी', 'Dairy society'],
};
Object.assign(D, EXTRA);
export const ModeCtx = createContext('sangh');
export const LangCtx = createContext('mr');
export function useT() {
  const lang = useContext(LangCtx); const mode = useContext(ModeCtx);
  const i = lang === 'en' ? 1 : 0;
  return (k) => (mode === 'society' && SOCIETY[k] ? SOCIETY[k][i] : D[k] ? D[k][i] : k);
}
export const useMode = () => useContext(ModeCtx);
