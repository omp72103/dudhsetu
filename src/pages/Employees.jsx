import React, { useState } from 'react';
import { Pencil, Trash2, HandCoins, BadgeIndianRupee, Phone } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Modal, Badge, toast, Empty, ask } from '../ui.jsx';
import { uid, today, inr, round2, trashItem, audit, bi } from '../store.js';

const ROLES = { collector: ['संकलन कर्मचारी', 'Collector'], tester: ['टेस्टर', 'Milk tester'], helper: ['हमाल / मदतनीस', 'Helper'], accountant: ['लेखनिक', 'Clerk'], driver: ['चालक', 'Driver'] };

// Dudh Dairy “Employees”: staff, monthly salary, advances and the salary sheet for a month.
export default function Employees({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [month, setMonth] = useState(today().slice(0, 7));
  const [edit, setEdit] = useState(null);
  const [tx, setTx] = useState(null);

  const sheet = data.employees.filter((e) => e.active !== false).map((e) => {
    const m = data.salaryTx.filter((x) => x.employee_id === e.id && x.date.startsWith(month));
    const adv = round2(m.filter((x) => x.kind === 'advance').reduce((a, x) => a + x.amount, 0));
    const paid = round2(m.filter((x) => x.kind === 'salary').reduce((a, x) => a + x.amount, 0));
    const salary = Number(e.salary) || 0;
    return { e, salary, adv, paid, due: round2(salary - adv - paid) };
  });
  const tot = sheet.reduce((a, r) => ({ salary: a.salary + r.salary, adv: a.adv + r.adv, paid: a.paid + r.paid, due: a.due + Math.max(0, r.due) }), { salary: 0, adv: 0, paid: 0, due: 0 });

  const save = () => {
    if (!edit.name) return toast(en ? 'Enter name' : 'नाव टाका');
    const rec = { ...edit, salary: Number(edit.salary) || 0 };
    update((d) => { const i = d.employees.findIndex((x) => x.id === rec.id); if (i >= 0) { audit(d, user.name, 'edit', 'employee', d.employees[i], rec); d.employees[i] = rec; } else d.employees.push({ ...rec, id: uid(), active: true }); });
    setEdit(null); toast(t('saved'));
  };
  const saveTx = () => {
    const amt = Number(tx.amount); if (!(amt > 0)) return toast(en ? 'Enter amount' : 'रक्कम टाका');
    update((d) => { d.salaryTx.push({ id: uid(), employee_id: tx.e.id, date: tx.date, kind: tx.kind, amount: round2(amt), note: tx.note }); audit(d, user.name, tx.kind, 'employee', null, { name: tx.e.name, amount: amt }); });
    setTx(null); toast(t('saved'));
  };
  const del = async (e) => {
    if (!await ask(en ? `Remove ${bi(e.name, en)}? You can restore from Deleted records.` : `${bi(e.name, en)} काढायचे? हटवलेल्या नोंदींमधून परत आणता येईल.`)) return;
    update((d) => trashItem(d, 'employees', e.id, user, e.name));
  };
  const role = (r) => (ROLES[r] ? ROLES[r][en ? 1 : 0] : r);

  return (
    <div className="page">
      <div className="page-h"><h2>{t('employees')}</h2>
        <div className="row gap"><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <button className="btn primary" onClick={() => setEdit({ name: '', phone: '', role: 'collector', salary: '', join_date: today(), address: '' })}>+ {en ? 'Employee' : 'कर्मचारी'}</button></div></div>
      <div className="stats">
        <div className="stat teal"><div className="stat-l">{en ? 'Monthly salary' : 'मासिक पगार'}</div><div className="stat-v">{inr(tot.salary)}</div><div className="stat-s">{sheet.length} {en ? 'staff' : 'कर्मचारी'}</div></div>
        <div className="stat amber"><div className="stat-l">{en ? 'Advances' : 'उचल'}</div><div className="stat-v">{inr(tot.adv)}</div></div>
        <div className="stat green"><div className="stat-l">{en ? 'Paid' : 'दिलेला पगार'}</div><div className="stat-v">{inr(tot.paid)}</div></div>
        <div className="stat red"><div className="stat-l">{en ? 'Still to pay' : 'देणे बाकी'}</div><div className="stat-v">{inr(tot.due)}</div></div>
      </div>
      <Card title={(en ? 'Salary sheet – ' : 'पगार पत्रक – ') + month}>
        {sheet.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Employee' : 'कर्मचारी'}</th><th>{en ? 'Role' : 'काम'}</th><th className="r">{en ? 'Salary' : 'पगार'}</th><th className="r">{en ? 'Advance' : 'उचल'}</th><th className="r">{en ? 'Paid' : 'दिले'}</th><th className="r">{en ? 'Balance' : 'बाकी'}</th><th></th></tr></thead>
          <tbody>{sheet.map((r) => (
            <tr key={r.e.id}>
              <td><b>{bi(r.e.name, en)}</b>{r.e.phone && <div className="muted small"><Phone size={12} /> {r.e.phone}</div>}</td>
              <td>{role(r.e.role)}</td><td className="r">{inr(r.salary)}</td><td className="r">{r.adv ? inr(r.adv) : '–'}</td><td className="r">{r.paid ? inr(r.paid) : '–'}</td>
              <td className="r">{r.due <= 0 ? <Badge tone="green">{en ? 'Settled' : 'पूर्ण'}</Badge> : <b>{inr(r.due)}</b>}</td>
              <td className="actions">
                <button className="btn tiny" onClick={() => setTx({ e: r.e, kind: 'advance', amount: '', date: today(), note: '' })}><HandCoins size={15} /> {en ? 'Advance' : 'उचल'}</button>
                <button className="btn tiny" onClick={() => setTx({ e: r.e, kind: 'salary', amount: r.due > 0 ? String(r.due) : '', date: today(), note: month })}><BadgeIndianRupee size={15} /> {en ? 'Pay' : 'पगार'}</button>
                <button className="btn tiny" aria-label={t('edit')} onClick={() => setEdit({ ...r.e })}><Pencil size={15} /></button>
                <button className="btn tiny" aria-label={t('del')} onClick={() => del(r.e)}><Trash2 size={15} /></button></td>
            </tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      {edit && (
        <Modal title={en ? 'Employee' : 'कर्मचारी'} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={en ? 'Name' : 'नाव'} wide><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={en ? 'Phone' : 'फोन'}><input inputMode="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={en ? 'Monthly salary ₹' : 'मासिक पगार ₹'}><Num value={edit.salary} step="1" onChange={(v) => setEdit({ ...edit, salary: v })} /></Field>
            <Field label={en ? 'Role' : 'काम'} wide><select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{Object.keys(ROLES).map((k) => <option key={k} value={k}>{role(k)}</option>)}</select></Field>
            <Field label={en ? 'Joined on' : 'रुजू दिनांक'}><input type="date" value={edit.join_date} onChange={(e) => setEdit({ ...edit, join_date: e.target.value })} /></Field>
            <Field label={en ? 'Address' : 'पत्ता'}><input value={edit.address || ''} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {tx && (
        <Modal title={(tx.kind === 'advance' ? (en ? 'Advance – ' : 'उचल – ') : (en ? 'Salary payment – ' : 'पगार – ')) + bi(tx.e.name, en)} onClose={() => setTx(null)} footer={<><button className="btn" onClick={() => setTx(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveTx}>{t('save')}</button></>}>
          <Seg options={[{ value: 'advance', label: en ? 'Advance' : 'उचल' }, { value: 'salary', label: en ? 'Salary' : 'पगार' }]} value={tx.kind} onChange={(v) => setTx({ ...tx, kind: v })} />
          <div className="form-grid">
            <Field label={t('amount') + ' ₹'}><Num value={tx.amount} step="1" onChange={(v) => setTx({ ...tx, amount: v })} /></Field>
            <Field label={t('date')}><input type="date" value={tx.date} onChange={(e) => setTx({ ...tx, date: e.target.value })} /></Field>
            <Field label={en ? 'Note' : 'टीप'} wide><input value={tx.note} onChange={(e) => setTx({ ...tx, note: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
