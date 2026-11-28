import React, { useMemo, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { MessageCircle, Eye, Printer, Landmark, Check, RefreshCw } from 'lucide-react';
import { Card, Field, Modal, Badge, toast, Empty, ask } from '../ui.jsx';
import { buildBill, uid, today, addDays, inr, ltr, round2, downloadCSV, waLink, audit, logMsg } from '../store.js';

// Default cycles: 1-10, 11-20, 21-end of month (10-day) or 1-15 / 16-end (15-day) or monthly
export function cycleFor(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  const last = new Date(y, m + 1, 0).getDate();
  const iso = (n) => `${y}-${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
  if (days >= 28) return [iso(1), iso(last)];
  if (days === 15) return day <= 15 ? [iso(1), iso(15)] : [iso(16), iso(last)];
  if (day <= 10) return [iso(1), iso(10)];
  if (day <= 20) return [iso(11), iso(20)];
  return [iso(21), iso(last)];
}

export default function Billing({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [range, setRange] = useState(() => cycleFor(today(), Number(data.settings.bill_days)));
  const [start, end] = range;
  const [view, setView] = useState(null);
  const saved = data.bills.filter((b) => b.start === start && b.end === end);
  const preview = useMemo(() => data.societies.filter((s) => s.active !== false).map((s) => buildBill(data, s, start, end)).filter((b) => b.entries > 0), [data, start, end]);
  const shown = saved.length ? saved : preview;
  const tot = shown.reduce((a, b) => ({ l: a.l + b.litres, g: a.g + b.gross + b.bonus, d: a.d + b.deductions, n: a.n + b.net }), { l: 0, g: 0, d: 0, n: 0 });

  const generate = async () => {
    if (saved.length && !await ask(lang === 'en' ? 'Bills already exist for this period. Regenerate? Old recoveries will be reversed.' : 'या कालावधीची बिले आधीच आहेत. पुन्हा तयार करायची? जुनी कपात परत केली जाईल.')) return;
    update((d) => {
      const old = d.bills.filter((b) => b.start === start && b.end === end);
      const oldIds = new Set(old.map((b) => b.id));
      d.recoveries = d.recoveries.filter((r) => !oldIds.has(r.bill_id));
      d.bills = d.bills.filter((b) => !oldIds.has(b.id));
      d.societies.filter((s) => s.active !== false).forEach((s) => {
        const b = buildBill(d, s, start, end);
        if (!b.entries) return;
        const id = uid();
        d.bills.push({ ...b, id, created_at: new Date().toISOString(), paid: false });
        b.lines.forEach((l) => {
          if (l.kind === 'feed' || l.kind === 'loan' || l.kind === 'sale') d.recoveries.push({ id: uid(), bill_id: id, society_id: s.id, kind: l.kind, loan_id: l.loan_id || null, sale_id: l.sale_id || null, amount: l.amount, date: end });
        });
      });
      d.loans.forEach((l) => { const rec = d.recoveries.filter((r) => r.loan_id === l.id).reduce((a, r) => a + r.amount, 0); l.status = rec >= l.amount - 0.01 ? 'completed' : 'active'; });
      audit(d, user.name, 'generate', 'bills', null, { start, end });
    });
    toast(lang === 'en' ? 'Bills saved' : 'बिले जतन झाली');
  };
  const markPaid = (b, paid) => update((d) => { const x = d.bills.find((y) => y.id === b.id); x.paid = paid; x.paid_on = paid ? today() : null; });
  const bankFile = () => downloadCSV(`bank_payment_${start}_${end}`, saved.filter((b) => b.net > 0).map((b) => {
    const s = data.societies.find((x) => x.id === b.society_id) || {};
    return { society_code: s.code, society_name: s.name, bank: s.bank, account_no: s.account, ifsc: s.ifsc, amount: b.net.toFixed(2), narration: `Milk bill ${start} to ${end}` };
  }));
  const billText = (b) => `${data.settings.sangh_name_mr}\n${b.society_code} ${b.society_name}\n${t('period')}: ${b.start} → ${b.end}\n${t('litres')}: ${ltr(b.litres)}\n${t('gross')}: ${inr(b.gross)}\n${t('bonus')}: ${inr(b.bonus)}\n${b.lines.map((l) => `${l.label}: -${inr(l.amount)}`).join('\n')}\n${t('net')}: ${inr(b.net)}\n— DudhSetu`;

  return (
    <div className="page">
      <div className="page-h"><h2>{t('billing')}</h2>
        <div className="row gap wrap">
          <button className="btn" onClick={() => setRange(cycleFor(addDays(start, -1), Number(data.settings.bill_days)))}>←</button>
          <input type="date" value={start} onChange={(e) => setRange([e.target.value, end])} />
          <input type="date" value={end} onChange={(e) => setRange([start, e.target.value])} />
          <button className="btn" onClick={() => setRange(cycleFor(addDays(end, 1), Number(data.settings.bill_days)))}>→</button>
        </div>
      </div>
      <div className="stats">
        <div className="stat teal"><div className="stat-l">{t('litres')}</div><div className="stat-v">{ltr(tot.l)}</div><div className="stat-s">{shown.length} {t('societies')}</div></div>
        <div className="stat"><div className="stat-l">{t('gross')} + {t('bonus')}</div><div className="stat-v">{inr(tot.g)}</div></div>
        <div className="stat amber"><div className="stat-l">{t('deductions')}</div><div className="stat-v">{inr(tot.d)}</div></div>
        <div className="stat green"><div className="stat-l">{t('net')}</div><div className="stat-v">{inr(tot.n)}</div></div>
      </div>
      <Card title={saved.length ? (lang === 'en' ? 'Saved bills' : 'जतन केलेली बिले') : (lang === 'en' ? 'Preview (not saved yet)' : 'पूर्वावलोकन (अजून जतन नाही)')}
        right={<>
          <button className="btn primary" onClick={generate}>{saved.length ? <RefreshCw /> : <Check />}{t('generate')}</button>
          {saved.length > 0 && <button className="btn" onClick={bankFile}><Landmark /> {lang === 'en' ? 'Bank file' : 'बँक फाइल'}</button>}
          <button className="btn" onClick={() => window.print()}><Printer /> {t('print')}</button>
        </>}>
        {shown.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('society')}</th><th className="r">{t('litres')}</th><th className="r hide-sm">{t('fat')} {t('cow')}/{t('buffalo')}</th><th className="r">{t('gross')}</th><th className="r hide-sm">{t('bonus')}</th><th className="r">{t('deductions')}</th><th className="r">{t('net')}</th><th></th></tr></thead>
          <tbody>{shown.map((b) => (
            <tr key={b.society_id}>
              <td><b>{b.society_code}</b> <span className="hide-sm">{b.society_name}</span></td>
              <td className="r">{ltr(b.litres)}</td>
              <td className="r hide-sm">{b.avg_fat_cow || '–'} / {b.avg_fat_buf || '–'}</td>
              <td className="r">{inr(b.gross)}</td><td className="r hide-sm">{inr(b.bonus)}</td>
              <td className="r">{b.deductions ? '-' + inr(b.deductions) : '–'}</td>
              <td className="r"><b>{inr(b.net)}</b></td>
              <td className="actions">
                <button className="btn tiny" onClick={() => setView(b)}><Eye /></button>
                {b.id && <button className={'btn tiny' + (b.paid ? ' ok' : '')} onClick={() => markPaid(b, !b.paid)}>{b.paid ? '✓ ' + (lang === 'en' ? 'Paid' : 'दिले') : '₹'}</button>}
              </td>
            </tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      {view && (
        <Modal title={`${view.society_code} ${view.society_name}`} onClose={() => setView(null)}
          footer={<><a className="btn" target="_blank" rel="noreferrer" href={waLink(data.societies.find((s) => s.id === view.society_id)?.phone, billText(view))} onClick={() => update((d) => logMsg(d, { to: `${view.society_code} ${view.society_name}`, phone: data.societies.find((s) => s.id === view.society_id)?.phone, kind: 'bill', text: billText(view) }))}><MessageCircle /> {t('share')}</a><button className="btn primary" onClick={() => window.print()}><Printer /> {t('print')}</button></>}>
          <div className="bill print-area">
            <div className="bill-h"><b>{data.settings.sangh_name_mr}</b><div>{data.settings.sangh_name} · {data.settings.address}</div>
              <div>{lang === 'en' ? 'Society milk bill' : 'संस्था दूध बिल'} · {t('period')} {view.start} → {view.end}</div></div>
            <div className="kv"><span>{t('society')}</span><b>{view.society_code} {view.society_name}</b></div>
            <div className="kv"><span>{t('cow')} L · {t('fat')}/{t('snf')}</span><b>{ltr(view.cow_litres)} · {view.avg_fat_cow}/{view.avg_snf_cow}</b></div>
            <div className="kv"><span>{t('buffalo')} L · {t('fat')}/{t('snf')}</span><b>{ltr(view.buffalo_litres)} · {view.avg_fat_buf}/{view.avg_snf_buf}</b></div>
            <div className="kv"><span>{t('gross')}</span><b>{inr(view.gross)}</b></div>
            <div className="kv"><span>{t('bonus')} (₹{data.settings.bonus_per_litre}/L)</span><b>+{inr(view.bonus)}</b></div>
            {view.lines.map((l, i) => <div className="kv" key={i}><span>{l.label}</span><b>-{inr(l.amount)}</b></div>)}
            <div className="kv total"><span>{t('net')}</span><b>{inr(view.net)}</b></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
