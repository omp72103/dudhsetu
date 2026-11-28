import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Seg, Badge, Empty, ask, toast } from '../ui.jsx';
import { round2, audit } from '../store.js';

const NAMES = {
  receipts: ['दूध नोंद', 'Milk entry'], societies: ['संस्था / सभासद', 'Society / member'], sales: ['विक्री', 'Sale'], customers: ['ग्राहक', 'Customer'],
  employees: ['कर्मचारी', 'Employee'], feedSales: ['पशुखाद्य विक्री', 'Feed sale'], deductions: ['कपात', 'Deduction'], loans: ['कर्ज', 'Loan'], sanghs: ['संघ', 'Sangh'], notices: ['सूचना', 'Notice'],
};

// Dudh Dairy “Deleted records”: everything deleted in the app lands here and can be restored.
export default function Trash({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const [coll, setColl] = useState('all');
  const name = (c) => (NAMES[c] ? NAMES[c][en ? 1 : 0] : c);
  const kinds = [...new Set(data.trash.map((x) => x.coll))];
  const rows = data.trash.filter((x) => coll === 'all' || x.coll === coll);
  const restore = (x) => update((d) => {
    d[x.coll] = d[x.coll] || [];
    if (!d[x.coll].some((y) => y.id === x.item.id)) d[x.coll].push(x.item);
    if (x.coll === 'feedSales') { const f = d.feeds.find((y) => y.id === x.item.feed_id); if (f) f.stock = round2(f.stock - x.item.qty); }
    d.trash = d.trash.filter((y) => y.id !== x.id);
    audit(d, user.name, 'restore', x.coll, null, x.item);
  });
  const purge = async (x) => { if (await ask(en ? 'Delete forever? This cannot be undone.' : 'कायमचे काढायचे? हे परत आणता येणार नाही.')) update((d) => { d.trash = d.trash.filter((y) => y.id !== x.id); }); };
  return (
    <div className="page">
      <div className="page-h"><h2>{t('trash')}</h2></div>
      <p className="muted">{en ? 'Deleted entries, members, customers, sales and more are kept here. Restore puts them back exactly as they were.' : 'हटवलेल्या नोंदी, सभासद, ग्राहक, विक्री इ. येथे ठेवल्या जातात. “परत आणा” केल्यावर त्या जशाच्या तशा परत येतात.'}</p>
      {kinds.length > 1 && <Seg options={[{ value: 'all', label: en ? 'All' : 'सर्व' }, ...kinds.map((k) => ({ value: k, label: name(k) }))]} value={coll} onChange={setColl} />}
      <Card>
        {rows.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Record' : 'नोंद'}</th><th>{en ? 'Type' : 'प्रकार'}</th><th>{en ? 'Deleted by' : 'कोणी'}</th><th>{en ? 'When' : 'केव्हा'}</th><th></th></tr></thead>
          <tbody>{rows.map((x) => (
            <tr key={x.id}><td><b>{x.label}</b></td><td><Badge>{name(x.coll)}</Badge></td><td>{x.by || '–'}</td><td>{new Date(x.at).toLocaleString(en ? 'en-IN' : 'mr-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              <td className="actions"><button className="btn tiny ok" onClick={() => { restore(x); toast(en ? 'Restored' : 'परत आणले'); }}><RotateCcw size={15} /> {en ? 'Restore' : 'परत आणा'}</button>
                <button className="btn tiny" aria-label={en ? 'Delete forever' : 'कायमचे काढा'} onClick={() => purge(x)}><Trash2 size={15} /></button></td></tr>))}</tbody>
        </table></div> : <Empty text={en ? 'Nothing deleted ✓' : 'काहीही हटवलेले नाही ✓'} />}
      </Card>
    </div>
  );
}
