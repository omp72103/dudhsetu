import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useT, LangCtx } from '../i18n.js';
import { Pencil, Trash2, MessageCircle, Check, Ban, Scale, FlaskConical, CornerDownLeft, ArrowUpDown, History, RotateCcw, ChevronDown } from 'lucide-react';
import { Card, Field, Num, Seg, Badge, Modal, toast, Empty, ask } from '../ui.jsx';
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
  const [code, setCode] = useState('');
  const [more, setMore] = useState(false);
  const touchedAnimal = useRef(false);
  const qtyRef = useRef();
  // Move the cursor immediately (fast typists and scanners type ahead); retry once the field is enabled.
  const focus = (id) => {
    const go = () => { const el = document.getElementById(id); if (el && !el.disabled) { el.focus(); el.select?.(); return true; } return false; };
    if (!go()) requestAnimationFrame(() => { if (!go()) setTimeout(go, 60); });
  };
  // "+" button (bottom bar / desktop) → a fresh entry for the current shift, cursor in the society box
  useEffect(() => {
    const fresh = () => {
      window.__dsNewEntry = false;
      setEditing(null); setF(blank); setSid(''); setCode(''); setDate(today()); setShift(currentShift()); setRejectOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => { const el = document.getElementById('code-input'); if (el) { el.focus(); el.select(); } }, 180);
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

  // ---- Dudh Dairy style fast entry ----
  // FAT/SNF auto-decimal: "45" → 4.5; a leading 1 stays whole ("12" → 12, high buffalo FAT); max one decimal.
  const fmtFS = (raw) => {
    const c = String(raw ?? '').replace(/[^\d.]/g, ''); if (!c) return '';
    if (c.includes('.')) { const [w, d] = c.split('.'); return `${w.slice(0, 2)}.${(d || '').slice(0, 1)}`; }
    if (c.length === 1) return c; return c[0] === '1' ? c.slice(0, 2) : `${c[0]}.${c[1]}`;
  };
  const decimal = (v) => /^\d*\.?\d{0,2}$/.test(v);
  const matches = useMemo(() => {
    const q = code.trim().toLowerCase(); if (!q || soc) return [];
    return data.societies.filter((x) => x.active !== false && (x.code.startsWith(q) || x.name.toLowerCase().includes(q))).slice(0, 6);
  }, [code, soc, data.societies]);
  const existing = (memberId, an = animal, d = date, sh = shift) => data.receipts.find((r) => r.society_id === memberId && r.date === d && r.shift === sh && r.animal === an);
  const prevShift = useMemo(() => soc && data.receipts.filter((r) => r.society_id === soc.id && r.animal === animal && !r.rejected && (r.date < date || (r.date === date && r.shift === 'morning' && shift === 'evening')))
    .sort((a, b) => (a.date === b.date ? (a.shift < b.shift ? 1 : -1) : a.date < b.date ? 1 : -1))[0], [soc, animal, date, shift, data.receipts]);
  // Pick a member: default the milk type, and if they already gave milk this shift, open that entry for editing.
  const choose = (m, focusNext = true) => { flushSync(() => chooseNow(m, false)); if (focusNext) focus('qty-input'); };
  const chooseNow = (m, focusNext) => {
    let an = animal;
    if (!touchedAnimal.current) { an = m.cow === false && m.buffalo ? 'buffalo' : 'cow'; setAnimal(an); }
    setSid(m.id); setCode(m.code);
    const ex = existing(m.id, an);
    if (ex) { setEditing(ex); setF({ qty: String(ex.qty), fat: String(ex.fat), snf: String(ex.snf), degree: ex.degree ? String(ex.degree) : '', cans: ex.cans, temp: ex.temp || '' }); }
    else if (editing) { setEditing(null); setF(blank); }
    if (focusNext) setTimeout(() => focus('qty-input'), 0);
  };
  const onCode = (v) => {
    setCode(v); touchedAnimal.current = false;
    if (sid) { setSid(''); if (editing) { setEditing(null); setF(blank); } }
    const exact = data.societies.find((x) => x.code === v.trim() && x.active !== false);
    if (exact) chooseNow(exact, false);
  };
  const flip = () => { if (!soc) return; touchedAnimal.current = true; const an = animal === 'cow' ? 'buffalo' : 'cow'; setAnimal(an); const ex = existing(soc.id, an); if (ex) { setEditing(ex); setF({ qty: String(ex.qty), fat: String(ex.fat), snf: String(ex.snf), degree: ex.degree ? String(ex.degree) : '', cans: ex.cans, temp: ex.temp || '' }); } else if (editing && editing.society_id === soc.id) { setEditing(null); setF(blank); } };
  const resetEntry = () => { flushSync(() => { setF(blank); setEditing(null); setSid(''); setCode(''); setRejectOpen(false); setReason(''); }); touchedAnimal.current = false; focus('code-input'); };
  const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(); const g = a.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.12); } catch { /* no audio */ } if (navigator.vibrate) navigator.vibrate(30); };
  const keyNav = (e, next) => {
    if (e.key === 'Enter') { e.preventDefault(); if (next === 'save') save(false); else focus(next); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); flip(); }
    if (e.key === 'Escape') { e.preventDefault(); resetEntry(); }
  };
  useEffect(() => { if (matchMedia('(hover: hover)').matches && !window.__dsNewEntry) focus('code-input'); }, []);

  const valid = sid && Number(f.qty) > 0 && Number(f.fat) > 0 && (snf > 0);
  const save = (rejected = false) => {
    if (!sid) { focus('code-input'); return toast(lang === 'en' ? 'Enter society code' : 'संस्था कोड टाका'); }
    if (!(Number(f.qty) > 0)) { focus('qty-input'); return toast(lang === 'en' ? 'Enter litres' : 'लिटर टाका'); }
    if (!rejected && !(Number(f.fat) > 0)) { focus('fat-input'); return toast(lang === 'en' ? 'Enter FAT' : 'फॅट टाका'); }
    if (!rejected && !(snf > 0)) { focus(s.use_degree ? 'degree-input' : 'snf-input'); return toast(lang === 'en' ? (s.use_degree ? 'Enter degree' : 'Enter SNF') : (s.use_degree ? 'डिग्री टाका' : 'एस.एन.एफ टाका')); }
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
    toast(rejected ? `${t('rejected')}: ${soc.code}` : `${editing ? (lang === 'en' ? 'Updated' : 'बदलले') : t('saved')} ${soc.code} · ${ltr(rec.qty)} L · ${inr(rec.amount)}`);
    beep(); resetEntry();
  };
  const startEdit = (r) => {
    setEditing(r); setDate(r.date); setShift(r.shift); setAnimal(r.animal); setSid(r.society_id); touchedAnimal.current = true;
    setCode(data.societies.find((x) => x.id === r.society_id)?.code || '');
    setF({ qty: String(r.qty), fat: String(r.fat), snf: String(r.snf), degree: r.degree ? String(r.degree) : '', cans: r.cans, temp: r.temp || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' }); focus('qty-input');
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
        <div className="fe" onKeyDown={(e) => { if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.tagName !== 'INPUT') { e.preventDefault(); flip(); } }}>
          <div className="fe-row">
            <label className="fe-f fe-code">
              <span>{lang === 'en' ? 'Code' : 'कोड'} <em>{soc ? '✓' : `(${data.societies.filter((x) => x.active !== false).length})`}</em></span>
              <input id="code-input" type="text" inputMode="numeric" autoComplete="off" enterKeyHint="next" value={code} placeholder={data.societies[0]?.code || '1'}
                onChange={(e) => onCode(e.target.value)} onFocus={(e) => e.target.select()}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const one = soc || (matches.length === 1 ? matches[0] : null); if (one) { if (!soc) choose(one); else focus('qty-input'); } else toast(lang === 'en' ? 'Code not found' : 'कोड सापडला नाही'); return; } keyNav(e, 'qty-input'); }} />
            </label>
            <div className={'fe-who' + (soc ? ' on' : code ? ' miss' : '')}>
              {soc ? <><b>{soc.name}</b><small>{soc.village}{prevShift ? <> · <History size={12} /> {lang === 'en' ? 'Last' : 'मागील'}: {ltr(prevShift.qty)} L · {prevShift.fat}/{prevShift.snf}</> : ''}</small></>
                : code ? <b>{lang === 'en' ? 'No exact code – pick below or keep typing' : 'अचूक कोड नाही – खालून निवडा'}</b> : <small>{lang === 'en' ? 'Type code or name' : 'कोड किंवा नाव टाका'}</small>}
            </div>
          </div>
          {matches.length > 0 && <div className="fe-sug">{matches.map((m) => <button key={m.id} type="button" onClick={() => choose(m)}><b>{m.code}</b> {m.name}</button>)}</div>}
          {editing && soc && <div className="fe-edit"><Pencil size={14} /> {lang === 'en' ? 'Entry already exists for this shift – you are editing it' : 'या पाळीची नोंद आधीच आहे – बदल करत आहात'}</div>}
          <Seg big options={[{ value: 'cow', label: t('cow'), cls: 'cow' }, { value: 'buffalo', label: t('buffalo'), cls: 'buf' }]} value={animal} onChange={(v) => { if (v !== animal) flip(); if (!soc) setAnimal(v); }} />
          <div className="fe-grid">
            <label className="fe-f"><span>{lang === 'en' ? 'Litres' : 'लिटर'}</span>
              <input id="qty-input" ref={qtyRef} type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" value={f.qty} placeholder="0.0" disabled={!soc}
                onChange={(e) => decimal(e.target.value) && setF({ ...f, qty: e.target.value })} onFocus={(e) => e.target.select()} onKeyDown={(e) => keyNav(e, 'fat-input')} /></label>
            <label className="fe-f"><span>{t('fat')}{prevShift && <em>{prevShift.fat}</em>}</span>
              <input id="fat-input" type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" value={f.fat} placeholder="0.0" disabled={!soc}
                onChange={(e) => setF({ ...f, fat: fmtFS(e.target.value) })} onFocus={(e) => e.target.select()} onKeyDown={(e) => keyNav(e, s.use_degree ? 'degree-input' : 'snf-input')} /></label>
            {s.use_degree
              ? <label className="fe-f"><span>{t('degree')}</span>
                <input id="degree-input" type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={f.degree} placeholder="0.0" disabled={!soc}
                  onChange={(e) => decimal(e.target.value) && setF({ ...f, degree: e.target.value })} onFocus={(e) => e.target.select()} onKeyDown={(e) => keyNav(e, 'save')} /></label>
              : <label className="fe-f"><span>{t('snf')}{prevShift && <em>{prevShift.snf}</em>}</span>
                <input id="snf-input" type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={f.snf} placeholder="0.0" disabled={!soc}
                  onChange={(e) => setF({ ...f, snf: fmtFS(e.target.value) })} onFocus={(e) => e.target.select()} onKeyDown={(e) => keyNav(e, 'save')} /></label>}
          </div>
          <button type="button" className="fe-more" onClick={() => setMore(!more)} aria-expanded={more}><ChevronDown size={15} style={{ transform: more ? 'rotate(180deg)' : 'none' }} /> {lang === 'en' ? 'Cans & temperature' : 'कॅन व तापमान'}</button>
          {more && <div className="entry-grid">
            <Field label={t('cans')}><Num value={f.cans} step="1" onChange={(v) => setF({ ...f, cans: v })} /></Field>
            <Field label={t('temp')}><Num value={f.temp} step="0.5" onChange={(v) => setF({ ...f, temp: v })} /></Field>
          </div>}
          <div className="fe-keys" aria-hidden="true"><span><CornerDownLeft size={13} /> {lang === 'en' ? 'Enter = next / save' : 'Enter = पुढे / जतन'}</span><span><ArrowUpDown size={13} /> {lang === 'en' ? 'cow / buffalo' : 'गाय / म्हैस'}</span><span><kbd>Esc</kbd> {lang === 'en' ? 'new entry' : 'नवीन नोंद'}</span></div>
        </div>
        <div className={'calc q-' + q}>
          <div><small>{t('rate')}</small><b>{chart ? inr(rate) : (lang === 'en' ? 'No rate chart' : 'दर पत्रक नाही')}</b></div>
          <div><small>{t('amount')}</small><b>{inr(amount)}</b></div>
          <div><small>{t('quality')}</small><b>{q === 'ok' ? '✓ ' + (lang === 'en' ? 'Good' : 'चांगले') : q === 'low' ? '! ' + (lang === 'en' ? 'Below norm' : 'कमी गुणवत्ता') : '✕ ' + (lang === 'en' ? 'Very low' : 'खूप कमी')}</b></div>
          {s.use_degree && snf > 0 && <div><small>{t('snf')}</small><b>{snf}</b></div>}
        </div>
        <div className="row gap wrap">
          <button id="save-btn" className="btn primary big grow" onClick={() => save(false)}><Check /> {editing ? (lang === 'en' ? 'Update' : 'बदल जतन करा') : t('save')}</button>
          <button className="btn danger big" onClick={() => setRejectOpen(true)}><Ban /> {t('reject')}</button>
          {(editing || soc) && <button className="btn big" onClick={resetEntry}><RotateCcw /> {editing ? t('cancel') : (lang === 'en' ? 'Clear' : 'साफ करा')}</button>}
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
          {pending.length ? <div className="chips">{pending.map((p) => <button key={p.id} className="chip" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); touchedAnimal.current = false; choose(p); }}>{p.code} {p.name}</button>)}</div>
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
