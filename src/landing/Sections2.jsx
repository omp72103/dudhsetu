import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView, useSpring, useTransform, animate } from 'framer-motion';
import { Activity, Truck, Gauge, Wallet, Plus, Minus, ArrowRight, MessageCircle, CheckCircle2, GripVertical, MapPin, Milk, FileBarChart, ShieldCheck } from 'lucide-react';
import { Logo } from '../logo.jsx';
import { setMode } from '../store.js';
import { Factory, Building2, ReceiptText, Wheat, Landmark, ShoppingCart, Contact, UserCog, FlaskConical, Trash2, KeyRound, Route as RouteIcon } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];
const T = (en, a, b) => (en ? b : a);
const inr = (n, d = 0) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const ltr = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Same formulas as the app's demo rate charts
const rate = (a, f, s) => Math.round((a === 'cow' ? 38 + (f - 3.5) * 3 + (s - 8.5) * 3 : 52 + (f - 6) * 5 + (s - 9) * 3) * 100) / 100;
const SOC = [['101', 'श्री गणेश', 'Shri Ganesh'], ['102', 'जय हनुमान', 'Jay Hanuman'], ['103', 'महालक्ष्मी', 'Mahalaxmi'], ['104', 'शिवशक्ती', 'Shivshakti'], ['105', 'कृषीमित्र', 'Krushimitra'], ['106', 'भैरवनाथ', 'Bhairavnath'], ['107', 'जयकिसान', 'Jaykisan'], ['108', 'ज्योतिर्लिंग', 'Jyotirling'], ['109', 'सिद्धिविनायक', 'Siddhivinayak'], ['110', 'विठ्ठल रुक्मिणी', 'Vitthal Rukmini'], ['111', 'नवजीवन', 'Navjeevan'], ['112', 'प्रगती', 'Pragati']];
const POOL = [...Array(36)].map((_, i) => {
  const s = SOC[(i * 5) % 12]; const buf = i % 4 === 3;
  const f = buf ? 6.2 + ((i * 7) % 9) / 10 : 3.7 + ((i * 3) % 8) / 10; const sn = buf ? 9.0 + ((i * 2) % 4) / 10 : 8.3 + ((i * 5) % 6) / 10;
  const q = Math.round((buf ? 60 : 120) + ((i * 37) % 180) + ((i * 13) % 10) / 10);
  return { id: i, code: s[0], mr: s[1], en: s[2], a: buf ? 'buffalo' : 'cow', q, f: Math.round(f * 10) / 10, s: Math.round(sn * 10) / 10 };
}).map((x) => ({ ...x, r: rate(x.a, x.f, x.s), amt: Math.round(x.q * rate(x.a, x.f, x.s)) }));

function Num({ value, fmt }) {
  const mv = useSpring(value, { stiffness: 70, damping: 18 }); const [v, setV] = useState(value);
  useEffect(() => { mv.set(value); }, [value, mv]);
  useEffect(() => mv.on('change', (x) => setV(x)), [mv]);
  return <>{fmt(v)}</>;
}

