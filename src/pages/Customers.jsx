import React, { useState } from 'react';
import { Pencil, Trash2, Wallet, BookOpen, MessageCircle, Phone } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Modal, toast, Empty, ask } from '../ui.jsx';
import { uid, today, inr, ltr, round2, customerOutstanding, trashItem, audit, logMsg, waLink, bi } from '../store.js';

// Dudh Dairy “Customers”: local buyers with a daily quantity, credit balance, payments and ledger.
export default function Customers({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [edit, setEdit] = useState(null);
  const [pay, setPay] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [q, setQ] = useState('');

  const list = data.customers.map((c) => {
    const sales = data.sales.filter((s) => s.type === 'customer' && s.customer_id === c.id);
    const month = today().slice(0, 7);
    return { c, due: customerOutstanding(data, c.id), monthL: round2(sales.filter((s) => s.date.startsWith(month)).reduce((a, s) => a + s.qty, 0)) };
  }).filter((x) => !q || x.c.name.toLowerCase().includes(q.toLowerCase()) || (x.c.phone || '').includes(q));
  const totalDue = round2(list.reduce((a, x) => a + Math.max(0, x.due), 0));

  const save = () => {
    if (!edit.name) return toast(en ? 'Enter name' : 'नाव टाका');
    const rec = { ...edit, daily_quantity: Number(edit.daily_quantity) || 0 };
    update((d) => { const i = d.customers.findIndex((x) => x.id === rec.id); if (i >= 0) { audit(d, user.name, 'edit', 'customer', d.customers[i], rec); d.customers[i] = rec; } else d.customers.push({ ...rec, id: uid() }); });
    setEdit(null); toast(t('saved'));
  };
  const savePay = () => {
    const amt = Number(pay.amount); if (!(amt > 0)) return toast(en ? 'Enter amount' : 'रक्कम टाका');
    update((d) => d.custPayments.push({ id: uid(), customer_id: pay.c.id, date: pay.date, amount: round2(amt), note: pay.note }));
    setPay(null); toast(t('saved'));
  };
  const del = async (c) => {
    if (!await ask(en ? `Delete ${bi(c.name, en)}? You can restore from Deleted records.` : `${bi(c.name, en)} काढायचे? हटवलेल्या नोंदींमधून परत आणता येईल.`)) return;
    update((d) => trashItem(d, 'customers', c.id, user, c.name));
  };
  const remind = (x) => {
    const text = en ? `${data.settings.sangh_name}\nDear ${bi(x.c.name, true)}, your milk balance is ${inr(x.due)}. Please pay at the dairy.\n— DudhSetu`
      : `${data.settings.sangh_name_mr}\n${bi(x.c.name, false)}, आपली दूध बाकी ${inr(x.due)} आहे. कृपया डेअरीत भरणा करा.\n— DudhSetu`;
    update((d) => logMsg(d, { to: x.c.name, phone: x.c.phone, kind: 'reminder', text }));
    window.open(waLink(x.c.phone, text), '_blank');
  };
  const led = ledger && [
    ...data.sales.filter((s) => s.type === 'customer' && s.customer_id === ledger.id).map((s) => ({ date: s.date, text: `${t(s.shift)} · ${t(s.animal)} · ${ltr(s.qty)} L × ₹${s.rate}`, dr: s.payment === 'udhar' ? s.amount : 0, cash: s.payment === 'rokh' })),
    ...data.custPayments.filter((p) => p.customer_id === ledger.id).map((p) => ({ date: p.date, text: (en ? 'Payment' : 'भरणा') + (p.note ? ' · ' + p.note : ''), cr: p.amount })),
  ].sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <div className="page">
      <div className="page-h"><h2>{t('customers')}</h2>
        <div className="row gap"><input className="search" placeholder={en ? 'Search name or phone' : 'नाव किंवा फोन शोधा'} value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn primary" onClick={() => setEdit({ name: '', phone: '', address: '', daily_quantity: '', animal: 'cow' })}>+ {en ? 'Customer' : 'ग्राहक'}</button></div></div>
      <div className="stats">
        <div className="stat teal"><div className="stat-l">{t('customers')}</div><div className="stat-v">{data.customers.length}</div></div>
        <div className="stat"><div className="stat-l">{en ? 'Daily milk' : 'रोजचे दूध'}</div><div className="stat-v">{ltr(data.customers.reduce((a, c) => a + (Number(c.daily_quantity) || 0), 0))} L</div></div>
        <div className="stat red"><div className="stat-l">{t('outstanding')}</div><div className="stat-v">{inr(totalDue)}</div></div>
      </div>
      <Card>
        {list.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Customer' : 'ग्राहक'}</th><th>{en ? 'Phone' : 'फोन'}</th><th className="r">{en ? 'Daily' : 'रोज'}</th><th className="r">{en ? 'This month' : 'या महिन्यात'}</th><th className="r">{t('outstanding')}</th><th></th></tr></thead>
          <tbody>{list.map((x) => (
            <tr key={x.c.id}>
              <td><b>{bi(x.c.name, en)}</b><div className="muted small">{x.c.address}</div></td>
              <td>{x.c.phone ? <a href={'tel:' + x.c.phone}><Phone size={13} /> {x.c.phone}</a> : '–'}</td>
              <td className="r">{ltr(x.c.daily_quantity)} L · {t(x.c.animal || 'cow')}</td><td className="r">{ltr(x.monthL)} L</td>
              <td className="r"><b className={x.due > 0 ? 'neg' : ''}>{inr(x.due)}</b></td>
              <td className="actions">
                <button className="btn tiny" onClick={() => setPay({ c: x.c, amount: x.due > 0 ? String(x.due) : '', date: today(), note: '' })}><Wallet size={15} /> {en ? 'Payment' : 'भरणा'}</button>
                <button className="btn tiny" aria-label={en ? 'Ledger' : 'खतावणी'} onClick={() => setLedger(x.c)}><BookOpen size={15} /></button>
                {x.due > 0 && <button className="btn tiny" aria-label="WhatsApp" onClick={() => remind(x)}><MessageCircle size={15} /></button>}
                <button className="btn tiny" aria-label={t('edit')} onClick={() => setEdit({ ...x.c })}><Pencil size={15} /></button>
                <button className="btn tiny" aria-label={t('del')} onClick={() => del(x.c)}><Trash2 size={15} /></button></td>
            </tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      {edit && (
        <Modal title={en ? 'Customer' : 'ग्राहक'} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={en ? 'Name' : 'नाव'} wide><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={en ? 'Phone' : 'फोन'}><input inputMode="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={en ? 'Daily litres' : 'रोजचे लिटर'}><Num value={edit.daily_quantity} onChange={(v) => setEdit({ ...edit, daily_quantity: v })} /></Field>
            <Field label={en ? 'Address' : 'पत्ता'} wide><input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></Field>
            <Field label={en ? 'Milk' : 'दूध'} wide><Seg options={[{ value: 'cow', label: t('cow') }, { value: 'buffalo', label: t('buffalo') }]} value={edit.animal || 'cow'} onChange={(v) => setEdit({ ...edit, animal: v })} /></Field>
          </div>
        </Modal>
      )}
      {pay && (
        <Modal title={(en ? 'Payment – ' : 'भरणा – ') + bi(pay.c.name, en)} onClose={() => setPay(null)} footer={<><button className="btn" onClick={() => setPay(null)}>{t('cancel')}</button><button className="btn primary" onClick={savePay}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={t('amount') + ' ₹'}><Num value={pay.amount} onChange={(v) => setPay({ ...pay, amount: v })} autoFocus /></Field>
            <Field label={t('date')}><input type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
            <Field label={en ? 'Note' : 'टीप'} wide><input value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} placeholder={en ? 'Cash / UPI' : 'रोख / UPI'} /></Field>
          </div>
        </Modal>
      )}
      {ledger && (
        <Modal title={(en ? 'Ledger – ' : 'खतावणी – ') + bi(ledger.name, en)} onClose={() => setLedger(null)}>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>{t('date')}</th><th>{en ? 'Details' : 'तपशील'}</th><th className="r">{en ? 'Credit sale' : 'उधार'}</th><th className="r">{en ? 'Paid' : 'जमा'}</th><th className="r">{en ? 'Balance' : 'बाकी'}</th></tr></thead>
            <tbody>{(() => { let bal = 0; return led.map((r, i) => { bal = round2(bal + (r.dr || 0) - (r.cr || 0)); return <tr key={i}><td>{r.date}</td><td>{r.text}{r.cash ? ' · ' + (en ? 'cash' : 'रोख') : ''}</td><td className="r">{r.dr ? inr(r.dr) : '–'}</td><td className="r">{r.cr ? inr(r.cr) : '–'}</td><td className="r"><b>{inr(bal)}</b></td></tr>; }); })()}</tbody>
          </table></div>
        </Modal>
      )}
    </div>
  );
}
