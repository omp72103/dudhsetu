import React, { useMemo, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil } from 'lucide-react';
import { Card, Field, Num, Seg, Modal, Badge, toast, Empty } from '../ui.jsx';
import { uid, today, addDays, round2, ltr, currentShift, audit } from '../store.js';

// kg of fat/SNF in a lot (milk density ~1.03 kg/L)
const kg = (l, pct) => round2(l * 1.03 * pct / 100);

export default function RoutesPage({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [date, setDate] = useState(addDays(today(), -1));
  const [edit, setEdit] = useState(null);
  const [routeEdit, setRouteEdit] = useState(null);

  const rows = useMemo(() => data.routes.flatMap((rt) => ['morning', 'evening'].map((shift) => {
    const rec = data.receipts.filter((r) => r.route_id === rt.id && r.date === date && r.shift === shift && !r.rejected);
    const q = round2(rec.reduce((a, r) => a + r.qty, 0));
    const fatKg = round2(rec.reduce((a, r) => a + kg(r.qty, r.fat), 0));
    const snfKg = round2(rec.reduce((a, r) => a + kg(r.qty, r.snf), 0));
    const d = data.dispatches.find((x) => x.route_id === rt.id && x.date === date && x.shift === shift);
    const pq = d?.plant_qty || 0;
    return { rt, shift, q, fatKg, snfKg, n: new Set(rec.map((r) => r.society_id)).size, d,
      dq: d ? round2(pq - q) : null, dfat: d ? round2(kg(pq, d.plant_fat) - fatKg) : null, dsnf: d ? round2(kg(pq, d.plant_snf) - snfKg) : null };
  })), [data, date]);

  const saveDispatch = () => {
    const e = edit;
    if (!(Number(e.plant_qty) > 0)) return toast(lang === 'en' ? 'Enter litres received at plant' : 'प्लांटवर आलेले लिटर टाका');
    update((d) => {
      const rec = { ...e, plant_qty: round2(e.plant_qty), plant_fat: round2(e.plant_fat || 0), plant_snf: round2(e.plant_snf || 0) };
      const i = d.dispatches.findIndex((x) => x.id === e.id);
      if (i >= 0) { audit(d, user.name, 'edit', 'dispatch', d.dispatches[i], rec); d.dispatches[i] = rec; } else d.dispatches.push({ ...rec, id: uid() });
    });
    setEdit(null); toast(t('saved'));
  };
  const saveRoute = () => {
    if (!routeEdit.code) return;
    update((d) => { const i = d.routes.findIndex((x) => x.id === routeEdit.id); if (i >= 0) d.routes[i] = routeEdit; else d.routes.push({ ...routeEdit, id: uid() }); });
    setRouteEdit(null); toast(t('saved'));
  };
  const tone = (v) => (v === null ? 'amber' : v < 0 ? 'red' : 'green');
  const fmt = (v) => (v === null ? '–' : (v > 0 ? '+' : '') + ltr(v));

  return (
    <div className="page">
      <div className="page-h"><h2>{t('routes')}</h2>
        <div className="row gap"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          {user.role === 'admin' && <button className="btn" onClick={() => setRouteEdit({ code: '', name: '', vehicle: '', driver: '', supervisor: '' })}>+ {t('route')}</button>}</div></div>
      <p className="muted">{lang === 'en' ? 'Compare what societies poured on each route with what reached the plant. Negative = loss on the way.' : 'प्रत्येक मार्गावरील संस्थांचे दूध व प्लांटवर पोहोचलेले दूध यांची तुलना. उणे = वाटेत घट.'}</p>
      <Card>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('route')}</th><th>{t('shift')}</th><th className="r">{lang === 'en' ? 'Societies' : 'संस्था'}</th><th className="r">{t('society')} L</th><th className="r">Plant L</th><th className="r">± L</th><th className="r">± FAT kg</th><th className="r">± SNF kg</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.rt.id + r.shift}>
              <td><b>{r.rt.code}</b><div className="muted small">{r.rt.vehicle}</div></td>
              <td>{t(r.shift)}</td><td className="r">{r.n}</td><td className="r">{ltr(r.q)}</td>
              <td className="r">{r.d ? ltr(r.d.plant_qty) : '–'}</td>
              <td className="r"><Badge tone={tone(r.dq)}>{fmt(r.dq)}</Badge></td>
              <td className="r">{fmt(r.dfat)}</td><td className="r">{fmt(r.dsnf)}</td>
              <td className="actions"><button className="btn tiny" onClick={() => setEdit(r.d ? { ...r.d } : { route_id: r.rt.id, date, shift: r.shift, tanker: r.rt.vehicle, plant_qty: '', plant_fat: '', plant_snf: '', note: '' })}>{r.d ? '✎' : '+ Plant'}</button></td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      <Card title={lang === 'en' ? 'Routes & vehicles' : 'मार्ग व वाहने'}>
        {data.routes.length ? <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Code</th><th>{lang === 'en' ? 'Name' : 'नाव'}</th><th>{lang === 'en' ? 'Vehicle' : 'वाहन'}</th><th>{lang === 'en' ? 'Driver' : 'चालक'}</th><th>{t('supervisor')}</th><th className="r">{t('societies')}</th><th></th></tr></thead>
          <tbody>{data.routes.map((r) => <tr key={r.id}><td><b>{r.code}</b></td><td>{r.name}</td><td>{r.vehicle}</td><td>{r.driver}</td><td>{r.supervisor}</td><td className="r">{data.societies.filter((s) => s.route_id === r.id).length}</td>
            <td>{user.role === 'admin' && <button className="btn tiny" onClick={() => setRouteEdit({ ...r })}><Pencil /></button>}</td></tr>)}</tbody></table></div> : <Empty />}
      </Card>
      {edit && (
        <Modal title={`${data.routes.find((x) => x.id === edit.route_id)?.code} · ${edit.date} · ${t(edit.shift)}`} onClose={() => setEdit(null)}
          footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveDispatch}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={lang === 'en' ? 'Tanker / vehicle' : 'टँकर / वाहन'}><input value={edit.tanker} onChange={(e) => setEdit({ ...edit, tanker: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Litres at plant' : 'प्लांटवर लिटर'}><Num value={edit.plant_qty} onChange={(v) => setEdit({ ...edit, plant_qty: v })} /></Field>
            <Field label={'Plant ' + t('fat')}><Num value={edit.plant_fat} step="0.1" onChange={(v) => setEdit({ ...edit, plant_fat: v })} /></Field>
            <Field label={'Plant ' + t('snf')}><Num value={edit.plant_snf} step="0.1" onChange={(v) => setEdit({ ...edit, plant_snf: v })} /></Field>
            <Field label={lang === 'en' ? 'Note' : 'टीप'} wide><input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {routeEdit && (
        <Modal title={t('route')} onClose={() => setRouteEdit(null)} footer={<><button className="btn" onClick={() => setRouteEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveRoute}>{t('save')}</button></>}>
          <div className="form-grid">
            {[['code', 'Code'], ['name', lang === 'en' ? 'Name' : 'नाव'], ['vehicle', lang === 'en' ? 'Vehicle no.' : 'वाहन क्र.'], ['driver', lang === 'en' ? 'Driver' : 'चालक'], ['supervisor', t('supervisor')]].map(([k, l]) =>
              <Field key={k} label={l}><input value={routeEdit[k] || ''} onChange={(e) => setRouteEdit({ ...routeEdit, [k]: e.target.value })} /></Field>)}
          </div>
        </Modal>
      )}
    </div>
  );
}
