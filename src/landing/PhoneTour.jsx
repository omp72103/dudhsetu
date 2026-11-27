import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useMotionValueEvent, useSpring } from 'framer-motion';
import {
  Milk, Building2, TrendingUp, Truck, ReceiptText, MinusCircle, Wheat, Landmark, FileBarChart, Bell, BookOpen, Settings,
  Home, Users, User, ChevronLeft, Plus, Download, WifiOff, Undo2, Share2, ShieldCheck, FlaskConical, CalendarDays, Languages, CheckCircle2,
} from 'lucide-react';
import { Logo } from '../logo.jsx';

const EASE = [0.22, 1, 0.36, 1];
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 });
const L = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Same formula as the app's cow chart: base 38 at FAT 3.5 / SNF 8.5, ±0.30 per 0.1 point
const cowRate = (f, s) => Math.round((38 + (f - 3.5) * 3 + (s - 8.5) * 3) * 100) / 100;

const SOC = {
  101: ['श्री गणेश', 'Shri Ganesh'], 102: ['जय हनुमान', 'Jay Hanuman'], 103: ['महालक्ष्मी', 'Mahalaxmi'], 104: ['शिवशक्ती', 'Shivshakti'],
  105: ['कृषीमित्र', 'Krushimitra'], 106: ['भैरवनाथ', 'Bhairavnath'], 107: ['जयकिसान', 'Jaykisan'], 108: ['ज्योतिर्लिंग', 'Jyotirling'], 110: ['विठ्ठल रुक्मिणी', 'Vitthal Rukmini'], 111: ['नवजीवन', 'Navjeevan'],
};

// Home tiles — same order/feel as the Dudh Dairy home grid, mapped to sangh modules
const TILES = [
  [Milk, 'दूध स्वीकृती', 'Milk receipt', '#e0f2fe', '#0284c7'],
  [Building2, 'संस्था', 'Societies', '#fce7f3', '#db2777'],
  [TrendingUp, 'दर पत्रक', 'Rate chart', '#fef9c3', '#ca8a04'],
  [Truck, 'मार्ग', 'Routes', '#f3e8ff', '#9333ea'],
  [ReceiptText, 'बिले', 'Bills', '#e0f2fe', '#0284c7'],
  [MinusCircle, 'कपात', 'Deductions', '#dcfce7', '#16a34a'],
  [Wheat, 'पशुखाद्य', 'Cattle feed', '#fef3c7', '#d97706'],
  [Landmark, 'कर्ज', 'Loans', '#fef9c3', '#ca8a04'],
  [FileBarChart, 'अहवाल', 'Reports', '#fee2e2', '#dc2626'],
  [Bell, 'सूचना', 'Notices', '#fce7f3', '#db2777'],
  [BookOpen, 'पासबुक', 'Passbook', '#f3e8ff', '#9333ea'],
  [Settings, 'सेटिंग', 'Settings', '#f1f5f9', '#475569'],
];

