import React, { useMemo, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil, Trash2 } from 'lucide-react';
import { Card, Field, Modal, Badge, toast, ask } from '../ui.jsx';
import { uid, audit, feedOutstanding, loanOutstanding, inr, ltr, addDays, today, round2, trashItem } from '../store.js';

const empty = { code: '', name: '', village: '', route_id: '', secretary: '', phone: '', pin: '', reg_no: '', bank: '', account: '', ifsc: '', farmers: '', cow: true, buffalo: true, active: true };

export default function Societies({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [q, setQ] = useState('');
  const [route, setRoute] = useState('');
  const [edit, setEdit] = useState(null);
  const canEdit = user.role === 'admin';
  const from = addDays(today(), -9);
  const list = useMemo(() => data.societies.filter((s) => (!route || s.route_id === route) &&
    (!q || s.code.includes(q) || s.name.toLowerCase().includes(q.toLowerCase()) || (s.village || '').toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })), [data.societies, q, route]);
  const litres10 = (id) => round2(data.receipts.filter((r) => r.society_id === id && r.date >= from && !r.rejected).reduce((a, r) => a + r.qty, 0));
  const loanDue = (id) => round2(data.loans.filter((l) => l.society_id === id && l.status === 'active').reduce((a, l) => a + loanOutstanding(data, l), 0));

  const save = () => {
    const e = edit;
    if (!e.code || !e.name) return toast(lang === 'en' ? 'Code and name are required' : 'कोड व नाव आवश्यक');
    if (data.societies.some((s) => s.code === String(e.code).trim() && s.id !== e.id)) return toast(lang === 'en' ? 'This code already exists' : 'हा कोड आधीच आहे');
    update((d) => {
      const rec = { ...e, code: String(e.code).trim(), farmers: Number(e.farmers) || 0, pin: e.pin || String(e.phone || '0000').slice(-4) };
      if (e.id) { const i = d.societies.findIndex((s) => s.id === e.id); audit(d, user.name, 'edit', 'society', d.societies[i], rec); d.societies[i] = rec; }
      else d.societies.push({ ...rec, id: uid() });
    });
    setEdit(null); toast(t('saved'));
  };
  const rname = (id) => data.routes.find((r) => r.id === id)?.code || '–';

  return (
    <div className="page">
      <div className="page-h"><h2>{t('societies')} <span className="muted">({data.societies.length})</span></h2>
        {canEdit && <button className="btn primary" onClick={() => setEdit({ ...empty, route_id: data.routes[0]?.id || '' })}>+ {t('add')}</button>}</div>
      <Card>
        <div className="row gap wrap filters">
          <input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={route} onChange={(e) => setRoute(e.target.value)}><option value="">{t('route')}: {lang === 'en' ? 'All' : 'सर्व'}</option>{data.routes.map((r) => <option key={r.id} value={r.id}>{r.code} {r.name}</option>)}</select>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Code</th><th>{t('society')}</th><th className="hide-sm">{t('route')}</th><th className="hide-sm">{t('secretary')}</th><th className="r">10 {lang === 'en' ? 'days' : 'दिवस'} L</th><th className="r hide-sm">{t('feedDue')}</th><th className="r hide-sm">{t('loanDue')}</th><th></th></tr></thead>
          <tbody>{list.map((s) => (
            <tr key={s.id} className={s.active === false ? 'rej' : ''}>
              <td><b>{s.code}</b></td>
              <td>{s.name}<div className="muted small">{s.village} · {[s.cow && t('cow'), s.buffalo && t('buffalo')].filter(Boolean).join(' + ')} · {s.farmers} {lang === 'en' ? 'farmers' : 'सभासद'}</div></td>
              <td className="hide-sm">{rname(s.route_id)}</td>
              <td className="hide-sm">{s.secretary}<div className="muted small">{s.phone}</div></td>
              <td className="r">{ltr(litres10(s.id))}</td>
              <td className="r hide-sm">{inr(feedOutstanding(data, s.id))}</td>
              <td className="r hide-sm">{inr(loanDue(s.id))}</td>
              <td className="actions">{canEdit && <button className="btn tiny" aria-label={t('edit')} onClick={() => setEdit({ ...s })}><Pencil /></button>}{canEdit && <button className="btn tiny" aria-label={t('del')} onClick={async () => { if (await ask(lang === 'en' ? `Delete ${s.code} ${s.name}? Their entries stay; you can restore from Deleted records.` : `${s.code} ${s.name} काढायचे? नोंदी राहतील; हटवलेल्या नोंदींमधून परत आणता येईल.`)) update((d) => trashItem(d, 'societies', s.id, user, `${s.code} ${s.name}`)); }}><Trash2 /></button>}{s.active === false && <Badge tone="red">off</Badge>}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      {edit && (
        <Modal title={edit.id ? `${edit.code} ${edit.name}` : t('add') + ' ' + t('society')} onClose={() => setEdit(null)}
          footer={<><button className="btn" onClick={() => setEdit(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label="Code *"><input inputMode="numeric" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
            <Field label={(lang === 'en' ? 'Name' : 'नाव') + ' *'} wide><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Village' : 'गाव'}><input value={edit.village} onChange={(e) => setEdit({ ...edit, village: e.target.value })} /></Field>
            <Field label={t('route')}><select value={edit.route_id} onChange={(e) => setEdit({ ...edit, route_id: e.target.value })}>{data.routes.map((r) => <option key={r.id} value={r.id}>{r.code} {r.name}</option>)}</select></Field>
            <Field label={t('secretary')}><input value={edit.secretary} onChange={(e) => setEdit({ ...edit, secretary: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Mobile' : 'मोबाईल'}><input inputMode="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label={t('pin') + ' (portal)'}><input inputMode="numeric" maxLength={6} value={edit.pin} onChange={(e) => setEdit({ ...edit, pin: e.target.value })} placeholder={lang === 'en' ? 'last 4 of mobile' : 'मोबाईलचे शेवटचे 4'} /></Field>
            <Field label={lang === 'en' ? 'Registration no.' : 'नोंदणी क्र.'}><input value={edit.reg_no} onChange={(e) => setEdit({ ...edit, reg_no: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Farmer members' : 'सभासद संख्या'}><input inputMode="numeric" value={edit.farmers} onChange={(e) => setEdit({ ...edit, farmers: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Bank' : 'बँक'}><input value={edit.bank} onChange={(e) => setEdit({ ...edit, bank: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Account no.' : 'खाते क्र.'}><input value={edit.account} onChange={(e) => setEdit({ ...edit, account: e.target.value })} /></Field>
            <Field label="IFSC"><input value={edit.ifsc} onChange={(e) => setEdit({ ...edit, ifsc: e.target.value.toUpperCase() })} /></Field>
            <div className="field wide row gap wrap checks">
              <label><input type="checkbox" checked={!!edit.cow} onChange={(e) => setEdit({ ...edit, cow: e.target.checked })} /> {t('cow')}</label>
              <label><input type="checkbox" checked={!!edit.buffalo} onChange={(e) => setEdit({ ...edit, buffalo: e.target.checked })} /> {t('buffalo')}</label>
              <label><input type="checkbox" checked={edit.active !== false} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> {lang === 'en' ? 'Active' : 'सक्रिय'}</label>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
