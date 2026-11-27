import React, { useEffect, useState } from 'react';
import { useStore } from './store.js';
import { LangCtx, useT } from './i18n.js';
import { Toaster, Seg, ConfirmHost } from './ui.jsx';
import { InstallPrompt, NetStatus, useBackClose, useNativeBackButton } from './mobile.jsx';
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

const PAGES = {
  dashboard: { icon: '📊', C: Dashboard, roles: ['admin', 'supervisor', 'accountant'] },
  receipt: { icon: '🥛', C: Receipt, roles: ['admin', 'supervisor'] },
  routes: { icon: '🚚', C: RoutesPage, roles: ['admin', 'supervisor'] },
  societies: { icon: '🏘️', C: Societies, roles: ['admin', 'supervisor', 'accountant'] },
  rates: { icon: '📈', C: Rates, roles: ['admin'] },
  billing: { icon: '🧾', C: Billing, roles: ['admin', 'accountant'] },
  deductions: { icon: '✂️', C: Deductions, roles: ['admin', 'accountant'] },
  feed: { icon: '🌾', C: Feed, roles: ['admin', 'accountant'] },
  loans: { icon: '🏦', C: Loans, roles: ['admin', 'accountant'] },
  reports: { icon: '📑', C: Reports, roles: ['admin', 'supervisor', 'accountant'] },
  notices: { icon: '📢', C: Notices, roles: ['admin', 'supervisor'] },
  settings: { icon: '⚙️', C: Settings, roles: ['admin'] },
};
const MOBILE_TABS = ['dashboard', 'receipt', 'billing', 'reports'];

function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0F766E" /><path d="M32 10c6 9 12 16 12 23a12 12 0 0 1-24 0c0-7 6-14 12-23z" fill="#fff" /><path d="M8 50c8-8 40-8 48 0" stroke="#F59E0B" strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
  );
}

function Login({ data, onLogin, lang, setLang }) {
  const t = useT();
  const [role, setRole] = useState('admin');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const s = data.settings;
    if (role === 'secretary') {
      const soc = data.societies.find((x) => x.code === code.trim());
      if (soc && soc.pin === pin) return onLogin({ role, society_id: soc.id, name: soc.name });
      return setErr(lang === 'en' ? 'Wrong society code or PIN' : 'संस्था कोड किंवा पिन चुकीचा');
    }
    const ok = { admin: s.admin_pin, supervisor: s.supervisor_pin, accountant: s.accountant_pin }[role];
    if (pin === ok) return onLogin({ role, name: t(role) });
    setErr(lang === 'en' ? 'Wrong PIN' : 'पिन चुकीचा');
  };
  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-big"><Logo size={56} /><div><h1>DudhSetu <span>दूधसेतू</span></h1><p>{t('appTag')}</p></div></div>
        <div className="sangh-name">{lang === 'en' ? data.settings.sangh_name : data.settings.sangh_name_mr}</div>
        <Seg options={[{ value: 'mr', label: 'मराठी' }, { value: 'en', label: 'English' }]} value={lang} onChange={setLang} />
        <label className="field wide"><span>{t('role')}</span>
          <div className="role-grid">
            {['admin', 'supervisor', 'accountant', 'secretary'].map((r) => (
              <button type="button" key={r} className={'role ' + (role === r ? 'on' : '')} onClick={() => { setRole(r); setErr(''); }}>
                <span>{{ admin: '🏢', supervisor: '🚚', accountant: '🧮', secretary: '🏘️' }[r]}</span>{t(r)}
              </button>
            ))}
          </div>
        </label>
        {role === 'secretary' && <label className="field wide"><span>{t('society')} कोड / code</span><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="101" /></label>}
        <label className="field wide"><span>{t('pin')}</span><input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" /></label>
        {err && <div className="err">{err}</div>}
        <button className="btn primary big wide">{t('login')} →</button>
        <p className="hint">Demo PIN: admin 1234 · supervisor 2222 · accountant 3333 · society 101 / PIN 1000</p>
      </form>
    </div>
  );
}