const STEPS = [
  { key: 'home', tile: -1, t: ['मुख्य पान', 'Home screen'], d: ['सर्व मॉड्युल एका नजरेत – मोठ्या टाईल्स, मराठी नावे, एका टॅपवर काम.', 'Every module at a glance – big tiles, Marathi labels, one tap to work.'], pts: [['12 मॉड्युल', '12 modules'], ['आजचा सारांश', "Today's summary"], ['गुणवत्ता सूचना', 'Quality alerts']] },
  { key: 'receipt', tile: 0, t: ['दूध स्वीकृती', 'Milk receipt'], d: ['संस्था कोड, लिटर, फॅट, एस.एन.एफ टाका – दर व रक्कम लगेच.', 'Enter society code, litres, FAT and SNF – rate and amount appear instantly.'], pts: [['पाळी आपोआप', 'Shift auto-picked'], ['नाकारलेले कॅन', 'Rejected cans'], ['WhatsApp स्लिप', 'WhatsApp slip']] },
  { key: 'rates', tile: 2, t: ['दर पत्रक', 'Rate chart'], d: ['गाय व म्हैस दर – मूळ दर, प्रति 0.1 पॉइंट वाढ/घट, किमान दर.', 'Cow and buffalo rates – base rate, step per 0.1 point, minimum rate.'], pts: [['FAT × SNF तक्ता', 'FAT × SNF grid'], ['लागू दिनांक', 'Effective date'], ['जुने दर जतन', 'History kept']] },
  { key: 'route', tile: 3, t: ['मार्ग तफावत', 'Route gain/loss'], d: ['संस्थांचे दूध विरुद्ध प्लांटवर आलेले दूध – प्रत्येक टँकरचा हिशोब.', 'Society milk against plant receipt – every tanker reconciled.'], pts: [['लिटर तफावत', 'Litre difference'], ['FAT / SNF kg', 'FAT / SNF kg'], ['वाहन व चालक', 'Vehicle & driver']] },
  { key: 'bills', tile: 4, t: ['संस्था बिले', 'Society bills'], d: ['10 दिवसांचे बिल – एकूण रक्कम, कपात व निव्वळ देय, बँक फाइलसह.', '10-day bills – gross, deductions and net payable, with a bank file.'], pts: [['बोनस / अनुदान', 'Bonus / subsidy'], ['सुरक्षित पुन्हा तयार', 'Safe regenerate'], ['बँक फाइल', 'Bank file']] },
  { key: 'feed', tile: 6, t: ['पशुखाद्य व कर्ज', 'Feed & loans'], d: ['उधार पशुखाद्य व कर्ज हप्ते बिलातून आपोआप वसूल होतात.', 'Feed on credit and loan instalments are recovered from bills automatically.'], pts: [['साठा', 'Stock'], ['हप्ते', 'Instalments'], ['आपोआप वसुली', 'Auto recovery']] },
  { key: 'reports', tile: 8, t: ['अहवाल', 'Reports'], d: ['दैनिक पत्रक ते अनुदान अहवाल – Excel / PDF मध्ये, एका टॅपवर शेअर.', 'From the shift sheet to the subsidy report – Excel or PDF, shared in one tap.'], pts: [['6 प्रकार', '6 report types'], ['Excel / PDF', 'Excel / PDF'], ['बदल नोंद', 'Audit log']] },
  { key: 'passbook', tile: 10, t: ['संस्था पासबुक', 'Society passbook'], d: ['संस्था सचिव आपल्या फोनवर दूध, बिल, कपात व सूचना पाहतो.', 'The society secretary sees milk, bills, deductions and notices on their own phone.'], pts: [['स्वतःची माहिती', 'Own data only'], ['बिल इतिहास', 'Bill history'], ['सूचना', 'Notices']] },
];

const tr = (en, pair) => (en ? pair[1] : pair[0]);
const row = { hidden: { opacity: 0, y: 10 }, show: (i) => ({ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.05, duration: 0.5, ease: EASE } }) };
const R = ({ i, children, className = '' }) => <motion.div className={className} variants={row} custom={i} initial="hidden" animate="show">{children}</motion.div>;

function Bar({ en, title, chip }) {
  return <div className="pt-bar"><ChevronLeft size={16} /><b>{title}</b>{chip && <span>{chip}</span>}</div>;
}

