import React, { useState } from 'react';
import { useT, LangCtx } from '../i18n.js';
import { Card, Field, Num, Seg, Modal, Badge, SocietyPicker, toast, Empty, ask } from '../ui.jsx';
import { uid, today, inr, round2, feedOutstanding, audit } from '../store.js';

export default function Feed({ data, update, user }) {
  const t = useT();
  const lang = React.useContext(LangCtx);
  const [sale, setSale] = useState(null);
  const [item, setItem] = useState(null);
  const soc = (id) => data.societies.find((s) => s.id === id);
  const feed = (id) => data.feeds.find((f) => f.id === id);

  const saveSale = async () => {
    const f = feed(sale.feed_id);
    const qty = Number(sale.qty);
    if (!sale.society_id || !f || !(qty > 0)) return toast(lang === 'en' ? 'Select society, item and quantity' : 'संस्था, वस्तू व नग टाका');
    if (qty > f.stock && !await ask(lang === 'en' ? 'Not enough stock. Save anyway?' : 'साठा कमी आहे. तरी जतन करायचे?')) return;
    update((d) => {
      const rate = Number(sale.rate) || f.price;
      d.feedSales.push({ id: uid(), date: sale.date, society_id: sale.society_id, feed_id: f.id, qty, rate, total: round2(qty * rate), payment: sale.payment });
      d.feeds.find((x) => x.id === f.id).stock = round2(f.stock - qty);
    });
    setSale(null); toast(t('saved'));
  };
  const saveItem = () => {
    if (!item.name) return;
    update((d) => {
      const rec = { ...item, price: Number(item.price) || 0, stock: Number(item.stock) || 0 };
      const i = d.feeds.findIndex((x) => x.id === item.id);
      if (i >= 0) { audit(d, user.name, 'edit', 'feed', d.feeds[i], rec); d.feeds[i] = rec; }
      else d.feeds.push({ ...rec, id: uid(), code: 'F' + String(d.feeds.length + 1).padStart(3, '0') });
    });
    setItem(null); toast(t('saved'));
  };
  const totalDue = round2(data.societies.reduce((a, s) => a + feedOutstanding(data, s.id), 0));

  return (
    <div className="page">
      <div className="page-h"><h2>{t('feed')}</h2>
        <div className="row gap"><button className="btn primary" onClick={() => setSale({ society_id: '', feed_id: data.feeds[0]?.id, qty: '', rate: '', payment: 'udhar', date: today() })}>+ {lang === 'en' ? 'Sell to society' : 'संस्थेला विक्री'}</button>
          <button className="btn" onClick={() => setItem({ name: '', unit: 'बॅग', price: '', stock: '' })}>+ {lang === 'en' ? 'Item' : 'वस्तू'}</button></div></div>
      <div className="stats">
        {data.feeds.map((f) => <div key={f.id} className={'stat ' + (f.stock < 50 ? 'amber' : '')} onClick={() => setItem({ ...f })} role="button">
          <div className="stat-l">{f.code} · {f.name}</div><div className="stat-v">{f.stock} {f.unit}</div><div className="stat-s">{inr(f.price)} / {f.unit}{f.stock < 50 ? ' · ⚠ ' + (lang === 'en' ? 'low stock' : 'कमी साठा') : ''}</div></div>)}
        <div className="stat red"><div className="stat-l">{t('feedDue')}</div><div className="stat-v">{inr(totalDue)}</div></div>
      </div>
      <Card title={lang === 'en' ? 'Sales to societies' : 'संस्थांना विक्री'}>
        {data.feedSales.length ? <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{t('date')}</th><th>{t('society')}</th><th>{lang === 'en' ? 'Item' : 'वस्तू'}</th><th className="r">{lang === 'en' ? 'Qty' : 'नग'}</th><th className="r">{t('amount')}</th><th></th></tr></thead>
          <tbody>{[...data.feedSales].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => (
            <tr key={x.id}><td>{x.date}</td><td><b>{soc(x.society_id)?.code}</b> {soc(x.society_id)?.name}</td><td>{feed(x.feed_id)?.name}</td>
              <td className="r">{x.qty} {feed(x.feed_id)?.unit}</td><td className="r">{inr(x.total)}</td>
              <td>{x.payment === 'udhar' ? <Badge tone="amber">{lang === 'en' ? 'Credit' : 'उधार'}</Badge> : <Badge tone="green">{lang === 'en' ? 'Cash' : 'रोख'}</Badge>}</td></tr>))}</tbody>
        </table></div> : <Empty />}
      </Card>
      <Card title={t('outstanding') + ' – ' + t('societies')}>
        <table className="tbl"><tbody>{data.societies.map((s) => ({ s, due: feedOutstanding(data, s.id) })).filter((x) => x.due > 0).map((x) => (
          <tr key={x.s.id}><td><b>{x.s.code}</b> {x.s.name}</td><td className="r">{inr(x.due)}</td>
            <td>{data.kapatRules.some((k) => k.society_id === x.s.id && k.category === 'feed' && k.active) ? <Badge tone="green">{lang === 'en' ? 'Auto-recovery on' : 'आपोआप कपात'}</Badge> : <Badge tone="amber">{lang === 'en' ? 'No rule' : 'नियम नाही'}</Badge>}</td></tr>))}</tbody></table>
      </Card>
      {sale && (
        <Modal title={lang === 'en' ? 'Cattle feed sale' : 'पशुखाद्य विक्री'} onClose={() => setSale(null)} footer={<><button className="btn" onClick={() => setSale(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveSale}>{t('save')}</button></>}>
          <Field label={t('society')} wide><SocietyPicker societies={data.societies} value={sale.society_id} onChange={(v) => setSale({ ...sale, society_id: v })} /></Field>
          <div className="form-grid">
            <Field label={lang === 'en' ? 'Item' : 'वस्तू'} wide><select value={sale.feed_id} onChange={(e) => setSale({ ...sale, feed_id: e.target.value })}>{data.feeds.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.stock} {f.unit})</option>)}</select></Field>
            <Field label={lang === 'en' ? 'Quantity' : 'नग'}><Num value={sale.qty} step="1" onChange={(v) => setSale({ ...sale, qty: v })} /></Field>
            <Field label={t('rate') + ' ₹'}><Num value={sale.rate} placeholder={String(feed(sale.feed_id)?.price || '')} onChange={(v) => setSale({ ...sale, rate: v })} /></Field>
            <Field label={t('date')}><input type="date" value={sale.date} onChange={(e) => setSale({ ...sale, date: e.target.value })} /></Field>
          </div>
          <Seg big options={[{ value: 'udhar', label: lang === 'en' ? 'Credit (recover in bill)' : 'उधार (बिलातून कपात)' }, { value: 'rokh', label: lang === 'en' ? 'Cash' : 'रोख' }]} value={sale.payment} onChange={(v) => setSale({ ...sale, payment: v })} />
          <div className="calc"><div><small>{t('total')}</small><b>{inr((Number(sale.qty) || 0) * (Number(sale.rate) || feed(sale.feed_id)?.price || 0))}</b></div></div>
        </Modal>
      )}
      {item && (
        <Modal title={lang === 'en' ? 'Feed item' : 'पशुखाद्य वस्तू'} onClose={() => setItem(null)} footer={<><button className="btn" onClick={() => setItem(null)}>{t('cancel')}</button><button className="btn primary" onClick={saveItem}>{t('save')}</button></>}>
          <div className="form-grid">
            <Field label={lang === 'en' ? 'Name' : 'नाव'} wide><input value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Unit' : 'एकक'}><input value={item.unit} onChange={(e) => setItem({ ...item, unit: e.target.value })} /></Field>
            <Field label={lang === 'en' ? 'Price ₹' : 'किंमत ₹'}><Num value={item.price} onChange={(v) => setItem({ ...item, price: v })} /></Field>
            <Field label={lang === 'en' ? 'Stock' : 'साठा'}><Num value={item.stock} step="1" onChange={(v) => setItem({ ...item, stock: v })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
