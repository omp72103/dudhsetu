import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent, useInView, useVelocity, animate, useMotionValue } from 'framer-motion';
import Lenis from 'lenis';
import {
  Milk, TrendingUp, ReceiptText, Truck, Wheat, FileBarChart, Smartphone, WifiOff, Languages, ShieldCheck, ArrowRight, ArrowUpRight,
  Building2, Calculator, Home, Sun, Moon, Download, Undo2, Share2, CheckCircle2, Droplets, ChevronDown, MapPin, Snowflake, Factory,
} from 'lucide-react';
import { createHeroScene } from './heroScene.js';
import { createJourneyScene } from './journeyScene.js';
import { Logo } from '../logo.jsx';
import './landing.css';

const EASE = [0.22, 1, 0.36, 1];
const T = (en, a, b) => (en ? b : a);
const isTouch = () => matchMedia('(hover: none)').matches;

// ---------- motion helpers ----------
function Reveal({ children, delay = 0, y = 40, className = '' }) {
  return <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-90px' }} transition={{ duration: 0.9, delay, ease: EASE }}>{children}</motion.div>;
}
// Line-by-line masked reveal (text slides up out of a clipped line)
function MaskLines({ lines, className = '', delay = 0, inView = false }) {
  const props = (i) => (inView
    ? { initial: { y: '110%' }, whileInView: { y: '0%' }, viewport: { once: true, margin: '-60px' }, transition: { duration: 1, delay: delay + i * 0.09, ease: EASE } }
    : { initial: { y: '110%' }, animate: { y: '0%' }, transition: { duration: 1.1, delay: delay + i * 0.11, ease: EASE } });
  return <span className={'lp-mask ' + className}>{lines.map((l, i) => <span className="lp-mask-line" key={i}><motion.span {...props(i)}>{l}</motion.span></span>)}</span>;
}
function CountUp({ to, suffix = '' }) {
  const ref = useRef(null); const inView = useInView(ref, { once: true }); const [v, setV] = useState(0);
  useEffect(() => { if (!inView) return; const c = animate(0, to, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [inView, to]);
  return <span ref={ref}>{v}{suffix}</span>;
}
function Eyebrow({ children, light }) { return <span className={'lp-eyebrow' + (light ? ' light' : '')}><i />{children}</span>; }
// Button that leans toward the pointer
function Magnetic({ children, className = '', onClick }) {
  const ref = useRef(null); const x = useSpring(0, { stiffness: 220, damping: 18 }); const y = useSpring(0, { stiffness: 220, damping: 18 });
  const move = (e) => { if (isTouch()) return; const r = ref.current.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * 0.25); y.set((e.clientY - r.top - r.height / 2) * 0.35); };
  return <motion.button ref={ref} className={className} style={{ x, y }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} onClick={onClick}>{children}</motion.button>;
}

function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    let id; const raf = (time) => { lenis.raf(time); id = requestAnimationFrame(raf); }; id = requestAnimationFrame(raf);
    window.__lenis = lenis;
    return () => { cancelAnimationFrame(id); lenis.destroy(); delete window.__lenis; };
  }, []);
}
const scrollToId = (id) => { const el = document.getElementById(id); if (!el) return; if (window.__lenis) window.__lenis.scrollTo(el, { offset: 0, duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' }); };

function CursorGlow() {
  const x = useSpring(-400, { stiffness: 120, damping: 20 }); const y = useSpring(-400, { stiffness: 120, damping: 20 });
  useEffect(() => { if (isTouch()) return undefined; const f = (e) => { x.set(e.clientX); y.set(e.clientY); }; window.addEventListener('pointermove', f, { passive: true }); return () => window.removeEventListener('pointermove', f); }, [x, y]);
  return <motion.div className="lp-cursor" style={{ x, y }} aria-hidden="true" />;
}

// ---------- sections ----------
function Nav({ en, setLang, theme, toggleTheme, onOpenApp }) {
  const [solid, setSolid] = useState(false); const [hide, setHide] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => { const prev = scrollY.getPrevious() || 0; setSolid(v > 40); setHide(v > 600 && v > prev + 2); if (v < prev - 2) setHide(false); });
  const links = [['story', T(en, 'कथा', 'Story')], ['journey', T(en, 'कसे चालते', 'How it works')], ['features', T(en, 'सुविधा', 'Features')], ['mobile', T(en, 'मोबाईल', 'Mobile')]];
  return (
    <motion.header className={'lp-nav' + (solid ? ' solid' : '')} initial={{ y: -80, opacity: 0 }} animate={{ y: hide ? -110 : 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE }}>
      <a className="lp-brand" href="#home" onClick={(e) => { e.preventDefault(); window.__lenis ? window.__lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Logo size={34} /><b>DudhSetu</b></a>
      <nav className="lp-links">{links.map(([id, l]) => <button key={id} onClick={() => scrollToId(id)}>{l}</button>)}</nav>
      <div className="lp-nav-r">
        <button className="lp-ic" onClick={toggleTheme} aria-label="theme">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <button className="lp-ic lp-lang" onClick={() => setLang(en ? 'mr' : 'en')}>{en ? 'मरा' : 'EN'}</button>
        <button className="lp-btn primary small" onClick={onOpenApp}>{T(en, 'अ‍ॅप उघडा', 'Open app')} <ArrowUpRight size={16} /></button>
      </div>
    </motion.header>
  );
}

function Hero({ en, onOpenApp }) {
  const ref = useRef(null); const canvas = useRef(null); const scene = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const sceneY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const radius = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  useEffect(() => { scene.current = createHeroScene(canvas.current); return () => scene.current.dispose(); }, []);
  useMotionValueEvent(scrollYProgress, 'change', (v) => scene.current && scene.current.setScroll(v));
  const lines = en ? ['Every litre,', 'from village to sangh,'] : ['गाव ते संघ,', 'प्रत्येक लिटरचा'];
  const hl = en ? 'accounted for.' : 'अचूक हिशोब.';
  return (
    <section ref={ref} className="lp-hero-wrap" id="home">
      <motion.div className="lp-hero" style={{ scale, borderBottomLeftRadius: radius, borderBottomRightRadius: radius }}>
        <div className="lp-hero-bg"><i /><i /><i /><div className="lp-noise" /></div>
        <div className="lp-hero-in">
          <motion.div className="lp-hero-text" style={{ y: textY, opacity: fade }}>
            <motion.span className="lp-pill" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.8, ease: EASE }}><span className="lp-ping" />{T(en, 'दूध संघांसाठी डिजिटल प्रणाली', 'Digital system for milk unions')}</motion.span>
            <h1><MaskLines lines={lines} delay={0.2} /><span className="lp-mask"><span className="lp-mask-line"><motion.span className="hl" initial={{ y: '110%' }} animate={{ y: '0%' }} transition={{ duration: 1.1, delay: 0.42, ease: EASE }}>{hl}</motion.span></span></span></h1>
            <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.9, ease: EASE }}>
              {T(en, 'संस्थांकडून दूध स्वीकृती, फॅट–एस.एन.एफ दर, मार्ग तफावत, 10 दिवसांची बिले, पशुखाद्य व कर्ज कपात – एकाच प्रणालीत. मराठीत, कोणत्याही फोनवर, इंटरनेटशिवायही.',
                'Milk receipt from societies, FAT–SNF rates, route gain/loss, 10-day bills, cattle-feed and loan recovery – in one system. In Marathi, on any phone, even offline.')}
            </motion.p>
            <motion.div className="lp-cta" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95, duration: 0.9, ease: EASE }}>
              <Magnetic className="lp-btn primary" onClick={onOpenApp}>{T(en, 'लाईव्ह डेमो पहा', 'Try the live demo')} <ArrowRight size={18} /></Magnetic>
              <Magnetic className="lp-btn ghost" onClick={() => scrollToId('journey')}>{T(en, 'कसे चालते ते पहा', 'See how it works')}</Magnetic>
            </motion.div>
            <motion.ul className="lp-ticks" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.1, delayChildren: 1.15 } } }}>
              {[[Languages, T(en, 'मराठी व English', 'Marathi & English')], [WifiOff, T(en, 'इंटरनेटशिवाय चालते', 'Works offline')], [Smartphone, 'Android & iPhone']].map(([I, l]) => (
                <motion.li key={l} variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}><I size={16} />{l}</motion.li>
              ))}
            </motion.ul>
          </motion.div>
          <motion.div className="lp-hero-3d" style={{ y: sceneY }} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: 0.2, ease: EASE }}>
            <canvas ref={canvas} aria-label={T(en, 'दुधाची बाटली, कॅन व ग्लास', 'Milk bottle, can and glass')} />
            <motion.div className="lp-float f1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.8, ease: EASE }}><span><Droplets size={16} /></span><div><small>{T(en, 'फॅट 4.1 · एस.एन.एफ 8.6', 'FAT 4.1 · SNF 8.6')}</small><b>₹40.10 / L</b></div></motion.div>
            <motion.div className="lp-float f2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 0.8, ease: EASE }}><span><ReceiptText size={16} /></span><div><small>{T(en, 'बिले तयार', 'Bills ready')}</small><b>{T(en, '12 संस्था', '12 societies')}</b></div></motion.div>
            <motion.div className="lp-float f3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7, duration: 0.8, ease: EASE }}><span><CheckCircle2 size={16} /></span><div><small>{T(en, 'इंटरनेट नाही?', 'No signal?')}</small><b>{T(en, 'नोंदी जतन', 'Entries saved')}</b></div></motion.div>
          </motion.div>
        </div>
        <motion.button className="lp-scroll-hint" onClick={() => scrollToId('story')} animate={{ y: [0, 6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }} aria-label="scroll"><span>{T(en, 'खाली स्क्रोल करा', 'Scroll')}</span><ChevronDown size={16} /></motion.button>
      </motion.div>
    </section>
  );
}

