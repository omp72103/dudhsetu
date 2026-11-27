import React, { useMemo } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Stat, Bars, Badge, Empty } from '../ui.jsx';
import { today, addDays, ltr, inr, round2, currentShift, feedOutstanding, loanOutstanding } from '../store.js';

export default function Dashboard({ data, go }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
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

  return (
    <div className="page">
      <div className="page-h"><h2>{t('dashboard')}</h2><span className="muted">{new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : 'mr-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
      <div className="quick">
        <button className="qbtn" onClick={() => go('receipt')}>🥛<span>{t('receipt')}</span></button>
        <button className="qbtn" onClick={() => go('billing')}>🧾<span>{t('billing')}</span></button>
        <button className="qbtn" onClick={() => go('feed')}>🌾<span>{t('feed')}</span></button>
        <button className="qbtn" onClick={() => go('reports')}>📑<span>{t('reports')}</span></button>
      </div>
      <div className="stats">
        <Stat label={t('todayMilk')} value={ltr(m.todayL) + ' L'} sub={`${t('morning')} ${ltr(m.mL)} · ${t('evening')} ${ltr(m.eL)}`} tone="teal" />
        <Stat label={t('cow')} value={ltr(m.cowL) + ' L'} sub={`${t('fat')} ${m.fatC || '–'} · ${t('snf')} ${m.snfC || '–'}`} />
        <Stat label={t('buffalo')} value={ltr(m.bufL) + ' L'} sub={`${t('fat')} ${m.fatB || '–'} · ${t('snf')} ${m.snfB || '–'}`} />
        <Stat label={`${t('reported')} (${t(m.shift)})`} value={`${m.reported}/${m.total}`} sub={m.pending.length ? `${m.pending.length} ${t('pending')}` : '✓'} tone={m.pending.length ? 'amber' : 'green'} />
      </div>
      <div className="grid2">
        <Card title={t('last7') + ' – ' + t('litres')}><Bars data={m.trend} fmt={(v) => (v / 1000).toFixed(1) + 'k'} /></Card>
        <Card title={t('pending') + ' – ' + t(m.shift)} right={<button className="btn small" onClick={() => go('receipt')}>{t('receipt')} →</button>}>
          {m.pending.length ? <ul className="list">{m.pending.map((s) => <li key={s.id}><b>{s.code}</b> {s.name}<small>{s.village} · {s.phone}</small></li>)}</ul> : <Empty text={lang === 'en' ? 'All societies reported ✓' : 'सर्व संस्थांचे दूध आले ✓'} />}
        </Card>
        <Card title={t('top') + ' (3 ' + (lang === 'en' ? 'days' : 'दिवस') + ')'}>
          <table className="tbl"><tbody>{m.top.map(([id, q]) => <tr key={id}><td><b>{name(id)?.code}</b> {name(id)?.name}</td><td className="r">{ltr(q)} L</td></tr>)}</tbody></table>
        </Card>
        <Card title={t('falling')}>
          {m.falling.length ? <table className="tbl"><tbody>{m.falling.map((x) => <tr key={x.s.id}><td><b>{x.s.code}</b> {x.s.name}</td><td className="r"><Badge tone="red">{x.chg.toFixed(1)}%</Badge></td></tr>)}</tbody></table> : <Empty />}
        </Card>
        <Card title={t('gainLoss') + ' (' + (lang === 'en' ? 'yesterday' : 'काल') + ')'} right={<button className="btn small" onClick={() => go('routes')}>{t('routes')} →</button>}>
          <table className="tbl"><thead><tr><th>{t('route')}</th><th className="r">{t('society')}</th><th className="r">Plant</th><th className="r">±</th></tr></thead>
            <tbody>{m.gl.map((g) => <tr key={g.rt.id}><td>{g.rt.code}</td><td className="r">{ltr(g.soc)}</td><td className="r">{g.diff === null ? '–' : ltr(g.plant)}</td>
              <td className="r">{g.diff === null ? <Badge tone="amber">{lang === 'en' ? 'not entered' : 'नोंद नाही'}</Badge> : <Badge tone={g.diff < 0 ? 'red' : 'green'}>{g.diff > 0 ? '+' : ''}{ltr(g.diff)}</Badge>}</td></tr>)}</tbody></table>
        </Card>
        <Card title={lang === 'en' ? 'Money position' : 'आर्थिक स्थिती'}>
          <div className="kv"><span>{t('payable')} ({lang === 'en' ? 'unpaid bills' : 'न दिलेली बिले'})</span><b>{inr(m.unpaid)}</b></div>
          <div className="kv"><span>{t('feedDue')}</span><b>{inr(m.feedDue)}</b></div>
          <div className="kv"><span>{t('loanDue')}</span><b>{inr(m.loanDue)}</b></div>
          <div className="kv"><span>{lang === 'en' ? 'Rejected cans (7 days)' : 'नाकारलेले कॅन (7 दिवस)'}</span><b>{m.rejToday.length}</b></div>
          <div className="kv"><span>{lang === 'en' ? 'Last bill period' : 'शेवटचे बिल'}</span><b>{m.lastBill ? `${m.lastBill.start} → ${m.lastBill.end}` : '–'}</b></div>
        </Card>
      </div>
    </div>
  );
}
