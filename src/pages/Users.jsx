import React, { useState } from 'react';
import { KeyRound, RefreshCw, MessageCircle, Eye, EyeOff, Building2, Truck, Calculator } from 'lucide-react';
import { useT, LangCtx, useMode } from '../i18n.js';
import { Card, Field, Modal, Badge, toast, Empty, ask } from '../ui.jsx';
import { audit, logMsg, waLink } from '../store.js';

// Dudh Dairy “Manage users” + “Passbook users”: staff login PINs, and passbook logins for each
// society/member (enable, reset PIN, share the login on WhatsApp).
export default function Users({ data, update, user }) {
  const t = useT();
  const mode = useMode();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [pinFor, setPinFor] = useState(null);
  const [show, setShow] = useState(false);
  const [q, setQ] = useState('');
  const staff = [['admin', Building2, 'admin_pin'], ['supervisor', Truck, 'supervisor_pin'], ['accountant', Calculator, 'accountant_pin']];
  const savePin = () => {
    if (!/^\d{4,6}$/.test(pinFor.pin)) return toast(en ? 'PIN must be 4–6 digits' : 'पिन 4 ते 6 अंकी हवा');
    update((d) => { d.settings[pinFor.key] = pinFor.pin; audit(d, user.name, 'pin-change', pinFor.role, null, null); });
    setPinFor(null); toast(t('saved'));
  };
  const rnd = () => String(1000 + Math.floor(Math.random() * 9000));
  const reset = async (p) => {
    if (!await ask(en ? `Give ${p.name} a new PIN?` : `${p.name} यांना नवीन पिन द्यायचा?`)) return;
    update((d) => { const x = d.societies.find((y) => y.id === p.id); x.pin = rnd(); audit(d, user.name, 'pin-reset', 'passbook', null, { code: p.code }); });
    toast(en ? 'New PIN set' : 'नवीन पिन तयार');
  };
  const toggle = (p) => update((d) => { const x = d.societies.find((y) => y.id === p.id); x.passbook = x.passbook === false; });
  const share = (p) => {
    const url = location.origin + location.pathname + '#login';
    const text = en ? `${data.settings.sangh_name}\nYour DudhSetu passbook login\nCode: ${p.code}\nPIN: ${p.pin}\nOpen: ${url}`
      : `${data.settings.sangh_name_mr}\nआपले दूधसेतू पासबुक लॉगिन\nकोड: ${p.code}\nपिन: ${p.pin}\nउघडा: ${url}`;
    update((d) => logMsg(d, { to: p.name, phone: p.phone, kind: 'login', text }));
    window.open(waLink(p.phone, text), '_blank');
  };
  const list = data.societies.filter((p) => !q || p.code.includes(q) || p.name.toLowerCase().includes(q.toLowerCase()));
  const enabled = data.societies.filter((p) => p.passbook !== false).length;

  return (
    <div className="page">
      <div className="page-h"><h2>{t('users')}</h2></div>
      <Card title={en ? 'Staff logins' : 'कर्मचारी लॉगिन'}>
        <div className="user-grid">
          {staff.map(([role, I, key]) => (
            <div className="user-card" key={role}>
              <span className="user-ic"><I size={20} /></span>
              <div><b>{t(role)}</b><small>PIN: {show ? data.settings[key] : '••••'}</small></div>
              <button className="btn tiny" onClick={() => setPinFor({ role, key, pin: '' })}><KeyRound size={15} /> {en ? 'Change PIN' : 'पिन बदला'}</button>
            </div>))}
        </div>
        <button className="btn ghost" onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? (en ? 'Hide PINs' : 'पिन लपवा') : (en ? 'Show PINs' : 'पिन दाखवा')}</button>
      </Card>
      <Card title={(mode === 'society' ? (en ? 'Member passbook logins' : 'सभासद पासबुक लॉगिन') : (en ? 'Society passbook logins' : 'संस्था पासबुक लॉगिन')) + ` · ${enabled}/${data.societies.length}`}
        right={<input className="search" placeholder={en ? 'Search code or name' : 'कोड किंवा नाव शोधा'} value={q} onChange={(e) => setQ(e.target.value)} />}>
        {list.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Code' : 'कोड'}</th><th>{en ? 'Name' : 'नाव'}</th><th>{en ? 'Phone' : 'फोन'}</th><th>PIN</th><th>{en ? 'Login' : 'लॉगिन'}</th><th></th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id}><td><b>{p.code}</b></td><td>{p.name}</td><td>{p.phone || '–'}</td><td>{show ? p.pin : '••••'}</td>
              <td><button className={'btn tiny ' + (p.passbook !== false ? 'ok' : '')} onClick={() => toggle(p)}>{p.passbook !== false ? (en ? 'Enabled' : 'चालू') : (en ? 'Disabled' : 'बंद')}</button></td>
              <td className="actions"><button className="btn tiny" onClick={() => reset(p)}><RefreshCw size={14} /> {en ? 'New PIN' : 'नवीन पिन'}</button>
                <button className="btn tiny" onClick={() => share(p)} disabled={p.passbook === false}><MessageCircle size={14} /> {en ? 'Send login' : 'लॉगिन पाठवा'}</button></td></tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      {pinFor && (
        <Modal title={(en ? 'New PIN – ' : 'नवीन पिन – ') + t(pinFor.role)} onClose={() => setPinFor(null)} footer={<><button className="btn" onClick={() => setPinFor(null)}>{t('cancel')}</button><button className="btn primary" onClick={savePin}>{t('save')}</button></>}>
          <Field label={en ? 'New PIN (4–6 digits)' : 'नवीन पिन (4–6 अंक)'} wide><input type="password" inputMode="numeric" maxLength={6} value={pinFor.pin} onChange={(e) => setPinFor({ ...pinFor, pin: e.target.value.replace(/\D/g, '') })} autoFocus /></Field>
          {pinFor.role === 'admin' && <p className="muted"><Badge tone="amber">{en ? 'Note' : 'लक्षात ठेवा'}</Badge> {en ? 'You will need this PIN to log in as admin.' : 'प्रशासन म्हणून लॉगिनसाठी हाच पिन लागेल.'}</p>}
        </Modal>
      )}
    </div>
  );
}
