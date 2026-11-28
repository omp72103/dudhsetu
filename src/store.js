// DudhSetu data layer: everything is stored on this device (localStorage).
// Entity names mirror the Base44 Dudh Dairy model, lifted to union (sangh) level,
// so the data can later be moved into Base44 entities as-is.
import { useEffect, useState, useCallback } from 'react';
import { saveFile } from './mobile.jsx';

// Two modes, each with its own data on the device:
//  sangh   – a milk union receiving milk from many village societies
//  society – a village dairy society collecting from farmer members (Dudh Dairy model)
const KEYS = { sangh: 'dudhsetu_data_v1', society: 'dudhsetu_society_v1' };
let MODE = (() => { try { return localStorage.getItem('ds_mode') === 'society' ? 'society' : 'sangh'; } catch { return 'sangh'; } })();
export const getMode = () => MODE;
const KEY_ = () => KEYS[MODE];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
// Dates are always local calendar dates (YYYY-MM-DD), never UTC, so India (UTC+5:30) stays on the right day.
const fmtLocal = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
export const today = () => fmtLocal(new Date());
export const addDays = (d, n) => {
  const [y, m, day] = d.split('-').map(Number);
  return fmtLocal(new Date(y, m - 1, day + n));
};
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const inr = (n) => '₹' + round2(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const ltr = (n) => round2(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const currentShift = () => (new Date().getHours() < 13 ? 'morning' : 'evening');

// ---------- Rate calculation ----------
// Formula chart: base rate at base FAT/SNF; +/- step amount for every 0.1 point above/below.
export function activeRateChart(data, animal, date) {
  return data.rateCharts
    .filter((r) => r.animal === animal && r.effective_date <= date && r.active)
    .sort((a, b) => (a.effective_date < b.effective_date ? 1 : -1))[0];
}
export function calcRate(chart, fat, snf) {
  if (!chart || !fat) return 0;
  const f = Number(fat), s = Number(snf || chart.base_snf);
  let rate = Number(chart.base_rate)
    + ((f - chart.base_fat) / 0.1) * Number(chart.fat_step)
    + ((s - chart.base_snf) / 0.1) * Number(chart.snf_step);
  if (chart.min_rate) rate = Math.max(rate, Number(chart.min_rate));
  return round2(Math.max(rate, 0));
}
// SNF from lactometer degree (CLR), Richmond-style formula used across Indian AMCUs.
export const snfFromDegree = (clr, fat) => round2(Number(clr) / 4 + 0.21 * Number(fat) + 0.36);

export function qualityStatus(data, animal, fat, snf) {
  const s = data.settings;
  const minF = animal === 'cow' ? s.min_fat_cow : s.min_fat_buffalo;
  const minS = animal === 'cow' ? s.min_snf_cow : s.min_snf_buffalo;
  if (!fat) return 'ok';
  if (fat < minF - 0.5 || (snf && snf < minS - 0.5)) return 'bad';
  if (fat < minF || (snf && snf < minS)) return 'low';
  return 'ok';
}

// ---------- Balances ----------
export function feedOutstanding(data, societyId) {
  const credit = data.feedSales.filter((f) => f.society_id === societyId && f.payment === 'udhar')
    .reduce((a, f) => a + f.total, 0);
  const recovered = data.recoveries.filter((r) => r.society_id === societyId && r.kind === 'feed')
    .reduce((a, r) => a + r.amount, 0);
  return round2(credit - recovered);
}
export function loanOutstanding(data, loan) {
  const rec = data.recoveries.filter((r) => r.loan_id === loan.id).reduce((a, r) => a + r.amount, 0);
  return round2(loan.amount - rec);
}

// ---------- Billing ----------
export function buildBill(data, society, start, end) {
  const rows = data.receipts.filter((r) => r.society_id === society.id && r.date >= start && r.date <= end && !r.rejected);
  const litres = rows.reduce((a, r) => a + r.qty, 0);
  const gross = rows.reduce((a, r) => a + r.amount, 0);
  const cow = rows.filter((r) => r.animal === 'cow');
  const buf = rows.filter((r) => r.animal === 'buffalo');
  const wavg = (arr, k) => { const q = arr.reduce((a, r) => a + r.qty, 0); return q ? round2(arr.reduce((a, r) => a + r[k] * r.qty, 0) / q) : 0; };
  const bonus = round2(litres * Number(data.settings.bonus_per_litre || 0));
  let available = round2(gross + bonus);
  const lines = [];
  const take = (want) => { const amt = round2(Math.max(0, Math.min(want, available))); available = round2(available - amt); return amt; };

  // One-off deductions in the period
  data.deductions.filter((d) => d.society_id === society.id && d.date >= start && d.date <= end).forEach((d) => {
    const amt = take(d.amount); if (amt) lines.push({ kind: 'other', label: d.note || 'Deduction', amount: amt });
  });
  // Standing kapat rules
  data.kapatRules.filter((k) => k.society_id === society.id && k.active).forEach((k) => {
    const base = (mode, outstanding) => mode === 'full' ? outstanding : mode === 'percentage' ? gross * (Number(k.value) / 100) : Number(k.value);
    if (k.category === 'feed') {
      const out = feedOutstanding(data, society.id);
      const amt = take(Math.min(out, base(k.mode, out)));
      if (amt) lines.push({ kind: 'feed', label: 'पशुखाद्य कपात / Feed recovery', amount: amt });
    } else {
      data.loans.filter((l) => l.society_id === society.id && l.status === 'active').forEach((l) => {
        const out = loanOutstanding(data, l);
        const want = k.mode === 'amount' && !k.value ? Number(l.installment) : base(k.mode, out);
        const amt = take(Math.min(out, want));
        if (amt) lines.push({ kind: 'loan', loan_id: l.id, label: 'कर्ज कपात / Loan recovery', amount: amt });
      });
    }
  });
  // Society mode: milk the member bought on credit (उधार) is recovered from the bill, as in Dudh Dairy
  (data.sales || []).filter((x) => x.type === 'member' && x.member_id === society.id && x.payment === 'udhar' && x.date <= end).forEach((x) => {
    const out = round2(x.amount - data.recoveries.filter((r) => r.sale_id === x.id).reduce((acc, r) => acc + r.amount, 0));
    const amt = out > 0 ? take(out) : 0; if (amt) lines.push({ kind: 'sale', sale_id: x.id, label: 'दूध खरेदी कपात / Milk purchase', amount: amt });
  });
  const deductions = round2(lines.reduce((a, l) => a + l.amount, 0));
  return {
    society_id: society.id, society_code: society.code, society_name: society.name,
    start, end, litres: round2(litres), cow_litres: round2(cow.reduce((a, r) => a + r.qty, 0)),
    buffalo_litres: round2(buf.reduce((a, r) => a + r.qty, 0)),
    avg_fat_cow: wavg(cow, 'fat'), avg_snf_cow: wavg(cow, 'snf'), avg_fat_buf: wavg(buf, 'fat'), avg_snf_buf: wavg(buf, 'snf'),
    gross: round2(gross), bonus, lines, deductions, net: round2(gross + bonus - deductions), entries: rows.length,
  };
}

// ---------- Seed demo data ----------
const VILLAGES = ['गाव 1', 'गाव 2', 'गाव 3', 'गाव 4', 'गाव 5', 'गाव 6', 'गाव 7', 'गाव 8', 'गाव 9', 'गाव 10', 'गाव 11', 'गाव 12'];
const SOC_NAMES = ['श्री गणेश दूध संस्था', 'जय हनुमान दूध संस्था', 'महालक्ष्मी दूध संस्था', 'शिवशक्ती दूध संस्था', 'कृषीमित्र दूध संस्था', 'भैरवनाथ दूध संस्था',
  'जयकिसान दूध संस्था', 'ज्योतिर्लिंग दूध संस्था', 'सिद्धिविनायक दूध संस्था', 'विठ्ठल रुक्मिणी दूध संस्था', 'नवजीवन दूध संस्था', 'प्रगती दूध संस्था'];

export function seed() {
  const routes = [
    { id: 'r1', code: 'R-01', name: 'पूर्व मार्ग / East route', vehicle: 'MH-10-AB-1201', driver: 'Driver 1', supervisor: 'Supervisor A' },
    { id: 'r2', code: 'R-02', name: 'पश्चिम मार्ग / West route', vehicle: 'MH-10-AB-1202', driver: 'Driver 2', supervisor: 'Supervisor B' },
    { id: 'r3', code: 'R-03', name: 'नदीकाठ मार्ग / River route', vehicle: 'MH-10-AB-1203', driver: 'Driver 3', supervisor: 'Supervisor C' },
  ];
  const societies = SOC_NAMES.map((n, i) => ({
    id: 's' + (i + 1), code: String(101 + i), name: n, village: VILLAGES[i], route_id: routes[i % 3].id,
    secretary: 'Secretary ' + (i + 1), phone: '98220' + String(10000 + i * 731).slice(-5), pin: String(1000 + i * 37).slice(-4),
    reg_no: 'SNG/DCS/' + (2001 + i), bank: 'District Co-op Bank', account: '0012' + String(345600 + i), ifsc: 'DCCB0000' + (101 + i),
    farmers: 40 + i * 9, cow: true, buffalo: i % 3 !== 2, active: true,
  }));
  const rateCharts = [
    { id: 'rc1', name: 'गाय दर पत्रक / Cow chart', animal: 'cow', effective_date: addDays(today(), -60), base_fat: 3.5, base_snf: 8.5, base_rate: 38, fat_step: 0.3, snf_step: 0.3, min_rate: 20, active: true },
    { id: 'rc2', name: 'म्हैस दर पत्रक / Buffalo chart', animal: 'buffalo', effective_date: addDays(today(), -60), base_fat: 6.0, base_snf: 9.0, base_rate: 52, fat_step: 0.5, snf_step: 0.3, min_rate: 30, active: true },
  ];
  const data = {
    settings: {
      sangh_name: 'Demo Sahakari Dudh Sangh', sangh_name_mr: 'डेमो सहकारी दूध संघ', address: 'MIDC, Taluka', phone: '',
      bill_days: 10, bonus_per_litre: 0.25, subsidy_per_litre: 7,
      min_fat_cow: 3.5, min_snf_cow: 8.5, min_fat_buffalo: 6.0, min_snf_buffalo: 9.0,
      admin_pin: '1234', supervisor_pin: '2222', accountant_pin: '3333', use_degree: false, lang: 'mr',
    },
    routes, societies, rateCharts, receipts: [], dispatches: [], bills: [], recoveries: [],
    kapatRules: [
      { id: 'k1', society_id: 's1', category: 'feed', mode: 'full', value: 0, active: true },
      { id: 'k2', society_id: 's2', category: 'loan', mode: 'amount', value: 2500, active: true },
      { id: 'k3', society_id: 's4', category: 'feed', mode: 'percentage', value: 10, active: true },
    ],
    deductions: [],
    feeds: [
      { id: 'f1', code: 'F001', name: 'पशुखाद्य (50 kg) / Cattle feed', unit: 'बॅग', price: 1450, stock: 420 },
      { id: 'f2', code: 'F002', name: 'मिनरल मिक्स्चर / Mineral mixture', unit: 'kg', price: 120, stock: 300 },
      { id: 'f3', code: 'F003', name: 'कॅल्शियम / Calcium', unit: 'लि.', price: 95, stock: 150 },
    ],
    feedSales: [], loans: [
      { id: 'l1', society_id: 's2', amount: 50000, installment: 2500, date: addDays(today(), -40), purpose: 'Bulk milk cooler repair', status: 'active' },
      { id: 'l2', society_id: 's7', amount: 30000, installment: 3000, date: addDays(today(), -20), purpose: 'Milk analyzer', status: 'active' },
    ],
    notices: [
      { id: 'n1', title: 'दर बदल / Rate revision', message: 'गाय दूध 3.5/8.5 साठी नवीन दर लागू. New cow rate applies from the 1st.', to: 'all', date: today() },
    ],
    staff: [
      { id: 'e1', name: 'Supervisor A', phone: '9000000001', role: 'supervisor', route_id: 'r1' },
      { id: 'e2', name: 'Supervisor B', phone: '9000000002', role: 'supervisor', route_id: 'r2' },
      { id: 'e3', name: 'Accountant', phone: '9000000003', role: 'accountant', route_id: '' },
    ],
    audit: [],
  };
  // 7 days of receipts
  let rnd = 7;
  const rand = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  for (let d = 6; d >= 0; d--) {
    const date = addDays(today(), -d);
    ['morning', 'evening'].forEach((shift) => {
      if (d === 0 && shift === 'evening') return;
      societies.forEach((s, i) => {
        if (d === 0 && shift === 'morning' && i >= 9) return; // 3 societies still pending today
        const add = (animal) => {
          const isCow = animal === 'cow';
          const qty = round2((isCow ? 180 : 70) + i * (isCow ? 22 : 9) + rand() * 40 - (shift === 'evening' ? 30 : 0));
          const fat = round2((isCow ? 3.4 : 6.0) + rand() * (isCow ? 0.8 : 1.2) - (i === 5 ? 0.4 : 0));
          const snf = round2((isCow ? 8.3 : 8.9) + rand() * 0.5);
          const chart = activeRateChart(data, animal, date);
          const rate = calcRate(chart, fat, snf);
          data.receipts.push({ id: uid(), date, shift, society_id: s.id, route_id: s.route_id, animal, cans: Math.ceil(qty / 40), qty, fat, snf, temp: round2(4 + rand() * 4), rate, amount: round2(qty * rate), rejected: false, reason: '', created_at: date + 'T07:00' });
        };
        add('cow'); if (s.buffalo) add('buffalo');
      });
    });
  }
  // a rejected can
  data.receipts.push({ id: uid(), date: addDays(today(), -2), shift: 'morning', society_id: 's6', route_id: 'r3', animal: 'cow', cans: 1, qty: 38, fat: 2.6, snf: 7.6, temp: 14, rate: 0, amount: 0, rejected: true, reason: 'आंबट / Sour (MBRT fail)', created_at: addDays(today(), -2) + 'T07:30' });
  // dispatches for yesterday
  const y = addDays(today(), -1);
  routes.forEach((r, i) => ['morning', 'evening'].forEach((shift) => {
    const rs = data.receipts.filter((x) => x.route_id === r.id && x.date === y && x.shift === shift && !x.rejected);
    const q = rs.reduce((a, x) => a + x.qty, 0);
    const fat = q ? rs.reduce((a, x) => a + x.fat * x.qty, 0) / q : 0;
    const snf = q ? rs.reduce((a, x) => a + x.snf * x.qty, 0) / q : 0;
    data.dispatches.push({ id: uid(), date: y, shift, route_id: r.id, tanker: r.vehicle, plant_qty: round2(q - 6 - i * 4), plant_fat: round2(fat - 0.02), plant_snf: round2(snf - 0.01), note: '' });
  }));
  data.feedSales.push(
    { id: uid(), date: addDays(today(), -12), society_id: 's1', feed_id: 'f1', qty: 40, rate: 1450, total: 58000, payment: 'udhar' },
    { id: uid(), date: addDays(today(), -8), society_id: 's4', feed_id: 'f1', qty: 25, rate: 1450, total: 36250, payment: 'udhar' },
    { id: uid(), date: addDays(today(), -3), society_id: 's3', feed_id: 'f2', qty: 50, rate: 120, total: 6000, payment: 'rokh' },
  );
  return data;
}

const FIRST = ['रामचंद्र', 'सुनील', 'गणपत', 'विठ्ठल', 'संजय', 'अनिल', 'दत्तात्रय', 'शंकर', 'बाळासो', 'महादेव', 'सुरेश', 'प्रकाश', 'नामदेव', 'तानाजी', 'शिवाजी', 'सीताबाई', 'लक्ष्मीबाई', 'सुमन', 'कमल', 'अशोक'];
const LAST = ['पाटील', 'जाधव', 'पवार', 'माने', 'शिंदे', 'कदम', 'चव्हाण', 'देशमुख', 'गायकवाड', 'मोरे'];
export function seedSociety() {
  let rnd = 3; const rand = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
  const members = [...Array(30)].map((_, i) => ({
    id: 'm' + (i + 1), code: String(i + 1), name: FIRST[(i * 7) % 20] + ' ' + LAST[(i * 3) % 10], village: 'वार्ड ' + (1 + (i % 4)), route_id: '',
    phone: '97300' + String(10000 + i * 613).slice(-5), pin: String(2000 + i * 41).slice(-4), member_type: i % 9 === 8 ? 'non-member' : 'member',
    bank: 'District Co-op Bank', account: '0045' + String(780100 + i), ifsc: 'DCCB0000201', cow: true, buffalo: i % 3 === 0,
    cow_count: 1 + (i % 4), buffalo_count: i % 3 === 0 ? 1 + (i % 2) : 0, active: true,
  }));
  const rateCharts = [
    { id: 'rc1', name: 'गाय दर पत्रक / Cow chart', animal: 'cow', effective_date: addDays(today(), -60), base_fat: 3.5, base_snf: 8.5, base_rate: 34, fat_step: 0.3, snf_step: 0.3, min_rate: 20, active: true },
    { id: 'rc2', name: 'म्हैस दर पत्रक / Buffalo chart', animal: 'buffalo', effective_date: addDays(today(), -60), base_fat: 6.0, base_snf: 9.0, base_rate: 48, fat_step: 0.5, snf_step: 0.3, min_rate: 30, active: true },
  ];
  const sanghs = [{ id: 'g1', name: 'डेमो सहकारी दूध संघ / Demo Sahakari Dudh Sangh', sangh_number: 'SNG-01', phone: '', address: 'MIDC, Taluka' }];
  const sanghRateCharts = [
    { id: 'sr1', sangh_id: 'g1', name: 'संघ गाय दर / Sangh cow', animal: 'cow', effective_date: addDays(today(), -60), base_fat: 3.5, base_snf: 8.5, base_rate: 37, fat_step: 0.3, snf_step: 0.3, min_rate: 20, active: true },
    { id: 'sr2', sangh_id: 'g1', name: 'संघ म्हैस दर / Sangh buffalo', animal: 'buffalo', effective_date: addDays(today(), -60), base_fat: 6.0, base_snf: 9.0, base_rate: 51, fat_step: 0.5, snf_step: 0.3, min_rate: 30, active: true },
  ];
  const customers = [
    { id: 'c1', name: 'हॉटेल सह्याद्री / Hotel Sahyadri', phone: '9850000001', address: 'बस स्टँड', daily_quantity: 12, animal: 'buffalo' },
    { id: 'c2', name: 'चहा टपरी – मारुती / Maruti tea stall', phone: '9850000002', address: 'चौक', daily_quantity: 6, animal: 'cow' },
    { id: 'c3', name: 'कुलकर्णी कुटुंब / Kulkarni family', phone: '9850000003', address: 'वार्ड 2', daily_quantity: 2, animal: 'cow' },
    { id: 'c4', name: 'जोशी कुटुंब / Joshi family', phone: '9850000004', address: 'वार्ड 3', daily_quantity: 1.5, animal: 'buffalo' },
    { id: 'c5', name: 'स्वीट मार्ट / Sweet mart', phone: '9850000005', address: 'मेन रोड', daily_quantity: 8, animal: 'buffalo' },
  ];
  const data = {
    mode: 'society',
    settings: {
      sangh_name: 'Shri Datta Dudh Dairy (Demo)', sangh_name_mr: 'श्री दत्त दूध डेअरी (डेमो)', address: 'मु. पो. गाव, ता. तालुका', phone: '',
      bill_days: 10, bonus_per_litre: 0, subsidy_per_litre: 5, sale_rate_cow: 56, sale_rate_buffalo: 72,
      min_fat_cow: 3.5, min_snf_cow: 8.5, min_fat_buffalo: 6.0, min_snf_buffalo: 9.0,
      admin_pin: '1234', supervisor_pin: '2222', accountant_pin: '3333', use_degree: false, lang: 'mr',
    },
    routes: [], societies: members, rateCharts, receipts: [], dispatches: [], bills: [], recoveries: [],
    kapatRules: [
      { id: 'k1', society_id: 'm1', category: 'feed', mode: 'full', value: 0, active: true },
      { id: 'k2', society_id: 'm4', category: 'loan', mode: 'amount', value: 500, active: true },
      { id: 'k3', society_id: 'm7', category: 'feed', mode: 'percentage', value: 20, active: true },
    ],
    deductions: [],
    feeds: [
      { id: 'f1', code: 'F001', name: 'पशुखाद्य (50 kg) / Cattle feed', unit: 'बॅग', price: 1450, stock: 64 },
      { id: 'f2', code: 'F002', name: 'मिनरल मिक्स्चर / Mineral mixture', unit: 'kg', price: 120, stock: 40 },
      { id: 'f3', code: 'F003', name: 'सरकी पेंड / Cottonseed cake', unit: 'बॅग', price: 1650, stock: 25 },
    ],
    feedSales: [
      { id: uid(), date: addDays(today(), -9), society_id: 'm1', feed_id: 'f1', qty: 2, rate: 1450, total: 2900, payment: 'udhar' },
      { id: uid(), date: addDays(today(), -5), society_id: 'm7', feed_id: 'f3', qty: 1, rate: 1650, total: 1650, payment: 'udhar' },
      { id: uid(), date: addDays(today(), -2), society_id: 'm12', feed_id: 'f2', qty: 5, rate: 120, total: 600, payment: 'rokh' },
    ],
    loans: [{ id: 'l1', society_id: 'm4', amount: 10000, installment: 500, date: addDays(today(), -30), purpose: 'गोठा दुरुस्ती / Cattle shed repair', status: 'active' }],
    notices: [{ id: 'n1', title: 'दर बदल / Rate revision', message: 'गाय दूध 3.5/8.5 साठी नवीन दर लागू. New cow rate applies from the 1st.', to: 'all', date: today() }],
    staff: [], audit: [], trash: [], messages: [], customers, sales: [], custPayments: [],
    employees: [
      { id: 'e1', name: 'संकलन कर्मचारी 1 / Collector 1', phone: '9000000011', role: 'collector', salary: 9000, join_date: addDays(today(), -400), active: true },
      { id: 'e2', name: 'टेस्टर / Milk tester', phone: '9000000012', role: 'tester', salary: 11000, join_date: addDays(today(), -700), active: true },
      { id: 'e3', name: 'हमाल / Helper', phone: '9000000013', role: 'helper', salary: 7000, join_date: addDays(today(), -120), active: true },
    ],
    salaryTx: [{ id: uid(), employee_id: 'e1', date: addDays(today(), -6), kind: 'advance', amount: 2000, note: '' }],
    sanghs, sanghRateCharts, fdaTests: [],
  };
  for (let d = 6; d >= 0; d--) {
    const date = addDays(today(), -d);
    ['morning', 'evening'].forEach((shift) => {
      if (d === 0 && shift === 'evening') return;
      members.forEach((m, i) => {
        if (d === 0 && shift === 'morning' && i >= 24) return; // 6 members still pending today
        const add = (animal) => {
          const isCow = animal === 'cow';
          const qty = round2((isCow ? 4 : 3) + (isCow ? m.cow_count * 3.2 : m.buffalo_count * 3) + rand() * 3 - (shift === 'evening' ? 1 : 0));
          const fat = round2((isCow ? 3.4 : 6.0) + rand() * (isCow ? 0.9 : 1.2));
          const snf = round2((isCow ? 8.3 : 8.9) + rand() * 0.5);
          const rate = calcRate(activeRateChart(data, animal, date), fat, snf);
          data.receipts.push({ id: uid(), date, shift, society_id: m.id, route_id: '', animal, cans: 1, qty, fat, snf, temp: 0, rate, amount: round2(qty * rate), rejected: false, reason: '', created_at: date + (shift === 'morning' ? 'T07:00' : 'T18:00') });
        };
        add('cow'); if (m.buffalo) add('buffalo');
      });
      // local sales, then the rest goes to the sangh
      const local = { cow: 0, buffalo: 0 };
      if (shift === 'morning') customers.forEach((c) => {
        const amt = round2(c.daily_quantity * (c.animal === 'buffalo' ? 72 : 56));
        data.sales.push({ id: uid(), type: 'customer', date, shift, customer_id: c.id, animal: c.animal, qty: c.daily_quantity, rate: c.animal === 'buffalo' ? 72 : 56, amount: amt, payment: c.id === 'c3' || c.id === 'c4' ? 'rokh' : 'udhar' });
        local[c.animal] += c.daily_quantity;
      });
      if (d === 0) return; // today's sangh dispatch not sent yet
      ['cow', 'buffalo'].forEach((animal) => {
        const rs = data.receipts.filter((x) => x.date === date && x.shift === shift && x.animal === animal);
        const q = rs.reduce((a, x) => a + x.qty, 0); if (!q) return;
        const fat = round2(rs.reduce((a, x) => a + x.fat * x.qty, 0) / q); const snf = round2(rs.reduce((a, x) => a + x.snf * x.qty, 0) / q);
        const qty = round2(q - local[animal] - rand() * 2);
        const rate = sanghRate(data, 'g1', animal, fat, snf, date);
        data.sales.push({ id: uid(), type: 'sangh', date, shift, sangh_id: 'g1', animal, qty, fat, snf, rate, amount: round2(qty * rate), payment: 'udhar' });
      });
    });
  }
  data.sales.push({ id: uid(), type: 'member', date: addDays(today(), -3), shift: 'evening', member_id: 'm9', animal: 'cow', qty: 2, rate: 56, amount: 112, payment: 'udhar' });
  data.custPayments.push({ id: uid(), customer_id: 'c1', date: addDays(today(), -1), amount: 3000, note: 'रोख / Cash' });
  return data;
}

// ---------- Store hook ----------
// Collections added after the first release; older saved data gets them on load.
const ensure = (d) => {
  ['trash', 'messages', 'customers', 'sales', 'custPayments', 'employees', 'salaryTx', 'sanghs', 'sanghRateCharts', 'fdaTests', 'staff', 'notices', 'audit'].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
  d.mode = d.mode || MODE; return d;
};
function load() {
  try { const raw = localStorage.getItem(KEY_()); if (raw) return ensure(JSON.parse(raw)); } catch (e) { /* ignore */ }
  const d = ensure(MODE === 'society' ? seedSociety() : seed());
  try { localStorage.setItem(KEY_(), JSON.stringify(d)); } catch (e) { /* ignore */ }
  return d;
}
let state = null;
const listeners = new Set();
export function setMode(m) {
  if (m !== 'sangh' && m !== 'society') return;
  MODE = m; try { localStorage.setItem('ds_mode', m); } catch { /* ignore */ }
  state = load(); listeners.forEach((l) => l());
}
export function useStore() {
  if (!state) state = load();
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((x) => x + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  const update = useCallback((fn) => {
    const next = structuredClone(state); fn(next); state = next;
    try { localStorage.setItem(KEY_(), JSON.stringify(state)); } catch (e) { alert('Storage full: please export a backup.'); }
    listeners.forEach((l) => l());
  }, []);
  return [state, update];
}
export function resetDemo() { state = ensure(MODE === 'society' ? seedSociety() : seed()); try { localStorage.setItem(KEY_(), JSON.stringify(state)); } catch { /* ignore */ } listeners.forEach((l) => l()); }
export function importData(obj) { state = ensure(obj); try { localStorage.setItem(KEY_(), JSON.stringify(state)); } catch { /* ignore */ } listeners.forEach((l) => l()); }
export function audit(d, user, action, entity, before, after) {
  d.audit.unshift({ id: uid(), at: new Date().toISOString(), user, action, entity, before: before ?? null, after: after ?? null });
  d.audit = d.audit.slice(0, 1000);
}

// Soft delete: the record goes to the recycle bin (Deleted records) and can be restored.
export function trashItem(d, coll, id, user, label) {
  const i = (d[coll] || []).findIndex((x) => x.id === id); if (i < 0) return;
  const [item] = d[coll].splice(i, 1);
  d.trash.unshift({ id: uid(), coll, item, label: label || item.name || item.code || coll, by: user?.name || '', at: new Date().toISOString() });
  d.trash = d.trash.slice(0, 500);
}
// Message history (every WhatsApp slip/bill/notice shared from the app)
export function logMsg(d, { to, phone, kind, text }) {
  d.messages.unshift({ id: uid(), at: new Date().toISOString(), to: to || '', phone: phone || '', kind: kind || 'slip', text });
  d.messages = d.messages.slice(0, 1000);
}
export const saleRate = (data, animal) => Number(animal === 'buffalo' ? data.settings.sale_rate_buffalo : data.settings.sale_rate_cow) || 0;
export function customerOutstanding(data, cid) {
  const due = data.sales.filter((x) => x.type === 'customer' && x.customer_id === cid && x.payment === 'udhar').reduce((a, x) => a + x.amount, 0);
  const paid = data.custPayments.filter((p) => p.customer_id === cid).reduce((a, p) => a + p.amount, 0);
  return round2(due - paid);
}
export function sanghRate(data, sanghId, animal, fat, snf, date) {
  // Prefer this sangh's own chart, else a general one; latest effective date wins.
  const list = data.sanghRateCharts.filter((r) => r.animal === animal && r.active && r.effective_date <= date && (!r.sangh_id || r.sangh_id === sanghId));
  list.sort((a, b) => ((b.sangh_id === sanghId) - (a.sangh_id === sanghId)) || (a.effective_date < b.effective_date ? 1 : -1));
  return calcRate(list[0], fat, snf);
}

// ---------- Export helpers ----------
export function downloadCSV(name, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const csv = '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  return saveFile(name + '.csv', new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}
export const waLink = (phone, text) => `https://wa.me/${phone ? '91' + String(phone).replace(/\D/g, '').slice(-10) : ''}?text=${encodeURIComponent(text)}`;
// "मराठी / English" names → the part for the current language
export const bi = (s, en) => { const p = String(s || '').split(' / '); return p.length > 1 ? p[en ? 1 : 0] : String(s || ''); };
