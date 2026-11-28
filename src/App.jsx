import React, { Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard, Milk, Truck, Building2, TrendingUp, ReceiptText, Scissors, Wheat, Landmark, FileBarChart,
  Megaphone, Settings as SettingsIcon, Menu, Moon, Sun, LogOut, Calculator, Home, ArrowLeft, ArrowRight, X, BookOpen, Plus, User, Users, LayoutGrid, Languages, PanelLeftClose, PanelLeftOpen,
  ShoppingCart, Contact, UserCog, Factory, ListChecks, ShoppingBag, FlaskConical, KeyRound, MessageSquare, Trash2,
} from 'lucide-react';
import { useStore, getMode, setMode } from './store.js';
import { Logo } from './logo.jsx';
import { LangCtx, ModeCtx, useT } from './i18n.js';
import { Toaster, Seg, ConfirmHost, Modal } from './ui.jsx';
import { InstallPrompt, NetStatus, useBackClose, useNativeBackButton, isStandalone } from './mobile.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Receipt from './pages/Receipt.jsx';
import Societies from './pages/Societies.jsx';
import RoutesPage from './pages/Routes.jsx';
import Rates from './pages/Rates.jsx';
import Billing from './pages/Billing.jsx';
import Deductions from './pages/Deductions.jsx';
import Feed from './pages/Feed.jsx';
import Loans from './pages/Loans.jsx';
import Reports from './pages/Reports.jsx';
import Notices from './pages/Notices.jsx';
import Settings from './pages/Settings.jsx';
import Passbook from './pages/Passbook.jsx';
import Sales from './pages/Sales.jsx';
import Customers from './pages/Customers.jsx';
import Employees from './pages/Employees.jsx';
import Sanghs from './pages/Sanghs.jsx';
import Fda from './pages/Fda.jsx';
import UsersPage from './pages/Users.jsx';
import Messages from './pages/Messages.jsx';
import Trash from './pages/Trash.jsx';

// The landing page and its 3D scenes load only when needed, so the daily app stays fast.
const Landing = React.lazy(() => import('./landing/Landing.jsx'));
const LoginScene = React.lazy(() => import('./landing/LoginScene.jsx'));

// Every Dudh Dairy module, in both modes where it makes sense. m: which modes show the page.
const BOTH = ['sangh', 'society'];
const PAGES = {
  dashboard: { Icon: LayoutDashboard, C: Dashboard, roles: ['admin', 'supervisor', 'accountant'], g: 'daily', m: BOTH },
  receipt: { Icon: Milk, C: Receipt, roles: ['admin', 'supervisor'], g: 'daily', m: BOTH },
  sales: { Icon: ShoppingCart, C: Sales, roles: ['admin', 'supervisor', 'accountant'], g: 'daily', m: ['society'] },
  routes: { Icon: Truck, C: RoutesPage, roles: ['admin', 'supervisor'], g: 'daily', m: ['sangh'] },
  billing: { Icon: ReceiptText, C: Billing, roles: ['admin', 'accountant'], g: 'money', m: BOTH },
  deductions: { Icon: Scissors, C: Deductions, roles: ['admin', 'accountant'], g: 'money', m: BOTH, view: 'one' },
  kapat: { Icon: ListChecks, C: Deductions, roles: ['admin', 'accountant'], g: 'money', m: BOTH, view: 'kapat' },
  feedSales: { Icon: ShoppingBag, C: Feed, roles: ['admin', 'accountant', 'supervisor'], g: 'money', m: BOTH, view: 'sales' },
  feed: { Icon: Wheat, C: Feed, roles: ['admin', 'accountant'], g: 'money', m: BOTH, view: 'stock' },
  loans: { Icon: Landmark, C: Loans, roles: ['admin', 'accountant'], g: 'money', m: BOTH },
  societies: { Icon: Building2, C: Societies, roles: ['admin', 'supervisor', 'accountant'], g: 'masters', m: BOTH },
  customers: { Icon: Contact, C: Customers, roles: ['admin', 'supervisor', 'accountant'], g: 'masters', m: ['society'] },
  employees: { Icon: UserCog, C: Employees, roles: ['admin', 'accountant'], g: 'masters', m: ['society'] },
  rates: { Icon: TrendingUp, C: Rates, roles: ['admin'], g: 'masters', m: BOTH },
  sanghs: { Icon: Factory, C: Sanghs, roles: ['admin'], g: 'masters', m: ['society'] },
  reports: { Icon: FileBarChart, C: Reports, roles: ['admin', 'supervisor', 'accountant'], g: 'more', m: BOTH },
  fda: { Icon: FlaskConical, C: Fda, roles: ['admin', 'supervisor'], g: 'more', m: BOTH },
  notices: { Icon: Megaphone, C: Notices, roles: ['admin', 'supervisor'], g: 'more', m: BOTH },
  users: { Icon: KeyRound, C: UsersPage, roles: ['admin'], g: 'more', m: BOTH },
  messages: { Icon: MessageSquare, C: Messages, roles: ['admin', 'accountant'], g: 'more', m: BOTH },
  trash: { Icon: Trash2, C: Trash, roles: ['admin'], g: 'more', m: BOTH },
  settings: { Icon: SettingsIcon, C: Settings, roles: ['admin'], g: 'more', m: BOTH },
};
const GROUPS = { daily: ['दैनंदिन', 'Daily work'], money: ['पैसा', 'Money'], masters: ['मास्टर', 'Masters'], more: ['इतर', 'More'] };
const ROLE_ICONS = { admin: Building2, supervisor: Truck, accountant: Calculator, secretary: Home };

