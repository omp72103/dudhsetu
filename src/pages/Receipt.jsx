import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Pencil, Trash2, MessageCircle, Check, Ban, Scale, FlaskConical } from 'lucide-react';
import { Card, Field, Num, Seg, SocietyPicker, Badge, Modal, toast, Empty, ask } from '../ui.jsx';
import { today, currentShift, activeRateChart, calcRate, snfFromDegree, qualityStatus, round2, ltr, inr, uid, audit, waLink, trashItem, logMsg } from '../store.js';

const blank = { qty: '', fat: '', snf: '', degree: '', cans: '', temp: '' };

export default function Receipt({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [date, setDate] = useState(today());
  const [shift, setShift] = useState(currentShift());
  const [animal, setAnimal] = useState('cow');
  const [sid, setSid] = useState('');
  const [f, setF] = useState(blank);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [editing, setEditing] = useState(null);
  const [serial, setSerial] = useState(null);
  const qtyRef = useRef();
  // "+" button (bottom bar / desktop) → a fresh entry for the current shift, cursor in the society box
  useEffect(() => {
    const fresh = () => {
      window.__dsNewEntry = false;
      setEditing(null); setF(blank); setSid(''); setDate(today()); setShift(currentShift()); setRejectOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => document.querySelector('.picker input')?.focus(), 180);
    };
    if (window.__dsNewEntry) fresh();
    window.addEventListener('ds:new-entry', fresh);
    return () => window.removeEventListener('ds:new-entry', fresh);
  }, []);
  const s = data.settings;

  const soc = data.societies.find((x) => x.id === sid);
  const snf = s.use_degree && f.degree && f.fat ? snfFromDegree(f.degree, f.fat) : Number(f.snf) || 0;
  const chart = activeRateChart(data, animal, date);
  const rate = calcRate(chart, Number(f.fat), snf);
  const amount = round2(rate * Number(f.qty || 0));
  const q = qualityStatus(data, animal, Number(f.fat), snf);

  const rows = useMemo(() => data.receipts.filter((r) => r.date === date && r.shift === shift)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)), [data.receipts, date, shift]);
  const tot = rows.filter((r) => !r.rejected).reduce((a, r) => ({ q: a.q + r.qty, amt: a.amt + r.amount }), { q: 0, amt: 0 });
  const doneIds = new Set(rows.map((r) => r.society_id));
  const pending = data.societies.filter((x) => x.active !== false && !doneIds.has(x.id));

  const valid = sid && Number(f.qty) > 0 && Number(f.fat) > 0 && (snf > 0);
  const save = (rejected = false) => {
    if (!sid || !(Number(f.qty) > 0)) return toast(lang === 'en' ? 'Select society and enter litres' : 'संस्था निवडा व लिटर टाका');
    if (!rejected && !valid) return toast(lang === 'en' ? 'Enter FAT and SNF' : 'फॅट व एस.एन.एफ टाका');
    const rec = {
      id: editing?.id || uid(), date, shift, society_id: sid, route_id: soc.route_id, animal,
      cans: Number(f.cans) || Math.ceil(Number(f.qty) / 40), qty: round2(f.qty), fat: round2(f.fat || 0), snf: round2(snf), degree: f.degree ? Number(f.degree) : null,
      temp: f.temp ? Number(f.temp) : null, rate: rejected ? 0 : rate, amount: rejected ? 0 : amount, rejected, reason: rejected ? reason : '',
      created_at: editing?.created_at || new Date().toISOString(), by: user.name,
    };
    update((d) => {
      if (editing) {
        const i = d.receipts.findIndex((r) => r.id === editing.id);
        audit(d, user.name, 'edit', 'receipt', d.receipts[i], rec);
        d.receipts[i] = rec;
      } else d.receipts.push(rec);
    });
    toast(rejected ? `${t('rejected')}: ${soc.code}` : `${t('saved')} ${soc.code} · ${ltr(rec.qty)} L · ${inr(rec.amount)}`);
    setF(blank); setEditing(null); setRejectOpen(false); setReason('');
    setSid(''); setTimeout(() => document.querySelector('.picker input')?.focus(), 50);
  };
  const startEdit = (r) => {
    setEditing(r); setDate(r.date); setShift(r.shift); setAnimal(r.animal); setSid(r.society_id);
    setF({ qty: r.qty, fat: r.fat, snf: r.snf, degree: r.degree || '', cans: r.cans, temp: r.temp || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (r) => {
    if (!await ask(lang === 'en' ? 'Delete this entry?' : 'ही नोंद काढायची?')) return;
    update((d) => { audit(d, user.name, 'delete', 'receipt', r, null); trashItem(d, 'receipts', r.id, user, `${data.societies.find((x) => x.id === r.society_id)?.code || ''} · ${r.date} · ${t(r.shift)} · ${ltr(r.qty)} L`); });
  };
  const slip = (r) => {
    const so = data.societies.find((x) => x.id === r.society_id);
    return `${data.settings.sangh_name_mr}\n${so.code} ${so.name}\n${r.date} ${t(r.shift)} · ${t(r.animal)}\n${t('qty')}: ${r.qty}  ${t('fat')}: ${r.fat}  ${t('snf')}: ${r.snf}\n${t('rate')}: ${r.rate}  ${t('amount')}: ${inr(r.amount)}${r.rejected ? '\n' + t('rejected') + ': ' + r.reason : ''}\n— DudhSetu`;
  };

  // Web Serial auto-fetch from scale / analyzer (Chrome on PC/Android with OTG)
  const connect = async (kind) => {
    if (!('serial' in navigator)) return toast(lang === 'en' ? 'Use Chrome on PC to connect devices' : 'उपकरण जोडण्यासाठी PC वर Chrome वापरा');
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setSerial((p) => ({ ...p, [kind]: true }));
      const reader = port.readable.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split(/[\r\n]+/); buf = lines.pop();
        lines.forEach((line) => {
          const nums = (line.match(/\d+\.\d+|\d+/g) || []).map(Number);
          if (!nums.length) return;
          if (kind === 'scale') setF((x) => ({ ...x, qty: nums[0] }));
          else setF((x) => ({ ...x, fat: nums[0] ?? x.fat, snf: nums[1] ?? x.snf }));
        });
      }
    } catch (e) { toast(String(e.message || e)); }
  };

  return (
    <div className="page">
      <div className="page-h"><h2>{t('receipt')}</h2>
        <div className="row gap wrap no-print">
          <button className="btn small" onClick={() => connect('scale')}><Scale /> {serial?.scale ? '✓' : ''} {lang === 'en' ? 'Scale' : 'वजनकाटा'}</button>
          <button className="btn small" onClick={() => connect('analyzer')}><FlaskConical /> {serial?.analyzer ? '✓' : ''} {lang === 'en' ? 'Analyzer' : 'मिल्को टेस्टर'}</button>
        </div>
      </div>
      <Card className={editing ? 'editing' : ''} title={editing ? (lang === 'en' ? 'Editing entry' : 'नोंद बदलत आहे') : null}>
        <div className="entry-top">
          <Field label={t('date')}><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t('shift')}><Seg options={[{ value: 'morning', label: t('morning') }, { value: 'evening', label: t('evening') }]} value={shift} onChange={setShift} /></Field>
        </div>
        <Seg big options={[{ value: 'cow', label: t('cow'), cls: 'cow' }, { value: 'buffalo', label: t('buffalo'), cls: 'buf' }]} value={animal} onChange={setAnimal} />
        <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={sid} onChange={(v) => { setSid(v); setTimeout(() => qtyRef.current?.focus(), 30); }} autoFocus /></Field>
        <div className="entry-grid">
          <Field label={t('qty')}><Num ref={qtyRef} value={f.qty} onChange={(v) => setF({ ...f, qty: v })} className="xl" /></Field>
          <Field label={t('fat')}><Num value={f.fat} step="0.1" onChange={(v) => setF({ ...f, fat: v })} className="xl" /></Field>
          {s.use_degree
            ? <Field label={t('degree')}><Num value={f.degree} step="0.5" onChange={(v) => setF({ ...f, degree: v })} className="xl" /></Field>
            : <Field label={t('snf')}><Num value={f.snf} step="0.1" onChange={(v) => setF({ ...f, snf: v })} className="xl" /></Field>}
          <Field label={t('cans')}><Num value={f.cans} step="1" onChange={(v) => setF({ ...f, cans: v })} /></Field>
          <Field label={t('temp')}><Num value={f.temp} step="0.5" onChange={(v) => setF({ ...f, temp: v })} /></Field>
        </div>
        <div className={'calc q-' + q}>
          <div><small>{t('rate')}</small><b>{chart ? inr(rate) : (lang === 'en' ? 'No rate chart' : 'दर पत्रक नाही')}</b></div>
          <div><small>{t('amount')}</small><b>{inr(amount)}</b></div>
          <div><small>{t('quality')}</small><b>{q === 'ok' ? '✓ ' + (lang === 'en' ? 'Good' : 'चांगले') : q === 'low' ? '! ' + (lang === 'en' ? 'Below norm' : 'कमी गुणवत्ता') : '✕ ' + (lang === 'en' ? 'Very low' : 'खूप कमी')}</b></div>
          {s.use_degree && snf > 0 && <div><small>{t('snf')}</small><b>{snf}</b></div>}
        </div>
        <div className="row gap wrap">
          <button className="btn primary big grow" onClick={() => save(false)}><Check /> {t('save')}</button>
          <button className="btn danger big" onClick={() => setRejectOpen(true)}><Ban /> {t('reject')}</button>
          {editing && <button className="btn big" onClick={() => { setEditing(null); setF(blank); setSid(''); }}>{t('cancel')}</button>}
        </div>
      </Card>

      <div className="grid2">
        <Card title={`${t('entries')} · ${rows.length}`} right={<span className="muted">{ltr(tot.q)} L · {inr(tot.amt)}</span>}>
          {rows.length ? (
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>{t('society')}</th><th></th><th className="r">L</th><th className="r">{t('fat')}</th><th className="r">{t('snf')}</th><th className="r">{t('amount')}</th><th></th></tr></thead>
              <tbody>{rows.map((r) => { const so = data.societies.find((x) => x.id === r.society_id); return (
                <tr key={r.id} className={r.rejected ? 'rej' : ''}>
                  <td><b>{so?.code}</b> <span className="hide-sm">{so?.name}</span></td>
                  <td><span className={'animal-tag ' + r.animal}>{t(r.animal)}</span></td>
                  <td className="r">{ltr(r.qty)}</td>
                  <td className="r"><span className={'q-' + qualityStatus(data, r.animal, r.fat, r.snf)}>{r.fat}</span></td>
                  <td className="r">{r.snf}</td>
                  <td className="r">{r.rejected ? <Badge tone="red">{t('rejected')}</Badge> : inr(r.amount)}</td>
                  <td className="actions">
                    <a className="btn tiny" href={waLink(so?.phone, slip(r))} target="_blank" rel="noreferrer" aria-label="WhatsApp" onClick={() => update((d) => logMsg(d, { to: so?.name, phone: so?.phone, kind: 'slip', text: slip(r) }))}><MessageCircle /></a>
                    <button className="btn tiny" aria-label={t('edit')} onClick={() => startEdit(r)}><Pencil /></button>
                    <button className="btn tiny del-btn" aria-label={t('del')} onClick={() => remove(r)}><Trash2 /></button>
                  </td>
                </tr>); })}</tbody>
            </table></div>
          ) : <Empty />}
        </Card>
        <Card title={`${t('pending')} · ${pending.length}`}>
          {pending.length ? <div className="chips">{pending.map((p) => <button key={p.id} className="chip" onClick={() => { setSid(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => qtyRef.current?.focus(), 300); }}>{p.code} {p.name}</button>)}</div>
            : <Empty text={lang === 'en' ? 'All societies done ✓' : 'सर्व संस्था पूर्ण ✓'} />}
        </Card>
      </div>

      {rejectOpen && (
        <Modal title={t('reject')} onClose={() => setRejectOpen(false)} footer={<><button className="btn" onClick={() => setRejectOpen(false)}>{t('cancel')}</button><button className="btn danger" onClick={() => save(true)}>{t('reject')}</button></>}>
          <p className="muted">{soc ? `${soc.code} ${soc.name}` : ''} · {f.qty || 0} L</p>
          <div className="chips">{['आंबट / Sour', 'भेसळ / Adulterated', 'कमी फॅट / Low FAT', 'जास्त तापमान / High temperature', 'घाण / Dirty'].map((x) => <button key={x} className={'chip' + (reason === x ? ' on' : '')} onClick={() => setReason(x)}>{x}</button>)}</div>
          <Field label={t('reason')} wide><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        </Modal>
      )}
    </div>
  );
}
