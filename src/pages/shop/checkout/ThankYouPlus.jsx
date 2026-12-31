// Bedankpagina (vervangt ThankYou in ShopPage.jsx): betaling nakijken, aankoopevent (één keer per
// bestelling) en het aanbod na aankoop: één keer getoond, verloopt; "Voeg toe aan mijn
// bestelling" maakt een vervolgbestelling met een eigen betaling.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { INK, SUB, OK, btn, ghost, input, keuzeRegel, eurText, Err, LIJN } from './ui';
import { ProIcon } from '../front/ProIcons';
import { keuzeNaamVan, kiesMelding } from '../front/keuze';
import { track, consentForCheckout } from './consent';
import { BonRegel } from '../front/Blad';
import { useRegelFotos, RegelFoto } from '../front/regelFoto';
import { Purchases } from './ProductTypes'; // downloads en afspraken van deze bestelling
import { kies, nieuw } from '../front/vorm'; // vorige of nieuwe vorm van de winkel

const ss = { get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };

/** Wat er besteld is, wanneer en waar het komt, in hetzelfde vak als het overzicht bij het afrekenen. */
function Besteld({ api, checkoutId, totaal }) {
  const [p, setP] = useState(null);
  useEffect(() => { let leeft = true; api(`/checkout-plus/purchase/${checkoutId}`).then((d) => { if (leeft) setP(d); }).catch(() => {}); return () => { leeft = false; }; }, [api, checkoutId]);
  const foto = useRegelFotos(api, p?.items || []);
  const [thuis] = useState(() => { try { const x = JSON.parse(ss.get('nimbi-bezorging') || 'null'); return x && Math.abs(Number(x.totaal) - Number(totaal)) < 0.005 ? x : null; } catch { return null; } });
  if (!p?.items?.length) return null;
  const korting = p.items.reduce((t, l) => t + l.price * l.quantity, 0) + Number(p.shipping || 0) - Number(p.value || 0);
  return (
    <div className="shop-bon">
      <h2 className="shop-bonkop">{tNL("Je bestelling")}</h2>
      {p.items.map((l, i) => (
        <div key={`${l.sku_ref}-${i}`} className="shop-bonitem">
          <RegelFoto src={foto(l)} px={56} />
          <div style={{ flex: 1, minWidth: 0 }}>{l.quantity > 1 ? `${l.quantity} × ` : ''}{l.title}</div><div style={{ whiteSpace: 'nowrap' }}>{eurText(l.price * l.quantity)}</div>
        </div>
      ))}
      {korting > 0.005 && <BonRegel naam={tNL("Korting")} bedrag={`-${eurText(korting)}`} />}
      <BonRegel naam={tNL("Verzending")} bedrag={p.shipping > 0 ? eurText(p.shipping) : tNL("Gratis")} />
      <BonRegel naam={tNL("Totaal")} bedrag={eurText(p.value)} totaal />
      {thuis?.levering?.map((t) => <div key={t} className="shop-delivery-estimate"><ProIcon name="truck" size={16} />{t}</div>)}
      {thuis?.adres?.length > 0 && <div className="shop-bonadres"><b>{tNL("Bezorgadres")}</b>{thuis.adres.map((x) => <span key={x}>{x}</span>)}</div>}
    </div>
  );
}