export default function App() {
  const [data, update] = useStore();
  const [lang, setLangState] = useState(data.settings.lang || 'mr');
  const setLang = (l) => { setLangState(l); update((d) => { d.settings.lang = l; }); };
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem('ds_user')); } catch { return null; } });
  const hashPage = () => { const h = location.hash.slice(1); return h in PAGES ? h : 'dashboard'; };
  const [page, setPageState] = useState(hashPage);
  const [menu, setMenu] = useState(false);
  // Screens are #hash history entries, so the phone back button returns to the previous screen.
  const setPage = (p) => { if (location.hash.slice(1) !== p) location.hash = p; else setPageState(p); };
  useEffect(() => { const f = () => { setPageState(hashPage()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useNativeBackButton();
  useBackClose(menu, () => setMenu(false));

  const login = (u) => { try { sessionStorage.setItem('ds_user', JSON.stringify(u)); } catch { /* storage blocked */ } setUser(u); history.replaceState(null, '', '#' + (u.role === 'supervisor' ? 'receipt' : 'dashboard')); setPageState(u.role === 'supervisor' ? 'receipt' : 'dashboard'); };
  const logout = () => { try { sessionStorage.removeItem('ds_user'); } catch { /* ignore */ } setUser(null); };

  if (!user) return <LangCtx.Provider value={lang}><Login data={data} onLogin={login} lang={lang} setLang={setLang} /><InstallPrompt /><Toaster /></LangCtx.Provider>;
  if (user.role === 'secretary') {
    return <LangCtx.Provider value={lang}><Shell lang={lang} setLang={setLang} user={user} logout={logout} data={data}><Passbook data={data} user={user} /></Shell><InstallPrompt /><Toaster /><ConfirmHost /></LangCtx.Provider>;
  }
  const allowed = Object.keys(PAGES).filter((k) => PAGES[k].roles.includes(user.role));
  const cur = allowed.includes(page) ? page : allowed[0];
  const P = PAGES[cur].C;
  return (
    <LangCtx.Provider value={lang}>
      <Shell lang={lang} setLang={setLang} user={user} logout={logout} data={data} nav={{ allowed, cur, setPage, menu, setMenu }}>
        <P data={data} update={update} user={user} go={setPage} />
      </Shell>
      <InstallPrompt /><Toaster /><ConfirmHost />
    </LangCtx.Provider>
  );
}

function Shell({ children, lang, setLang, user, logout, data, nav }) {
  const t = useT();
  return (
    <div className={'app' + (nav ? '' : ' no-nav')}>
      <header className="topbar no-print">
        {nav && <button className="btn ghost menu-btn" onClick={() => nav.setMenu(!nav.menu)} aria-label="menu">☰</button>}
        <div className="brand"><Logo size={30} /><div><b>DudhSetu</b><small>{lang === 'en' ? data.settings.sangh_name : data.settings.sangh_name_mr}</small></div></div>
        <div className="row gap">
          <button className="btn ghost lang" onClick={() => setLang(lang === 'mr' ? 'en' : 'mr')}>{lang === 'mr' ? 'EN' : 'मरा'}</button>
          <span className="user-chip">{user.name}</span>
          <button className="btn ghost" onClick={logout} title={t('logout')}>⎋</button>
        </div>
      </header>
      {nav && (
        <nav className={'side no-print' + (nav.menu ? ' open' : '')} onClick={() => nav.menu && nav.setMenu(false)}>
          {nav.allowed.map((k) => (
            <button key={k} className={'nav-i' + (nav.cur === k ? ' on' : '')} onClick={(e) => { e.stopPropagation(); if (nav.menu) { nav.setMenu(false); setTimeout(() => nav.setPage(k), 60); } else nav.setPage(k); }}>
              <span className="ic">{PAGES[k].icon}</span>{t(k)}
            </button>
          ))}
          <div className="side-foot">DudhSetu v1.0 · {t('appTag')}</div>
        </nav>
      )}
      <main className="main"><NetStatus />{children}</main>
      {nav && (
        <nav className="tabs no-print">
          {MOBILE_TABS.filter((k) => nav.allowed.includes(k)).map((k) => (
            <button key={k} className={nav.cur === k ? 'on' : ''} onClick={() => nav.setPage(k)}><span>{PAGES[k].icon}</span>{t(k)}</button>
          ))}
          <button onClick={() => nav.setMenu(true)}><span>☰</span>{lang === 'en' ? 'More' : 'अधिक'}</button>
        </nav>
      )}
    </div>
  );
}
