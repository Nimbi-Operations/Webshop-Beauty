// Deel van ShopPage.jsx (de winkel, /shop/:slug): bestelling bekijken en opzoeken, retour, annuleren en klachten.
import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL } from '../../config.js';
import { tNL, tNLt } from '../../i18n/tNL';
import { translateError } from '../../i18n/translateError';
import { appConfirm } from '../../components/ui/appDialog';
import { merchantHidden } from './merchantVisibility';
import { shopSlug } from './checkout/ui';
import { Err, Field, FormErrors } from './formFields'; // naam en foutmelding bij het veld
import { shopLocale, winkelWoord } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { OrderQuestion } from './service/ShopService';
import { INK, SUB, LIJN, LINE, btn, ghost, input, eur, store } from './shopBasis';
import { OK, card, kies, nieuw, Blok } from './front/vorm';
import { BonRegel } from './front/Blad';

/** "25 december 2026" in de taal van de bezoeker. */
export const bestelDag = (d) => new Date(d).toLocaleDateString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
/** Hoe het met een bestelling staat, in één woord. soort: weg | klaar | onderweg | bezig (voor de opmaak). */
export function bestelStand(o) {
  if (o.status === 'canceled' || o.fulfillment_status === 'canceled') return { soort: 'weg', tekst: tNL("Geannuleerd") };
  if (o.fulfillment_status === 'delivered') return { soort: 'klaar', tekst: tNL("Bezorgd") };
  if (/^partial/.test(o.fulfillment_status || '')) return { soort: 'onderweg', tekst: tNL("Deels verzonden") };
  if (o.status === 'completed' || ['fulfilled', 'shipped'].includes(o.fulfillment_status)) return { soort: 'onderweg', tekst: winkelWoord("Verzonden") };
  return { soort: 'bezig', tekst: tNL("Wordt klaargemaakt") };
}

