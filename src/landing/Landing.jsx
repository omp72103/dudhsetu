import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent, useInView, animate } from 'framer-motion';
import {
  Milk, TrendingUp, ReceiptText, Truck, Wheat, FileBarChart, Smartphone, WifiOff, Languages, ShieldCheck, ArrowRight,
  Building2, Calculator, Home, Sun, Moon, Download, Undo2, Share2, CheckCircle2, Sparkles, Droplets, ChevronDown, MapPin,
} from 'lucide-react';
import { createHeroScene } from './heroScene.js';
import { createJourneyScene } from './journeyScene.js';
import { Logo } from '../logo.jsx';
import './landing.css';

const EASE = [0.22, 1, 0.36, 1];
const T = (en, a, b) => (en ? b : a);

function Reveal({ children, delay = 0, y = 36, className = '', as = 'div' }) {
  const M = motion[as] || motion.div;
  return <M className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7, delay, ease: EASE }}>{children}</M>;
}

function CountUp({ to, suffix = '' }) {
  const ref = useRef(null); const inView = useInView(ref, { once: true }); const [v, setV] = useState(0);
  useEffect(() => { if (!inView) return; const c = animate(0, to, { duration: 1.6, ease: 'easeOut', onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [inView, to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

function Heading({ eyebrow, title, hi, sub, center, dark }) {
  return (
    <Reveal className={'lp-head' + (center ? ' center' : '') + (dark ? ' dark' : '')}>
      {eyebrow && <span className="lp-eyebrow"><i />{eyebrow}{center && <i />}</span>}
      <h2>{title}{' '}{hi && <span className="lp-hi"><span>{hi}</span><motion.b initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.35 }} /></span>}</h2>
      {sub && <p>{sub}</p>}
    </Reveal>
  );
}

// 3D tilt card that follows the pointer
function Tilt({ children, className = '' }) {
  const ref = useRef(null);
  const [s, setS] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const move = (e) => {
    const r = ref.current.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
    setS({ rx: (0.5 - y) * 12, ry: (x - 0.5) * 14, gx: x * 100, gy: y * 100 });
  };
  return (
    <div ref={ref} className={'lp-tilt ' + className} onPointerMove={move} onPointerLeave={() => setS({ rx: 0, ry: 0, gx: 50, gy: 50 })}
      style={{ transform: `perspective(900px) rotateX(${s.rx}deg) rotateY(${s.ry}deg)`, '--gx': s.gx + '%', '--gy': s.gy + '%' }}>
      {children}
    </div>
  );
}

function Nav({ en, setLang, theme, toggleTheme, onOpenApp }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 30); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  const links = [['features', T(en, 'सुविधा', 'Features')], ['journey', T(en, 'कसे चालते', 'How it works')], ['mobile', T(en, 'मोबाईल', 'Mobile')], ['roles', T(en, 'कोणासाठी', 'Who uses it')]];
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <motion.header className={'lp-nav' + (solid ? ' solid' : '')} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE }}>
      <a className="lp-brand" href="#home" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Logo size={36} /><b>DudhSetu</b><span>दूधसेतू</span></a>
      <nav className="lp-links">{links.map(([id, l]) => <button key={id} onClick={() => jump(id)}>{l}</button>)}</nav>
      <div className="lp-nav-r">
        <button className="lp-ic" onClick={toggleTheme} aria-label="theme">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button className="lp-ic lp-lang" onClick={() => setLang(en ? 'mr' : 'en')}>{en ? 'मरा' : 'EN'}</button>
        <button className="lp-btn primary small" onClick={onOpenApp}>{T(en, 'अ‍ॅप उघडा', 'Open app')} <ArrowRight size={16} /></button>
      </div>
    </motion.header>
  );
}