// ---------------- screens ----------------
function HomeScreen({ en, hi }) {
  return (
    <div className="pt-home">
      <div className="pt-banner">
        <svg viewBox="0 0 266 150" preserveAspectRatio="none" aria-hidden="true">
          <circle cx="200" cy="58" r="20" fill="rgba(253,230,138,.55)" />
          <path d="M0 105 C 50 80, 90 92, 140 84 S 220 70, 266 86 L266 150 L0 150Z" fill="rgba(255,255,255,.10)" />
          <path d="M0 120 C 60 104, 120 116, 180 106 S 240 98, 266 106 L266 150 L0 150Z" fill="rgba(255,255,255,.14)" />
        </svg>
        <div className="pt-banner-top"><span><Languages size={11} /> {en ? 'EN' : 'मराठी'}</span><span><Bell size={11} /></span></div>
        <div className="pt-banner-id">
          <div className="pt-logo"><Logo size={30} /></div>
          <div><small>{en ? 'Good morning' : 'शुभ सकाळ'}</small><b>{en ? 'Demo Sahakari Dudh Sangh' : 'डेमो सहकारी दूध संघ'}</b><small>{en ? 'Admin · Sangh office' : 'प्रशासन · संघ कार्यालय'}</small></div>
        </div>
      </div>
      <div className="pt-card">
        <div className="pt-today">
          <div><small>{en ? "Today's milk" : 'आजचे दूध'}</small><b>3,539 L</b></div>
          <div><small>{en ? 'Societies' : 'संस्था'}</small><b>9 / 12</b></div>
          <div><small>{en ? 'Avg FAT' : 'सरासरी फॅट'}</small><b>4.2</b></div>
        </div>
        <div className="pt-grid">
          {TILES.map(([I, mr, enl, bg, fg], i) => (
            <motion.div key={i} className={'pt-tile' + (hi === i ? ' hi' : '')} variants={row} custom={i * 0.5} initial="hidden" animate="show">
              <span style={{ background: bg, color: fg }}><I size={16} /></span><em>{en ? enl : mr}</em>
            </motion.div>
          ))}
        </div>
        <div className="pt-alert"><span><FlaskConical size={15} /></span><div><b>{en ? 'Quality check' : 'गुणवत्ता तपासणी'}</b><small>{en ? '1 can rejected today · R-03' : 'आज 1 कॅन नाकारले · R-03'}</small></div><i>›</i></div>
      </div>
    </div>
  );
}

function ReceiptScreen({ en }) {
  const list = [[101, 164.5, 3.9, 8.4], [105, 198.0, 4.2, 8.7], [108, 182.0, 4.0, 8.5], [111, 236.5, 4.4, 8.8]].map(([c, q, f, s]) => { const r = cowRate(f, s); return [c, q, f, s, r, Math.round(q * r * 100) / 100]; });
  return (
    <>
      <Bar en={en} title={tr(en, ['दूध स्वीकृती', 'Milk receipt'])} chip={en ? 'Morning' : 'सकाळ'} />
      <div className="pt-body">
        <R i={0} className="pt-seg"><i className="on">{en ? 'Cow' : 'गाय'}</i><i>{en ? 'Buffalo' : 'म्हैस'}</i></R>
        <R i={1} className="pt-soc"><b>110</b> {tr(en, SOC[110])} {en ? 'society' : 'दूध संस्था'}<em>R-01</em></R>
        <R i={2} className="pt-3"><div><small>{en ? 'Litres' : 'लिटर'}</small><b>215.5</b></div><div><small>FAT</small><b>4.1</b></div><div><small>SNF</small><b>8.6</b></div></R>
        <R i={3} className="pt-calc"><div><small>{en ? 'Rate / L' : 'दर / लि.'}</small><b>₹40.10</b></div><div><small>{en ? 'Amount' : 'रक्कम'}</small><b>₹8,641.55</b></div></R>
        <R i={4} className="pt-btn">{en ? 'Save & send slip' : 'जतन करा व स्लिप पाठवा'}</R>
        <R i={5} className="pt-h">{en ? "Today's entries" : 'आजच्या नोंदी'}</R>
        <R i={6} className="pt-table">
          <div className="th"><span>{en ? 'Society' : 'संस्था'}</span><span>L</span><span>F/S</span><span>₹</span></div>
          {list.map(([c, q, f, s, , a]) => <div key={c}><span><b>{c}</b> {tr(en, SOC[c])}</span><span>{L(q)}</span><span>{f}/{s}</span><span>{inr(Math.round(a))}</span></div>)}
          <div className="tot"><span>{en ? 'Total' : 'एकूण'}</span><span>{L(list.reduce((a, x) => a + x[1], 0) + 215.5)}</span><span /><span>{inr(Math.round(list.reduce((a, x) => a + x[5], 0) + 8641.55))}</span></div>
        </R>
      </div>
    </>
  );
}