function Marquee({ en }) {
  const { scrollY } = useScroll(); const vel = useVelocity(scrollY);
  const skew = useSpring(useTransform(vel, [-2500, 0, 2500], [-8, 0, 8]), { stiffness: 200, damping: 40 });
  const x = useMotionValue(0); const dir = useRef(1);
  useEffect(() => { let id, last = performance.now(); const f = (now) => { const dt = (now - last) / 1000; last = now; const v = vel.get(); if (v) dir.current = v > 0 ? 1 : -1; const speed = 40 + Math.min(Math.abs(v) / 12, 260); let nx = x.get() - dir.current * speed * dt; const w = document.querySelector('.lp-mq-row')?.offsetWidth || 1000; if (nx < -w) nx += w; if (nx > 0) nx -= w; x.set(nx); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [vel, x]);
  const items = T(en, ['दूध स्वीकृती', 'फॅट–एस.एन.एफ दर', 'मार्ग तफावत', '10 दिवसांची बिले', 'पशुखाद्य कपात', 'कर्ज वसुली', 'अनुदान अहवाल', 'संस्था पासबुक', 'बँक फाइल'],
    ['Milk receipt', 'FAT–SNF rates', 'Route gain/loss', '10-day bills', 'Feed recovery', 'Loan recovery', 'Subsidy report', 'Society passbook', 'Bank payment file']);
  const row = <div className="lp-mq-row">{items.map((x2) => <span key={x2}>{x2}<i /></span>)}</div>;
  return <div className="lp-marquee" aria-hidden="true"><motion.div className="lp-mq-track" style={{ x, skewX: skew }}>{row}{row}</motion.div></div>;
}

// Statement whose words light up as you scroll through it
function Story({ en }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end 0.45'] });
  const text = T(en,
    'रोज सकाळी हजारो लिटर दूध गावातील कॅनमधून संघाच्या प्लांटपर्यंत जाते. दूधसेतू प्रत्येक लिटरचे फॅट, एस.एन.एफ, दर आणि रुपया नोंदवते – म्हणजे प्रत्येक शेतकऱ्याला योग्य पैसे आणि प्रत्येक लिटरचा हिशोब.',
    'Every morning, thousands of litres travel from village cans to the sangh plant. DudhSetu records the fat, the SNF, the rate and the rupee of every one – so every farmer is paid right and every litre is accounted for.');
  const words = text.split(' ');
  return (
    <section className="lp-story" id="story" ref={ref}>
      <Eyebrow>{T(en, 'आमचा उद्देश', 'Why DudhSetu')}</Eyebrow>
      <p className="lp-story-text">{words.map((w, i) => <Word key={i} w={w} p={scrollYProgress} a={i / words.length} b={(i + 1) / words.length} />)}</p>
    </section>
  );
}
function Word({ w, p, a, b }) { const o = useTransform(p, [a, b], [0.14, 1]); return <motion.span style={{ opacity: o }}>{w} </motion.span>; }

function Journey({ en }) {
  const ref = useRef(null); const canvas = useRef(null); const scene = useRef(null); const labelRefs = [useRef(null), useRef(null), useRef(null)];
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [step, setStep] = useState(0);
  useEffect(() => { scene.current = createJourneyScene(canvas.current, { labels: labelRefs.map((r) => r.current) }); return () => scene.current.dispose(); }, []);
  useMotionValueEvent(scrollYProgress, 'change', (v) => { scene.current && scene.current.setProgress(v); setStep(v < 0.33 ? 0 : v < 0.66 ? 1 : 2); });
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const steps = [
    { I: Building2, t: T(en, 'गाव संस्थेत दूध स्वीकृती', 'Received at the village society'), d: T(en, 'संस्था कोड, लिटर, फॅट, एस.एन.एफ – दर व रक्कम लगेच. स्लिप WhatsApp वर.', 'Society code, litres, FAT, SNF – rate and amount instantly. The slip goes out on WhatsApp.') },
    { I: Snowflake, t: T(en, 'मार्ग, टँकर व शीतकरण', 'Route, tanker and chilling'), d: T(en, 'संस्थांचे दूध विरुद्ध प्लांटवर आलेले दूध – लिटर, फॅट kg व एस.एन.एफ kg तफावत.', 'Society milk against what reached the plant – gain/loss in litres, FAT kg and SNF kg.') },
    { I: Factory, t: T(en, 'संघ प्लांट, बिले व पेमेंट', 'Sangh plant, bills and payment'), d: T(en, '10 दिवसांची बिले, बोनस, पशुखाद्य व कर्ज कपात आपोआप, बँक फाइल, अनुदान अहवाल.', '10-day bills with bonus, automatic feed and loan recovery, bank file and subsidy report.') },
  ];
  const lab = [T(en, 'गाव दूध संस्था', 'Village society'), T(en, 'शीतकरण केंद्र', 'Chilling centre'), T(en, 'संघ प्लांट', 'Sangh plant')];
  return (
    <section ref={ref} className="lp-journey" id="journey">
      <div className="lp-sticky">
        <canvas ref={canvas} aria-label={T(en, 'गाव ते संघ प्रवास', 'Village to sangh journey')} />
        {lab.map((l, i) => <div key={i} ref={labelRefs[i]} className="lp-pin"><b>{String(i + 1).padStart(2, '0')}</b>{l}</div>)}
        <div className="lp-journey-ui">
          <Eyebrow>{T(en, 'कसे चालते', 'How it works')}</Eyebrow>
          <h2 className="lp-h2">{T(en, 'एका लिटरचा प्रवास', 'Follow one litre, end to end')}</h2>
          <div className="lp-steps">
            {steps.map((s, i) => (
              <div key={i} className={'lp-step' + (step === i ? ' on' : '')}>
                <span className="lp-step-n">{String(i + 1).padStart(2, '0')}</span>
                <div><b><s.I size={17} />{s.t}</b><motion.p initial={false} animate={{ height: step === i ? 'auto' : 0, opacity: step === i ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }}>{s.d}</motion.p></div>
              </div>
            ))}
          </div>
          <div className="lp-progress"><motion.i style={{ scaleX: bar }} /></div>
        </div>
      </div>
    </section>
  );
}

// Small product visuals inside feature cards
const Vis = {
  receipt: () => <div className="v-receipt"><div><small>L</small><b>215.5</b></div><div><small>FAT</small><b>4.1</b></div><div><small>SNF</small><b>8.6</b></div><div className="v-amt"><small>₹ / L</small><b>40.10</b></div></div>,
  rates: () => <div className="v-grid">{[...Array(24)].map((_, i) => <i key={i} style={{ opacity: 0.25 + ((i * 7) % 10) / 14 }} />)}</div>,
  bills: () => <div className="v-bill">{[['101', 89022], ['102', 167654], ['103', 118331]].map(([c, n]) => <div key={c}><span>{c}</span><i style={{ width: `${(n / 1700)}%` }} /><b>₹{n.toLocaleString('en-IN')}</b></div>)}</div>,
  route: () => <svg className="v-route" viewBox="0 0 260 90" aria-hidden="true"><path d="M5 70 C 60 70, 70 20, 130 30 S 210 70, 255 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><circle cx="5" cy="70" r="5" /><circle cx="130" cy="30" r="5" /><circle cx="255" cy="18" r="5" /></svg>,
  feed: () => <div className="v-bars">{[70, 52, 84, 40, 66].map((h, i) => <i key={i} style={{ height: h + '%' }} />)}</div>,
  reports: () => <div className="v-rows">{[90, 70, 82, 60].map((w, i) => <i key={i} style={{ width: w + '%' }} />)}</div>,
};

function Features({ en }) {
  const ref = useRef(null); const track = useRef(null); const [dist, setDist] = useState(0); const [wide, setWide] = useState(true);
  useLayoutEffect(() => { const f = () => { const w = window.innerWidth; setWide(w > 900); if (track.current) setDist(Math.max(0, track.current.scrollWidth - w + 48)); }; f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -dist]);
  const f = [
    { k: 'receipt', I: Milk, t: T(en, 'दूध स्वीकृती', 'Milk receipt'), d: T(en, 'मोठे बटण, नंबर कीपॅड, पाळी आपोआप, गुणवत्ता रंग, वजनकाटा व मिल्को टेस्टर जोडणी.', 'Large keys, number pad, shift picked automatically, quality colours, scale and analyzer hook-up.') },
    { k: 'rates', I: TrendingUp, t: T(en, 'दर पत्रक', 'Rate charts'), d: T(en, 'गाय व म्हैस, ±प्रति 0.1 पॉइंट, किमान दर, लागू दिनांक.', 'Cow and buffalo, ± per 0.1 point, minimum rate, effective date.') },
    { k: 'bills', I: ReceiptText, t: T(en, 'संस्था बिले', 'Society bills'), d: T(en, '10/15/मासिक, बोनस, सुरक्षित पुन्हा तयार, बँक फाइल.', '10/15-day or monthly, bonus, safe regenerate, bank file.') },
    { k: 'route', I: Truck, t: T(en, 'मार्ग तफावत', 'Route gain/loss'), d: T(en, 'प्रत्येक टँकरचा हिशोब; वाटेतील घट लगेच दिसते.', 'Every tanker reconciled; loss on the way shows at once.') },
    { k: 'feed', I: Wheat, t: T(en, 'पशुखाद्य व कर्ज', 'Cattle feed & loans'), d: T(en, 'उधार विक्री, साठा, हप्ते – बिलातून आपोआप वसुली.', 'Credit sales, stock, instalments – recovered from bills automatically.') },
    { k: 'reports', I: FileBarChart, t: T(en, 'अहवाल व अनुदान', 'Reports & subsidy'), d: T(en, 'दैनिक पत्रक, खतावणी, गुणवत्ता, येणे बाकी, अनुदान, बदल नोंद.', 'Shift sheet, ledger, quality, outstanding, subsidy, audit log.') },
  ];
  const cards = f.map((c, i) => {
    const V = Vis[c.k];
    return (
      <article className="lp-fcard" key={c.k}>
        <div className="lp-fcard-top"><span className="lp-fnum">{String(i + 1).padStart(2, '0')}</span><span className="lp-fic"><c.I size={20} /></span></div>
        <div className="lp-fvis"><V /></div>
        <h3>{c.t}</h3><p>{c.d}</p>
      </article>
    );
  });
  const head = (
    <div className="lp-fhead">
      <Eyebrow>{T(en, 'सुविधा', 'Features')}</Eyebrow>
      <h2 className="lp-h2"><MaskLines inView lines={en ? ['Everything the sangh', 'runs on, in one place.'] : ['संघाचे संपूर्ण काम,', 'एकाच ठिकाणी.']} /></h2>
      <p>{T(en, 'दैनंदिन दुधापासून बँक पेमेंटपर्यंत प्रत्येक पायरी जोडलेली.', 'From the daily milk to the bank payment – every step connected.')}</p>
    </div>
  );
  if (!wide) return <section className="lp-sec" id="features">{head}<div className="lp-fgrid">{cards.map((c, i) => <Reveal key={i} delay={i * 0.04}>{c}</Reveal>)}</div></section>;
  return (
    <section className="lp-hscroll" id="features" ref={ref} style={{ height: `calc(100vh + ${dist}px)` }}>
      <div className="lp-hsticky">
        <motion.div className="lp-htrack" ref={track} style={{ x }}>{head}{cards}</motion.div>
        <div className="lp-hbar"><motion.i style={{ scaleX: scrollYProgress }} /></div>
      </div>
    </section>
  );
}

function Preview({ en }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const rx = useTransform(scrollYProgress, [0, 0.45], [28, 0]);
  const sc = useTransform(scrollYProgress, [0, 0.45], [0.82, 1]);
  const y1 = useTransform(scrollYProgress, [0, 1], [140, -160]);
  const y2 = useTransform(scrollYProgress, [0, 1], [220, -260]);
  const y3 = useTransform(scrollYProgress, [0, 1], [100, -120]);
  const bars = [62, 74, 68, 80, 77, 88, 41];
  return (
    <section className="lp-sec lp-preview" ref={ref}>
      <div className="lp-head center">
        <Eyebrow>{T(en, 'डॅशबोर्ड', 'Dashboard')}</Eyebrow>
        <h2 className="lp-h2"><MaskLines inView lines={en ? ["Today's milk, at a glance."] : ['आजचे दूध, एका नजरेत.']} /></h2>
        <Reveal><p>{T(en, 'किती दूध आले, कोणत्या संस्था बाकी, कुठे घट, किती देणे – उघडताच दिसते.', 'How much came in, which societies are pending, where milk was lost and what is due – the moment you open it.')}</p></Reveal>
      </div>
      <div className="lp-persp">
        <motion.div className="lp-chip c1" style={{ y: y1 }}><Droplets size={16} /><div><small>{T(en, 'आजचे दूध', "Today's milk")}</small><b>3,539 L</b></div></motion.div>
        <motion.div className="lp-chip c2" style={{ y: y2 }}><Truck size={16} /><div><small>{T(en, 'मार्ग R-02 तफावत', 'Route R-02')}</small><b>−20 L</b></div></motion.div>
        <motion.div className="lp-chip c3" style={{ y: y3 }}><CheckCircle2 size={16} /><div><small>{T(en, 'बिले', 'Bills')}</small><b>{T(en, '12 तयार', '12 ready')}</b></div></motion.div>
        <motion.div className="lp-screen" style={{ rotateX: rx, scale: sc }}>
          <div className="lp-scr-top"><i /><i /><i /><span>DudhSetu · {T(en, 'डॅशबोर्ड', 'Dashboard')}</span></div>
          <div className="lp-scr-body">
            <div className="lp-scr-hello"><b>{T(en, 'शुभ सकाळ', 'Good morning')}</b><span>{T(en, '3,539 L आज · 9 / 12 संस्थांचे दूध आले', '3,539 L today · 9 of 12 societies reported')}</span></div>
            <div className="lp-scr-stats">
              {[[T(en, 'आजचे दूध', "Today's milk"), '3,539 L'], [T(en, 'गाय', 'Cow'), '2,807 L'], [T(en, 'म्हैस', 'Buffalo'), '732 L'], [T(en, 'बाकी संस्था', 'Pending'), '3']].map(([l, v]) => <div key={l}><small>{l}</small><b>{v}</b></div>)}
            </div>
            <div className="lp-scr-row">
              <div className="lp-scr-chart">{bars.map((h, i) => <motion.i key={i} initial={{ height: 0 }} whileInView={{ height: h + '%' }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.07, duration: 0.9, ease: EASE }} />)}</div>
              <div className="lp-scr-list">{[['111', T(en, 'नवजीवन', 'Navjeevan'), '3,436'], ['110', T(en, 'विठ्ठल रुक्मिणी', 'Vitthal Rukmini'), '3,254'], ['108', T(en, 'ज्योतिर्लिंग', 'Jyotirling'), '2,920']].map(([c, n, l]) => <div key={c}><b>{c}</b><span>{n}</span><em>{l} L</em></div>)}</div>
            </div>
          </div>
        </motion.div>
        <span className="lp-demo-note">{T(en, 'डेमो माहिती – काल्पनिक संस्था', 'Demo data – invented societies')}</span>
      </div>
    </section>
  );
}

function Numbers({ en }) {
  const n = [[12, T(en, 'मॉड्युल', 'modules')], [4, T(en, 'भूमिका व लॉगिन', 'roles & logins')], [2, T(en, 'भाषा', 'languages')], [6, T(en, 'अहवाल प्रकार', 'report types')]];
  return <section className="lp-numbers">{n.map(([v, l], i) => <Reveal key={l} delay={i * 0.08} className="lp-num"><b><CountUp to={v} /></b><span>{l}</span></Reveal>)}</section>;
}

function Mobile({ en, onOpenApp }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const ry = useTransform(scrollYProgress, [0, 0.5, 1], [-32, -10, 16]);
  const rz = useTransform(scrollYProgress, [0, 1], [4, -3]);
  const y = useTransform(scrollYProgress, [0, 1], [90, -90]);
  const pts = [
    [Download, T(en, 'फोनवर इन्स्टॉल', 'Installs on the phone'), T(en, 'Android वर एका टॅपने; iPhone वर Safari → Share → Add to Home Screen.', 'One tap on Android; on iPhone, Safari → Share → Add to Home Screen.')],
    [WifiOff, T(en, 'इंटरनेटशिवाय', 'Works offline'), T(en, 'गावात नेट नसले तरी अ‍ॅप उघडते, नोंदी फोनवर जतन होतात.', 'Opens with no signal; entries stay saved on the phone.')],
    [Undo2, T(en, 'बॅक बटण बरोबर', 'A back button that behaves'), T(en, 'बॅक दाबल्यावर आधीचे पान – अ‍ॅप बंद होत नाही.', 'Back goes to the previous screen – the app does not close.')],
    [Share2, T(en, 'WhatsApp वर शेअर', 'Share on WhatsApp'), T(en, 'स्लिप, बिल, Excel अहवाल – थेट शेअर.', 'Slips, bills and Excel reports – shared directly.')],
  ];
  return (
    <section className="lp-sec lp-mobile" id="mobile" ref={ref}>
      <div className="lp-mobile-in">
        <div>
          <Eyebrow>{T(en, 'मोबाईल', 'Mobile')}</Eyebrow>
          <h2 className="lp-h2"><MaskLines inView lines={en ? ['The sangh office,', 'in your pocket.'] : ['खिशातले', 'संघ ऑफिस.']} /></h2>
          <Reveal><p className="lp-lead">{T(en, 'Android अ‍ॅप (APK) आणि iPhone – मोठी अक्षरे, मोठी बटणे.', 'Android app (APK) and iPhone – large type, large buttons.')}</p></Reveal>
          <div className="lp-mob-pts">{pts.map(([I, t, d], i) => <Reveal key={t} delay={i * 0.08} className="lp-mob-pt"><span><I size={18} /></span><div><b>{t}</b><p>{d}</p></div></Reveal>)}</div>
          <Reveal delay={0.3}><Magnetic className="lp-btn dark" onClick={onOpenApp}>{T(en, 'डेमो उघडा', 'Open the demo')} <ArrowRight size={18} /></Magnetic></Reveal>
        </div>
        <div className="lp-phone-wrap">
          <motion.div className="lp-phone" style={{ rotateY: ry, rotateZ: rz, y }}>
            <div className="lp-notch" />
            <div className="lp-ph-screen">
              <div className="lp-ph-top"><b>{T(en, 'दूध स्वीकृती', 'Milk receipt')}</b><span>{T(en, 'सकाळ', 'Morning')}</span></div>
              <div className="lp-ph-seg"><i className="on">{T(en, 'गाय', 'Cow')}</i><i>{T(en, 'म्हैस', 'Buffalo')}</i></div>
              <div className="lp-ph-soc"><b>110</b> {T(en, 'विठ्ठल रुक्मिणी दूध संस्था', 'Vitthal Rukmini society')}</div>
              <div className="lp-ph-grid"><div><small>L</small><b>215.5</b></div><div><small>FAT</small><b>4.1</b></div><div><small>SNF</small><b>8.6</b></div></div>
              <div className="lp-ph-calc"><div><small>{T(en, 'दर', 'Rate')}</small><b>₹40.10</b></div><div><small>{T(en, 'रक्कम', 'Amount')}</small><b>₹8,641.55</b></div></div>
              <div className="lp-ph-btn">{T(en, 'जतन करा', 'Save')}</div>
              <div className="lp-ph-tabs"><i className="on" /><i /><i /><i /><i /></div>
            </div>
          </motion.div>
          <div className="lp-phone-shadow" />
        </div>
      </div>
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
      <div className="lp-head center"><Eyebrow>{T(en, 'कोणासाठी', 'Who uses it')}</Eyebrow><h2 className="lp-h2"><MaskLines inView lines={[T(en, 'प्रत्येकाला फक्त आपले काम.', 'Each person sees just their work.')]} /></h2></div>
      <div className="lp-roles">{r.map(([I, t, d], i) => <Reveal key={t} delay={i * 0.08} className="lp-role"><span className="lp-fic"><I size={20} /></span><h3>{t}</h3><p>{d}</p><ArrowUpRight className="lp-role-arrow" size={18} /></Reveal>)}</div>
    </section>
  );
}

function Closing({ en, onOpenApp }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const clip = useTransform(scrollYProgress, [0, 1], ['circle(9% at 50% 60%)', 'circle(80% at 50% 50%)']);
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  return (
    <section className="lp-close" ref={ref}>
      <motion.div className="lp-close-in" style={{ clipPath: clip }}>
        <motion.div style={{ y }} className="lp-close-c">
          <ShieldCheck size={34} />
          <h2>{T(en, 'आजच डेमो वापरून पहा', 'Try the live demo today')}</h2>
          <p>{T(en, 'डेमो पिन: प्रशासन 1234 · पर्यवेक्षक 2222 · लेखापाल 3333 · संस्था 101 / पिन 1000', 'Demo PINs: admin 1234 · supervisor 2222 · accountant 3333 · society 101 / PIN 1000')}</p>
          <Magnetic className="lp-btn light" onClick={onOpenApp}>{T(en, 'अ‍ॅप उघडा', 'Open the app')} <ArrowRight size={18} /></Magnetic>
        </motion.div>
      </motion.div>
    </section>
  );
}

export default function Landing({ lang, setLang, theme, toggleTheme, onOpenApp }) {
  const en = lang === 'en';
  useSmoothScroll();
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  useEffect(() => { document.title = 'DudhSetu – दूधसेतू | Dudh Sangh Software'; }, []);
  return (
    <div className="lp">
      <CursorGlow />
      <motion.div className="lp-topbar" style={{ scaleX: bar }} />
      <Nav en={en} setLang={setLang} theme={theme} toggleTheme={toggleTheme} onOpenApp={onOpenApp} />
      <Hero en={en} onOpenApp={onOpenApp} />
      <Marquee en={en} />
      <Story en={en} />
      <Journey en={en} />
      <Features en={en} />
      <Preview en={en} />
      <Numbers en={en} />
      <Mobile en={en} onOpenApp={onOpenApp} />
      <Roles en={en} />
      <Closing en={en} onOpenApp={onOpenApp} />
      <footer className="lp-foot">
        <div className="lp-brand"><Logo size={28} /><b>DudhSetu</b><span>दूधसेतू</span></div>
        <p>{T(en, 'गाव ते संघ, एक सेतू · डेमोमधील सर्व संस्था व आकडे काल्पनिक आहेत.', 'Village to Sangh, one bridge · All societies and figures in the demo are invented.')}</p>
        <p className="lp-foot-s"><MapPin size={14} /> {T(en, 'महाराष्ट्रातील दूध संघांसाठी', 'Made for milk unions in Maharashtra')} · © {new Date().getFullYear()} DudhSetu</p>
      </footer>
    </div>
  );
}
