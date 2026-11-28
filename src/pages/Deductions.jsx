import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil, Trash2 } from 'lucide-react';
import { Card, Field, Num, Seg, Modal, Badge, SocietyPicker, toast, Empty } from '../ui.jsx';
import { Wheat, Landmark } from 'lucide-react';
import { uid, today, inr, feedOutstanding, loanOutstanding, round2, trashItem } from '../store.js';
import { ask } from '../ui.jsx';

// view 'one' = one-time deductions; view 'kapat' = standing kapat rules (separate pages, as in Dudh Dairy)
export default function Deductions({ data, update, user, view = 'one' }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [rule, setRule] = useState(null);
  const [one, setOne] = useState(null);
  const soc = (id) => data.societies.find((s) => s.id === id);
  const modeLabel = (m) => ({ full: lang === 'en' ? 'Full balance' : 'पूर्ण बाकी', percentage: lang === 'en' ? '% of bill' : 'बिलाच्या %', amount: lang === 'en' ? 'Fixed ₹' : 'ठराविक ₹' })[m];
  const outstanding = (k) => k.category === 'feed' ? feedOutstanding(data, k.society_id)
    : round2(data.loans.filter((l) => l.society_id === k.society_id && l.status === 'active').reduce((a, l) => a + loanOutstanding(data, l), 0));

  const saveRule = () => {
    if (!rule.society_id) return toast(t('society') + '?');
    update((d) => { const i = d.kapatRules.findIndex((k) => k.id === rule.id); const r = { ...rule, value: Number(rule.value) || 0 }; if (i >= 0) d.kapatRules[i] = r; else d.kapatRules.push({ ...r, id: uid() }); });
    setRule(null); toast(t('saved'));
  };
  const saveOne = () => {
    if (!one.society_id || !(Number(one.amount) > 0)) return toast(lang === 'en' ? 'Select society and amount' : 'संस्था व रक्कम टाका');
    update((d) => d.deductions.push({ ...one, id: uid(), amount: round2(one.amount) }));
    setOne(null); toast(t('saved'));
  };

  return (
    <div className="page">
      <div className="page-h"><h2>{view === 'kapat' ? t('kapat') : t('deductions')}</h2>
        <div className="row gap">{view === 'kapat'
          ? <button className="btn primary" onClick={() => setRule({ society_id: '', category: 'feed', mode: 'full', value: '', active: true })}>+ {lang === 'en' ? 'Standing rule' : 'कायम कपात नियम'}</button>
          : <button className="btn primary" onClick={() => setOne({ society_id: '', amount: '', note: '', date: today() })}>+ {lang === 'en' ? 'One-time deduction' : 'एकदाच कपात'}</button>}</div></div>
      {view === 'kapat' && <><p className="muted">{lang === 'en' ? 'Standing rules are applied automatically to every bill until the feed credit or loan is fully recovered.' : 'कायम नियम प्रत्येक बिलात आपोआप लागू होतात, पशुखाद्य उधारी किंवा कर्ज पूर्ण वसूल होईपर्यंत.'}</p>
      <Card title={lang === 'en' ? 'Standing kapat rules' : 'कायम कपात नियम'}>
        {data.kapatRules.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('society')}</th><th>{lang === 'en' ? 'Type' : 'प्रकार'}</th><th>{lang === 'en' ? 'Mode' : 'पद्धत'}</th><th className="r">{lang === 'en' ? 'Value' : 'मूल्य'}</th><th className="r">{t('outstanding')}</th><th></th><th></th></tr></thead>
          <tbody>{data.kapatRules.map((k) => (
            <tr key={k.id}><td><b>{soc(k.society_id)?.code}</b> {soc(k.society_id)?.name}</td>
              <td>{k.category === 'feed' ? <><Wheat size={14} /> {t('feed')}</> : <><Landmark size={14} /> {t('loans')}</>}</td><td>{modeLabel(k.mode)}</td>
              <td className="r">{k.mode === 'percentage' ? k.value + '%' : k.mode === 'amount' ? inr(k.value) : '–'}</td>
              <td className="r">{inr(outstanding(k))}</td>
              <td>{k.active ? <Badge tone="green">{lang === 'en' ? 'Active' : 'सक्रिय'}</Badge> : <Badge>{lang === 'en' ? 'Off' : 'बंद'}</Badge>}</td>
              <td className="actions"><button className="btn tiny" onClick={() => setRule({ ...k })}><Pencil /></button></td></tr>))}</tbody>
        </table></div> : <Empty />}
      </Card></>}
      {view !== 'kapat' && <Card title={lang === 'en' ? 'One-time deductions' : 'एकदाच कपात'}>
        {data.deductions.length ? <table className="tbl"><tbody>{data.deductions.map((x) => (
          <tr key={x.id}><td>{x.date}</td><td><b>{soc(x.society_id)?.code}</b> {soc(x.society_id)?.name}</td><td>{x.note}</td><td className="r">{inr(x.amount)}</td>
            <td className="actions"><button className="btn tiny" aria-label={t('del')} onClick={async () => { if (await ask(lang === 'en' ? 'Delete this deduction? You can restore it from Deleted records.' : 'ही कपात काढायची? हटवलेल्या नोंदींमधून परत आणता येईल.')) update((d) => trashItem(d, 'deductions', x.id, user, `${soc(x.society_id)?.code || ''} · ${x.note || ''} · ${inr(x.amount)}`)); }}><Trash2 /></button></td></tr>))}</tbody></table> : <Empty />}
      </Card>}
      {rule && (
        <Modal title={lang === 'en' ? 'Kapat rule' : 'कपात नियम'} onClose={() => setRule(null)} footer={<><button className="btn" onClick={() => setRule(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveRule}>{t('save')}</button></>}>
          <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={rule.society_id} onChange={(v) => setRule({ ...rule, society_id: v })} /></Field>
          <Seg big options={[{ value: 'feed', label: t('feed') }, { value: 'loan', label: t('loans') }]} value={rule.category} onChange={(v) => setRule({ ...rule, category: v })} />
          <Field label={lang === 'en' ? 'Mode' : 'पद्धत'} wide><Seg options={['full', 'percentage', 'amount'].map((m) => ({ value: m, label: modeLabel(m) }))} value={rule.mode} onChange={(v) => setRule({ ...rule, mode: v })} /></Field>
          {rule.mode !== 'full' && <Field label={rule.mode === 'percentage' ? '%' : '₹'}><Num value={rule.value} onChange={(v) => setRule({ ...rule, value: v })} /></Field>}
          <label className="checks"><input type="checkbox" checked={rule.active} onChange={(e) => setRule({ ...rule, active: e.target.checked })} /> {lang === 'en' ? 'Active' : 'सक्रिय'}</label>
        </Modal>
      )}
      {one && (
        <Modal title={lang === 'en' ? 'One-time deduction' : 'एकदाच कपात'} onClose={() => setOne(null)} footer={<><button className="btn" onClick={() => setOne(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveOne}>{t('save')}</button></>}>
          <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={one.society_id} onChange={(v) => setOne({ ...one, society_id: v })} /></Field>
          <div className="form-grid">
            <Field label={t('date')}><input type="date" value={one.date} onChange={(e) => setOne({ ...one, date: e.target.value })} /></Field>
            <Field label={t('amount') + ' ₹'}><Num value={one.amount} onChange={(v) => setOne({ ...one, amount: v })} /></Field>
            <Field label={t('reason')} wide><input value={one.note} onChange={(e) => setOne({ ...one, note: e.target.value })} placeholder={lang === 'en' ? 'e.g. Can repair, testing charges' : 'उदा. कॅन दुरुस्ती, तपासणी शुल्क'} /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