function Hero({ en, onOpenApp }) {
  const ref = useRef(null); const canvas = useRef(null); const scene = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  useEffect(() => { scene.current = createHeroScene(canvas.current); return () => scene.current.dispose(); }, []);
  useMotionValueEvent(scrollYProgress, 'change', (v) => scene.current && scene.current.setScroll(v));
  const words = T(en, 'गाव ते संघ, प्रत्येक लिटरचा'.split(' '), 'Every litre, from village to'.split(' '));
  const last = T(en, 'अचूक हिशोब.', 'sangh — accounted.');
  return (
    <section ref={ref} className="lp-hero" id="home">
      <div className="lp-hero-bg"><motion.i animate={{ x: [0, 40, 0], y: [0, -30, 0] }} transition={{ duration: 14, repeat: Infinity }} /><motion.i animate={{ x: [0, -50, 0], y: [0, 40, 0] }} transition={{ duration: 18, repeat: Infinity }} /><motion.i animate={{ x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 22, repeat: Infinity }} /><div className="lp-grid" /></div>
      <div className="lp-hero-in">
        <motion.div className="lp-hero-text" style={{ y: textY, opacity: fade }}>
          <motion.span className="lp-pill" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}><span className="lp-ping" />{T(en, 'दूध संघांसाठी – मराठीत', 'Built for milk unions – in Marathi')}</motion.span>
          <h1>
            {words.map((w, i) => <motion.span key={i} className="w" initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.15 + i * 0.08, duration: 0.6, ease: EASE }}>{w}</motion.span>)}
            <motion.span className="w hl" initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.6, duration: 0.6, ease: EASE }}>
              {last}
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><motion.path d="M3 10C60 3 140 1 297 8" stroke="#FBBF24" strokeWidth="5" strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.1, duration: 0.9 }} /></svg>
            </motion.span>
          </h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }}>
            {T(en, 'संस्थांकडून दूध स्वीकृती, फॅट–एस.एन.एफ दर, मार्ग तफावत, 10 दिवसांची बिले, पशुखाद्य व कर्ज कपात – एकाच सोप्या अ‍ॅपमध्ये. फोनवर, इंटरनेटशिवायही.',
              'Milk receipt from societies, FAT–SNF rates, route gain/loss, 10-day bills, cattle-feed and loan recovery – in one simple app. On any phone, even offline.')}
          </motion.p>
          <motion.div className="lp-cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
            <button className="lp-btn primary" onClick={onOpenApp}>{T(en, 'लाईव्ह डेमो पहा', 'Try the live demo')} <ArrowRight size={18} /></button>
            <button className="lp-btn ghost" onClick={() => document.getElementById('journey')?.scrollIntoView({ behavior: 'smooth' })}>{T(en, 'कसे चालते ते पहा', 'See how it works')} <ChevronDown size={18} /></button>
          </motion.div>
          <motion.ul className="lp-ticks" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.08, delayChildren: 1.15 } } }}>
            {[[Languages, T(en, 'मराठी + English', 'Marathi + English')], [WifiOff, T(en, 'इंटरनेटशिवाय चालते', 'Works offline')], [Smartphone, 'Android + iPhone']].map(([I, l]) => (
              <motion.li key={l} variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0 } }}><I size={17} />{l}</motion.li>
            ))}
          </motion.ul>
        </motion.div>
        <div className="lp-hero-3d">
          <canvas ref={canvas} aria-label={T(en, '3D दुग्ध फार्म', '3D dairy farm')} />
          <motion.div className="lp-float f1" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2 }}><Droplets size={18} /><div><small>{T(en, 'फॅट 4.1 · एस.एन.एफ 8.6', 'FAT 4.1 · SNF 8.6')}</small><b>₹40.10 / L</b></div></motion.div>
          <motion.div className="lp-float f2" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.4 }}><ReceiptText size={18} /><div><small>{T(en, 'बिले तयार', 'Bills ready')}</small><b>{T(en, '12 संस्था', '12 societies')}</b></div></motion.div>
          <motion.div className="lp-float f3" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6 }}><CheckCircle2 size={18} /><div><small>{T(en, 'इंटरनेट नाही?', 'No internet?')}</small><b>{T(en, 'नोंदी जतन ✓', 'Entries saved ✓')}</b></div></motion.div>
        </div>
      </div>
      <motion.div className="lp-scroll-hint" animate={{ y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity }}><ChevronDown /></motion.div>
    </section>
  );
}