function Ambient() { return <div className="ambient" aria-hidden="true"><i /><i /><i /></div>; }

function useTheme() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('ds_theme') || 'light'; } catch { return 'light'; } });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#071a21' : '#0F766E');
    try { localStorage.setItem('ds_theme', theme); } catch { /* ignore */ }
  }, [theme]);
  return [theme, () => setTheme((x) => (x === 'dark' ? 'light' : 'dark'))];
}

function Login({ data, onLogin, lang, setLang, goHome, mode }) {
  const t = useT();
  const en = lang === 'en';
  const [role, setRole] = useState('admin');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const s = data.settings;
    if (role === 'secretary') {
      const soc = data.societies.find((x) => x.code === code.trim());
      if (soc && soc.pin === pin && soc.passbook === false) return setErr(en ? 'Passbook login is turned off for this code' : 'या कोडसाठी पासबुक लॉगिन बंद आहे');
      if (soc && soc.pin === pin) return onLogin({ role, society_id: soc.id, name: soc.name, mode });
      return setErr(en ? 'Wrong society code or PIN' : 'संस्था कोड किंवा पिन चुकीचा');
    }
    const ok = { admin: s.admin_pin, supervisor: s.supervisor_pin, accountant: s.accountant_pin }[role];
    if (pin === ok) return onLogin({ role, name: t(role), mode });
    setErr(en ? 'Wrong PIN' : 'पिन चुकीचा');
  };
  return (
    <div className="login">
      <aside className="login-art">
        <Suspense fallback={null}><LoginScene /></Suspense>
        <div className="la-top">{!isStandalone() && <a className="back" href="#home" onClick={(e) => { e.preventDefault(); goHome(); }}><ArrowLeft size={18} /> {en ? 'Back to home' : 'मुख्य पान'}</a>}</div>
        <div className="la-bottom">
          <h2>{en ? 'Every litre, every society, one bridge.' : 'प्रत्येक लिटर, प्रत्येक संस्था – एक सेतू.'}</h2>
          <p>{en ? 'Milk receipt, rates, bills, cattle feed and loans for your dudh sangh – in Marathi, on any phone.' : 'दूध स्वीकृती, दर, बिले, पशुखाद्य व कर्ज – मराठीत, कोणत्याही फोनवर.'}</p>
        </div>
      </aside>
      <div className="login-side">
        <motion.form className="login-card" onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: [0.22, 1, 0.36, 1] }}>
          <div className="brand-big"><Logo size={56} /><div><h1><b>DudhSetu</b> <span>दूधसेतू</span></h1><p>{t('appTag')}</p></div></div>
          <div className="mode-pick" data-keep role="radiogroup" aria-label={en ? 'Who is using it' : 'कोणासाठी'}>
            {[['sangh', Factory, t('modeSangh'), en ? 'Collects from societies' : 'संस्थांकडून दूध'], ['society', Milk, t('modeSociety'), en ? 'Collects from farmers' : 'सभासदांकडून दूध']].map(([m, I, l, s2]) => (
              <button type="button" role="radio" aria-checked={mode === m} key={m} className={'mode-opt' + (mode === m ? ' on' : '')} onClick={() => { if (mode !== m) setMode(m); }}>
                {mode === m && <motion.span layoutId="mode-pill" className="mode-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <I /><span><b>{l}</b><small>{s2}</small></span>
              </button>
            ))}
          </div>
          <div className="sangh-name" data-keep>{en ? data.settings.sangh_name : data.settings.sangh_name_mr}</div>
          <Seg options={[{ value: 'mr', label: 'मराठी' }, { value: 'en', label: 'English' }]} value={lang} onChange={setLang} />
          <label className="field wide"><span>{t('role')}</span>
            <div className="role-grid">
              {['admin', 'supervisor', 'accountant', 'secretary'].map((r) => {
                const I = ROLE_ICONS[r];
                return <button type="button" key={r} className={'role ' + (role === r ? 'on' : '')} onClick={() => { setRole(r); setErr(''); }}><I />{t(r)}</button>;
              })}
            </div>
          </label>
          {role === 'secretary' && <label className="field wide"><span>{t('society')} कोड / code</span><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder={mode === 'society' ? '1' : '101'} /></label>}
          <label className="field wide"><span>{t('pin')}</span><input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" /></label>
          {err && <div className="err">{err}</div>}
          <button className="btn primary big wide">{t('login')} <ArrowRight /></button>
          <p className="hint" data-keep>{mode === 'society' ? 'Demo PIN: admin 1234 · staff 2222 · accountant 3333 · member 1 / PIN 2000' : 'Demo PIN: admin 1234 · supervisor 2222 · accountant 3333 · society 101 / PIN 1000'}</p>
        </motion.form>
      </div>
    </div>
  );
}