function RatesScreen({ en }) {
  const fats = [3.5, 3.7, 3.9, 4.1, 4.3, 4.5], snfs = [8.4, 8.6, 8.8];
  return (
    <>
      <Bar en={en} title={tr(en, ['दर पत्रक', 'Rate chart'])} chip={en ? 'Cow' : 'गाय'} />
      <div className="pt-body">
        <R i={0} className="pt-kv">
          <div><small>{en ? 'Base rate' : 'मूळ दर'}</small><b>₹38.00</b></div><div><small>{en ? 'Base' : 'मूळ'} FAT/SNF</small><b>3.5 / 8.5</b></div>
          <div><small>{en ? 'Per 0.1 point' : 'प्रति 0.1'}</small><b>± ₹0.30</b></div><div><small>{en ? 'Minimum' : 'किमान दर'}</small><b>₹20.00</b></div>
        </R>
        <R i={1} className="pt-h">FAT × SNF <em>{en ? 'from 28 Sep' : '28 सप्टें. पासून'}</em></R>
        <R i={2} className="pt-table pt-grid-t">
          <div className="th"><span>FAT \ SNF</span>{snfs.map((s) => <span key={s}>{s}</span>)}</div>
          {fats.map((f) => <div key={f}><span><b>{f.toFixed(1)}</b></span>{snfs.map((s) => <span key={s} className={f === 4.1 && s === 8.6 ? 'hl' : ''}>{cowRate(f, s).toFixed(2)}</span>)}</div>)}
        </R>
        <R i={3} className="pt-note"><CheckCircle2 size={13} /> {en ? 'Buffalo chart: base ₹52 at 6.0 / 9.0' : 'म्हैस दर: 6.0 / 9.0 ला मूळ ₹52'}</R>
      </div>
    </>
  );
}

function RouteScreen({ en }) {
  const r = [['R-01', 'MH-10-AB-1201', 1214.0, 1206.5, -0.4, -0.6], ['R-02', 'MH-10-AB-1202', 1186.5, 1166.5, -0.9, -1.6], ['R-03', 'MH-10-AB-1203', 1138.5, 1140.0, 0.1, 0.1]];
  return (
    <>
      <Bar en={en} title={tr(en, ['मार्ग तफावत', 'Route gain/loss'])} chip={en ? 'Yesterday' : 'काल'} />
      <div className="pt-body">
        {r.map(([c, v, s, p, fk, sk], i) => { const d = Math.round((p - s) * 10) / 10; return (
          <R i={i} key={c} className={'pt-route' + (d < -10 ? ' bad' : '')}>
            <div className="pt-route-h"><b>{c}</b><small>{v}</small><em>{d > 0 ? '+' : ''}{L(d)} L</em></div>
            <div className="pt-route-g"><div><small>{en ? 'Societies' : 'संस्था'}</small><b>{L(s)}</b></div><div><small>{en ? 'Plant' : 'प्लांट'}</small><b>{L(p)}</b></div><div><small>FAT kg</small><b>{fk > 0 ? '+' : ''}{fk}</b></div><div><small>SNF kg</small><b>{sk > 0 ? '+' : ''}{sk}</b></div></div>
            <i style={{ width: `${Math.min(100, (p / s) * 100)}%` }} />
          </R>); })}
        <R i={3} className="pt-note warn">{en ? 'R-02 lost 20 L (1.7%) – above the 0.5% limit' : 'R-02 मध्ये 20 L (1.7%) घट – 0.5% मर्यादेपेक्षा जास्त'}</R>
        <R i={4} className="pt-h">{en ? 'R-02 dispatch' : 'R-02 रवानगी'}</R>
        <R i={5} className="pt-kv"><div><small>{en ? 'Driver' : 'चालक'}</small><b>Driver 2</b></div><div><small>{en ? 'Supervisor' : 'पर्यवेक्षक'}</small><b>Supervisor B</b></div><div><small>{en ? 'Left village' : 'गावातून निघाले'}</small><b>7:40</b></div><div><small>{en ? 'Plant temp.' : 'प्लांट तापमान'}</small><b>5.8 °C</b></div></R>
        <R i={6} className="pt-table">{[[102, 412.0, 409.5], [105, 396.5, 381.0], [108, 378.0, 376.0]].map(([c, a, b2]) => <div key={c}><span><b>{c}</b> {tr(en, SOC[c])}</span><span>{L(a)}</span><span>{L(b2)}</span><span>{L(b2 - a)}</span></div>)}</R>
      </div>
    </>
  );
}

