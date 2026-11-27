import React, { useMemo } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Stat, Bars, Badge, Empty, CountUp } from '../ui.jsx';
import { motion } from 'framer-motion';
import { Milk, ReceiptText, Wheat, FileBarChart, Droplets, Droplet, Clock, CheckCircle2, BarChart3, ArrowRight, Trophy, TrendingDown, Truck, Wallet } from 'lucide-react';
import { today, addDays, ltr, inr, round2, currentShift, feedOutstanding, loanOutstanding } from '../store.js';

export default function Dashboard({ data, go }) {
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
      <motion.section className="hello" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}>
        <svg className="waves" viewBox="0 0 340 160" aria-hidden="true"><path d="M0 120 C60 90 110 140 170 112 S280 80 340 104 V160 H0Z" fill="#fff" /><path d="M0 140 C70 116 120 156 190 132 S290 108 340 126 V160 H0Z" fill="#fff" opacity=".6" /><circle cx="270" cy="46" r="26" fill="#fde68a" /></svg>
        <h2>{greet} 👋</h2>
        <p>{new Date().toLocaleDateString(en ? 'en-IN' : 'mr-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {en ? data.settings.sangh_name : data.settings.sangh_name_mr}</p>
        <div className="chip-row">
          <span>🥛 {L(m.todayL)} {en ? 'today' : 'आज'}</span>
          <span>✅ {m.reported}/{m.total} {t('reported')}</span>
          <span>🧪 {t('cow')} {m.fatC || '–'}/{m.snfC || '–'}</span>
        </div>
      </motion.section>
      <div className="quick">
        {[['receipt', Milk, en ? 'Enter shift milk' : 'पाळीचे दूध नोंदवा'], ['billing', ReceiptText, en ? '10-day society bills' : '10 दिवसांची बिले'], ['feed', Wheat, en ? 'Stock & sales' : 'साठा व विक्री'], ['reports', FileBarChart, en ? 'Sheets & exports' : 'पत्रके व एक्सपोर्ट']].map(([k, I, sub], i) => (
          <motion.button key={k} className="qbtn" onClick={() => go(k)} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 * i + .1, duration: .45 }}>
            <span className="qi"><I /></span><span>{t(k)}</span><small>{sub}</small>
          </motion.button>
        ))}
      </div>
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
