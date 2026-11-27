import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil } from 'lucide-react';
import { Card, Field, Num, Modal, Badge, SocietyPicker, toast, Empty } from '../ui.jsx';
import { uid, today, inr, round2, loanOutstanding } from '../store.js';

export default function Loans({ data, update }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [edit, setEdit] = useState(null);
  const [pay, setPay] = useState(null);
  const soc = (id) => data.societies.find((s) => s.id === id);

  const save = () => {
    if (!edit.society_id || !(Number(edit.amount) > 0)) return toast(lang === 'en' ? 'Select society and amount' : 'संस्था व रक्कम टाका');
    update((d) => {
      const rec = { ...edit, amount: round2(edit.amount), installment: round2(edit.installment || 0) };
      const i = d.loans.findIndex((l) => l.id === edit.id);
      if (i >= 0) d.loans[i] = rec; else d.loans.push({ ...rec, id: uid(), status: 'active' });
      if (edit.auto && !d.kapatRules.some((k) => k.society_id === edit.society_id && k.category === 'loan'))
        d.kapatRules.push({ id: uid(), society_id: edit.society_id, category: 'loan', mode: 'amount', value: rec.installment, active: true });
    });
    setEdit(null); toast(t('saved'));
  };
  const savePay = () => {
    const amt = round2(pay.amount);
    if (!(amt > 0)) return;
    update((d) => {
      d.recoveries.push({ id: uid(), bill_id: null, society_id: pay.loan.society_id, kind: 'loan', loan_id: pay.loan.id, amount: amt, date: today(), note: 'cash' });
      const l = d.loans.find((x) => x.id === pay.loan.id);
      if (loanOutstanding(d, l) <= 0.01) l.status = 'completed';
    });
    setPay(null); toast(t('saved'));
  };

  return (
    <div className="page">
      <div className="page-h"><h2>{t('loans')}</h2><button className="btn primary" onClick={() => setEdit({ society_id: '', amount: '', installment: '', date: today(), purpose: '', auto: true })}>+ {t('add')}</button></div>
      <Card>
        {data.loans.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('society')}</th><th>{t('date')}</th><th className="hide-sm">{lang === 'en' ? 'Purpose' : 'उद्देश'}</th><th className="r">{lang === 'en' ? 'Loan' : 'कर्ज'}</th><th className="r">{lang === 'en' ? 'Instalment' : 'हप्ता'}</th><th className="r">{t('outstanding')}</th><th></th><th></th></tr></thead>
          <tbody>{data.loans.map((l) => { const out = loanOutstanding(data, l); return (
            <tr key={l.id}><td><b>{soc(l.society_id)?.code}</b> {soc(l.society_id)?.name}</td><td>{l.date}</td><td className="hide-sm">{l.purpose}</td>
              <td className="r">{inr(l.amount)}</td><td className="r">{inr(l.installment)}</td><td className="r"><b>{inr(out)}</b>
                <div className="progress"><div style={{ width: `${Math.min(100, ((l.amount - out) / l.amount) * 100)}%` }} /></div></td>
              <td>{l.status === 'active' ? <Badge tone="amber">{lang === 'en' ? 'Active' : 'चालू'}</Badge> : <Badge tone="green">{lang === 'en' ? 'Closed' : 'पूर्ण'}</Badge>}</td>
              <td className="actions">{l.status === 'active' && <button className="btn tiny" onClick={() => setPay({ loan: l, amount: '' })}>₹</button>}<button className="btn tiny" onClick={() => setEdit({ ...l })}><Pencil /></button></td></tr>); })}</tbody>
        </table></div> : <Empty />}
      </Card>
      {edit && (
        <Modal title={t('loans')} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={edit.society_id} onChange={(v) => setEdit({ ...edit, society_id: v })} /></Field>
          <div className="form-grid">
            <Field label={lang === 'en' ? 'Loan amount ₹' : 'कर्ज रक्कम ₹'}><Num value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} /></Field>
            <Field label={lang === 'en' ? 'Instalment per bill ₹' : 'प्रति बिल हप्ता ₹'}><Num value={edit.installment} onChange={(v) => setEdit({ ...edit, installment: v })} /></Field>
            <Field label={t('date')}><input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Purpose' : 'उद्देश'} wide><input value={edit.purpose} onChange={(e) => setEdit({ ...edit, purpose: e.target.value })} /></Field>
          </div>
          {!edit.id && <label className="checks"><input type="checkbox" checked={!!edit.auto} onChange={(e) => setEdit({ ...edit, auto: e.target.checked })} /> {lang === 'en' ? 'Recover instalment automatically from each bill' : 'प्रत्येक बिलातून हप्ता आपोआप कपात'}</label>}
        </Modal>
      )}
      {pay && (
        <Modal title={lang === 'en' ? 'Cash repayment' : 'रोख परतफेड'} onClose={() => setPay(null)} footer={<><button className="btn" onClick={() => setPay(null)}>{t('cancel')}</button><button className="btn primary" onClick={savePay}>{t('save')}</button></>}>
          <p className="muted">{t('outstanding')}: {inr(loanOutstanding(data, pay.loan))}</p>
          <Field label={t('amount') + ' ₹'}><Num value={pay.amount} onChange={(v) => setPay({ ...pay, amount: v })} autoFocus /></Field>
        </Modal>
      )}
    </div>
  );
}