function BillsScreen({ en }) {
  const b = [[101, 2214.5, 89022, 4350], [102, 4120.0, 167654, 8700], [103, 2936.5, 118331, 2900], [104, 3078.0, 124105, 0], [105, 2650.5, 107822, 1450], [106, 1988.0, 79123, 0], [107, 2402.5, 96884, 2900], [108, 2896.0, 116419, 1450]];
  const sum = (k) => b.reduce((a, x) => a + x[k], 0);
  return (
    <>
      <Bar en={en} title={tr(en, ['संस्था बिले', 'Society bills'])} chip="11–20 Nov" />
      <div className="pt-body">
        <R i={0} className="pt-kv three"><div><small>{en ? 'Gross' : 'एकूण'}</small><b>{inr(sum(2))}</b></div><div><small>{en ? 'Deductions' : 'कपात'}</small><b>{inr(sum(3))}</b></div><div className="hl"><small>{en ? 'Net payable' : 'निव्वळ देय'}</small><b>{inr(sum(2) - sum(3))}</b></div></R>
        <R i={1} className="pt-table">
          <div className="th"><span>{en ? 'Society' : 'संस्था'}</span><span>L</span><span>{en ? 'Ded.' : 'कपात'}</span><span>{en ? 'Net' : 'निव्वळ'}</span></div>
          {b.map(([c, q, g, d]) => <div key={c}><span><b>{c}</b> {tr(en, SOC[c] || ['', ''])}</span><span>{L(q)}</span><span>{d ? inr(d) : '–'}</span><span>{inr(g - d)}</span></div>)}
        </R>
        <R i={2} className="pt-actions"><span><Download size={13} /> {en ? 'Bank file' : 'बँक फाइल'}</span><span><Share2 size={13} /> {en ? 'Share bills' : 'बिले शेअर'}</span></R>
        <R i={3} className="pt-note"><CheckCircle2 size={13} /> {en ? '12 bills ready (8 shown) · bonus ₹0.50/L included' : '12 बिले तयार (8 दाखवली) · ₹0.50/लि. बोनस समाविष्ट'}</R>
      </div>
    </>
  );
}

