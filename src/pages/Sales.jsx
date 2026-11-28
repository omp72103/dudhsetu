import React, { useMemo, useState } from 'react';
import { Factory, Contact, User, Trash2, Wand2, CheckCircle2, MessageCircle } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Modal, Badge, SocietyPicker, toast, Empty, ask } from '../ui.jsx';
import { uid, today, inr, ltr, round2, currentShift, sanghRate, saleRate, trashItem, audit, logMsg, waLink, bi } from '../store.js';

// Dudh Dairy “Sales”: milk sold to the sangh (FAT/SNF priced from the sangh rate sheet),
// to local customers, and to members – cash (रोख) or credit (उधार).
export default function Sales({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [tab, setTab] = useState('sangh');
  const [date, setDate] = useState(today());
  const [form, setForm] = useState(null);
  const cust = (id) => data.customers.find((c) => c.id === id);
  const mem = (id) => data.societies.find((m) => m.id === id);
  const sangh = (id) => data.sanghs.find((g) => g.id === id);

  // Day position: collected vs sold
  const day = useMemo(() => {
    const coll = data.receipts.filter((r) => r.date === date && !r.rejected);
    const sold = data.sales.filter((s) => s.date === date);
    const sum = (arr) => round2(arr.reduce((a, x) => a + x.qty, 0));
    const collected = sum(coll); const toSangh = sum(sold.filter((s) => s.type === 'sangh')); const local = sum(sold.filter((s) => s.type !== 'sangh'));
    return { collected, toSangh, local, balance: round2(collected - toSangh - local), amount: round2(sold.reduce((a, x) => a + x.amount, 0)) };
  }, [data, date]);

  const blank = (type) => ({ type, date, shift: currentShift(), animal: 'cow', qty: '', fat: '', snf: '', rate: '', payment: type === 'sangh' ? 'udhar' : 'rokh', sangh_id: data.sanghs[0]?.id || '', customer_id: '', member_id: '' });
  const autoRate = (f) => (f.type === 'sangh' ? sanghRate(data, f.sangh_id, f.animal, Number(f.fat), Number(f.snf), f.date) : saleRate(data, f.animal));
  const rateOf = (f) => (f.rate !== '' && f.rate != null ? Number(f.rate) : autoRate(f));
  // Fill the sangh dispatch from the shift's collection minus local sales (weighted FAT/SNF)
  const fillFromCollection = () => {
    const rs = data.receipts.filter((r) => r.date === form.date && r.shift === form.shift && r.animal === form.animal && !r.rejected);
    const q = rs.reduce((a, r) => a + r.qty, 0);
    if (!q) return toast(en ? 'No collection for this shift' : 'या पाळीचे संकलन नाही');
    const local = data.sales.filter((s) => s.date === form.date && s.shift === form.shift && s.animal === form.animal && s.type !== 'sangh').reduce((a, s) => a + s.qty, 0);
    setForm({ ...form, qty: String(round2(q - local)), fat: String(round2(rs.reduce((a, r) => a + r.fat * r.qty, 0) / q)), snf: String(round2(rs.reduce((a, r) => a + r.snf * r.qty, 0) / q)), rate: '' });
  };
  const save = () => {
    const f = form; const qty = Number(f.qty);
    if (!(qty > 0)) return toast(en ? 'Enter litres' : 'लिटर टाका');
    if (f.type === 'sangh' && (!f.sangh_id || !(Number(f.fat) > 0))) return toast(en ? 'Select sangh and enter FAT/SNF' : 'संघ निवडा व फॅट/एस.एन.एफ टाका');
    if (f.type === 'customer' && !f.customer_id) return toast(en ? 'Select customer' : 'ग्राहक निवडा');
    if (f.type === 'member' && !f.member_id) return toast(en ? 'Select member' : 'सभासद निवडा');
    const rate = rateOf(f);
    const rec = { id: f.id || uid(), type: f.type, date: f.date, shift: f.shift, animal: f.animal, qty, rate, amount: round2(qty * rate), payment: f.payment };
    if (f.type === 'sangh') Object.assign(rec, { sangh_id: f.sangh_id, fat: Number(f.fat), snf: Number(f.snf) || 0, received: !!f.received });
    if (f.type === 'customer') rec.customer_id = f.customer_id;
    if (f.type === 'member') rec.member_id = f.member_id;
    update((d) => { const i = d.sales.findIndex((x) => x.id === rec.id); if (i >= 0) { audit(d, user.name, 'edit', 'sale', d.sales[i], rec); d.sales[i] = rec; } else d.sales.push(rec); });
    setForm(null); toast(t('saved'));
  };
  const del = async (x) => {
    if (!await ask(en ? 'Delete this sale? You can restore it from Deleted records.' : 'ही विक्री काढायची? हटवलेल्या नोंदींमधून परत आणता येईल.')) return;
    update((d) => trashItem(d, 'sales', x.id, user, `${x.date} · ${ltr(x.qty)} L · ${inr(x.amount)}`));
  };
  const toggleReceived = (x) => update((d) => { const s = d.sales.find((y) => y.id === x.id); s.received = !s.received; s.received_on = s.received ? today() : null; });
  const slip = (x) => {
    const who = x.type === 'customer' ? cust(x.customer_id) : mem(x.member_id);
    const text = `${data.settings.sangh_name_mr}\n${x.date} · ${t(x.shift)} · ${t(x.animal)}\n${ltr(x.qty)} L × ₹${x.rate} = ${inr(x.amount)} (${x.payment === 'udhar' ? 'उधार' : 'रोख'})\n— DudhSetu`;
    update((d) => logMsg(d, { to: who?.name, phone: who?.phone, kind: 'sale', text }));
    window.open(waLink(who?.phone, text), '_blank');
  };

  const rows = data.sales.filter((s) => s.type === tab).sort((a, b) => (a.date === b.date ? (a.shift < b.shift ? 1 : -1) : a.date < b.date ? 1 : -1));
  const pendingSangh = round2(data.sales.filter((s) => s.type === 'sangh' && !s.received).reduce((a, s) => a + s.amount, 0));
  const tabs = [{ value: 'sangh', label: en ? 'To sangh' : 'संघाला' }, { value: 'customer', label: en ? 'To customers' : 'ग्राहकांना' }, { value: 'member', label: en ? 'To members' : 'सभासदांना' }];

  return (
    <div className="page">
      <div className="page-h"><h2>{t('sales')}</h2>
        <div className="row gap"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="btn primary" onClick={() => setForm(blank(tab))}>+ {en ? 'New sale' : 'नवीन विक्री'}</button></div></div>
      <div className="stats">
        <div className="stat teal"><div className="stat-l">{en ? 'Collected' : 'संकलन'}</div><div className="stat-v">{ltr(day.collected)} L</div><div className="stat-s">{date}</div></div>
        <div className="stat"><div className="stat-l">{en ? 'To sangh' : 'संघाला'}</div><div className="stat-v">{ltr(day.toSangh)} L</div></div>
        <div className="stat"><div className="stat-l">{en ? 'Local sale' : 'स्थानिक विक्री'}</div><div className="stat-v">{ltr(day.local)} L</div></div>
        <div className={'stat ' + (Math.abs(day.balance) > 5 ? 'amber' : 'green')}><div className="stat-l">{en ? 'Balance in hand' : 'शिल्लक दूध'}</div><div className="stat-v">{ltr(day.balance)} L</div><div className="stat-s">{en ? 'collected − sold' : 'संकलन − विक्री'}</div></div>
      </div>
      <Seg big options={tabs} value={tab} onChange={setTab} />
      {tab === 'sangh' && <p className="muted">{en ? 'Receivable from sangh (not yet received):' : 'संघाकडून येणे (अजून न मिळालेले):'} <b>{inr(pendingSangh)}</b></p>}
      <Card>
        {rows.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('date')}</th><th>{tab === 'sangh' ? (en ? 'Sangh' : 'संघ') : tab === 'customer' ? t('customers') : t('society')}</th><th>{t('shift')}</th><th className="r">L</th>
            {tab === 'sangh' && <th className="r">{t('fat')} / {t('snf')}</th>}<th className="r">{t('rate')}</th><th className="r">{t('amount')}</th><th></th><th></th></tr></thead>
          <tbody>{rows.slice(0, 120).map((x) => (
            <tr key={x.id}>
              <td>{x.date}</td>
              <td>{x.type === 'sangh' ? bi(sangh(x.sangh_id)?.name, en) || '–' : x.type === 'customer' ? bi(cust(x.customer_id)?.name, en) || '–' : <><b>{mem(x.member_id)?.code}</b> {mem(x.member_id)?.name}</>}</td>
              <td>{t(x.shift)} · {t(x.animal)}</td><td className="r">{ltr(x.qty)}</td>
              {tab === 'sangh' && <td className="r">{x.fat} / {x.snf}</td>}
              <td className="r">₹{Number(x.rate).toFixed(2)}</td><td className="r"><b>{inr(x.amount)}</b></td>
              <td>{x.type === 'sangh'
                ? <button className={'btn tiny ' + (x.received ? 'ok' : '')} onClick={() => toggleReceived(x)}>{x.received ? <><CheckCircle2 size={14} /> {en ? 'Received' : 'मिळाले'}</> : (en ? 'Mark received' : 'मिळाले म्हणून नोंदवा')}</button>
                : x.payment === 'udhar' ? <Badge tone="amber">{en ? 'Credit' : 'उधार'}</Badge> : <Badge tone="green">{en ? 'Cash' : 'रोख'}</Badge>}</td>
              <td className="actions">
                {x.type !== 'sangh' && <button className="btn tiny" aria-label="WhatsApp" onClick={() => slip(x)}><MessageCircle size={15} /></button>}
                <button className="btn tiny" aria-label={t('edit')} onClick={() => setForm({ ...x, fat: String(x.fat ?? ''), snf: String(x.snf ?? ''), qty: String(x.qty), rate: String(x.rate) })}>{t('edit')}</button>
                <button className="btn tiny" aria-label={t('del')} onClick={() => del(x)}><Trash2 size={15} /></button></td>
            </tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>

      {form && (
        <Modal title={(form.id ? t('edit') + ' – ' : '') + (form.type === 'sangh' ? (en ? 'Sale to sangh' : 'संघाला विक्री') : form.type === 'customer' ? (en ? 'Sale to customer' : 'ग्राहक विक्री') : (en ? 'Sale to member' : 'सभासद विक्री'))}
          onClose={() => setForm(null)} footer={<><button className="btn" onClick={() => setForm(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          {!form.id && <Seg options={[{ value: 'sangh', label: <><Factory size={15} /> {en ? 'Sangh' : 'संघ'}</> }, { value: 'customer', label: <><Contact size={15} /> {en ? 'Customer' : 'ग्राहक'}</> }, { value: 'member', label: <><User size={15} /> {t('society')}</> }]} value={form.type} onChange={(v) => setForm({ ...blank(v), date: form.date, shift: form.shift })} />}
          <div className="form-grid">
            <Field label={t('date')}><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label={t('shift')}><Seg options={[{ value: 'morning', label: t('morning') }, { value: 'evening', label: t('evening') }]} value={form.shift} onChange={(v) => setForm({ ...form, shift: v })} /></Field>
            <Field label={en ? 'Milk' : 'दूध'} wide><Seg options={[{ value: 'cow', label: t('cow') }, { value: 'buffalo', label: t('buffalo') }]} value={form.animal} onChange={(v) => setForm({ ...form, animal: v, rate: '' })} /></Field>
            {form.type === 'sangh' && <Field label={en ? 'Sangh' : 'संघ'} wide><select value={form.sangh_id} onChange={(e) => setForm({ ...form, sangh_id: e.target.value, rate: '' })}>{data.sanghs.map((g) => <option key={g.id} value={g.id}>{bi(g.name, en)}</option>)}</select></Field>}
            {form.type === 'customer' && <Field label={en ? 'Customer' : 'ग्राहक'} wide><select value={form.customer_id} onChange={(e) => { const c = cust(e.target.value); setForm({ ...form, customer_id: e.target.value, animal: c?.animal || form.animal, qty: form.qty || String(c?.daily_quantity || ''), payment: 'udhar', rate: '' }); }}>
              <option value="">{en ? '– select –' : '– निवडा –'}</option>{data.customers.map((c) => <option key={c.id} value={c.id}>{bi(c.name, en)}</option>)}</select></Field>}
            {form.type === 'member' && <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={form.member_id} onChange={(v) => setForm({ ...form, member_id: v })} /></Field>}
            <Field label={en ? 'Litres' : 'लिटर'}><Num value={form.qty} onChange={(v) => setForm({ ...form, qty: v })} /></Field>
            {form.type === 'sangh' && <><Field label={t('fat')}><Num value={form.fat} step="0.1" onChange={(v) => setForm({ ...form, fat: v, rate: '' })} /></Field>
              <Field label={t('snf')}><Num value={form.snf} step="0.1" onChange={(v) => setForm({ ...form, snf: v, rate: '' })} /></Field></>}
            <Field label={t('rate') + ' ₹'}><Num value={form.rate} placeholder={String(autoRate(form) || '')} onChange={(v) => setForm({ ...form, rate: v })} /></Field>
          </div>
          {form.type === 'sangh' && <button className="btn" onClick={fillFromCollection}><Wand2 size={16} /> {en ? 'Fill from this shift’s collection' : 'या पाळीच्या संकलनातून भरा'}</button>}
          {form.type !== 'sangh' && <Seg big options={[{ value: 'rokh', label: en ? 'Cash' : 'रोख' }, { value: 'udhar', label: form.type === 'member' ? (en ? 'Credit – deduct in bill' : 'उधार – बिलातून कपात') : (en ? 'Credit' : 'उधार') }]} value={form.payment} onChange={(v) => setForm({ ...form, payment: v })} />}
          <div className="calc"><div><small>{t('rate')}</small><b>₹{rateOf(form).toFixed(2)}</b></div><div><small>{t('amount')}</small><b>{inr((Number(form.qty) || 0) * rateOf(form))}</b></div></div>
        </Modal>
      )}
    </div>
  );
}
