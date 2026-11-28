import React, { useMemo, useState } from 'react';
import { Printer, FileSpreadsheet, ShieldAlert } from 'lucide-react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Empty } from '../ui.jsx';
import { today, addDays, ltr, round2, downloadCSV } from '../store.js';

// Dudh Dairy “FDA quality report”: every entry below the FDA minimums (the adulteration zone),
// with editable limits, filters, Excel export and print.
export default function Fda({ data, update }) {
  const t = useT();
  const lang = React.useContext(LangCtx); const en = lang === 'en';
  const s = data.settings;
  const lim = { cow: { fat: Number(s.fda_min_fat_cow) || 3.3, snf: Number(s.fda_min_snf_cow) || 8.2 }, buffalo: { fat: Number(s.fda_min_fat_buffalo) || 5.0, snf: Number(s.fda_min_snf_buffalo) || 9.0 } };
  const [from, setFrom] = useState(addDays(today(), -6));
  const [to, setTo] = useState(today());
  const [animal, setAnimal] = useState('all');
  const [by, setBy] = useState('both');
  const party = (id) => data.societies.find((x) => x.id === id);

  const rows = useMemo(() => data.receipts.filter((r) => r.date >= from && r.date <= to && (animal === 'all' || r.animal === animal)).filter((r) => {
    const l = lim[r.animal] || lim.cow; const f = r.fat < l.fat; const sn = (r.snf || 0) < l.snf;
    return by === 'fat' ? f : by === 'snf' ? sn : f || sn;
  }).sort((a, b) => (Number(party(a.society_id)?.code) || 0) - (Number(party(b.society_id)?.code) || 0) || a.date.localeCompare(b.date)), [data, from, to, animal, by, s]);
  const total = data.receipts.filter((r) => r.date >= from && r.date <= to && (animal === 'all' || r.animal === animal)).length;
  const setLim = (k, v) => update((d) => { d.settings[k] = Number(v) || 0; });

  const csv = () => downloadCSV(`FDA_quality_${from}_${to}`, rows.map((r) => ({ code: party(r.society_id)?.code, name: party(r.society_id)?.name, date: r.date, shift: r.shift, animal: r.animal, fat: r.fat, snf: r.snf, litres: r.qty, fda_fat_min: lim[r.animal].fat, fda_snf_min: lim[r.animal].snf })));

  return (
    <div className="page">
      <div className="page-h"><h2>{t('fda')}</h2>
        <div className="row gap"><button className="btn" onClick={csv} disabled={!rows.length}><FileSpreadsheet size={17} /> Excel</button><button className="btn primary" onClick={() => window.print()}><Printer size={17} /> {t('print')}</button></div></div>
      <Card title={en ? 'FDA minimums' : 'FDA किमान मर्यादा'}>
        <div className="form-grid four">
          <Field label={`${t('cow')} ${t('fat')} ≥`}><Num value={lim.cow.fat} step="0.1" onChange={(v) => setLim('fda_min_fat_cow', v)} /></Field>
          <Field label={`${t('cow')} ${t('snf')} ≥`}><Num value={lim.cow.snf} step="0.1" onChange={(v) => setLim('fda_min_snf_cow', v)} /></Field>
          <Field label={`${t('buffalo')} ${t('fat')} ≥`}><Num value={lim.buffalo.fat} step="0.1" onChange={(v) => setLim('fda_min_fat_buffalo', v)} /></Field>
          <Field label={`${t('buffalo')} ${t('snf')} ≥`}><Num value={lim.buffalo.snf} step="0.1" onChange={(v) => setLim('fda_min_snf_buffalo', v)} /></Field>
        </div>
      </Card>
      <div className="filters">
        <label className="field"><span>{t('from')}</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field"><span>{t('to')}</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <Seg options={[{ value: 'all', label: en ? 'All' : 'सर्व' }, { value: 'cow', label: t('cow') }, { value: 'buffalo', label: t('buffalo') }]} value={animal} onChange={setAnimal} />
        <Seg options={[{ value: 'both', label: 'FAT/SNF' }, { value: 'fat', label: en ? 'FAT only' : 'फक्त फॅट' }, { value: 'snf', label: en ? 'SNF only' : 'फक्त SNF' }]} value={by} onChange={setBy} />
      </div>
      <div className="stats">
        <div className={'stat ' + (rows.length ? 'red' : 'green')}><div className="stat-l">{en ? 'Below FDA limits' : 'FDA मर्यादेखाली'}</div><div className="stat-v">{rows.length}</div><div className="stat-s">{en ? `of ${total} entries` : `${total} पैकी नोंदी`}</div></div>
        <div className="stat"><div className="stat-l">{en ? 'Share' : 'प्रमाण'}</div><div className="stat-v">{total ? round2((rows.length / total) * 100) : 0}%</div></div>
        <div className="stat amber"><div className="stat-l">{en ? 'Litres affected' : 'संबंधित लिटर'}</div><div className="stat-v">{ltr(rows.reduce((a, r) => a + r.qty, 0))} L</div></div>
      </div>
      <Card title={<><ShieldAlert size={18} /> {en ? 'Adulteration zone – entries below limits' : 'भेसळ क्षेत्र – मर्यादेखालील नोंदी'}</>}>
        {rows.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{en ? 'Code' : 'कोड'}</th><th>{en ? 'Name' : 'नाव'}</th><th>{t('date')}</th><th>{t('shift')}</th><th>{en ? 'Milk' : 'दूध'}</th><th className="r">FAT%</th><th className="r">SNF%</th><th className="r">{t('litres')}</th></tr></thead>
          <tbody>{rows.map((r) => { const l = lim[r.animal]; return (
            <tr key={r.id}><td><b>{party(r.society_id)?.code}</b></td><td>{party(r.society_id)?.name}</td><td>{r.date}</td><td>{t(r.shift)}</td><td>{t(r.animal)}</td>
              <td className={'r ' + (r.fat < l.fat ? 'neg' : '')}><b>{r.fat}</b></td><td className={'r ' + ((r.snf || 0) < l.snf ? 'neg' : '')}><b>{r.snf}</b></td><td className="r">{ltr(r.qty)}</td></tr>); })}</tbody>
        </table></div> : <Empty text={en ? 'No entries below FDA limits in this period ✓' : 'या कालावधीत FDA मर्यादेखाली नोंद नाही ✓'} />}
      </Card>
    </div>
  );
}