function FeedScreen({ en }) {
  const stock = [[en ? 'Cattle feed 50 kg' : 'पशुखाद्य 50 kg', '420', en ? 'bags' : 'बॅग', 1450, 84], [en ? 'Mineral mixture' : 'मिनरल मिक्स्चर', '300', 'kg', 120, 60], [en ? 'Calcium' : 'कॅल्शियम', '150', en ? 'L' : 'लि.', 95, 38]];
  const rec = [[101, en ? 'Feed · 3 bags' : 'पशुखाद्य · 3 बॅग', 4350], [102, en ? 'Feed 4 bags + loan' : 'पशुखाद्य 4 + कर्ज', 8700], [103, en ? 'Loan instalment 5/12' : 'कर्ज हप्ता 5/12', 2900]];
  return (
    <>
      <Bar en={en} title={tr(en, ['पशुखाद्य व कर्ज', 'Feed & loans'])} />
      <div className="pt-body">
        <R i={0} className="pt-h">{en ? 'Stock' : 'साठा'}</R>
        {stock.map(([n, q, u, p, w], i) => <R i={i + 1} key={n} className="pt-stock"><div><b>{n}</b><small>₹{p} / {u}</small></div><em>{q} {u}</em><i><s style={{ width: w + '%' }} /></i></R>)}
        <R i={4} className="pt-h">{en ? 'Recovered from this bill' : 'या बिलातून वसुली'}</R>
        <R i={5} className="pt-table">{rec.map(([c, d, a]) => <div key={c}><span><b>{c}</b> {d}</span><span /><span /><span>{inr(a)}</span></div>)}<div className="tot"><span>{en ? 'Total' : 'एकूण'}</span><span /><span /><span>{inr(15950)}</span></div></R>
        <R i={6} className="pt-kv"><div><small>{en ? 'Active loans' : 'चालू कर्जे'}</small><b>5</b></div><div><small>{en ? 'Outstanding' : 'येणे बाकी'}</small><b>₹1,84,000</b></div></R>
      </div>
    </>
  );
}

function ReportsScreen({ en }) {
  const bars = [3312, 3405, 3388, 3520, 3476, 3610, 3539];
  const reps = [[en ? 'Shift sheet' : 'दैनिक पाळी पत्रक', 'PDF'], [en ? 'Society ledger' : 'संस्था खतावणी', 'Excel'], [en ? 'Quality report' : 'गुणवत्ता अहवाल', 'PDF'], [en ? 'Outstanding' : 'येणे बाकी', 'Excel'], [en ? 'Subsidy report' : 'अनुदान अहवाल', 'Excel'], [en ? 'Audit log' : 'बदल नोंद', 'PDF']];
  return (
    <>
      <Bar en={en} title={tr(en, ['अहवाल', 'Reports'])} chip={en ? '7 days' : '7 दिवस'} />
      <div className="pt-body">
        <R i={0} className="pt-chart">
          <div className="pt-chart-h"><small>{en ? 'Milk received (L)' : 'आलेले दूध (लि.)'}</small><b>24,250 L</b></div>
          <div className="pt-chart-b">{bars.map((v, i) => <motion.i key={i} initial={{ height: 0 }} animate={{ height: `${((v - 3000) / 700) * 100}%` }} transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: EASE }} />)}</div>
        </R>
        {reps.map(([n, f], i) => <R i={i + 1} key={n} className="pt-rep"><span><FileBarChart size={14} /></span><b>{n}</b><em>{f}</em><Download size={14} /></R>)}
      </div>
    </>
  );
}

function PassbookScreen({ en }) {
  return (
    <>
      <Bar en={en} title={tr(en, ['पासबुक', 'Passbook'])} chip="101" />
      <div className="pt-body">
        <R i={0} className="pt-pass"><small>{en ? 'Shri Ganesh society · Village 1' : 'श्री गणेश दूध संस्था · गाव 1'}</small><b>₹84,672</b><span>{en ? 'Net paid · bill 11–20 Nov' : 'निव्वळ जमा · बिल 11–20 नोव्हें.'}</span></R>
        <R i={1} className="pt-kv three"><div><small>{en ? 'Milk' : 'दूध'}</small><b>2,214.5 L</b></div><div><small>{en ? 'Avg FAT' : 'सरा. फॅट'}</small><b>4.0</b></div><div><small>{en ? 'Avg SNF' : 'सरा. SNF'}</small><b>8.5</b></div></R>
        <R i={2} className="pt-h">{en ? 'Bills' : 'बिले'}</R>
        <R i={3} className="pt-table">
          {[['11–20 Nov', 84672], ['1–10 Nov', 81904], ['21–31 Oct', 86230]].map(([p, a]) => <div key={p}><span><CalendarDays size={11} /> {p}</span><span /><span /><span>{inr(a)}</span></div>)}
        </R>
        <R i={4} className="pt-notice"><Bell size={13} /><div><b>{en ? 'Rate revision from 1 Dec' : '1 डिसें. पासून दर बदल'}</b><small>{en ? 'Cow base rate ₹38 → ₹38.50' : 'गाय मूळ दर ₹38 → ₹38.50'}</small></div></R>
      </div>
    </>
  );
}