function Marquee({ en }) {
  const items = T(en, ['दूध स्वीकृती', 'फॅट–एस.एन.एफ दर पत्रक', 'मार्ग तफावत', '10 दिवसांची बिले', 'पशुखाद्य कपात', 'कर्ज वसुली', 'अनुदान अहवाल', 'संस्था पासबुक', 'WhatsApp स्लिप', 'बँक फाइल'],
    ['Milk receipt', 'FAT–SNF rate charts', 'Route gain/loss', '10-day bills', 'Feed recovery', 'Loan recovery', 'Subsidy report', 'Society passbook', 'WhatsApp slips', 'Bank payment file']);
  const row = <div className="lp-mq-row">{items.map((x) => <span key={x}><Sparkles size={14} />{x}</span>)}</div>;
  return <div className="lp-marquee" aria-hidden="true"><div className="lp-mq-track">{row}{row}</div></div>;
}

function Journey({ en }) {
  const ref = useRef(null); const canvas = useRef(null); const scene = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [step, setStep] = useState(0);
  useEffect(() => { scene.current = createJourneyScene(canvas.current, { lang: en ? 'en' : 'mr' }); return () => scene.current.dispose(); }, [en]);
  useMotionValueEvent(scrollYProgress, 'change', (v) => { scene.current && scene.current.setProgress(v); setStep(v < 0.3 ? 0 : v < 0.62 ? 1 : 2); });
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const steps = [
    { I: Building2, c: '#0d9488', t: T(en, 'गाव संस्थेत दूध स्वीकृती', 'Milk received at the village society'), d: T(en, 'संस्था कोड टाका, लिटर–फॅट–एस.एन.एफ भरा – दर व रक्कम लगेच. WhatsApp वर स्लिप.', 'Type the society code, enter litres–FAT–SNF – rate and amount appear instantly. Slip goes out on WhatsApp.') },
    { I: Truck, c: '#0ea5e9', t: T(en, 'मार्ग, टँकर व शीतकरण', 'Route, tanker and chilling'), d: T(en, 'प्रत्येक मार्गाचे संस्था दूध व प्लांटवर आलेले दूध – लिटर, फॅट kg, एस.एन.एफ kg तफावत.', 'Society milk on each route vs what reached the plant – gain/loss in litres, FAT kg and SNF kg.') },
    { I: ReceiptText, c: '#f59e0b', t: T(en, 'संघ प्लांट, बिले व पेमेंट', 'Sangh plant, bills and payment'), d: T(en, '10 दिवसांची बिले, बोनस, पशुखाद्य व कर्ज कपात आपोआप, बँक फाइल व अनुदान अहवाल.', '10-day bills with bonus, automatic feed and loan recovery, bank payment file and subsidy report.') },
  ];
  return (
    <section ref={ref} className="lp-journey" id="journey">
      <div className="lp-sticky">
        <canvas ref={canvas} aria-label={T(en, 'गाव ते संघ प्रवास', 'Village to sangh journey')} />
        <div className="lp-journey-ui">
          <Heading eyebrow={T(en, 'कसे चालते', 'How it works')} title={T(en, 'एका लिटरचा', 'Follow one litre')} hi={T(en, 'प्रवास', 'end to end')} />
          <div className="lp-steps">
            {steps.map((s, i) => (
              <motion.div key={i} className={'lp-step' + (step === i ? ' on' : '')} animate={{ opacity: step === i ? 1 : 0.45, x: step === i ? 0 : -8, scale: step === i ? 1 : 0.97 }} transition={{ duration: 0.4 }}>
                <span className="lp-step-ic" style={{ background: s.c }}><s.I size={20} /></span>
                <div><b>{s.t}</b><p>{s.d}</p></div>
              </motion.div>
            ))}
          </div>
          <div className="lp-progress"><motion.i style={{ scaleX: bar }} /></div>
        </div>
      </div>
    </section>
  );
}