// ---------- Live operations: a simulated morning shift streaming in ----------
export function LiveOps({ en, Eyebrow, MaskLines }) {
  const ref = useRef(null); const on = useInView(ref, { margin: '-15% 0px' });
  const [n, setN] = useState(18);
  useEffect(() => { if (!on) return undefined; const id = setInterval(() => setN((x) => x + 1), 1500); return () => clearInterval(id); }, [on]);
  const seen = [...Array(n)].map((_, i) => POOL[i % POOL.length]);
  const litres = seen.reduce((a, x) => a + x.q, 0); const amount = seen.reduce((a, x) => a + x.amt, 0);
  const cows = seen.filter((x) => x.a === 'cow'); const qc = cows.reduce((a, x) => a + x.q, 0) || 1;
  const fat = cows.reduce((a, x) => a + x.f * x.q, 0) / qc; const snf = cows.reduce((a, x) => a + x.s * x.q, 0) / qc;
  const pts = [...Array(18)].map((_, i) => { const k = Math.max(0, n - 17 + i); return [...Array(k)].reduce((a, _, j) => a + POOL[j % POOL.length].q, 0); });
  const lo = Math.min(...pts), hi = Math.max(...pts) || 1;
  const path = pts.map((v, i) => `${(i / 17) * 300},${92 - ((v - lo) / (hi - lo || 1)) * 80}`).join(' L ');
  const feed = seen.slice(-5).reverse();
  const reported = Math.min(12, 4 + Math.floor((n - 18) / 2));
  const routes = [['R-01', 0.18, 26], ['R-02', 0.47, 14], ['R-03', 0.71, 6]].map(([c, base, eta], i) => { const p = Math.min(0.98, (base + n * 0.035 * (1 + i * 0.2)) % 1.05); return { c, p, eta: Math.max(1, Math.round(eta * (1 - p))) }; });
  const gauge = Math.min(1, (fat - 3) / 2.2);
  return (
    <section className="lo" ref={ref} id="live">
      <div className="lo-head">
        <div><Eyebrow>{T(en, 'थेट डॅशबोर्ड', 'Live dashboard')}</Eyebrow>
        <h2 className="lp-h2"><MaskLines inView lines={en ? ['Watch a morning shift', 'come in, live.'] : ['सकाळची पाळी,', 'थेट येताना पहा.']} /></h2></div>
        <p>{T(en, 'प्रत्येक नोंद होताच लिटर, गुणवत्ता, टँकर आणि देय रक्कम लगेच बदलते.', 'Every entry instantly updates litres, quality, tankers and the amount payable.')}<span className="lo-demo"><i />{T(en, 'डेमो – काल्पनिक माहिती', 'Demo – simulated data')}</span></p>
      </div>
      <div className="lo-grid">
        <div className="lo-card lo-big">
          <div className="lo-top"><span className="lo-ic"><Activity size={18} /></span><b>{T(en, 'आजचे संकलन', "Today's collection")}</b><span className="lo-live"><i />LIVE</span></div>
          <div className="lo-num"><Num value={litres} fmt={(v) => ltr(v)} /><small>L</small></div>
          <div className="lo-sub">{T(en, `${reported}/12 संस्थांचे दूध आले · सकाळ पाळी`, `${reported} of 12 societies reported · morning shift`)}</div>
          <svg className="lo-spark" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="loG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14b8a6" stopOpacity=".35" /><stop offset="1" stopColor="#14b8a6" stopOpacity="0" /></linearGradient></defs>
            <path d={`M ${path} L 300,100 L 0,100 Z`} fill="url(#loG)" /><path d={`M ${path}`} fill="none" stroke="#0d9488" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="300" cy={92 - ((pts[17] - lo) / (hi - lo || 1)) * 80} r="4.5" fill="#0d9488" />
          </svg>
        </div>
        <div className="lo-card lo-feed">
          <div className="lo-top"><span className="lo-ic"><Milk size={18} /></span><b>{T(en, 'नवीन नोंदी', 'Incoming entries')}</b><em>{n} {T(en, 'नोंदी', 'entries')}</em></div>
          <ul>
            <AnimatePresence initial={false}>
              {feed.map((x, i) => (
                <motion.li key={n - i} layout initial={{ opacity: 0, y: -18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                  <span className={'lo-badge ' + x.a}>{x.code}</span>
                  <div><b>{en ? x.en : x.mr}</b><small>{ltr(x.q)} L · {x.f.toFixed(1)}/{x.s.toFixed(1)} · ₹{x.r.toFixed(2)}</small></div>
                  <strong>{inr(x.amt)}</strong>
                  {i === 0 && <MessageCircle className="lo-wa" size={15} />}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
        <div className="lo-card lo-gauge">
          <div className="lo-top"><span className="lo-ic"><Gauge size={18} /></span><b>{T(en, 'सरासरी गुणवत्ता (गाय)', 'Average quality (cow)')}</b></div>
          <svg viewBox="0 0 200 120" aria-hidden="true">
            <path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="var(--lo-track)" strokeWidth="14" strokeLinecap="round" />
            <motion.path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="url(#gG)" strokeWidth="14" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: on ? gauge : 0 }} transition={{ duration: 1, ease: EASE }} />
            <defs><linearGradient id="gG" x1="0" x2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset=".5" stopColor="#14b8a6" /><stop offset="1" stopColor="#0d9488" /></linearGradient></defs>
          </svg>
          <div className="lo-gv"><div><small>FAT</small><b><Num value={fat} fmt={(v) => v.toFixed(2)} /></b></div><div><small>SNF</small><b><Num value={snf} fmt={(v) => v.toFixed(2)} /></b></div></div>
        </div>
        <div className="lo-card lo-routes">
          <div className="lo-top"><span className="lo-ic"><Truck size={18} /></span><b>{T(en, 'टँकर मार्गावर', 'Tankers on route')}</b></div>
          {routes.map((r) => (
            <div className="lo-route" key={r.c}>
              <div><b>{r.c}</b><small><MapPin size={12} />{r.p > 0.95 ? T(en, 'प्लांटवर पोहोचला', 'At the plant') : T(en, `${r.eta} मिनिटांत प्लांट`, `Plant in ${r.eta} min`)}</small></div>
              <div className="lo-bar"><motion.i animate={{ width: `${Math.round(r.p * 100)}%` }} transition={{ duration: 1.2, ease: EASE }}><Truck size={13} /></motion.i></div>
            </div>
          ))}
        </div>
        <div className="lo-card lo-pay">
          <div className="lo-top"><span className="lo-ic"><Wallet size={18} /></span><b>{T(en, 'आजचे देय', 'Payable today')}</b></div>
          <div className="lo-num sm"><Num value={amount} fmt={(v) => inr(v)} /></div>
          <div className="lo-chips"><span><CheckCircle2 size={13} />{T(en, 'दर आपोआप', 'Auto rates')}</span><span><FileBarChart size={13} />{T(en, 'बँक फाइल तयार', 'Bank file ready')}</span></div>
        </div>
      </div>
    </section>
  );
}

// ---------- Paper register vs DudhSetu (drag to compare) ----------
export function Compare({ en, Eyebrow, MaskLines }) {
  const ref = useRef(null); const box = useRef(null); const on = useInView(ref, { once: true, margin: '-20%' });
  const [pos, setPos] = useState(78); const drag = useRef(false); const touched = useRef(false);
  useEffect(() => { if (!on || touched.current) return undefined; const c = animate(78, 50, { duration: 1.6, ease: EASE, onUpdate: (v) => !touched.current && setPos(v) }); return () => c.stop(); }, [on]);
  const move = (x) => { const r = box.current.getBoundingClientRect(); setPos(Math.max(4, Math.min(96, ((x - r.left) / r.width) * 100))); };
  const rows = [['101', 164.5, 3.9, 8.4], ['105', 198.0, 4.2, 8.7], ['108', 182.0, 4.0, 8.5], ['110', 215.5, 4.1, 8.6], ['111', 236.5, 4.4, 8.8]].map(([c, q, f, s]) => ({ c, q, f, s, r: rate('cow', f, s), a: Math.round(q * rate('cow', f, s) * 100) / 100 }));
  const tq = rows.reduce((a, x) => a + x.q, 0), ta = rows.reduce((a, x) => a + x.a, 0);
  return (
    <section className="cmp lp-sec" ref={ref}>
      <div className="lp-head center">
        <Eyebrow>{T(en, 'आधी आणि नंतर', 'Before and after')}</Eyebrow>
        <h2 className="lp-h2"><MaskLines inView lines={en ? ['From the paper register', 'to one tap.'] : ['कागदी रजिस्टरपासून', 'एका टॅपपर्यंत.']} /></h2>
        <p>{T(en, 'मधली रेषा ओढून फरक पहा.', 'Drag the handle to see the difference.')}</p>
      </div>
      <div className="cmp-box" ref={box}
        onPointerDown={(e) => { drag.current = true; touched.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX); }}
        onPointerMove={(e) => drag.current && move(e.clientX)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        <div className="cmp-paper" aria-hidden="true">
          <span className="cmp-tag">{T(en, 'कागदी रजिस्टर', 'Paper register')}</span>
          <h4>{T(en, 'दूध संकलन – सकाळ', 'Milk collection – morning')} <small>28/11</small></h4>
          <div className="cmp-ph"><span>{T(en, 'संस्था', 'Soc.')}</span><span>{T(en, 'लि.', 'L')}</span><span>{T(en, 'फॅट', 'FAT')}</span><span>SNF</span><span>{T(en, 'दर', 'Rate')}</span><span>{T(en, 'रक्कम', 'Amt')}</span></div>
          {rows.map((x, i) => (
            <div className="cmp-pr" key={x.c} style={{ transform: `rotate(${(i % 2 ? -0.4 : 0.3)}deg)` }}>
              <span>{x.c}</span><span>{x.q}</span><span>{x.f}</span><span>{x.s}</span>
              <span>{i === 1 ? <><s>40.6</s> 40.90</> : i === 3 ? '40.1' : '?'}</span>
              <span>{i === 0 ? <s>6,420</s> : i === 3 ? '8,641' : i === 2 ? '7,18?' : '…'}</span>
            </div>
          ))}
          <div className="cmp-ptot">{T(en, 'बेरीज', 'Total')}: <s>995.5</s> 996.5 — {T(en, 'रक्कम पुन्हा तपासा!', 'recheck amounts!')}</div>
          <i className="cmp-ring" />
        </div>
        <div className="cmp-digital" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          <span className="cmp-tag d"><Logo size={16} />DudhSetu</span>
          <h4>{T(en, 'दूध स्वीकृती – सकाळ', 'Milk receipt – morning')} <small>28/11</small></h4>
          <div className="cmp-dt">
            <div className="th"><span>{T(en, 'संस्था', 'Society')}</span><span>L</span><span>FAT / SNF</span><span>{T(en, 'दर', 'Rate')}</span><span>{T(en, 'रक्कम', 'Amount')}</span></div>
            {rows.map((x) => <div key={x.c}><span><b>{x.c}</b></span><span>{ltr(x.q)}</span><span>{x.f.toFixed(1)} / {x.s.toFixed(1)}</span><span>₹{x.r.toFixed(2)}</span><span>{inr(x.a, 2)} <CheckCircle2 size={13} /></span></div>)}
            <div className="tot"><span>{T(en, 'एकूण', 'Total')}</span><span>{ltr(tq)}</span><span /><span /><span>{inr(ta, 2)}</span></div>
          </div>
          <div className="cmp-ok"><MessageCircle size={14} />{T(en, '5 स्लिप WhatsApp वर पाठवल्या', '5 slips sent on WhatsApp')}</div>
        </div>
        <div className="cmp-handle" style={{ left: `${pos}%` }}><span><GripVertical size={18} /></span></div>
      </div>
      <div className="cmp-pts">
        {[[T(en, 'हाताने हिशोब', 'Manual maths'), T(en, 'दर व रक्कम आपोआप, प्रत्येक वेळी तीच', 'Rate and amount calculated the same way every time')],
          [T(en, 'खाडाखोड', 'Corrections'), T(en, 'प्रत्येक बदलाची नोंद – कोणी, कधी', 'Every change is logged – who and when')],
          [T(en, 'रजिस्टर हरवते', 'Lost registers'), T(en, 'नोंदी फोनवर जतन, अहवाल Excel मध्ये', 'Entries saved on the phone, reports in Excel')]].map(([a, b], i) => (
          <motion.div key={i} className="cmp-pt" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.7, ease: EASE }}>
            <s>{a}</s><b>{b}</b>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ---------- One app, two kinds of dairy ----------
export function Modes({ en, Eyebrow, MaskLines, onOpenApp }) {
  const cards = [
    { m: 'sangh', I: Factory, t: T(en, 'दूध संघासाठी', 'For the milk union (sangh)'), d: T(en, 'अनेक गावांच्या संस्थांकडून दूध, मार्ग व टँकर, संस्था बिले.', 'Milk from many village societies, routes and tankers, society bills.'),
      chips: [[Building2, T(en, 'संस्था', 'Societies')], [RouteIcon, T(en, 'मार्ग तफावत', 'Route gain/loss')], [ReceiptText, T(en, 'संस्था बिले', 'Society bills')], [Wheat, T(en, 'पशुखाद्य', 'Cattle feed')], [Landmark, T(en, 'कर्ज', 'Loans')], [FlaskConical, 'FDA']] },
    { m: 'society', I: Milk, t: T(en, 'गावच्या दूध संस्थेसाठी', 'For the village dairy society'), d: T(en, 'सभासदांकडून संकलन, संघाला व ग्राहकांना विक्री, कर्मचारी – Dudh Dairy सारखे सर्व.', 'Collection from farmer members, sales to sangh and customers, staff – everything a village dairy runs.'),
      chips: [[Milk, T(en, 'दूध संकलन', 'Collection')], [ShoppingCart, T(en, 'दूध विक्री', 'Milk sales')], [Contact, T(en, 'ग्राहक', 'Customers')], [UserCog, T(en, 'कर्मचारी पगार', 'Staff salary')], [Factory, T(en, 'संघ दर', 'Sangh rates')], [Trash2, T(en, 'हटवलेल्या नोंदी', 'Deleted records')], [KeyRound, T(en, 'सभासद पासबुक', 'Member passbook')]] },
  ];
  return (
    <section className="md lp-sec" id="modes">
      <div className="lp-head center">
        <Eyebrow>{T(en, 'दोन्हींसाठी', 'For both')}</Eyebrow>
        <h2 className="lp-h2"><MaskLines inView lines={en ? ['One app, for the sangh', 'and the village dairy.'] : ['संघासाठी आणि', 'गावच्या डेअरीसाठी – एकच अ‍ॅप.']} /></h2>
        <p>{T(en, 'लॉगिन करताना निवडा. प्रत्येकाची माहिती, पिन व मेनू वेगळे.', 'Pick at login. Each keeps its own data, PINs and menu.')}</p>
      </div>
      <div className="md-grid">
        {cards.map((c, i) => (
          <motion.article key={c.m} className={'md-card ' + c.m} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ delay: i * 0.12, duration: 0.8, ease: EASE }} whileHover={{ y: -6 }}>
            <div className="md-top"><span className="md-ic"><c.I size={26} /></span><span className="md-n">{String(i + 1).padStart(2, '0')}</span></div>
            <h3>{c.t}</h3><p>{c.d}</p>
            <div className="md-chips">{c.chips.map(([I, l], j) => <motion.span key={l} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.1 + j * 0.05, duration: 0.4 }}><I size={14} />{l}</motion.span>)}</div>
            <button className="lp-btn small md-go" onClick={() => { setMode(c.m); onOpenApp(); }}>{T(en, 'हा प्रकार वापरून पहा', 'Try this mode')} <ArrowRight size={15} /></button>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

// ---------- FAQ ----------
export function FAQ({ en, Eyebrow, MaskLines }) {
  const [open, setOpen] = useState(0);
  const qa = [
    [T(en, 'इंटरनेट नसताना चालते का?', 'Does it work without internet?'), T(en, 'होय. अ‍ॅप एकदा उघडल्यानंतर नेट नसले तरी उघडते आणि नोंदी फोनवर जतन होतात.', 'Yes. Once opened, the app loads without a signal and entries are saved on the phone.')],
    [T(en, 'कोणत्या फोनवर वापरता येते?', 'Which phones can use it?'), T(en, 'Android वर अ‍ॅप (APK) म्हणून आणि iPhone वर Safari मधून होम स्क्रीनवर जोडून. संगणकावर ब्राउझरमध्येही.', 'Android as an app (APK), iPhone by adding it to the home screen from Safari, and any computer browser.')],
    [T(en, 'दर कसा ठरतो?', 'How is the rate decided?'), T(en, 'गाय व म्हैस दर पत्रकानुसार – मूळ दर, फॅट व एस.एन.एफ च्या प्रत्येक 0.1 पॉइंटला वाढ/घट आणि किमान दर.', 'From the cow and buffalo rate charts – base rate, a step for each 0.1 point of FAT and SNF, and a minimum rate.')],
    [T(en, 'कपात व कर्ज वसुली कशी होते?', 'How are deductions and loans recovered?'), T(en, 'उधार पशुखाद्य, कर्ज हप्ते व इतर कपात 10 दिवसांच्या बिलातून आपोआप वजा होतात.', 'Feed on credit, loan instalments and other deductions are taken from the 10-day bill automatically.')],
    [T(en, 'कोण काय पाहू शकतो?', 'Who can see what?'), T(en, 'प्रशासन, पर्यवेक्षक, लेखापाल व संस्था सचिव – प्रत्येकाला फक्त आपले काम. सचिवाला फक्त आपल्या संस्थेचे पासबुक.', 'Admin, supervisor, accountant and society secretary each see only their own work; a secretary sees only their society’s passbook.')],
    [T(en, 'गावच्या दूध संस्थेसाठीही चालते का?', 'Does it work for a village dairy society too?'), T(en, 'होय. लॉगिन करताना “दूध संस्था / डेअरी” निवडा – सभासदांकडून संकलन, संघाला व ग्राहकांना विक्री, कर्मचारी पगार, संघ दर, FDA अहवाल, हटवलेल्या नोंदी व सभासद पासबुक.', 'Yes. Choose “Dairy society” at login – collection from members, sales to the sangh and customers, staff salary, sangh rates, FDA report, deleted records and member passbook.')],
    [T(en, 'मराठी व इंग्रजी दोन्ही आहे का?', 'Is it in Marathi and English?'), T(en, 'होय, एका टॅपने भाषा बदलता येते. अहवाल व स्लिप दोन्ही भाषांत.', 'Yes, switch language in one tap; reports and slips work in both.')],
  ];
  return (
    <section className="faq lp-sec" id="faq">
      <div className="faq-in">
        <div><Eyebrow>{T(en, 'प्रश्न', 'Questions')}</Eyebrow><h2 className="lp-h2"><MaskLines inView lines={en ? ['Questions we', 'often hear.'] : ['नेहमी विचारले', 'जाणारे प्रश्न.']} /></h2></div>
        <div className="faq-list">
          {qa.map(([q, a], i) => (
            <div key={i} className={'faq-i' + (open === i ? ' on' : '')}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}><span>{q}</span>{open === i ? <Minus size={18} /> : <Plus size={18} />}</button>
              <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.4, ease: EASE }} style={{ overflow: 'hidden' }}><p>{a}</p></motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------- Footer ----------
export function Footer({ en, onOpenApp, scrollToId }) {
  const cols = [
    [T(en, 'उत्पादन', 'Product'), [['modes', T(en, 'संघ व संस्था', 'Sangh & society')], ['journey', T(en, 'कसे चालते', 'How it works')], ['live', T(en, 'थेट डॅशबोर्ड', 'Live dashboard')], ['features', T(en, 'सुविधा', 'Features')], ['mobile', T(en, 'मोबाईल अ‍ॅप', 'Mobile app')], ['faq', T(en, 'प्रश्न', 'FAQ')]]],
    [T(en, 'मॉड्युल', 'Modules'), [[0, T(en, 'दूध स्वीकृती', 'Milk receipt')], [0, T(en, 'दर पत्रक', 'Rate charts')], [0, T(en, 'मार्ग तफावत', 'Route gain/loss')], [0, T(en, 'संस्था बिले', 'Society bills')], [0, T(en, 'पशुखाद्य व कर्ज', 'Feed & loans')], [0, T(en, 'दूध विक्री व ग्राहक', 'Milk sales & customers')], [0, T(en, 'कर्मचारी पगार', 'Staff salary')]]],
  ];
  return (
    <footer className="ft">
      <div className="ft-in">
        <div className="ft-brand">
          <div className="lp-brand"><Logo size={36} /><b>DudhSetu</b><span>दूधसेतू</span></div>
          <p>{T(en, 'गाव ते संघ, एक सेतू – दूध संघांसाठी संपूर्ण डिजिटल प्रणाली.', 'Village to sangh, one bridge – a complete digital system for milk unions.')}</p>
          <button className="lp-btn primary small" onClick={onOpenApp}>{T(en, 'डेमो उघडा', 'Open the demo')} <ArrowRight size={15} /></button>
        </div>
        {cols.map(([h, items]) => (
          <div key={h} className="ft-col"><h5>{h}</h5>{items.map(([id, l]) => id ? <button key={l} onClick={() => scrollToId(id)}>{l}</button> : <span key={l}>{l}</span>)}</div>
        ))}
        <div className="ft-col"><h5>{T(en, 'डेमो प्रवेश', 'Demo access')}</h5>
          <span>{T(en, 'प्रशासन', 'Admin')} · <b>1234</b></span><span>{T(en, 'पर्यवेक्षक', 'Supervisor')} · <b>2222</b></span><span>{T(en, 'लेखापाल', 'Accountant')} · <b>3333</b></span><span>{T(en, 'संस्था 101', 'Society 101')} · <b>1000</b></span>
        </div>
      </div>
      <div className="ft-bot">
        <span><ShieldCheck size={14} />{T(en, 'डेमोमधील सर्व संस्था व आकडे काल्पनिक आहेत.', 'All societies and figures in the demo are invented.')}</span>
        <span><MapPin size={14} />{T(en, 'महाराष्ट्रातील दूध संघांसाठी', 'Made for milk unions in Maharashtra')} · © {new Date().getFullYear()} DudhSetu</span>
      </div>
    </footer>
  );
}