export default function App() {
  const [data, update] = useStore();
  const mode = getMode();
  const [lang, setLangState] = useState(data.settings.lang || 'mr');
  const setLang = (l) => { setLangState(l); update((d) => { d.settings.lang = l; }); };
  const [theme, toggleTheme] = useTheme();
  const [user, setUser] = useState(() => { try { const u = JSON.parse(sessionStorage.getItem('ds_user')); return u && (u.mode || 'sangh') === getMode() ? u : null; } catch { return null; } });
  const readHash = () => location.hash.slice(1);
  const [hash, setHash] = useState(readHash);
  const [menu, setMenu] = useState(false);
  // Screens are #hash history entries, so the phone back button returns to the previous screen.
  const go = (p) => { if (readHash() !== p) location.hash = p; else setHash(p); };
  useEffect(() => { const f = () => { setHash(readHash()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useNativeBackButton();
  // The intro loader lifts once the landing's 3D scene is ready; every other screen finishes it right away.
  const landingRoute = !user && hash !== 'login' && !isStandalone();
  useEffect(() => { if (!landingRoute) window.__boot?.done(600); }, [landingRoute]);
  useBackClose(menu, () => setMenu(false));

  const login = (u) => {
    try { sessionStorage.setItem('ds_user', JSON.stringify(u)); } catch { /* storage blocked */ }
    const start = u.role === 'supervisor' ? 'receipt' : 'dashboard';
    history.replaceState(null, '', '#' + start); setHash(start); setUser(u);
  };
  const logout = () => { try { sessionStorage.removeItem('ds_user'); } catch { /* ignore */ } setUser(null); history.replaceState(null, '', '#login'); setHash('login'); };

  const wrap = (node) => <LangCtx.Provider value={lang}><ModeCtx.Provider value={mode}><Ambient />{node}<InstallPrompt /><Toaster /><ConfirmHost /></ModeCtx.Provider></LangCtx.Provider>;

  if (!user) {
    // Installed app (Android/iOS) opens straight to login; the website shows the landing page first.
    const showLanding = hash !== 'login' && !isStandalone();
    if (showLanding) {
      return <LangCtx.Provider value={lang}><Suspense fallback={<div className="landing-loading" />}>
        <Landing lang={lang} setLang={setLang} theme={theme} toggleTheme={toggleTheme} onOpenApp={() => go('login')} /></Suspense><Toaster /></LangCtx.Provider>;
    }
    return wrap(<Login key={mode} mode={mode} data={data} onLogin={login} lang={lang} setLang={setLang} goHome={() => go('home')} />);
  }
  const shellProps = { lang, setLang, user, logout, data, theme, toggleTheme };
  if (user.role === 'secretary') return wrap(<Shell {...shellProps} title={mode === 'society' ? ['सभासद पासबुक', 'Member passbook'] : ['पासबुक', 'Passbook']}><Passbook data={data} user={user} /></Shell>);

  const allowed = Object.keys(PAGES).filter((k) => PAGES[k].roles.includes(user.role) && PAGES[k].m.includes(mode));
  const cur = allowed.includes(hash) ? hash : allowed[0];
  const P = PAGES[cur].C;
  return wrap(
    <Shell {...shellProps} nav={{ allowed, cur, go, menu, setMenu }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .25, ease: [0.22, 1, 0.36, 1] }}>
          <P data={data} update={update} user={user} go={go} allowed={allowed} view={PAGES[cur].view} />
        </motion.div>
      </AnimatePresence>
    </Shell>,
  );
}

function Shell({ children, lang, setLang, user, logout, data, nav, theme, toggleTheme, title }) {
  const t = useT();
  const en = lang === 'en';
  const initials = (user.name || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(' ').map((w) => w[0]).join('').slice(0, 2);
  const pageTitle = nav ? t(nav.cur) : (en ? title[1] : title[0]);
  const PageIcon = nav ? PAGES[nav.cur].Icon : BookOpen;
  const pick = (k) => { if (nav.menu) { nav.setMenu(false); setTimeout(() => nav.go(k), 60); } else nav.go(k); };
  const [profile, setProfile] = useState(false);
  // Desktop sidebar can collapse to an icon rail; the choice is remembered. Ctrl/⌘ + B toggles it.
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('ds_side') === '1'; } catch { return false; } });
  const [tip, setTip] = useState(null);
  const toggleSide = () => setCollapsed((c) => { try { localStorage.setItem('ds_side', c ? '0' : '1'); } catch { /* ignore */ } setTip(null); return !c; });
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); toggleSide(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const isDesk = () => matchMedia('(min-width: 901px)').matches;
  const showTip = (e, label) => { if (!collapsed || !isDesk()) return; const r = e.currentTarget.getBoundingClientRect(); setTip({ label, y: r.top + r.height / 2, x: r.right + 12 }); };
  const fab = nav && (nav.allowed.includes('receipt') ? 'receipt' : nav.allowed.includes('billing') ? 'billing' : null);
  const fabLabel = fab === 'receipt' ? (en ? 'New milk entry' : 'नवीन दूध नोंद') : (en ? 'Society bills' : 'संस्था बिले');
  const plus = () => {
    if (fab !== 'receipt') return nav.go(fab);
    window.__dsNewEntry = true; // Receipt opens a blank entry (also when it mounts after navigation)
    if (nav.cur === 'receipt') window.dispatchEvent(new Event('ds:new-entry')); else nav.go('receipt');
  };
  return (
    <div className={'app' + (nav ? '' : ' no-nav') + (nav && collapsed ? ' collapsed' : '')}>
      {nav && nav.menu && <div className="side-scrim" onClick={() => nav.setMenu(false)} />}
      {nav && (
        <nav className={'side no-print' + (nav.menu ? ' open' : '')} aria-label="Main menu">
          <div className="side-in">
            <div className="side-head">
              <div className="brand"><Logo size={38} /><div><b>DudhSetu</b><small>{en ? data.settings.sangh_name : data.settings.sangh_name_mr}</small></div></div>
              <button className="btn ghost icon-btn menu-btn" onClick={() => nav.setMenu(false)} aria-label="close"><X /></button>
            </div>
            <div className="side-scroll">
              {Object.keys(GROUPS).map((g) => {
                const items = nav.allowed.filter((k) => PAGES[k].g === g);
                if (!items.length) return null;
                return (
                  <div key={g}>
                    <div className="side-group"><span className="nav-l">{en ? GROUPS[g][1] : GROUPS[g][0]}</span></div>
                    {items.map((k) => {
                      const I = PAGES[k].Icon;
                      return (
                        <button key={k} className={'nav-i' + (nav.cur === k ? ' on' : '')} onClick={() => pick(k)} onMouseEnter={(e) => showTip(e, t(k))} onMouseLeave={() => setTip(null)} onFocus={(e) => showTip(e, t(k))} onBlur={() => setTip(null)} aria-label={t(k)}>
                          {nav.cur === k && <motion.span layoutId="side-pill" className="pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                          <span className="ic"><I /></span><span className="nav-l">{t(k)}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="side-foot">
              <button className="side-toggle" onClick={toggleSide} onMouseEnter={(e) => showTip(e, en ? 'Expand menu' : 'मेनू मोठा करा')} onMouseLeave={() => setTip(null)} aria-label={collapsed ? (en ? 'Expand menu' : 'मेनू मोठा करा') : (en ? 'Collapse menu' : 'मेनू लहान करा')} aria-expanded={!collapsed}>
                {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}<span className="nav-l">{en ? 'Collapse menu' : 'मेनू लहान करा'}</span><kbd className="nav-l">Ctrl B</kbd>
              </button>
              <div className="side-ver nav-l"><span>DudhSetu v2.0</span><span>{t('appTag')}</span></div>
            </div>
          </div>
        </nav>
      )}
      <AnimatePresence>{tip && <motion.div className="side-tip" style={{ top: tip.y, left: tip.x }} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>{tip.label}</motion.div>}</AnimatePresence>
      <header className="topbar no-print">
        <div className="row gap" style={{ minWidth: 0 }}>
          {nav && <button className="btn ghost icon-btn menu-btn top-menu" onClick={() => (isDesk() ? toggleSide() : nav.setMenu(!nav.menu))} aria-label="menu" title={en ? 'Menu (Ctrl+B)' : 'मेनू (Ctrl+B)'}><Menu /></button>}
          {!nav && <Logo size={34} />}
          <div className="topbar-title"><PageIcon size={20} color="var(--brand)" style={{ alignSelf: 'center', flex: 'none' }} /><b>{pageTitle}</b><span>· {en ? data.settings.sangh_name : data.settings.sangh_name_mr}</span></div>
        </div>
        <div className="row gap">
          <button className="btn ghost icon-btn tb-opt" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
          <button className="btn ghost lang icon-btn tb-opt" onClick={() => setLang(lang === 'mr' ? 'en' : 'mr')}>{lang === 'mr' ? 'EN' : 'मरा'}</button>
          <span className="user-chip" onClick={() => nav && setProfile(true)} role={nav ? 'button' : undefined}><i>{initials || 'DS'}</i><b>{user.name}</b></span>
          <button className="btn ghost icon-btn tb-opt" onClick={logout} title={t('logout')} aria-label={t('logout')}><LogOut /></button>
        </div>
      </header>
      <main className="main"><NetStatus />{children}</main>
      {nav && (() => {
        // Same bottom bar as the Dudh Dairy app: Home · Reports · [ + ] · Societies · Profile,
        // with the raised green "+" opening a fresh milk entry.
        const tab = (k, I, label) => nav.allowed.includes(k) && (
          <button key={k} className={nav.cur === k ? 'on' : ''} onClick={() => nav.go(k)}>
            {nav.cur === k && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <I /><span>{label}</span>
          </button>
        );
        return (
          <>
            <nav className="tabs no-print" aria-label="Quick navigation">
              {tab('dashboard', Home, en ? 'Home' : 'मुख्य')}
              {tab('reports', TrendingUp, en ? 'Reports' : 'अहवाल')}
              <span className="tab-gap" aria-hidden="true" />
              {tab('societies', Users, en ? 'Societies' : 'संस्था')}
              <button className={profile ? 'on' : ''} onClick={() => setProfile(true)}><User /><span>{en ? 'Profile' : 'प्रोफाइल'}</span></button>
              {fab && <motion.button className="fab" onClick={plus} whileTap={{ scale: 0.92 }} aria-label={fabLabel} title={fabLabel}><Plus strokeWidth={3} /></motion.button>}
            </nav>
            {fab && <motion.button className="fab-desk no-print" onClick={plus} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 18 }} whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }} aria-label={fabLabel}><Plus strokeWidth={3} /><span>{fabLabel}</span></motion.button>}
          </>
        );
      })()}
      {profile && (
        <Modal title={en ? 'Profile' : 'प्रोफाइल'} onClose={() => setProfile(false)}>
          <div className="profile">
            <div className="profile-head"><i>{initials || 'DS'}</i><div><b>{user.name}</b><span>{t(user.role)}</span><small>{en ? data.settings.sangh_name : data.settings.sangh_name_mr}</small></div></div>
            <div className="profile-row"><span><Languages size={18} />{en ? 'Language' : 'भाषा'}</span><Seg value={lang} onChange={setLang} options={[{ value: 'mr', label: 'मराठी' }, { value: 'en', label: 'English' }]} /></div>
            <div className="profile-row"><span>{theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}{en ? 'Theme' : 'थीम'}</span><Seg value={theme} onChange={(v) => v !== theme && toggleTheme()} options={[{ value: 'light', label: en ? 'Light' : 'उजेड' }, { value: 'dark', label: en ? 'Dark' : 'गडद' }]} /></div>
            {nav && <button className="btn block" onClick={() => { setProfile(false); setTimeout(() => nav.setMenu(true), 80); }}><LayoutGrid size={18} />{en ? 'All modules' : 'सर्व मॉड्युल'}</button>}
            <button className="btn block danger" onClick={() => { setProfile(false); logout(); }}><LogOut size={18} />{t('logout')}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