const SCREENS = { receipt: ReceiptScreen, rates: RatesScreen, route: RouteScreen, bills: BillsScreen, feed: FeedScreen, reports: ReportsScreen, passbook: PassbookScreen };

export default function PhoneTour({ en, onOpenApp, MaskLines, Eyebrow, Magnetic }) {
  const ref = useRef(null); const view = useRef(null); const content = useRef(null);
  const N = STEPS.length;
  const [step, setStep] = useState(0); const [dir, setDir] = useState(1); const [hi, setHi] = useState(-1); const [shift, setShift] = useState(0); const [scale, setScale] = useState(1);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const local = useTransform(scrollYProgress, (v) => { const x = Math.min(0.9999, Math.max(0, v)) * N; return x - Math.floor(x); });
  const innerY = useSpring(useTransform(local, [0.2, 0.85], [0, -shift]), { stiffness: 120, damping: 26 });
  const rotY = useTransform(scrollYProgress, [0, 1], [-14, 10]);
  const rotX = useTransform(scrollYProgress, [0, 0.5, 1], [6, 2, 6]);
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const s = Math.min(N - 1, Math.max(0, Math.floor(v * N)));
    setStep((p) => { if (p !== s) setDir(s > p ? 1 : -1); return s; });
    // On the home step the tiles light up one by one, then the next feature's tile "taps"
    const l = Math.min(0.9999, Math.max(0, v)) * N - s;
    if (s === 0) setHi(l > 0.75 ? STEPS[1].tile : Math.floor(l * 16) % 12);
    else setHi(-1);
  });
  useLayoutEffect(() => {
    const m = () => { if (view.current && content.current) setShift(Math.max(0, content.current.scrollHeight - view.current.clientHeight)); };
    const t = setTimeout(m, 120); m(); return () => clearTimeout(t);
  }, [step, en]);
  useLayoutEffect(() => {
    const f = () => { const w = window.innerWidth, h = window.innerHeight; setScale(w > 900 ? Math.min(1, (h - 120) / 600) : Math.min(0.92, (h - 250) / 600, (w - 40) / 300)); };
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, []);
  const go = (i) => {
    const el = ref.current; if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY + ((i + 0.35) / N) * (el.offsetHeight - window.innerHeight);
    if (window.__lenis) window.__lenis.scrollTo(top, { duration: 1.2 }); else window.scrollTo({ top, behavior: 'smooth' });
  };
  const S = STEPS[step]; const Screen = SCREENS[S.key];
  const chips = [[Download, en ? 'Installs on Android & iPhone' : 'Android व iPhone वर इन्स्टॉल'], [WifiOff, en ? 'Works offline' : 'इंटरनेटशिवाय'], [Undo2, en ? 'Back button works' : 'बॅक बटण बरोबर'], [Share2, en ? 'WhatsApp share' : 'WhatsApp शेअर']];

  return (
    <section className="pt" id="mobile" ref={ref} style={{ height: `${N * 75 + 100}vh` }}>
      <div className="pt-sticky">
        <div className="pt-in">
          <div className="pt-copy">
            <Eyebrow>{en ? 'Mobile app' : 'मोबाईल अ‍ॅप'}</Eyebrow>
            <h2 className="lp-h2"><MaskLines inView lines={en ? ['The sangh office,', 'in your pocket.'] : ['खिशातले', 'संघ ऑफिस.']} /></h2>
            <div className="pt-chips">{chips.map(([I, l]) => <span key={l}><I size={13} />{l}</span>)}</div>
            <ol className="pt-rail">
              {STEPS.map((s, i) => (
                <li key={s.key} className={i === step ? 'on' : i < step ? 'done' : ''} onClick={() => go(i)}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <b>{tr(en, s.t)}</b>
                    <motion.div className="pt-rail-d" initial={false} animate={{ height: i === step ? 'auto' : 0, opacity: i === step ? 1 : 0 }} transition={{ duration: 0.45, ease: EASE }}>
                      <p>{tr(en, s.d)}</p>
                      <div className="pt-pts">{s.pts.map((p) => <em key={p[1]}><CheckCircle2 size={12} />{tr(en, p)}</em>)}</div>
                    </motion.div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="pt-cta"><Magnetic className="lp-btn dark" onClick={onOpenApp}>{en ? 'Open the demo' : 'डेमो उघडा'} <ShieldCheck size={17} /></Magnetic></div>
          </div>
          <div className="pt-caption">
            <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}>
              <small>{String(step + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</small><b>{tr(en, S.t)}</b><p>{tr(en, S.d)}</p>
            </motion.div></AnimatePresence>
          </div>
          <div className="pt-stage">
            <div style={{ width: 300 * scale, height: 662 * scale }}><div className="pt-scale" style={{ transform: `scale(${scale})` }}>
              <motion.div className="pt-phone" style={{ rotateY: rotY, rotateX: rotX }}>
                <div className="pt-island" />
                <div className="pt-screen">
                  <div className="pt-status"><b>9:41</b><span><i /><i /><i /></span></div>
                  <div className="pt-view" ref={view}>
                    <AnimatePresence initial={false} custom={dir} mode="popLayout">
                      <motion.div key={S.key} className="pt-page" custom={dir}
                        variants={{ enter: (d) => ({ x: d > 0 ? '100%' : '-30%', opacity: d > 0 ? 1 : 0.4 }), center: { x: 0, opacity: 1 }, exit: (d) => ({ x: d > 0 ? '-30%' : '100%', opacity: d > 0 ? 0.4 : 1 }) }}
                        initial="enter" animate="center" exit="exit" transition={{ duration: 0.55, ease: EASE }}>
                        <motion.div ref={content} style={{ y: innerY }}>
                          {S.key === 'home' ? <HomeScreen en={en} hi={hi} /> : <Screen en={en} />}
                        </motion.div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  <div className="pt-nav">
                    {[[Home, en ? 'Home' : 'मुख्य', S.key === 'home'], [TrendingUp, en ? 'Reports' : 'अहवाल', S.key === 'reports'], null, [Users, en ? 'Societies' : 'संस्था', S.key === 'passbook'], [User, en ? 'Profile' : 'प्रोफाइल', false]].map((x, i) => x ? <span key={i} className={x[2] ? 'on' : ''}>{React.createElement(x[0], { size: 16 })}{x[1]}</span> : <i key={i} />)}
                    <motion.b className={'pt-fab' + (step === 0 && hi === 0 ? ' tap' : '')} animate={step === 1 ? { scale: [1, 0.86, 1.08, 1] } : { scale: 1 }} transition={{ duration: 0.5 }}><Plus size={20} strokeWidth={3} /></motion.b>
                  </div>
                </div>
              </motion.div>
              <div className="pt-shadow" />
            </div></div>
            <div className="pt-dots">{STEPS.map((s, i) => <button key={s.key} aria-label={tr(en, s.t)} className={i === step ? 'on' : ''} onClick={() => go(i)} />)}</div>
          </div>
        </div>
        <div className="pt-progress"><motion.i style={{ scaleX: bar }} /></div>
      </div>
    </section>
  );
}
