import React, { useMemo, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Stat, Bars, Badge, Seg, Empty } from '../ui.jsx';
import { today, addDays, round2, ltr, inr, feedOutstanding, loanOutstanding, qualityStatus } from '../store.js';

export default function Passbook({ data, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const en = lang === 'en';
  const [tab, setTab] = useState('milk');
  const s = data.societies.find((x) => x.id === user.society_id);
  const rec = useMemo(() => data.receipts.filter((r) => r.society_id === s.id).sort((a, b) => (a.date + a.shift < b.date + b.shift ? 1 : -1)), [data, s.id]);
  const ok = rec.filter((r) => !r.rejected);
  const last10 = ok.filter((r) => r.date >= addDays(today(), -9));
  const trend = [...Array(7)].map((_, i) => { const d = addDays(today(), i - 6); return { label: d.slice(8), value: round2(ok.filter((r) => r.date === d).reduce((a, r) => a + r.qty, 0)) }; });
  const bills = data.bills.filter((b) => b.society_id === s.id).sort((a, b) => (a.end < b.end ? 1 : -1));
  const notices = data.notices.filter((n) => n.to === 'all' || n.society_id === s.id);
  const loanDue = round2(data.loans.filter((l) => l.society_id === s.id && l.status === 'active').reduce((a, l) => a + loanOutstanding(data, l), 0));
  const feeds = data.feedSales.filter((f) => f.society_id === s.id);

  return (
    <div className="page">
      <div className="page-h"><h2>{t('passbook')}</h2><span className="muted">{s.code} · {s.name} · {s.village}</span></div>
      <div className="stats">
        <Stat label={en ? 'Milk (10 days)' : 'दूध (10 दिवस)'} value={ltr(last10.reduce((a, r) => a + r.qty, 0)) + ' L'} sub={inr(last10.reduce((a, r) => a + r.amount, 0))} tone="teal" />
        <Stat label={en ? 'Last bill (net)' : 'शेवटचे बिल (निव्वळ)'} value={bills[0] ? inr(bills[0].net) : '–'} sub={bills[0] ? `${bills[0].start} → ${bills[0].end} · ${bills[0].paid ? (en ? 'Paid' : 'दिले') : (en ? 'Pending' : 'बाकी')}` : ''} tone="green" />
        <Stat label={t('feedDue')} value={inr(feedOutstanding(data, s.id))} tone="amber" />
        <Stat label={t('loanDue')} value={inr(loanDue)} />
      </div>
      {notices.length > 0 && <Card title={t('notices')}>{notices.slice(0, 3).map((n) => <div key={n.id} className="notice"><b>{n.title}</b><p>{n.message}</p><small className="muted">{n.date}</small></div>)}</Card>}
      <Seg big options={[{ value: 'milk', label: en ? 'Milk' : 'दूध' }, { value: 'bills', label: en ? 'Bills' : 'बिले' }, { value: 'feed', label: t('feed') }]} value={tab} onChange={setTab} />
      {tab === 'milk' && <>
        <Card title={t('last7')}><Bars data={trend} fmt={(v) => Math.round(v)} /></Card>
        <Card>{rec.length ? <div className="tbl-wrap"><table className="tbl"><thead><tr><th>{t('date')}</th><th></th><th className="r">L</th><th className="r">{t('fat')}</th><th className="r">{t('snf')}</th><th className="r">{t('amount')}</th></tr></thead>
          <tbody>{rec.slice(0, 60).map((r) => <tr key={r.id} className={r.rejected ? 'rej' : ''}><td className="nowrap">{r.date.slice(8)}/{r.date.slice(5, 7)} {r.shift === 'morning' ? (en ? 'AM' : 'स') : (en ? 'PM' : 'सं')}</td><td><span className={'animal-tag ' + r.animal}>{t(r.animal)}</span></td><td className="r">{ltr(r.qty)}</td>
            <td className="r"><span className={'q-' + qualityStatus(data, r.animal, r.fat, r.snf)}>{r.fat}</span></td><td className="r">{r.snf}</td><td className="r">{r.rejected ? <Badge tone="red">{t('rejected')}</Badge> : inr(r.amount)}</td></tr>)}</tbody></table></div> : <Empty />}</Card>
      </>}
      {tab === 'bills' && <Card>{bills.length ? bills.map((b) => (
        <div key={b.id} className="bill-row"><div><b>{b.start} → {b.end}</b><div className="muted small">{ltr(b.litres)} L · {t('gross')} {inr(b.gross + b.bonus)} · {t('deductions')} {inr(b.deductions)}</div></div>
          <div className="r"><b>{inr(b.net)}</b><div>{b.paid ? <Badge tone="green">{en ? 'Paid' : 'दिले'}</Badge> : <Badge tone="amber">{en ? 'Pending' : 'बाकी'}</Badge>}</div></div></div>)) : <Empty text={en ? 'No bills yet' : 'अजून बिले नाहीत'} />}</Card>}
      {tab === 'feed' && <Card>{feeds.length ? <table className="tbl"><tbody>{feeds.map((f) => <tr key={f.id}><td>{f.date}</td><td>{data.feeds.find((x) => x.id === f.feed_id)?.name}</td><td className="r">{f.qty}</td><td className="r">{inr(f.total)}</td><td>{f.payment === 'udhar' ? <Badge tone="amber">{en ? 'Credit' : 'उधार'}</Badge> : <Badge tone="green">{en ? 'Cash' : 'रोख'}</Badge>}</td></tr>)}</tbody></table> : <Empty />}</Card>}
    </div>
  );
}
