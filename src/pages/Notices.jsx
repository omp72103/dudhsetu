import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Trash2, MessageCircle } from 'lucide-react';
import { Card, Field, Seg, SocietyPicker, Modal, toast, Empty } from '../ui.jsx';
import { uid, today, waLink, trashItem, logMsg } from '../store.js';

export default function Notices({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [n, setN] = useState(null);
  const save = () => {
    if (!n.title || !n.message) return toast(lang === 'en' ? 'Enter title and message' : 'शीर्षक व संदेश टाका');
    update((d) => d.notices.unshift({ ...n, id: uid(), date: today() }));
    setN(null); toast(t('saved'));
  };
  const soc = (id) => data.societies.find((s) => s.id === id);
  return (
    <div className="page">
      <div className="page-h"><h2>{t('notices')}</h2><button className="btn primary" onClick={() => setN({ title: '', message: '', to: 'all', society_id: '' })}>+ {t('add')}</button></div>
      {data.notices.length ? data.notices.map((x) => (
        <Card key={x.id} title={x.title} right={<>
          <span className="muted small">{x.date} · {x.to === 'all' ? (lang === 'en' ? 'All societies' : 'सर्व संस्था') : soc(x.society_id)?.name}</span>
          <a className="btn tiny" target="_blank" rel="noreferrer" aria-label="WhatsApp" onClick={() => update((d) => logMsg(d, { to: x.to === 'all' ? (lang === 'en' ? 'All' : 'सर्व') : soc(x.society_id)?.name, phone: x.to === 'all' ? '' : soc(x.society_id)?.phone, kind: 'notice', text: `${x.title}\n${x.message}\n— ${data.settings.sangh_name_mr}` }))} href={waLink(x.to === 'all' ? '' : soc(x.society_id)?.phone, `${x.title}\n${x.message}\n— ${data.settings.sangh_name_mr}`)}><MessageCircle /></a>
          <button className="btn tiny" aria-label="delete" onClick={() => update((d) => trashItem(d, 'notices', x.id, user, x.title))}><Trash2 /></button></>}>
          <p className="notice-msg">{x.message}</p>
        </Card>)) : <Card><Empty /></Card>}
      {n && (
        <Modal title={t('notices')} onClose={() => setN(null)} footer={<><button className="btn" onClick={() => setN(null)}>{t('cancel')}</button><button className="btn primary" onClick={save}>{t('save')}</button></>}>
          <Seg options={[{ value: 'all', label: lang === 'en' ? 'All societies' : 'सर्व संस्था' }, { value: 'one', label: lang === 'en' ? 'One society' : 'एक संस्था' }]} value={n.to} onChange={(v) => setN({ ...n, to: v })} />
          {n.to === 'one' && <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={n.society_id} onChange={(v) => setN({ ...n, society_id: v })} /></Field>}
          <Field label={lang === 'en' ? 'Title' : 'शीर्षक'} wide><input value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} /></Field>
          <Field label={lang === 'en' ? 'Message' : 'संदेश'} wide><textarea rows={4} value={n.message} onChange={(e) => setN({ ...n, message: e.target.value })} /></Field>
        </Modal>
      )}
    </div>
  );
}