function PostPurchaseOffer({ api, checkoutId, root }) {
  const key = `nimbi-ppo:${checkoutId}`;
  const [o, setO] = useState(() => { try { const x = JSON.parse(ss.get(key) || 'null'); return x && new Date(x.expires_at) > new Date() ? x : null; } catch { return null; } });
  const [sku, setSku] = useState('');
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (o || ss.get(`${key}:asked`)) return;
    ss.set(`${key}:asked`, '1');
    api(`/checkout-plus/offer?checkout=${encodeURIComponent(checkoutId)}`).then((d) => { if (d?.offer) { ss.set(key, JSON.stringify(d.offer)); setO(d.offer); } }).catch(() => {});
  }, [api, checkoutId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!o) return undefined;
    if (o.product.variants.length === 1) setSku(o.product.variants[0].sku_ref);
    const tick = () => { const ms = new Date(o.expires_at) - Date.now(); setLeft(ms > 0 ? Math.ceil(ms / 60000) : 0); };
    tick(); const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [o]);
  if (!o || left === 0) return null;
  const v = o.product.variants.find((x) => x.sku_ref === sku) || o.product.variants[0];
  const keuze = keuzeNaamVan(o.product.variants.map((x) => x.size));
  const add = async () => {
    setErr(null);
    if (!sku) { setErr(kiesMelding(keuze)); return; }
    setBusy(true);
    try {
      const d = await api('/checkout-plus/offer/accept', { method: 'POST', body: { checkout_id: checkoutId, token: o.token, sku_ref: sku, accept_terms: accept,
        return_url: `${window.location.origin}${root}/bedankt?express=1`, consent: consentForCheckout() } });
      ss.set(key, 'null');
      window.location.assign(d.payment_url);
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <section aria-label={tNL("Aanbod")} className={nieuw() ? "shop-deel shop-bon" : undefined} style={nieuw() ? undefined : { border: `2px solid ${INK}`, padding: 16, marginTop: 24 }}>
      <h2 className={nieuw() ? "shop-bonkop" : undefined} style={nieuw() ? undefined : { fontSize: 18, marginTop: 0 }}>{o.headline}</h2>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {o.product.image && <img src={o.product.image} alt="" style={{ width: 110, height: 140, objectFit: 'cover' }} />}
        <div style={{ flex: '1 1 220px' }}>
          <div className={nieuw() ? "shop-klein" : undefined} style={nieuw() ? undefined : { fontSize: 12, color: SUB, textTransform: 'uppercase' }}>{o.product.brand}</div>
          <div style={{ fontWeight: 600 }}>{o.product.title}</div>
          <div style={{ margin: '6px 0' }}>{o.discount_pct > 0 && <s style={{ color: SUB, marginRight: 6 }}>{eurText(v.price)}</s>}<b>{eurText(v.offer_price)}</b>
            {o.discount_pct > 0 && <span style={{ color: kies('#166534', OK), fontSize: kies(13, 14) }}>{nieuw() ? ", " : " · "}{tNLt`${o.discount_pct}% korting`}</span>}</div>
          {o.product.variants.length > 1 && (
            <select style={{ ...input, width: 'auto', marginBottom: 8 }} value={sku} onChange={(e) => setSku(e.target.value)} aria-label={keuze}>
              <option value="">{keuze === tNL("Maat") ? tNL("Kies een maat") : tNL("Kies een optie")}</option>{o.product.variants.map((x) => <option key={x.sku_ref} value={x.sku_ref}>{[x.size, x.color].filter(Boolean).join(kies(' · ', ', ')) || tNL("Standaard")}</option>)}
            </select>
          )}
          {o.terms_required && <label style={kies({ display: 'flex', gap: 8, fontSize: 13, marginBottom: 8 }, { ...keuzeRegel, marginBottom: 12 })}><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>{tNL("Ik ga akkoord met de")} <a href={o.terms_url} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("algemene voorwaarden")}</a>.</span></label>}
          <button type="button" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={add}>{tNL("Voeg toe aan mijn bestelling")}</button>
          <p className={nieuw() ? "shop-klein" : undefined} style={kies({ fontSize: 12, color: SUB, marginBottom: 0 }, { marginBottom: 0 })}>{tNLt`Nog ${left} minuten geldig. Je betaalt dit artikel apart: we kunnen je betaling niet zonder jouw toestemming opnieuw afschrijven. Het gaat zonder verzendkosten mee met je bestelling.`}</p>
          <Err text={err} />
        </div>
      </div>
    </section>
  );
}

