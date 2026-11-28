import React, { useMemo } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Stat, Bars, Badge, Empty, CountUp } from '../ui.jsx';
import { motion } from 'framer-motion';
import { Milk, ReceiptText, Wheat, FileBarChart, Droplets, Droplet, Clock, CheckCircle2, BarChart3, ArrowRight, Trophy, TrendingDown, Truck, Wallet, Building2, TrendingUp, Scissors, Landmark, Megaphone, Settings as SettingsIcon, FlaskConical, ChevronRight, CalendarDays, Sunrise, Sunset, ShoppingCart, Contact, UserCog, ShoppingBag, ListChecks, Factory, KeyRound, MessageSquare, Trash2 } from 'lucide-react';
import { Logo } from '../logo.jsx';
import { today, addDays, ltr, inr, round2, currentShift, feedOutstanding, loanOutstanding } from '../store.js';

// Home tiles in the Dudh Dairy order and pastel colours, mapped to the sangh modules
const TILES = [
  ['receipt', Milk, '#e0f2fe', '#0284c7'], ['sales', ShoppingCart, '#dcfce7', '#16a34a'], ['rates', TrendingUp, '#fef9c3', '#ca8a04'],
  ['societies', Building2, '#fce7f3', '#db2777'], ['customers', Contact, '#ffedd5', '#ea580c'], ['employees', UserCog, '#e0e7ff', '#4f46e5'],
  ['feedSales', ShoppingBag, '#fef3c7', '#d97706'], ['feed', Wheat, '#fef3c7', '#b45309'], ['billing', ReceiptText, '#e0f2fe', '#0284c7'],
  ['loans', Landmark, '#fef9c3', '#ca8a04'], ['deductions', Scissors, '#dcfce7', '#16a34a'], ['kapat', ListChecks, '#d1fae5', '#059669'],
  ['routes', Truck, '#f3e8ff', '#9333ea'], ['sanghs', Factory, '#f3e8ff', '#7c3aed'], ['reports', FileBarChart, '#fee2e2', '#dc2626'],
  ['fda', FlaskConical, '#ffe4e6', '#e11d48'], ['notices', Megaphone, '#fce7f3', '#db2777'], ['users', KeyRound, '#e0f2fe', '#0369a1'],
  ['messages', MessageSquare, '#dcfce7', '#15803d'], ['trash', Trash2, '#f1f5f9', '#64748b'], ['settings', SettingsIcon, '#f1f5f9', '#475569'],
];