function Features({ en }) {
  const f = [
    { I: Milk, t: T(en, 'दूध स्वीकृती', 'Milk receipt'), d: T(en, 'मोठे बटण, नंबर कीपॅड, सकाळ/संध्याकाळ आपोआप, गुणवत्ता रंग, वजनकाटा व मिल्को टेस्टर जोडणी.', 'Big buttons, number keypad, shift picked automatically, quality colours, scale and analyzer hook-up.'), big: true },
    { I: TrendingUp, t: T(en, 'दर पत्रक', 'Rate charts'), d: T(en, 'गाय व म्हैस, ±प्रति 0.1 पॉइंट, किमान दर, लागू दिनांक.', 'Cow and buffalo, ± per 0.1 point, minimum rate, effective date.') },
    { I: ReceiptText, t: T(en, 'संस्था बिले', 'Society bills'), d: T(en, '10/15/मासिक, बोनस, सुरक्षित पुन्हा तयार, बँक फाइल.', '10/15-day or monthly, bonus, safe regenerate, bank file.') },
    { I: Truck, t: T(en, 'मार्ग तफावत', 'Route gain/loss'), d: T(en, 'प्रत्येक टँकरचा हिशोब, वाटेतील घट लगेच दिसते.', 'Every tanker reconciled; loss on the way shows at once.') },
    { I: Wheat, t: T(en, 'पशुखाद्य व कर्ज', 'Cattle feed & loans'), d: T(en, 'उधार विक्री, साठा, हप्ते – बिलातून आपोआप वसुली.', 'Credit sales, stock, instalments – recovered from bills automatically.') },
    { I: FileBarChart, t: T(en, 'अहवाल व अनुदान', 'Reports & subsidy'), d: T(en, 'दैनिक पत्रक, खतावणी, गुणवत्ता, येणे बाकी, गाय दूध अनुदान, बदल नोंद.', 'Shift sheet, ledger, quality, outstanding, cow-milk subsidy, audit log.'), big: true },
  ];
  return (
    <section className="lp-sec" id="features">
      <Heading center eyebrow={T(en, 'सुविधा', 'Features')} title={T(en, 'संघाचे संपूर्ण काम,', 'Everything the sangh runs on,')} hi={T(en, 'एका ठिकाणी', 'in one place')} sub={T(en, 'दैनंदिन दूध ते बँक पेमेंट – प्रत्येक पायरी जोडलेली.', 'From the daily milk to the bank payment – every step connected.')} />
      <div className="lp-bento">
        {f.map((x, i) => (
          <Reveal key={i} delay={i * 0.06} className={x.big ? 'span2' : ''}>
            <Tilt className="lp-card"><span className="lp-card-ic"><x.I size={24} /></span><h3>{x.t}</h3><p>{x.d}</p><span className="lp-card-glow" /></Tilt>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Preview({ en }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const rx = useTransform(scrollYProgress, [0, 1], [32, 0]);
  const sc = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const bars = [62, 74, 68, 80, 77, 88, 41];
  return (
    <section className="lp-sec lp-preview" ref={ref}>
      <Heading center eyebrow={T(en, 'डॅशबोर्ड', 'Dashboard')} title={T(en, 'आजचे दूध,', "Today's milk,")} hi={T(en, 'एका नजरेत', 'at a glance')} sub={T(en, 'किती दूध आले, कोणत्या संस्था बाकी, कुठे घट, किती देणे – उघडताच दिसते.', 'How much came in, which societies are pending, where milk was lost and what is due – the moment you open it.')} />
      <div className="lp-persp">
        <motion.div className="lp-screen" style={{ rotateX: rx, scale: sc }}>
          <div className="lp-scr-top"><i /><i /><i /><span>DudhSetu · {T(en, 'डॅशबोर्ड', 'Dashboard')}</span></div>
          <div className="lp-scr-body">
            <div className="lp-scr-hello"><b>{T(en, 'शुभ सकाळ 👋', 'Good morning 👋')}</b><span>{T(en, '🥛 3,539 L आज · ✅ 9/12 संस्था', '🥛 3,539 L today · ✅ 9/12 societies')}</span></div>
            <div className="lp-scr-stats">
              {[[T(en, 'आजचे दूध', "Today's milk"), '3,539 L'], [T(en, 'गाय', 'Cow'), '2,807 L'], [T(en, 'म्हैस', 'Buffalo'), '732 L'], [T(en, 'बाकी संस्था', 'Pending'), '3']].map(([l, v]) => <div key={l}><small>{l}</small><b>{v}</b></div>)}
            </div>
            <div className="lp-scr-row">
              <div className="lp-scr-chart">{bars.map((h, i) => <motion.i key={i} initial={{ height: 0 }} whileInView={{ height: h + '%' }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.07, duration: 0.7, ease: EASE }} />)}</div>
              <div className="lp-scr-list">{[['111', T(en, 'नवजीवन', 'Navjeevan'), '3,436'], ['110', T(en, 'विठ्ठल रुक्मिणी', 'Vitthal Rukmini'), '3,254'], ['108', T(en, 'ज्योतिर्लिंग', 'Jyotirling'), '2,920']].map(([c, n, l]) => <div key={c}><b>{c}</b><span>{n}</span><em>{l} L</em></div>)}</div>
            </div>
          </div>
        </motion.div>
        <span className="lp-demo-note">{T(en, 'डेमो माहिती – काल्पनिक संस्था', 'Demo data – invented societies')}</span>
      </div>
    </section>
  );
}

function Mobile({ en, onOpenApp }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const ry = useTransform(scrollYProgress, [0, 0.5, 1], [-28, -8, 14]);
  const y = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const pts = [
    [Download, T(en, 'फोनवर इन्स्टॉल', 'Installs on the phone'), T(en, 'Android वर एका टॅपने; iPhone वर Safari → Share → Add to Home Screen.', 'One tap on Android; on iPhone, Safari → Share → Add to Home Screen.')],
    [WifiOff, T(en, 'इंटरनेटशिवाय', 'Works offline'), T(en, 'गावात नेट नसले तरी अ‍ॅप उघडते, नोंदी फोनवर जतन होतात.', 'Opens with no signal in the village; entries stay saved on the phone.')],
    [Undo2, T(en, 'बॅक बटण बरोबर', 'Back button that behaves'), T(en, 'बॅक दाबल्यावर आधीचे पान – अ‍ॅप बंद होत नाही.', 'Back goes to the previous screen – the app does not close.')],
    [Share2, T(en, 'WhatsApp वर शेअर', 'Share on WhatsApp'), T(en, 'स्लिप, बिल, Excel अहवाल – थेट शेअर.', 'Slips, bills and Excel reports – shared directly.')],
  ];
  return (
    <section className="lp-sec lp-mobile" id="mobile" ref={ref}>
      <div className="lp-mobile-in">
        <div>
          <Heading eyebrow={T(en, 'मोबाईल', 'Mobile')} title={T(en, 'खिशातला', 'The sangh office')} hi={T(en, 'संघ ऑफिस', 'in your pocket')} sub={T(en, 'Android अ‍ॅप (APK) आणि iPhone – मोठी अक्षरे, मोठी बटणे.', 'Android app (APK) and iPhone – large text, large buttons.')} />
          <div className="lp-mob-pts">{pts.map(([I, t, d], i) => <Reveal key={t} delay={i * 0.08} className="lp-mob-pt"><span><I size={20} /></span><div><b>{t}</b><p>{d}</p></div></Reveal>)}</div>
          <Reveal delay={0.3}><button className="lp-btn primary" onClick={onOpenApp}>{T(en, 'डेमो उघडा', 'Open the demo')} <ArrowRight size={18} /></button></Reveal>
        </div>
        <div className="lp-phone-wrap">
          <motion.div className="lp-phone" style={{ rotateY: ry, y }}>
            <div className="lp-notch" />
            <div className="lp-ph-screen">
              <div className="lp-ph-top"><b>{T(en, 'दूध स्वीकृती', 'Milk receipt')}</b><span>🌅 {T(en, 'सकाळ', 'Morning')}</span></div>
              <div className="lp-ph-seg"><i className="on">🐄 {T(en, 'गाय', 'Cow')}</i><i>🐃 {T(en, 'म्हैस', 'Buffalo')}</i></div>
              <div className="lp-ph-soc"><b>110</b> {T(en, 'विठ्ठल रुक्मिणी दूध संस्था', 'Vitthal Rukmini society')}</div>
              <div className="lp-ph-grid"><div><small>L</small><b>215.5</b></div><div><small>FAT</small><b>4.1</b></div><div><small>SNF</small><b>8.6</b></div></div>
              <div className="lp-ph-calc"><div><small>{T(en, 'दर', 'Rate')}</small><b>₹40.10</b></div><div><small>{T(en, 'रक्कम', 'Amount')}</small><b>₹8,641.55</b></div></div>
              <div className="lp-ph-btn">✓ {T(en, 'जतन करा', 'Save')}</div>
              <div className="lp-ph-tabs"><i className="on" /><i /><i /><i /><i /></div>
            </div>
          </motion.div>
          <div className="lp-phone-shadow" />
        </div>
      </div>
    </section>
  );
}

function Numbers({ en }) {
  const n = [[12, '', T(en, 'मॉड्युल', 'modules')], [4, '', T(en, 'भूमिका व लॉगिन', 'roles & logins')], [2, '', T(en, 'भाषा', 'languages')], [6, '', T(en, 'अहवाल प्रकार', 'report types')]];
  return (
    <section className="lp-numbers">
      {n.map(([v, s, l], i) => <Reveal key={l} delay={i * 0.08} className="lp-num"><b><CountUp to={v} suffix={s} /></b><span>{l}</span></Reveal>)}
    </section>
  );
}

function Roles({ en }) {
  const r = [
    [Building2, T(en, 'संघ प्रशासन', 'Sangh admin'), T(en, 'सर्व काही – दर, बिले, सेटिंग्ज, अहवाल.', 'Everything – rates, bills, settings, reports.')],
    [Truck, T(en, 'मार्ग पर्यवेक्षक', 'Route supervisor'), T(en, 'दूध स्वीकृती, मार्ग तफावत, सूचना.', 'Milk receipt, route gain/loss, notices.')],
    [Calculator, T(en, 'लेखापाल', 'Accountant'), T(en, 'बिले, कपात, पशुखाद्य, कर्ज, बँक फाइल.', 'Bills, deductions, feed, loans, bank file.')],
    [Home, T(en, 'संस्था सचिव', 'Society secretary'), T(en, 'स्वतःचे पासबुक – दूध, बिल, पशुखाद्य, सूचना.', 'Own passbook – milk, bills, feed, notices.')],
  ];
  return (
    <section className="lp-sec" id="roles">
      <Heading center eyebrow={T(en, 'कोणासाठी', 'Who uses it')} title={T(en, 'प्रत्येकाला', 'Each person sees')} hi={T(en, 'आपले काम', 'just their work')} />
      <div className="lp-roles">
        {r.map(([I, t, d], i) => <Reveal key={t} delay={i * 0.08}><Tilt className="lp-role"><span className="lp-card-ic"><I size={24} /></span><h3>{t}</h3><p>{d}</p></Tilt></Reveal>)}
      </div>
    </section>
  );
}

function Closing({ en, onOpenApp }) {
  return (
    <section className="lp-close">
      <Reveal className="lp-close-in">
        <ShieldCheck size={40} />
        <h2>{T(en, 'आजच डेमो वापरून पहा', 'Try the live demo today')}</h2>
        <p>{T(en, 'डेमो पिन: प्रशासन 1234 · पर्यवेक्षक 2222 · लेखापाल 3333 · संस्था 101 / पिन 1000', 'Demo PINs: admin 1234 · supervisor 2222 · accountant 3333 · society 101 / PIN 1000')}</p>
        <button className="lp-btn light" onClick={onOpenApp}>{T(en, 'अ‍ॅप उघडा', 'Open the app')} <ArrowRight size={18} /></button>
      </Reveal>
    </section>
  );
}

export default function Landing({ lang, setLang, theme, toggleTheme, onOpenApp }) {
  const en = lang === 'en';
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  useEffect(() => { document.title = 'DudhSetu – दूधसेतू | Dudh Sangh Software'; }, []);
  return (
    <div className="lp">
      <motion.div className="lp-topbar" style={{ scaleX: bar }} />
      <Nav en={en} setLang={setLang} theme={theme} toggleTheme={toggleTheme} onOpenApp={onOpenApp} />
      <Hero en={en} onOpenApp={onOpenApp} />
      <Marquee en={en} />
      <Journey en={en} />
      <Features en={en} />
      <Preview en={en} />
      <Numbers en={en} />
      <Mobile en={en} onOpenApp={onOpenApp} />
      <Roles en={en} />
      <Closing en={en} onOpenApp={onOpenApp} />
      <footer className="lp-foot">
        <div className="lp-brand"><Logo size={30} /><b>DudhSetu</b><span>दूधसेतू</span></div>
        <p>{T(en, 'गाव ते संघ, एक सेतू · डेमोमधील सर्व संस्था व आकडे काल्पनिक आहेत.', 'Village to Sangh, one bridge · All societies and figures in the demo are invented.')}</p>
        <p className="lp-foot-s"><MapPin size={14} /> {T(en, 'महाराष्ट्रातील दूध संघांसाठी', 'Made for milk unions in Maharashtra')} · © {new Date().getFullYear()} DudhSetu</p>
      </footer>
    </div>
  );
}