export default function ThankYouPlus({ api, query, onPaid, go, root }) {
  const id = query.get('checkout');
  const express = query.get('express') === '1';
  const [s, setS] = useState(null);
  useEffect(() => {
    let n = 0; let stop = false;
    const tick = async () => {
      try {
        const d = await api(`/checkouts/${id}`); setS(d);
        if (d.status === 'paid') { if (!query.get('abonnement') && !express) onPaid(); return; }
        if (d.status !== 'pending') return;
      } catch { /* nog eens */ }
      n += 1; if (!stop && n < 20) setTimeout(tick, 2000);
    };
    if (id) tick();
    return () => { stop = true; };
  }, [api, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Aankoopevent: één keer per bestelling (ook na verversen niet opnieuw).
  useEffect(() => {
    if (s?.status !== 'paid' || ss.get(`nimbi-purchase:${id}`)) return;
    ss.set(`nimbi-purchase:${id}`, '1');
    api(`/checkout-plus/purchase/${id}`).then((p) => { if (p) track('purchase', p); }).catch(() => {});
  }, [api, id, s?.status]);
  if (!s) return <div className={nieuw() ? "shop-intro" : undefined} role="status" style={nieuw() ? undefined : { color: SUB }}>{tNL("Je betaling wordt gecontroleerd…")}</div>;
  if (s.status === 'paid') return (
    <div className={nieuw() ? "shop-twee shop-bedankt" : undefined} style={nieuw() ? undefined : { maxWidth: 640 }}>
      {nieuw() ? <><div>
      <span className="shop-vinkje"><ProIcon name="check" size={26} /></span>
      <h1 className="shop-kop">{tNL("Bedankt voor je bestelling")}</h1>
      <p className="shop-intro">{tNLt`Je bestelnummer is ${s.order_number}. We hebben een bevestiging gestuurd naar ${s.email}.`}</p>
      {s.payment_status === 'invoice' && <p>{tNL("Je betaalt op rekening. De factuur zit bij de bevestiging.")}</p>}
      {query.get('abonnement') && <p>{tNL("Je abonnement loopt. In de mail staat de link om het te beheren.")}</p>}
      <Purchases api={api} checkoutId={id} go={go} />
      <div className="shop-leeg-knoppen">
        <button type="button" style={btn} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
        <button type="button" style={{ ...ghost, minHeight: 'var(--v-knop-hoog, 48px)' }} onClick={() => go('/bestelling')}>{tNL("Bestelling volgen")}</button>
      </div>
      </div>{!query.get('abonnement') && <div className="shop-twee-zij"><Besteld api={api} checkoutId={id} totaal={s.total} /></div>}</> : <><h1 style={{ fontSize: 24 }}>{tNL("Bedankt voor je bestelling")}</h1><p>{tNLt`Je bestelnummer is ${s.order_number}. We hebben een bevestiging gestuurd naar ${s.email}.`}</p>{s.payment_status === 'invoice' && <p>{tNL("Je betaalt op rekening. De factuur zit bij de bevestiging.")}</p>}{query.get('abonnement') && <p>{tNL("Je abonnement loopt. In de mail staat de link om het te beheren.")}</p>}<Purchases api={api} checkoutId={id} go={go} /><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button></>}
      {!query.get('abonnement') && <PostPurchaseOffer api={api} checkoutId={id} root={root} />}
    </div>
  );
  if (s.duplicate) return (
    <div className={nieuw() ? "shop-blad" : undefined} style={nieuw() ? undefined : { maxWidth: 640 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 24 }}>{tNL("Je had deze bestelling al betaald")}</h1>
      <p className={nieuw() ? "shop-intro" : undefined}>{tNLt`Je bestelnummer is ${s.order_number}. De tweede betaling storten we terug. Het kan een paar werkdagen duren voor het geld op je rekening staat.`}</p>
      <button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
    </div>
  );
  if (s.status === 'pending') return <div className={nieuw() ? "shop-intro" : undefined} role="status" style={nieuw() ? undefined : { color: SUB }}>{tNL("We wachten nog op de bevestiging van je betaling. Je krijgt een mail zodra die binnen is.")}</div>;
  return (
    <div className={nieuw() ? "shop-blad" : undefined} style={nieuw() ? undefined : { maxWidth: 560, borderTop: LIJN }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22 }}>{tNL("De betaling is niet gelukt")}</h1>
      <p className={nieuw() ? "shop-intro" : undefined}>{tNL("Er is niets afgeschreven. Je winkelwagen staat nog klaar.")}</p>
      <button type="button" style={btn} onClick={() => go('/afrekenen')}>{tNL("Opnieuw proberen")}</button>
    </div>
  );
}