export default function Dashboard({ data, go, user, allowed = [] }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const en = lang === 'en';
  const d0 = today();
  const m = useMemo(() => {
    const rec = data.receipts.filter((r) => !r.rejected);
    const todayR = rec.filter((r) => r.date === d0);
    const sum = (a) => round2(a.reduce((x, r) => x + r.qty, 0));
    const wav = (a, k) => { const q = sum(a); return q ? round2(a.reduce((x, r) => x + r[k] * r.qty, 0) / q) : 0; };
    const shift = currentShift();
    const reportedIds = new Set(data.receipts.filter((r) => r.date === d0 && r.shift === shift).map((r) => r.society_id));
    const active = data.societies.filter((s) => s.active !== false);
    const pending = active.filter((s) => !reportedIds.has(s.id));
    const days = [...Array(7)].map((_, i) => addDays(d0, i - 6));
    const trend = days.map((d) => ({ label: d.slice(8) + '/' + d.slice(5, 7), value: sum(rec.filter((r) => r.date === d)) }));
    const bySoc = (from, to) => { const o = {}; rec.filter((r) => r.date >= from && r.date <= to).forEach((r) => { o[r.society_id] = (o[r.society_id] || 0) + r.qty; }); return o; };
    const last3 = bySoc(addDays(d0, -3), addDays(d0, -1)), prev3 = bySoc(addDays(d0, -6), addDays(d0, -4));
    const top = Object.entries(last3).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const falling = active.map((s) => ({ s, chg: prev3[s.id] ? ((last3[s.id] || 0) - prev3[s.id]) / prev3[s.id] * 100 : 0 }))
      .filter((x) => x.chg < -2).sort((a, b) => a.chg - b.chg).slice(0, 5);
    const rejToday = data.receipts.filter((r) => r.rejected && r.date >= addDays(d0, -6));
    const y = addDays(d0, -1);
    const gl = data.routes.map((rt) => {
      const ds = data.dispatches.filter((x) => x.route_id === rt.id && x.date === y);
      const soc = sum(rec.filter((r) => r.route_id === rt.id && r.date === y));
      const plant = round2(ds.reduce((a, x) => a + x.plant_qty, 0));
      return { rt, soc, plant, diff: ds.length ? round2(plant - soc) : null };
    });
    const feedDue = round2(active.reduce((a, s) => a + feedOutstanding(data, s.id), 0));
    const loanDue = round2(data.loans.filter((l) => l.status === 'active').reduce((a, l) => a + loanOutstanding(data, l), 0));
    const lastBill = [...data.bills].sort((a, b) => (a.end < b.end ? 1 : -1))[0];
    const unpaid = round2(data.bills.filter((b) => !b.paid).reduce((a, b) => a + b.net, 0));
    return {
      todayL: sum(todayR), cowL: sum(todayR.filter((r) => r.animal === 'cow')), bufL: sum(todayR.filter((r) => r.animal === 'buffalo')),
      mL: sum(todayR.filter((r) => r.shift === 'morning')), eL: sum(todayR.filter((r) => r.shift === 'evening')),
      fatC: wav(todayR.filter((r) => r.animal === 'cow'), 'fat'), snfC: wav(todayR.filter((r) => r.animal === 'cow'), 'snf'),
      fatB: wav(todayR.filter((r) => r.animal === 'buffalo'), 'fat'), snfB: wav(todayR.filter((r) => r.animal === 'buffalo'), 'snf'),
      shift, reported: active.length - pending.length, total: active.length, pending, trend, top, falling, rejToday, gl, feedDue, loanDue, lastBill, unpaid,
    };
  }, [data, d0]);
  const name = (id) => data.societies.find((s) => s.id === id);

  const hour = new Date().getHours();
  const greet = en ? (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') : (hour < 12 ? 'शुभ सकाळ' : hour < 17 ? 'शुभ दुपार' : 'शुभ संध्याकाळ');
  const L = (v) => ltr(v) + ' L';
  return (
    <div className="page">
      <section className="dd-home">
        <motion.div className="dd-banner" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .5 }}>
          <svg className="dd-scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <circle cx="318" cy="62" r="26" fill="rgba(253,230,138,.55)" />
            <path d="M0 140 C 60 110, 120 126, 190 116 S 320 96, 400 116 L400 200 L0 200Z" fill="rgba(255,255,255,.09)" />
            <path d="M0 160 C 80 140, 160 156, 240 144 S 350 134, 400 142 L400 200 L0 200Z" fill="rgba(255,255,255,.13)" />
          </svg>
          <div className="dd-banner-top">
            <span><CalendarDays size={14} />{new Date().toLocaleDateString(en ? 'en-IN' : 'mr-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <span>{m.shift === 'morning' ? <Sunrise size={14} /> : <Sunset size={14} />}{t(m.shift)}</span>
          </div>
          <div className="dd-id">
            <div className="dd-logo"><Logo size={40} /></div>
            <div><small>{greet}</small><h2>{en ? data.settings.sangh_name : data.settings.sangh_name_mr}</h2><small>{[user?.name, t(user?.role || 'admin')].filter((x, i, arr) => x && arr.indexOf(x) === i).join(' · ')}</small></div>
          </div>
        </motion.div>
        <div className="dd-card">
          <div className="dd-today">
            <div><small>{t('todayMilk')}</small><b>{L(m.todayL)}</b></div>
            <div><small>{t('reported')}</small><b>{m.reported}/{m.total}</b></div>
            <div><small>{t('cow')} {t('fat')}</small><b>{m.fatC || '–'}</b></div>
          </div>
          <div className="dd-grid">
            {TILES.filter(([k]) => allowed.includes(k)).map(([k, I, bg, fg], i) => (
              <motion.button key={k} className="dd-tile" onClick={() => go(k)} initial={{ opacity: 0, y: 14, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: .04 * i + .05, duration: .4, ease: [0.22, 1, 0.36, 1] }} whileTap={{ scale: .95 }}>
                <span style={{ background: bg, color: fg }}><I /></span><em>{t(k)}</em>
              </motion.button>
            ))}
          </div>
          {allowed.includes('receipt') && (
            <button className="dd-alert" onClick={() => go('receipt')}>
              <span><FlaskConical size={20} /></span>
              <div><b>{en ? 'Quality & pending' : 'गुणवत्ता व बाकी संस्था'}</b><small>{m.rejToday.length} {en ? 'cans rejected (7 days)' : 'कॅन नाकारले (7 दिवस)'} · {m.pending.length} {t('pending')}</small></div>
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      </section>
      <div className="stats">
        <Stat icon={Droplets} label={t('todayMilk')} value={<><CountUp to={m.todayL} format={(v) => ltr(v)} /> L</>} sub={`${t('morning')} ${ltr(m.mL)} · ${t('evening')} ${ltr(m.eL)}`} tone="teal" />
        <Stat icon={Milk} label={t('cow')} value={<><CountUp to={m.cowL} format={(v) => ltr(v)} /> L</>} sub={`${t('fat')} ${m.fatC || '–'} · ${t('snf')} ${m.snfC || '–'}`} />
        <Stat icon={Droplet} label={t('buffalo')} value={<><CountUp to={m.bufL} format={(v) => ltr(v)} /> L</>} sub={`${t('fat')} ${m.fatB || '–'} · ${t('snf')} ${m.snfB || '–'}`} />
        <Stat icon={m.pending.length ? Clock : CheckCircle2} label={`${t('reported')} (${t(m.shift)})`} value={`${m.reported}/${m.total}`} sub={m.pending.length ? `${m.pending.length} ${t('pending')}` : '✓'} tone={m.pending.length ? 'amber' : 'green'} />
      </div>
      <div className="grid2">
        <Card title={<><BarChart3 size={18} color="var(--brand)" />{t('last7') + ' – ' + t('litres')}</>}><Bars data={m.trend} fmt={(v) => (v / 1000).toFixed(1) + 'k'} /></Card>
        <Card title={<><Clock size={18} color="var(--butter)" />{t('pending') + ' – ' + t(m.shift)}</>} right={<button className="btn small" onClick={() => go('receipt')}>{t('receipt')} <ArrowRight /></button>}>
          {m.pending.length ? <ul className="list">{m.pending.slice(0, 6).map((s) => <li key={s.id}><b>{s.code}</b> {s.name}<small>{s.village} · {s.phone}</small></li>)}{m.pending.length > 6 && <li><button className="btn small" onClick={() => go('receipt')}>+{m.pending.length - 6} {en ? 'more' : 'आणखी'}</button></li>}</ul> : <Empty text={en ? 'All societies reported ✓' : 'सर्व संस्थांचे दूध आले ✓'} />}
        </Card>
        <Card title={<><Trophy size={18} color="var(--butter)" />{t('top') + ' (3 ' + (en ? 'days' : 'दिवस') + ')'}</>}>
          <table className="tbl"><tbody>{m.top.map(([id, q], i) => <tr key={id}><td><Badge tone={i === 0 ? 'amber' : ''}>#{i + 1}</Badge> <b>{name(id)?.code}</b> {name(id)?.name}</td><td className="r"><b>{ltr(q)}</b> L</td></tr>)}</tbody></table>
        </Card>
        <Card title={<><TrendingDown size={18} color="var(--red)" />{t('falling')}</>}>
          {m.falling.length ? <table className="tbl"><tbody>{m.falling.map((x) => <tr key={x.s.id}><td><b>{x.s.code}</b> {x.s.name}</td><td className="r"><Badge tone="red">{x.chg.toFixed(1)}%</Badge></td></tr>)}</tbody></table> : <Empty text={en ? 'No society is falling ✓' : 'कोणत्याही संस्थेचे दूध घटत नाही ✓'} />}
        </Card>
        <Card title={<><Truck size={18} color="var(--brand)" />{t('gainLoss') + ' (' + (en ? 'yesterday' : 'काल') + ')'}</>} right={<button className="btn small" onClick={() => go('routes')}>{t('routes')} <ArrowRight /></button>}>
          <table className="tbl"><thead><tr><th>{t('route')}</th><th className="r">{t('society')}</th><th className="r">Plant</th><th className="r">±</th></tr></thead>
            <tbody>{m.gl.map((g) => <tr key={g.rt.id}><td><b>{g.rt.code}</b></td><td className="r">{ltr(g.soc)}</td><td className="r">{g.diff === null ? '–' : ltr(g.plant)}</td>
              <td className="r">{g.diff === null ? <Badge tone="amber">{en ? 'not entered' : 'नोंद नाही'}</Badge> : <Badge tone={g.diff < 0 ? 'red' : 'green'}>{g.diff > 0 ? '+' : ''}{ltr(g.diff)}</Badge>}</td></tr>)}</tbody></table>
        </Card>
        <Card title={<><Wallet size={18} color="var(--grass)" />{en ? 'Money position' : 'आर्थिक स्थिती'}</>}>
          <div className="kv"><span>{t('payable')} ({en ? 'unpaid bills' : 'न दिलेली बिले'})</span><b>{inr(m.unpaid)}</b></div>
          <div className="kv"><span>{t('feedDue')}</span><b>{inr(m.feedDue)}</b></div>
          <div className="kv"><span>{t('loanDue')}</span><b>{inr(m.loanDue)}</b></div>
          <div className="kv"><span>{en ? 'Rejected cans (7 days)' : 'नाकारलेले कॅन (7 दिवस)'}</span><b>{m.rejToday.length}</b></div>
          <div className="kv"><span>{en ? 'Last bill period' : 'शेवटचे बिल'}</span><b>{m.lastBill ? `${m.lastBill.start} → ${m.lastBill.end}` : '–'}</b></div>
        </Card>
      </div>
    </div>
  );
}
