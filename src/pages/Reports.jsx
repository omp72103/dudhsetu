import React, { useMemo, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Printer, Download } from 'lucide-react';
import { Card, Field, Seg, SocietyPicker, Badge, Empty } from '../ui.jsx';
import { today, addDays, round2, ltr, inr, downloadCSV, feedOutstanding, loanOutstanding, qualityStatus } from '../store.js';

export default function Reports({ data }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [tab, setTab] = useState('daily');
  const [from, setFrom] = useState(addDays(today(), -9));
  const [to, setTo] = useState(today());
  const [date, setDate] = useState(today());
  const [shift, setShift] = useState('morning');
  const [sid, setSid] = useState(data.societies[0]?.id || '');
  const soc = (id) => data.societies.find((s) => s.id === id) || {};
  const rname = (id) => data.routes.find((r) => r.id === id)?.code || '';
  const inRange = (r) => r.date >= from && r.date <= to;

  const report = useMemo(() => {
    if (tab === 'daily') {
      const rows = data.receipts.filter((r) => r.date === date && r.shift === shift)
        .sort((a, b) => (rname(a.route_id) + soc(a.society_id).code).localeCompare(rname(b.route_id) + soc(b.society_id).code, undefined, { numeric: true }))
        .map((r) => ({ [t('route')]: rname(r.route_id), Code: soc(r.society_id).code, [t('society')]: soc(r.society_id).name, [t('cow') + '/' + t('buffalo')]: t(r.animal), [t('cans')]: r.cans, L: r.qty, [t('fat')]: r.fat, [t('snf')]: r.snf, [t('rate')]: r.rate, [t('amount')]: r.amount, [t('reason')]: r.rejected ? t('rejected') + ': ' + r.reason : '' }));
      return { rows, sum: [t('total'), '', '', '', rows.reduce((a, r) => a + (r[t('cans')] || 0), 0), round2(rows.reduce((a, r) => a + (r[t('reason')] ? 0 : r.L), 0)), '', '', '', round2(rows.reduce((a, r) => a + r[t('amount')], 0)), ''] };
    }
    if (tab === 'ledger') {
      const rows = data.receipts.filter((r) => r.society_id === sid && inRange(r)).sort((a, b) => (a.date + a.shift).localeCompare(b.date + b.shift))
        .map((r) => ({ [t('date')]: r.date, [t('shift')]: t(r.shift), [t('cow') + '/' + t('buffalo')]: t(r.animal), L: r.qty, [t('fat')]: r.fat, [t('snf')]: r.snf, [t('rate')]: r.rate, [t('amount')]: r.amount, [t('reason')]: r.rejected ? r.reason : '' }));
      return { rows, sum: [t('total'), '', '', round2(rows.reduce((a, r) => a + (r[t('reason')] ? 0 : r.L), 0)), '', '', '', round2(rows.reduce((a, r) => a + r[t('amount')], 0)), ''] };
    }
    if (tab === 'quality') {
      const rows = data.societies.map((s) => {
        const rec = data.receipts.filter((r) => r.society_id === s.id && inRange(r));
        const ok = rec.filter((r) => !r.rejected);
        const w = (k, a) => { const arr = ok.filter((r) => r.animal === a); const q = arr.reduce((x, r) => x + r.qty, 0); return q ? round2(arr.reduce((x, r) => x + r[k] * r.qty, 0) / q) : ''; };
        const low = ok.filter((r) => qualityStatus(data, r.animal, r.fat, r.snf) !== 'ok').length;
        return { Code: s.code, [t('society')]: s.name, [`${t('cow')} ${t('fat')}`]: w('fat', 'cow'), [`${t('cow')} ${t('snf')}`]: w('snf', 'cow'), [`${t('buffalo')} ${t('fat')}`]: w('fat', 'buffalo'), [`${t('buffalo')} ${t('snf')}`]: w('snf', 'buffalo'), [lang === 'en' ? 'Below norm' : 'कमी गुणवत्ता']: low, [t('rejected')]: rec.filter((r) => r.rejected).length };
      });
      return { rows };
    }
    if (tab === 'outstanding') {
      const rows = data.societies.map((s) => ({ Code: s.code, [t('society')]: s.name, [t('feedDue')]: feedOutstanding(data, s.id),
        [t('loanDue')]: round2(data.loans.filter((l) => l.society_id === s.id && l.status === 'active').reduce((a, l) => a + loanOutstanding(data, l), 0)),
        [lang === 'en' ? 'Unpaid bills' : 'न दिलेली बिले']: round2(data.bills.filter((b) => b.society_id === s.id && !b.paid).reduce((a, b) => a + b.net, 0)) }));
      return { rows };
    }
    if (tab === 'subsidy') {
      const s = data.settings;
      const rows = data.societies.map((so) => {
        const cow = data.receipts.filter((r) => r.society_id === so.id && inRange(r) && !r.rejected && r.animal === 'cow');
        const elig = cow.filter((r) => r.fat >= s.min_fat_cow && r.snf >= s.min_snf_cow);
        const l = round2(elig.reduce((a, r) => a + r.qty, 0));
        return { Code: so.code, [t('society')]: so.name, [lang === 'en' ? 'Farmers' : 'सभासद']: so.farmers, [`${t('cow')} L`]: round2(cow.reduce((a, r) => a + r.qty, 0)),
          [lang === 'en' ? `Eligible L (≥${s.min_fat_cow}/${s.min_snf_cow})` : `पात्र लि. (≥${s.min_fat_cow}/${s.min_snf_cow})`]: l, [lang === 'en' ? `Subsidy ₹${s.subsidy_per_litre}/L` : `अनुदान ₹${s.subsidy_per_litre}/लि.`]: round2(l * s.subsidy_per_litre),
          Bank: so.bank, Account: so.account, IFSC: so.ifsc };
      });
      return { rows };
    }
    if (tab === 'audit') {
      return { rows: data.audit.slice(0, 300).map((a) => ({ [lang === 'en' ? 'When' : 'केव्हा']: a.at.replace('T', ' ').slice(0, 16), [lang === 'en' ? 'Who' : 'कोणी']: a.user, [lang === 'en' ? 'Action' : 'क्रिया']: a.action, [lang === 'en' ? 'Record' : 'नोंद']: a.entity,
        [lang === 'en' ? 'Before' : 'आधी']: a.before ? `${a.before.qty ?? a.before.name ?? ''} ${a.before.fat ?? ''} ${a.before.amount ?? ''}` : '', [lang === 'en' ? 'After' : 'नंतर']: a.after ? `${a.after.qty ?? a.after.name ?? a.after.start ?? ''} ${a.after.fat ?? ''} ${a.after.amount ?? a.after.end ?? ''}` : '' })) };
    }
    return { rows: [] };
  }, [tab, data, from, to, date, shift, sid, lang]);

  const tabs = [['daily', t('dailySheet')], ['ledger', t('ledger')], ['quality', t('qualityReport')], ['outstanding', t('outstanding')], ['subsidy', t('subsidy')], ['audit', t('audit')]];
  const cols = report.rows[0] ? Object.keys(report.rows[0]) : [];
  const isMoney = (c) => [t('amount'), t('feedDue'), t('loanDue')].includes(c) || /₹|bills|बिले/.test(c);

  return (
    <div className="page">
      <div className="page-h"><h2>{t('reports')}</h2>
        <div className="row gap no-print"><button className="btn" onClick={() => downloadCSV(`${tab}_${today()}`, report.rows)}><Download /> {t('exportCsv')}</button><button className="btn" onClick={() => window.print()}><Printer /> {t('print')}</button></div></div>
      <div className="tabbar no-print">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      <Card>
        <div className="row gap wrap filters no-print">
          {tab === 'daily' ? <><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /><Seg options={[{ value: 'morning', label: t('morning') }, { value: 'evening', label: t('evening') }]} value={shift} onChange={setShift} /></>
            : tab !== 'outstanding' && tab !== 'audit' && <><Field label={t('from')}><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label={t('to')}><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field></>}
          {tab === 'ledger' && <div className="grow"><SocietyPicker societies={data.societies} value={sid} onChange={setSid} /></div>}
        </div>
        <div className="print-title">{data.settings.sangh_name_mr} — {tabs.find((x) => x[0] === tab)[1]} {tab === 'daily' ? `${date} ${t(shift)}` : tab === 'ledger' ? `${soc(sid).code} ${soc(sid).name} ${from} → ${to}` : `${from} → ${to}`}</div>
        {tab === 'subsidy' && <p className="muted small">{lang === 'en' ? 'Society-level litres eligible for the state cow-milk subsidy. Farmer-wise details come from each society’s own records.' : 'राज्य गाय दूध अनुदानासाठी पात्र संस्था निहाय लिटर. शेतकरी निहाय तपशील संस्थेच्या नोंदीतून.'}</p>}
        {report.rows.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr>{cols.map((c) => <th key={c} className={typeof report.rows[0][c] === 'number' ? 'r' : ''}>{c}</th>)}</tr></thead>
          <tbody>{report.rows.map((r, i) => <tr key={i} className={r[t('reason')] ? 'rej' : ''}>{cols.map((c) => <td key={c} className={typeof r[c] === 'number' ? 'r' : ''}>{typeof r[c] === 'number' && isMoney(c) ? inr(r[c]) : r[c]}</td>)}</tr>)}</tbody>
          {report.sum && <tfoot><tr>{report.sum.map((v, i) => <td key={i} className={typeof v === 'number' ? 'r' : ''}><b>{typeof v === 'number' ? (i === report.sum.length - 2 ? inr(v) : ltr(v)) : v}</b></td>)}</tr></tfoot>}
        </table></div> : <Empty />}
      </Card>
    </div>
  );
}
