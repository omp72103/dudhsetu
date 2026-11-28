import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil, Copy } from 'lucide-react';
import { Card, Field, Num, Seg, Modal, Badge, toast } from '../ui.jsx';
import { uid, today, calcRate, round2, audit } from '../store.js';

export default function Rates({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(data.rateCharts.find((r) => r.active)?.id || data.rateCharts[0]?.id);
  const chart = data.rateCharts.find((r) => r.id === view);

  const save = () => {
    const e = edit;
    const rec = { ...e, base_fat: Number(e.base_fat), base_snf: Number(e.base_snf), base_rate: Number(e.base_rate), fat_step: Number(e.fat_step), snf_step: Number(e.snf_step), min_rate: Number(e.min_rate) || 0 };
    if (!rec.base_rate) return toast(lang === 'en' ? 'Enter base rate' : 'मूळ दर टाका');
    update((d) => {
      const i = d.rateCharts.findIndex((r) => r.id === e.id);
      if (i >= 0) { audit(d, user.name, 'edit', 'rate_chart', d.rateCharts[i], rec); d.rateCharts[i] = rec; } else d.rateCharts.push({ ...rec, id: uid() });
    });
    setEdit(null); toast(t('saved'));
  };
  const grid = (c) => {
    if (!c) return null;
    const fats = c.animal === 'cow' ? [3.0, 3.2, 3.4, 3.5, 3.6, 3.8, 4.0, 4.2, 4.5, 5.0] : [5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];
    const snfs = c.animal === 'cow' ? [8.0, 8.2, 8.3, 8.4, 8.5, 8.6, 8.8, 9.0] : [8.5, 8.7, 8.9, 9.0, 9.1, 9.3, 9.5];
    return (
      <div className="tbl-wrap"><table className="tbl grid-tbl">
        <thead><tr><th>{t('fat')} ↓ / {t('snf')} →</th>{snfs.map((s) => <th key={s} className="r">{s.toFixed(1)}</th>)}</tr></thead>
        <tbody>{fats.map((f) => <tr key={f}><th>{f.toFixed(1)}</th>{snfs.map((s) => <td key={s} className={'r' + (f === c.base_fat && s === c.base_snf ? ' base' : '')}>{calcRate(c, f, s).toFixed(2)}</td>)}</tr>)}</tbody>
      </table></div>
    );
  };

  return (
    <div className="page">
      <div className="page-h"><h2>{t('rates')}</h2>
        <button className="btn primary" onClick={() => setEdit({ name: '', animal: 'cow', effective_date: today(), base_fat: 3.5, base_snf: 8.5, base_rate: 38, fat_step: 0.3, snf_step: 0.3, min_rate: 0, active: true })}>+ {t('add')}</button></div>
      <p className="muted">{lang === 'en'
        ? 'Formula charts: base rate at a base FAT/SNF, plus or minus a fixed amount for each 0.1 point. The newest active chart on or before a date is used.'
        : 'सूत्र दर पत्रक: मूळ फॅट/एस.एन.एफ वर मूळ दर, प्रत्येक 0.1 पॉइंटला ठराविक रक्कम वाढ/घट. त्या तारखेपर्यंतचे सर्वात नवीन सक्रिय पत्रक लागू होते.'}</p>
      <Card>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{lang === 'en' ? 'Chart' : 'पत्रक'}</th><th></th><th>{lang === 'en' ? 'From' : 'लागू'}</th><th className="r">{lang === 'en' ? 'Base' : 'मूळ'}</th><th className="r">₹/0.1 {t('fat')}</th><th className="r">₹/0.1 {t('snf')}</th><th></th><th></th></tr></thead>
          <tbody>{[...data.rateCharts].sort((a, b) => (a.effective_date < b.effective_date ? 1 : -1)).map((r) => (
            <tr key={r.id} className={view === r.id ? 'sel' : ''} onClick={() => setView(r.id)}>
              <td><b>{r.name || '–'}</b></td><td><span className={'animal-tag ' + r.animal}>{t(r.animal)}</span></td><td>{r.effective_date}</td>
              <td className="r">₹{r.base_rate} @ {r.base_fat}/{r.base_snf}</td><td className="r">{r.fat_step}</td><td className="r">{r.snf_step}</td>
              <td>{r.active ? <Badge tone="green">{lang === 'en' ? 'Active' : 'सक्रिय'}</Badge> : <Badge>{lang === 'en' ? 'Off' : 'बंद'}</Badge>}</td>
              <td className="actions"><button className="btn tiny" onClick={(e) => { e.stopPropagation(); setEdit({ ...r }); }}><Pencil /></button>
                <button className="btn tiny" onClick={(e) => { e.stopPropagation(); setEdit({ ...r, id: undefined, name: r.name + ' (new)', effective_date: today() }); }}><Copy /></button></td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      {chart && <Card title={`${chart.name} – ${lang === 'en' ? 'rate grid (₹/litre)' : 'दर तक्ता (₹/लिटर)'}`}>{grid(chart)}</Card>}
      {edit && (
        <Modal title={edit.id ? t('edit') : t('add')} onClose={() => setEdit(null)} footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <Seg big options={[{ value: 'cow', label: t('cow'), cls: 'cow' }, { value: 'buffalo', label: t('buffalo'), cls: 'buf' }]} value={edit.animal}
            onChange={(v) => setEdit({ ...edit, animal: v, ...(edit.id ? {} : v === 'cow' ? { base_fat: 3.5, base_snf: 8.5, base_rate: 38 } : { base_fat: 6.0, base_snf: 9.0, base_rate: 52 }) })} />
          <div className="form-grid">
            <Field label={lang === 'en' ? 'Chart name' : 'पत्रकाचे नाव'} wide><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Effective from' : 'लागू दिनांक'}><input type="date" value={edit.effective_date} onChange={(e) => setEdit({ ...edit, effective_date: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Base rate ₹/L' : 'मूळ दर ₹/लि.'}><Num value={edit.base_rate} onChange={(v) => setEdit({ ...edit, base_rate: v })} /></Field>
            <Field label={lang === 'en' ? 'Base FAT' : 'मूळ फॅट'}><Num value={edit.base_fat} step="0.1" onChange={(v) => setEdit({ ...edit, base_fat: v })} /></Field>
            <Field label={lang === 'en' ? 'Base SNF' : 'मूळ एस.एन.एफ'}><Num value={edit.base_snf} step="0.1" onChange={(v) => setEdit({ ...edit, base_snf: v })} /></Field>
            <Field label={'₹ / 0.1 ' + t('fat')}><Num value={edit.fat_step} onChange={(v) => setEdit({ ...edit, fat_step: v })} /></Field>
            <Field label={'₹ / 0.1 ' + t('snf')}><Num value={edit.snf_step} onChange={(v) => setEdit({ ...edit, snf_step: v })} /></Field>
            <Field label={lang === 'en' ? 'Minimum rate ₹' : 'किमान दर ₹'}><Num value={edit.min_rate} onChange={(v) => setEdit({ ...edit, min_rate: v })} /></Field>
            <label className="field"><span>&nbsp;</span><span><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> {lang === 'en' ? 'Active' : 'सक्रिय'}</span></label>
          </div>
          <div className="calc"><div><small>{lang === 'en' ? 'Example' : 'उदाहरण'} {edit.animal === 'cow' ? '4.0/8.5' : '7.0/9.0'}</small><b>₹{calcRate({ ...edit, base_fat: Number(edit.base_fat), base_snf: Number(edit.base_snf) }, edit.animal === 'cow' ? 4.0 : 7.0, edit.animal === 'cow' ? 8.5 : 9.0)}</b></div></div>
        </Modal>
      )}
    </div>
  );
}
