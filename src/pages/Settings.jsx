import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, toast, ask } from '../ui.jsx';
import { resetDemo, importData, today } from '../store.js';

export default function Settings({ data, update }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [s, setS] = useState({ ...data.settings });
  const en = lang === 'en';
  const save = () => {
    const nums = ['bill_days', 'bonus_per_litre', 'subsidy_per_litre', 'min_fat_cow', 'min_snf_cow', 'min_fat_buffalo', 'min_snf_buffalo'];
    update((d) => { d.settings = { ...s, ...Object.fromEntries(nums.map((k) => [k, Number(s[k]) || 0])) }; });
    toast(t('saved'));
  };
  const backup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `dudhsetu_backup_${today()}.json`; a.click();
  };
  const restore = (e) => {
    const file = e.target.files[0]; if (!file) return;
    file.text().then(async (txt) => {
      try { const obj = JSON.parse(txt); if (!obj.societies || !obj.receipts) throw new Error('bad'); if (await ask(en ? 'Replace all data on this device with this backup?' : 'या उपकरणावरील सर्व माहिती बॅकअपने बदलायची?')) { importData(obj); toast(en ? 'Backup restored' : 'बॅकअप परत आला'); } }
      catch { toast(en ? 'Not a DudhSetu backup file' : 'ही DudhSetu बॅकअप फाइल नाही'); }
    });
  };
  const F = (k, label, num, step) => <Field label={label}>{num ? <Num value={s[k]} step={step || '0.01'} onChange={(v) => setS({ ...s, [k]: v })} /> : <input value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}</Field>;
  return (
    <div className="page">
      <div className="page-h"><h2>{t('settings')}</h2><button className="btn primary" onClick={save}>{t('save')}</button></div>
      <Card title={en ? 'Sangh details' : 'संघ माहिती'}>
        <div className="form-grid">
          {F('sangh_name_mr', en ? 'Sangh name (Marathi)' : 'संघाचे नाव (मराठी)')}{F('sangh_name', en ? 'Sangh name (English)' : 'संघाचे नाव (इंग्रजी)')}
          {F('address', en ? 'Address' : 'पत्ता')}{F('phone', en ? 'Phone' : 'फोन')}
        </div>
      </Card>
      <Card title={en ? 'Billing & quality' : 'बिल व गुणवत्ता'}>
        <div className="form-grid">
          <Field label={en ? 'Bill cycle' : 'बिल कालावधी'}><select value={s.bill_days} onChange={(e) => setS({ ...s, bill_days: Number(e.target.value) })}><option value={10}>10 {en ? 'days' : 'दिवस'}</option><option value={15}>15 {en ? 'days' : 'दिवस'}</option><option value={30}>{en ? 'Monthly' : 'मासिक'}</option></select></Field>
          {F('bonus_per_litre', en ? 'Bonus ₹ per litre' : 'बोनस ₹ प्रति लिटर', true)}{F('subsidy_per_litre', en ? 'Govt subsidy ₹/L (cow)' : 'शासकीय अनुदान ₹/लि. (गाय)', true)}
          {F('min_fat_cow', en ? 'Cow min FAT' : 'गाय किमान फॅट', true, '0.1')}{F('min_snf_cow', en ? 'Cow min SNF' : 'गाय किमान एस.एन.एफ', true, '0.1')}
          {F('min_fat_buffalo', en ? 'Buffalo min FAT' : 'म्हैस किमान फॅट', true, '0.1')}{F('min_snf_buffalo', en ? 'Buffalo min SNF' : 'म्हैस किमान एस.एन.एफ', true, '0.1')}
          <label className="field"><span>{en ? 'SNF entry' : 'एस.एन.एफ नोंद'}</span><span className="checks"><input type="checkbox" checked={!!s.use_degree} onChange={(e) => setS({ ...s, use_degree: e.target.checked })} /> {en ? 'Enter degree (CLR), calculate SNF' : 'डिग्री (CLR) टाका, SNF आपोआप'}</span></label>
        </div>
      </Card>
      <Card title={en ? 'Login PINs' : 'प्रवेश पिन'}>
        <div className="form-grid">{F('admin_pin', t('admin'))}{F('supervisor_pin', t('supervisor'))}{F('accountant_pin', t('accountant'))}</div>
        <p className="muted small">{en ? 'Society secretaries log in with their society code and the PIN set on the Societies page.' : 'संस्था सचिव संस्था कोड व संस्था पानावरील पिनने प्रवेश करतात.'}</p>
      </Card>
      <Card title={en ? 'Data & backup' : 'माहिती व बॅकअप'}>
        <p className="muted">{en ? 'This version keeps data in this browser on this device. Take a backup every day and keep it safe.' : 'ही आवृत्ती माहिती या उपकरणाच्या ब्राउझरमध्ये ठेवते. दररोज बॅकअप घ्या व सुरक्षित ठेवा.'}</p>
        <div className="row gap wrap">
          <button className="btn primary" onClick={backup}>⬇ {en ? 'Download backup' : 'बॅकअप डाउनलोड'}</button>
          <label className="btn">⬆ {en ? 'Restore backup' : 'बॅकअप परत आणा'}<input type="file" accept=".json" hidden onChange={restore} /></label>
          <button className="btn danger" onClick={async () => (await ask(en ? 'Erase everything and load demo data?' : 'सर्व माहिती पुसून डेमो माहिती आणायची?')) && resetDemo()}>↺ {en ? 'Reset demo data' : 'डेमो माहिती पुन्हा'}</button>
        </div>
      </Card>
    </div>
  );
}
