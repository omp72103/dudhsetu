import React, { useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Seg, Badge, Empty } from '../ui.jsx';
import { waLink } from '../store.js';

const KINDS = { slip: ['स्लिप', 'Slip'], bill: ['बिल', 'Bill'], notice: ['सूचना', 'Notice'], reminder: ['आठवण', 'Reminder'], sale: ['विक्री', 'Sale'], login: ['लॉगिन', 'Login'] };

// Dudh Dairy “SMS history”, for WhatsApp: every slip, bill, notice and reminder shared from the app.
export default function Messages({ data }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const rows = data.messages.filter((m) => (kind === 'all' || m.kind === kind) && (!q || (m.to || '').toLowerCase().includes(q.toLowerCase()) || (m.phone || '').includes(q) || m.text.toLowerCase().includes(q.toLowerCase())));
  const today = new Date().toISOString().slice(0, 10);
  const label = (k) => (KINDS[k] ? KINDS[k][en ? 1 : 0] : k);
  return (
    <div className="page">
      <div className="page-h"><h2>{t('messages')}</h2><div className="row gap"><input className="search" placeholder={en ? 'Search name, phone or text' : 'नाव, फोन किंवा मजकूर शोधा'} value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="stats">
        <div className="stat teal"><div className="stat-l">{en ? 'All messages' : 'एकूण संदेश'}</div><div className="stat-v">{data.messages.length}</div></div>
        <div className="stat"><div className="stat-l">{en ? 'Today' : 'आज'}</div><div className="stat-v">{data.messages.filter((m) => m.at.startsWith(today)).length}</div></div>
        <div className="stat"><div className="stat-l">{en ? 'Bills sent' : 'पाठवलेली बिले'}</div><div className="stat-v">{data.messages.filter((m) => m.kind === 'bill').length}</div></div>
      </div>
      <Seg options={[{ value: 'all', label: en ? 'All' : 'सर्व' }, ...Object.keys(KINDS).map((k) => ({ value: k, label: label(k) }))]} value={kind} onChange={setKind} />
      <Card>
        {rows.length ? <ul className="msg-list">{rows.slice(0, 300).map((m) => (
          <li key={m.id}>
            <span className="msg-ic"><MessageCircle size={18} /></span>
            <div className="msg-b"><div className="msg-h"><b>{m.to || (en ? 'Unknown' : 'अज्ञात')}</b>{m.phone && <small>{m.phone}</small>}<Badge>{label(m.kind)}</Badge><time>{new Date(m.at).toLocaleString(en ? 'en-IN' : 'mr-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>
              <pre>{m.text}</pre></div>
            <a className="btn tiny" href={waLink(m.phone, m.text)} target="_blank" rel="noreferrer"><Send size={14} /> {en ? 'Resend' : 'पुन्हा पाठवा'}</a>
          </li>))}</ul> : <Empty text={en ? 'Messages you share on WhatsApp (slips, bills, notices) appear here.' : 'WhatsApp वर पाठवलेल्या स्लिप, बिले, सूचना येथे दिसतील.'} />}
      </Card>
    </div>
  );
}