// ── Bestelling volgen ────────────────────────────────────────────────────────
function OrderActions({ o, actions }) {
  const [mode, setMode] = useState(null);
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const { api, creds, token, cartKey, root, go } = actions;
  const post = (path, body) => api(path, { method: 'POST', token, body: { ...(creds || { order_number: o.number }), ...body } });
  const canCancel = o.status !== 'canceled' && o.shipments.every((s) => s.status === 'new');
  // Retourneren gaat via het retourportaal: ingelogd opent het meteen, anders met het bestelnummer al ingevuld.
  const toReturns = () => { const to = `/retourneren?order=${encodeURIComponent(o.number)}`; if (go) go(to); else window.location.assign(`${root}${to}`); };
  // Herroepknop (art. 11a): altijd zichtbaar bij een bestelling die niet geannuleerd is; de termijn controleert /herroepen.
  const toWithdraw = () => { const to = `/herroepen?order=${encodeURIComponent(o.number)}`; if (go) go(to); else window.location.assign(`${root}${to}`); };
  const cancel = async () => { if (!(await appConfirm(tNL("Weet je zeker dat je deze bestelling wilt annuleren?"), { danger: true, confirmLabel: tNL("Bestelling annuleren"), cancelLabel: tNL("Terug") }))) return; setErr(null); try { const d = await post('/orders/cancel', {}); setMsg(d.message); } catch (x) { setErr(x.message); } };
  const again = async () => { setErr(null); try { const c = await post('/orders/reorder', {}); store.set(cartKey, c.id); window.location.assign(`${root}/winkelwagen`); } catch (x) { setErr(x.message); } };
  return (
    <div style={{ marginTop: kies(14, 22) }}>
      <div className={nieuw() ? "shop-regel-knoppen" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {o.status !== 'canceled' && <button type="button" style={ghost} onClick={toReturns}>{tNL("Retour aanvragen")}</button>}
        {o.status !== 'canceled' && <button type="button" style={ghost} onClick={toWithdraw}>{tNL("Overeenkomst herroepen")}</button>}
        {canCancel && <button type="button" style={ghost} onClick={cancel}>{tNL("Annuleren")}</button>}
        <button type="button" style={ghost} onClick={again}>{tNL("Opnieuw bestellen")}</button>
        {creds?.email && <button type="button" style={ghost} onClick={() => setMode(mode === 'complaint' ? null : 'complaint')}>{tNL("Klacht melden")}</button>}
      </div>
      {mode === 'complaint' && <ComplaintBox o={o} api={api} creds={creds} />}
      {creds?.email && <ComplaintThreads api={api} creds={creds} />}
      <OrderQuestion o={o} api={api} creds={creds} token={token} />
      {msg && <p style={{ fontSize: 14, color: kies('#166534', OK) }}>{msg}</p>}
      <Err text={err} />
    </div>
  );
}

function ComplaintBox({ o, api, creds }) {
  const [f, setF] = useState({ subject: '', message: '', merchant_order: '' }); const [files, setFiles] = useState([]); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return; setErr(null);
    try { const r = await fetch(`${API_BASE_URL}/api/store/${encodeURIComponent(shopSlug())}/complaints/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': file.type }, body: file }); const j = await r.json(); if (!r.ok) throw new Error(translateError(j.message) || tNL("Uploaden mislukt.")); setFiles([...files, j.data]); }
    catch (x) { setErr(x.message); } finally { e.target.value = ''; }
  };
  const send = async () => { setErr(null); try { const d = await api('/complaints', { method: 'POST', body: { ...creds, ...f, attachments: files } }); setMsg(d.message); } catch (x) { setErr(x); } };
  if (msg) return <p style={{ color: kies('#166534', OK), fontSize: 14 }}>{msg}</p>;
  return (
    <FormErrors error={err}><div style={kies({ border: `1px solid ${LINE}`, padding: 14, marginTop: 10 }, { ...card, margin: '20px 0 0' })}>
      {o.shipments.length > 1 && <Field name={merchantHidden() ? tNL("Over welke zending?") : tNL("Over welke winkel?")}><select style={input} value={f.merchant_order} onChange={(e) => setF({ ...f, merchant_order: e.target.value })}><option value="">{tNL("De hele bestelling")}</option>{o.shipments.map((s) => <option key={s.number} value={s.number}>{(!merchantHidden() && s.merchant) || s.number}</option>)}</select></Field>}
      <Field name={tNL("Onderwerp")} field="subject"><input style={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={120} /></Field>
      <Field name={tNL("Wat is er gebeurd?")} field="message"><textarea style={{ ...input, minHeight: 100 }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      <label style={{ ...ghost, display: 'inline-block', cursor: 'pointer' }}>{tNL("Foto of PDF toevoegen")}<input type="file" accept="image/*,application/pdf" onChange={upload} style={{ display: 'none' }} /></label>
      {files.map((x) => <div key={x.url} style={{ fontSize: 13 }}>{x.name}</div>)}
      <div><button type="button" style={{ ...btn, marginTop: 10 }} onClick={send}>{tNL("Versturen")}</button></div><Err text={err} />
    </div></FormErrors>
  );
}
function ComplaintThreads({ api, creds }) {
  const [list, setList] = useState([]); const [text, setText] = useState({}); const [err, setErr] = useState(null);
  const load = useCallback(() => api('/complaints/list', { method: 'POST', body: creds }).then(setList).catch(() => {}), [api, creds]);
  useEffect(() => { load(); }, [load]);
  const reply = async (id) => {
    setErr(null);
    try { await api(`/complaints/${id}/reply`, { method: 'POST', body: { ...creds, message: text[id] } }); setText({ ...text, [id]: '' }); load(); } catch (x) { setErr({ id, text: x.message }); }
  };
  if (!list.length) return null;
  return (
    <div style={{ marginTop: 16 }}>
      <h3 className={nieuw() ? "shop-kop3" : undefined} style={nieuw() ? undefined : { fontSize: 16 }}>{tNL("Je klachten")}</h3>
      {list.map((k) => (
        <div key={k.id} style={{ borderTop: LIJN, padding: '8px 0', fontSize: 14 }}>
          <b>{k.number}</b>{nieuw() ? ", " : " · "}{k.subject}{nieuw() ? ", " : " · "}{k.status === 'closed' ? tNL("afgesloten") : tNL("open")}
          {k.messages.map((m, i) => <div key={i} style={{ borderLeft: `3px solid ${m.author === 'customer' ? LINE : INK}`, padding: '4px 10px', margin: '6px 0' }}><div style={{ color: SUB, fontSize: 12 }}>{m.author === 'customer' ? tNL("Jij") : tNL("Winkel")}</div><div style={{ whiteSpace: 'pre-line' }}>{m.body}</div></div>)}
          {k.status !== 'closed' && <Field name={tNL("Je reactie")} error={err?.id === k.id ? err.text : null} after={<button type="button" style={ghost} onClick={() => reply(k.id)}>{tNL("Versturen")}</button>}>
            <input style={input} value={text[k.id] || ''} onChange={(e) => setText({ ...text, [k.id]: e.target.value })} /></Field>}
        </div>
      ))}
    </div>
  );
}

function OrderView({ o, onInvoice, actions }) {
  return (
    <div className={nieuw() ? "shop-deel" : undefined} style={nieuw() ? undefined : { marginTop: 16 }}>
      <Blok className="shop-bon">
        <h2 className={nieuw() ? "shop-bonkop" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNLt`Bestelling ${o.number}`}</h2>
        <div className={nieuw() ? "shop-klein" : undefined} style={kies({ fontSize: 14, color: SUB }, { marginBottom: 8 })}>{kies(new Date(o.placed_at).toLocaleDateString(shopLocale()), bestelDag(o.placed_at))}{!nieuw() && <> · {eur(o.total)}</>}</div>
        {nieuw() && ((o.status === 'canceled' || o.fulfillment_status) && <p className="shop-stand" data-stand={bestelStand(o).soort}>{bestelStand(o).tekst}</p>)}
        {o.items.map((i, k) => (nieuw() ? <BonRegel key={k} naam={`${i.title} ×\u00a0${i.quantity}`} bedrag={eur(i.total)} /> : <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '6px 0', borderBottom: `1px solid ${LINE}` }}><span>{i.title} × {i.quantity}</span><span>{eur(i.total)}</span></div>))}
        {nieuw() && (<BonRegel naam={tNL("Totaal")} bedrag={eur(o.total)} totaal />)}
      </Blok>
      {o.shipments.map((s) => (
        <div key={s.number} style={{ fontSize: kies(14, 15), marginTop: kies(10, 18) }}>
          <b>{(!merchantHidden() && s.merchant) || (o.shipments.length > 1 ? tNLt`Zending ${s.number}` : tNL("Zending"))}</b>: {s.status === 'shipped' ? tNL("verzonden") : s.status === 'canceled' ? tNL("geannuleerd") : tNL("wordt klaargemaakt")}
          {s.tracking_code && <>{nieuw() ? ", " : " · "}{s.tracking_url ? <a href={s.tracking_url} target="_blank" rel="noreferrer" style={{ color: INK }}>{s.tracking_code}</a> : s.tracking_code}</>}
        </div>
      ))}
      {onInvoice && o.invoices.map((i) => <button key={i.id} type="button" style={{ ...ghost, marginTop: 12, marginRight: 8 }} onClick={() => onInvoice(i)}>{i.kind === 'credit' ? tNL("Creditnota") : tNL("Factuur")} {i.number}</button>)}
      {actions && <OrderActions o={o} actions={actions} />}
    </div>
  );
}
function Lookup({ api, cartKey, root, go }) {
  const [no, setNo] = useState(''); const [mail, setMail] = useState('');
  const [o, setO] = useState(null); const [err, setErr] = useState(null);
  const find = async (e) => { e.preventDefault(); setErr(null); setO(null); try { setO(await api('/orders/lookup', { method: 'POST', body: { order_number: no, email: mail } })); } catch (x) { setErr(x.message); } };
  const invoice = async (i) => {
    try {
      const blob = await api('/orders/invoice', { method: 'POST', raw: true, body: { order_number: no, email: mail, invoice_id: i.id } });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${i.number}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (x) { setErr(x.message); }
  };
  return (
    <div style={nieuw() ? undefined : { maxWidth: 560 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Bestelling volgen")}</h1>
      <form onSubmit={find} className={nieuw() ? "shop-blad--smal" : undefined}>
        <Field name={tNL("Bestelnummer")}><input style={input} value={no} onChange={(e) => setNo(e.target.value)} required /></Field>
        <Field name={tNL("E-mailadres")}><input style={input} type="email" value={mail} onChange={(e) => setMail(e.target.value)} required /></Field>
        <button type="submit" style={btn}>{tNL("Opzoeken")}</button>
      </form>
      <Err text={err} />
      {o && <OrderView o={o} onInvoice={invoice} actions={{ api, creds: { order_number: no, email: mail }, cartKey, root, go }} />}
    </div>
  );
}

export { OrderView, Lookup };
