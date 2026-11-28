import React, { useState } from 'react';
import { Pencil, Trash2, Factory } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Modal, Badge, toast, Empty, ask } from '../ui.jsx';
import { uid, today, inr, ltr, round2, calcRate, trashItem, audit, bi } from '../store.js';

// Dudh Dairy “Sanghs” + “Sangh rate sheet”: who the dairy sells to, the rate each sangh pays
// (base rate at base FAT/SNF ± step per 0.1 point), and what is still receivable.
export default function Sanghs({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [g, setG] = useState(null);
  const [rc, setRc] = useState(null);
  const month = today().slice(0, 7);

  const summary = data.sanghs.map((s) => {
    const sales = data.sales.filter((x) => x.type === 'sangh' && x.sangh_id === s.id);
    const m = sales.filter((x) => x.date.startsWith(month));
    return { s, litres: round2(m.reduce((a, x) => a + x.qty, 0)), amount: round2(m.reduce((a, x) => a + x.amount, 0)), pending: round2(sales.filter((x) => !x.received).reduce((a, x) => a + x.amount, 0)) };
  });
  const saveG = () => {
    if (!g.name) return toast(en ? 'Enter name' : 'नाव टाका');
    update((d) => { const i = d.sanghs.findIndex((x) => x.id === g.id); if (i >= 0) d.sanghs[i] = g; else d.sanghs.push({ ...g, id: uid() }); });
    setG(null); toast(t('saved'));
  };
  const saveRc = () => {
    const num = (k) => Number(rc[k]) || 0;
    const rec = { ...rc, base_fat: num('base_fat'), base_snf: num('base_snf'), base_rate: num('base_rate'), fat_step: num('fat_step'), snf_step: num('snf_step'), min_rate: num('min_rate') };
    if (!rec.base_rate) return toast(en ? 'Enter base rate' : 'मूळ दर टाका');
    update((d) => { const i = d.sanghRateCharts.findIndex((x) => x.id === rec.id); if (i >= 0) { audit(d, user.name, 'edit', 'sangh-rate', d.sanghRateCharts[i], rec); d.sanghRateCharts[i] = rec; } else d.sanghRateCharts.push({ ...rec, id: uid() }); });
    setRc(null); toast(t('saved'));
  };
  const delG = async (s) => { if (await ask(en ? 'Remove this sangh?' : 'हा संघ काढायचा?')) update((d) => trashItem(d, 'sanghs', s.id, user, s.name)); };
  const preview = (c) => { const fats = [c.base_fat - 0.4, c.base_fat - 0.2, c.base_fat, c.base_fat + 0.2, c.base_fat + 0.4].map((x) => round2(x)); const snfs = [c.base_snf - 0.2, c.base_snf, c.base_snf + 0.2].map((x) => round2(x)); return { fats, snfs }; };

  return (
    <div className="page">
      <div className="page-h"><h2>{t('sanghs')}</h2>
        <div className="row gap"><button className="btn primary" onClick={() => setRc({ sangh_id: data.sanghs[0]?.id || '', name: '', animal: 'cow', effective_date: today(), base_fat: 3.5, base_snf: 8.5, base_rate: '', fat_step: 0.3, snf_step: 0.3, min_rate: '', active: true })}>+ {en ? 'Sangh rate sheet' : 'संघ दर पत्रक'}</button>
          <button className="btn" onClick={() => setG({ name: '', sangh_number: '', phone: '', address: '' })}>+ {en ? 'Sangh' : 'संघ'}</button></div></div>
      <div className="grid2">
        {summary.map(({ s, litres, amount, pending }) => (
          <Card key={s.id} title={<><Factory size={18} /> {bi(s.name, en)}</>} right={<span className="row gap"><button className="btn tiny" aria-label={t('edit')} onClick={() => setG({ ...s })}><Pencil size={15} /></button><button className="btn tiny" aria-label={t('del')} onClick={() => delG(s)}><Trash2 size={15} /></button></span>}>
            <div className="kv"><span>{en ? 'Sangh no.' : 'संघ क्र.'}</span><b>{s.sangh_number || '–'}</b></div>
            <div className="kv"><span>{en ? 'Sold this month' : 'या महिन्यात विक्री'}</span><b>{ltr(litres)} L · {inr(amount)}</b></div>
            <div className="kv"><span>{en ? 'Receivable' : 'येणे बाकी'}</span><b className={pending > 0 ? 'neg' : ''}>{inr(pending)}</b></div>
          </Card>))}
      </div>
      <Card title={en ? 'Sangh rate sheets' : 'संघ दर पत्रके'}>
        {data.sanghRateCharts.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Sangh' : 'संघ'}</th><th>{en ? 'Milk' : 'दूध'}</th><th>{en ? 'From' : 'पासून'}</th><th className="r">{en ? 'Base FAT/SNF' : 'मूळ फॅट/SNF'}</th><th className="r">{en ? 'Base rate' : 'मूळ दर'}</th><th className="r">{en ? '± per 0.1' : '± प्रति 0.1'}</th><th></th><th></th></tr></thead>
          <tbody>{data.sanghRateCharts.map((c) => (
            <tr key={c.id}><td>{bi(data.sanghs.find((s) => s.id === c.sangh_id)?.name, en) || (en ? 'All sanghs' : 'सर्व संघ')}</td><td>{t(c.animal)}</td><td>{c.effective_date}</td>
              <td className="r">{c.base_fat} / {c.base_snf}</td><td className="r">{inr(c.base_rate)}</td><td className="r">₹{c.fat_step} / ₹{c.snf_step}</td>
              <td>{c.active ? <Badge tone="green">{en ? 'Active' : 'सक्रिय'}</Badge> : <Badge>{en ? 'Off' : 'बंद'}</Badge>}</td>
              <td className="actions"><button className="btn tiny" aria-label={t('edit')} onClick={() => setRc({ ...c })}><Pencil size={15} /></button></td></tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      {g && (
        <Modal title={en ? 'Sangh' : 'संघ'} onClose={() => setG(null)} footer={<><button className="btn" onClick={() => setG(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveG}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={en ? 'Name' : 'नाव'} wide><input value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} /></Field>
            <Field label={en ? 'Sangh no.' : 'संघ क्र.'}><input value={g.sangh_number} onChange={(e) => setG({ ...g, sangh_number: e.target.value })} /></Field>
            <Field label={en ? 'Phone' : 'फोन'}><input value={g.phone} onChange={(e) => setG({ ...g, phone: e.target.value })} /></Field>
            <Field label={en ? 'Address' : 'पत्ता'} wide><input value={g.address} onChange={(e) => setG({ ...g, address: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {rc && (
        <Modal title={en ? 'Sangh rate sheet' : 'संघ दर पत्रक'} onClose={() => setRc(null)} footer={<><button className="btn" onClick={() => setRc(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveRc}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={en ? 'Sangh' : 'संघ'} wide><select value={rc.sangh_id} onChange={(e) => setRc({ ...rc, sangh_id: e.target.value })}><option value="">{en ? 'All sanghs' : 'सर्व संघ'}</option>{data.sanghs.map((s) => <option key={s.id} value={s.id}>{bi(s.name, en)}</option>)}</select></Field>
            <Field label={en ? 'Milk' : 'दूध'} wide><Seg options={[{ value: 'cow', label: t('cow') }, { value: 'buffalo', label: t('buffalo') }]} value={rc.animal} onChange={(v) => setRc({ ...rc, animal: v })} /></Field>
            <Field label={en ? 'Effective from' : 'लागू दिनांक'}><input type="date" value={rc.effective_date} onChange={(e) => setRc({ ...rc, effective_date: e.target.value })} /></Field>
            <Field label={en ? 'Base rate ₹' : 'मूळ दर ₹'}><Num value={rc.base_rate} onChange={(v) => setRc({ ...rc, base_rate: v })} /></Field>
            <Field label={en ? 'Base FAT' : 'मूळ फॅट'}><Num value={rc.base_fat} step="0.1" onChange={(v) => setRc({ ...rc, base_fat: v })} /></Field>
            <Field label={en ? 'Base SNF' : 'मूळ SNF'}><Num value={rc.base_snf} step="0.1" onChange={(v) => setRc({ ...rc, base_snf: v })} /></Field>
            <Field label={en ? '₹ per 0.1 FAT' : 'प्रति 0.1 फॅट ₹'}><Num value={rc.fat_step} onChange={(v) => setRc({ ...rc, fat_step: v })} /></Field>
            <Field label={en ? '₹ per 0.1 SNF' : 'प्रति 0.1 SNF ₹'}><Num value={rc.snf_step} onChange={(v) => setRc({ ...rc, snf_step: v })} /></Field>
            <Field label={en ? 'Minimum rate ₹' : 'किमान दर ₹'}><Num value={rc.min_rate} onChange={(v) => setRc({ ...rc, min_rate: v })} /></Field>
          </div>
          <label className="checks"><input type="checkbox" checked={rc.active} onChange={(e) => setRc({ ...rc, active: e.target.checked })} /> {en ? 'Active' : 'सक्रिय'}</label>
          {Number(rc.base_rate) > 0 && (() => { const c = { ...rc, base_fat: Number(rc.base_fat), base_snf: Number(rc.base_snf), base_rate: Number(rc.base_rate), fat_step: Number(rc.fat_step), snf_step: Number(rc.snf_step), min_rate: Number(rc.min_rate) }; const { fats, snfs } = preview(c); return (
            <div className="tbl-wrap"><table className="tbl grid-tbl"><thead><tr><th>FAT \ SNF</th>{snfs.map((s) => <th key={s} className="r">{s}</th>)}</tr></thead>
              <tbody>{fats.map((f) => <tr key={f}><td><b>{f}</b></td>{snfs.map((s) => <td key={s} className="r">{calcRate(c, f, s).toFixed(2)}</td>)}</tr>)}</tbody></table></div>); })()}
        </Modal>
      )}
    </div>
  );
}
