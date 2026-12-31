// Deel van ShopPage.jsx (de winkel, /shop/:slug): zakelijk bestellen: aanvraag, offerte, bestellijsten en abonnementen.
import React, { useCallback, useEffect, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { appConfirm } from '../../components/ui/appDialog';
import { Err, Field, FormErrors, Check } from './formFields'; // naam en foutmelding bij het veld
import { productThumb } from './front/themeKit';
import { shopLocale, winkelWoord } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { INK, SUB, LIJN, LINE, btn, ghost, input, eur } from './shopBasis';
import { kies, nieuw } from './front/vorm'; // vorige of nieuwe vorm van de winkel

// ── Pagina ───────────────────────────────────────────────────────────────────
// ── Zakelijk, offertes, abonnementen ─────────────────────────────────────────
// Hele zinnen, zodat elke taal haar eigen woordvolgorde houdt ("alle 2 Wochen", "cada 2 semanas").
const everyText = (count, unit) => {
  const n = Number(count) || 1;
  if (unit === 'week') return n > 1 ? tNLt`elke ${n} weken` : tNL("elke week");
  return n > 1 ? tNLt`elke ${n} maanden` : tNL("elke maand");
};
function BusinessBox({ api, token }) {
  const [b, setB] = useState(null);
  const [f, setF] = useState({ company_name: '', vat_number: '', kvk: '' });
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null); const [open, setOpen] = useState(false);
  const load = useCallback(() => api('/account/business', { token }).then(setB).catch(() => {}), [api, token]);
  useEffect(() => { load(); }, [load]);
  if (!b) return null;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try { const d = await api('/account/business', { method: 'POST', token, body: f }); setMsg(d.message); setOpen(false); load(); } catch (x) { setErr(x); }
  };
  return (
    <div style={{ marginTop: 24 }}>
      <h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL("Zakelijk")}</h2>
      {b.status === 'approved' && <p style={{ fontSize: 14 }}>{b.company_name}{b.vat_number ? kies(` · ${tNL("Btw")} ${b.vat_number}`, `, ${tNL("Btw")} ${b.vat_number}`) : ''}<br />{b.payment_terms_days != null ? tNLt`Je kunt op rekening bestellen, betaaltermijn ${b.payment_terms_days} dagen.` : tNL("Je bedrijfsgegevens staan op je facturen.")}</p>}
      {b.status === 'pending' && <p style={{ fontSize: 14, color: SUB }}>{tNLt`Je aanvraag voor ${b.company_name} wordt beoordeeld.`}</p>}
      {b.status === 'rejected' && <p style={{ fontSize: 14, color: SUB }}>{tNL("Je aanvraag voor een zakelijk account is niet goedgekeurd.")}</p>}
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      {b.status === 'none' && !open && <button type="button" style={ghost} onClick={() => setOpen(true)}>{tNL("Zakelijk account aanvragen")}</button>}
      {open && (
        <FormErrors error={err}><form onSubmit={submit} style={{ maxWidth: 420 }}>
          <Field name={tNL("Bedrijfsnaam")} field="company_name"><input style={input} required value={f.company_name} onChange={set('company_name')} autoComplete="organization" /></Field>
          <Field name={tNL("Btw-nummer")} field="vat_number"><input style={input} value={f.vat_number} onChange={set('vat_number')} placeholder="NL123456789B01" /></Field>
          <Field name={tNL("KvK-nummer")} field="kvk"><input style={input} value={f.kvk} onChange={set('kvk')} inputMode="numeric" /></Field>
          <button type="submit" style={btn}>{tNL("Aanvraag versturen")}</button>
          <Err text={err} />
        </form></FormErrors>
      )}
    </div>
  );
}
function QuoteRequest({ api, cart, token, account }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: account?.email || '', message: '' });
  const [err, setErr] = useState(null); const [done, setDone] = useState(null);
  if (done) return <p style={{ fontSize: 14, color: '#166534', marginTop: 12 }}>{done}</p>;
  if (!open) return <button type="button" className={nieuw() ? "shop-offerte" : undefined} onClick={() => setOpen(true)} style={nieuw() ? undefined : { ...ghost, marginTop: 12 }}>{tNL("Offerte aanvragen")}</button>;
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try { const d = await api('/quotes', { method: 'POST', token, body: { cart_id: cart.id, email: f.email, message: f.message } }); setDone(d.message); } catch (x) { setErr(x); }
  };
  return (
    <FormErrors error={err}><form onSubmit={submit} style={{ marginTop: 12, borderTop: LIJN, paddingTop: 12 }}>
      <div style={{ fontSize: 14, color: SUB, marginBottom: 8 }}>{tNL("Grote bestelling? Vraag een prijs aan voor deze winkelwagen. Je krijgt de offerte per mail.")}</div>
      {!token && <Field name={tNL("E-mailadres")} field="email"><input style={input} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>}
      <Field name={tNL("Toelichting")}><textarea style={{ ...input, minHeight: 70 }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} /></Field>
      <button type="submit" style={ghost}>{tNL("Offerte aanvragen")}</button>
      <Err text={err} />
    </form></FormErrors>
  );
}
function SubscriptionPlans({ api, info, token, account, root }) {
  const [plans, setPlans] = useState(null);
  const [products, setProducts] = useState({});
  const [pick, setPick] = useState(null);
  const a0 = account?.addresses?.[0] || {};
  const [f, setF] = useState({ email: account?.email || '', firstName: a0.firstName || account?.first_name || '', lastName: a0.lastName || account?.last_name || '', street: a0.street || '', houseNr: a0.houseNr || '', houseNrExt: a0.houseNrExt || '', postcode: a0.postcode || '', city: a0.city || '', accept: false });
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/subscriptions').then(async (ps) => {
      setPlans(ps);
      // ?plan=<handle> (bijv. vanaf de productpagina): dat abonnement meteen gekozen.
      try { const want = new URLSearchParams(window.location.search).get('plan'); if (want) setPick(ps.find((x) => x.handle === want) || null); } catch { /* geen adres */ }
      const out = {};
      await Promise.all(ps.map((p) => api(`/products/${encodeURIComponent(p.ref)}`).then((d) => { out[p.ref] = d; }).catch(() => {})));
      setProducts(out);
    }).catch(() => setPlans([]));
  }, [api]);
  if (!plans) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const start = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const d = await api('/subscriptions', { method: 'POST', token, body: { plan: pick.handle, customer: { email: f.email },
        shipping_address: { firstName: f.firstName, lastName: f.lastName, street: f.street, houseNr: f.houseNr, houseNrExt: f.houseNrExt || null, postcode: f.postcode, city: f.city, country: 'NL' },
        accept_terms: f.accept, return_url: `${window.location.origin}${root}/bedankt?abonnement=1` } });
      window.location.assign(d.payment_url);
    } catch (x) { setErr(x); setBusy(false); }
  };
  const g = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 };
  return (
    <div>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Abonnementen")}</h1>
      {plans.length === 0 && <p style={{ color: SUB }}>{tNL("Er zijn nu geen abonnementen.")}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
        {plans.map((p) => { const pr = products[p.ref]; const base = pr ? Number(pr.price ?? pr.variants?.[0]?.price) : NaN; const price = Number.isFinite(base) ? base * (1 -Number(p.discount_pct) / 100) * p.quantity : null; return (
          <div key={p.handle} style={{ border: `1px solid ${pick?.handle === p.handle ? INK : LINE}`, padding: 14 }}>
            {pr?.images?.[0] && <img src={pr.images[0]} alt="" style={productThumb({ width: '100%', aspectRatio: '1 / 1', padding: '8%' })} />}
            <div style={{ fontWeight: 700, marginTop: 8 }}>{p.title}</div>
            <div style={{ fontSize: 14, color: SUB }}>{p.quantity > 1 ? `${p.quantity} × ` : ''}{pr?.title || ''}{nieuw() ? ", " : " · "}{everyText(p.interval_count, p.interval_unit)}</div>
            {p.description && <div style={{ fontSize: 14, marginTop: 4 }}>{p.description}</div>}
            {price != null && <div style={{ marginTop: 6 }}>{eur(price)} {Number(p.discount_pct) > 0 && <span style={{ fontSize: 13, color: '#166534' }}>{tNLt`${Number(p.discount_pct)}% korting`}</span>}</div>}
            <button type="button" style={{ ...btn, marginTop: 10, width: '100%' }} onClick={() => setPick(p)}>{tNL("Kies dit abonnement")}</button>
          </div>); })}
      </div>
      {pick && (
        <FormErrors error={err}><form onSubmit={start} style={{ maxWidth: 560, marginTop: 28 }}>
          <h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{pick.title}</h2>
          <Field name={tNL("E-mailadres")} field="customer.email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <div style={g}>
            <Field name={tNL("Voornaam")}><input style={input} value={f.firstName} onChange={set('firstName')} autoComplete="given-name" /></Field>
            <Field name={tNL("Achternaam")} field="shipping_address.lastName"><input style={input} required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" /></Field>
          </div>
          <div style={g}>
            <Field name={tNL("Straat")} field="shipping_address.street"><input style={input} required value={f.street} onChange={set('street')} autoComplete="address-line1" /></Field>
            <Field name={tNL("Huisnummer")} field="shipping_address.houseNr"><input style={input} value={f.houseNr} onChange={set('houseNr')} inputMode="numeric" /></Field>
            <Field name={tNL("Toevoeging")}><input style={input} value={f.houseNrExt} onChange={set('houseNrExt')} /></Field>
          </div>
          <div style={g}>
            <Field name={tNL("Postcode")} field="shipping_address.postcode"><input style={input} required value={f.postcode} onChange={set('postcode')} autoComplete="postal-code" /></Field>
            <Field name={tNL("Plaats")} field="shipping_address.city"><input style={input} required value={f.city} onChange={set('city')} autoComplete="address-level2" /></Field>
          </div>
          {info?.terms?.termsUrl && <Check field="accept_terms" checked={f.accept} onChange={set('accept')}>{tNL("Ik ga akkoord met de")} <a href={info.terms.termsUrl} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("algemene voorwaarden")}</a>.</Check>}
          <p style={{ fontSize: 13, color: SUB }}>{tNL("Na je eerste betaling wordt het abonnement automatisch afgeschreven. Pauzeren of stoppen kan altijd via de link in je mail.")}</p>
          <Err text={err} />
          <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Abonnement starten")}</button>
        </form></FormErrors>
      )}
    </div>
  );
}
const SUBSTATUS = { pending: tNL("Wacht op je eerste betaling"), active: tNL("Actief"), paused: tNL("Gepauzeerd"), canceled: tNL("Opgezegd"), past_due: tNL("Betaling mislukt") };
function ManageSubscription({ api, query }) {
  const token = query.get('token') || '';
  const [s, setS] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { api('/subscriptions/manage', { method: 'POST', body: { token } }).then(setS).catch((e) => setErr(e.message)); }, [api, token]);
  const act = async (action) => {
    if (action === 'cancel' && !(await appConfirm(tNL("Weet je zeker dat je je abonnement wilt stoppen?"), { danger: true, confirmLabel: tNL("Abonnement stoppen"), cancelLabel: tNL("Terug") }))) return;
    setErr(null);
    try { setS(await api('/subscriptions/manage', { method: 'POST', body: { token, action } })); } catch (e) { setErr(e.message); }
  };
  if (err && !s) return <Err text={err} />;
  if (!s) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  return (
    <div style={{ maxWidth: 520 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{s.title}</h1>
      <p style={{ fontSize: 15 }}>{SUBSTATUS[s.status]}{nieuw() ? ", " : " · "}{everyText(s.interval_count, s.interval_unit)}</p>
      {s.status === 'active' && s.next_date && <p style={{ fontSize: 14, color: SUB }}>{tNLt`Volgende levering: ${new Date(`${s.next_date}T00:00:00Z`).toLocaleDateString(shopLocale(), { timeZone: 'UTC' })}`}</p>}
      <Err text={err} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {s.status === 'active' && <button type="button" style={ghost} onClick={() => act('pause')}>{tNL("Pauzeren")}</button>}
        {s.status === 'paused' && <button type="button" style={btn} onClick={() => act('resume')}>{tNL("Hervatten")}</button>}
        {s.status !== 'canceled' && <button type="button" style={ghost} onClick={() => act('cancel')}>{tNL("Abonnement stoppen")}</button>}
      </div>
    </div>
  );
}
function OrderLists({ api, token, cart, addLines, go }) {
  const [lists, setLists] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => { api('/account/lists', { token }).then(setLists).catch(() => setLists([])); }, [api, token]);
  if (!lists) return null;
  const save = async (next) => { setErr(null); try { setLists(await api('/account/lists', { method: 'PUT', token, body: { lists: next } })); return true; } catch (x) { setErr(x.message); return false; } };
  const cartLines = (cart?.quote?.parts || []).flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, title: [l.title, l.color, l.size].filter(Boolean).join(kies(' · ', ', ')) })));
  const fromCart = async (e) => { e.preventDefault(); if (!name.trim() || !cartLines.length) return; if (await save([...lists, { name: name.trim(), lines: cartLines }])) { setName(''); setMsg(tNL("Bewaard als bestellijst.")); } };
  const toCart = async (l) => { setErr(null); try { await addLines(l.lines.map(({ ref, sku_ref, quantity }) => ({ ref, sku_ref, quantity }))); go('/winkelwagen'); } catch (x) { setErr(x.message); } };
  return (
    <div style={{ marginTop: 24 }}>
      <h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL("Bestellijsten")}</h2>
      <p style={{ fontSize: 14, color: SUB }}>{tNL("Bewaar wat je vaak bestelt en zet het later in één keer in je winkelwagen.")}</p>
      {lists.map((l) => (
        <div key={l.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 0', borderBottom: LIJN, fontSize: 14 }}>
          <span style={{ flex: 1, minWidth: 180 }}><b>{l.name}</b>{nieuw() ? ", " : " · "}{l.lines.reduce((a, x) => a + x.quantity, 0)} {tNL("artikelen")}<br /><span style={{ color: SUB }}>{l.lines.slice(0, 4).map((x) => `${x.quantity} × ${x.title || ''}`).join(', ')}{l.lines.length > 4 ? ' …' : ''}</span></span>
          <button type="button" style={ghost} onClick={() => toCart(l)}>{winkelWoord("In winkelwagen")}</button>
          <button type="button" style={ghost} onClick={() => save(lists.filter((x) => x.id !== l.id))}>{tNL("Verwijderen")}</button>
        </div>
      ))}
      {cartLines.length > 0 ? (
        <form onSubmit={fromCart} style={{ marginTop: 10, maxWidth: 480 }}>
          <Field name={tNL("Naam van de lijst")} after={<button type="submit" style={ghost}>{tNL("Winkelwagen bewaren")}</button>}>
            <input style={input} placeholder={tNL("Naam, bijv. Weekbestelling")} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        </form>
      ) : <p style={{ fontSize: 14, color: SUB }}>{tNL("Leg artikelen in je winkelwagen om een lijst te maken.")}</p>}
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <Err text={err} />
    </div>
  );
}

export { BusinessBox, QuoteRequest, SubscriptionPlans, ManageSubscription, OrderLists };
