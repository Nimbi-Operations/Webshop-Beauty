// Slimme widgets in de storefront: productlijsten per pagina (voor jou, recent bekeken,
// bestsellers, vaak samen gekocht, ...), productpagina-extra's (levertijd, social proof, laagste prijs
// 30 dagen, andere aanbieders, acties, pasvorm, AI-samenvatting, voorraad- en prijsalarm, laagste-prijsgarantie, JSON-LD),
// reviews met verdeling/filter/foto's, vragen en antwoorden, gratis-verzendbalk, winkelscore, recente
// aankopen, nieuwsbrief-popup, shopassistent, gedeelde verlanglijst en winkelier beoordelen.
// Alles via de publieke Storefront-API; welke onderdelen aan staan bepaalt de winkel (/widgets/config).

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { API_BASE_URL, BASE_PATH } from '../../config.js';
import { marketRoot } from './service/marketState';
import { tNL, tNLt } from '../../i18n/tNL';
import { getConsent } from './checkout/consent';
import { shopSlug } from './checkout/ui';
import { merchantHidden } from './merchantVisibility';
import { ProIcon } from './front/ProIcons';
import { productThumb, PRODUCT_MEDIA, PRODUCT_IMG } from './front/themeKit';
import { thumbImg } from './front/proKit';
import { productPath } from './productPath';
import { Field, FormErrors, Err } from './formFields';
import { tShop, translateWidgetConfig, shopTextsKey, shopLocale } from './front/shopTexts';
import { translateError } from '../../i18n/translateError'; // teksten in de taal van de bezoeker
import { deliveryText } from './levering';
import { useDialog } from './legal/a11y';
import { useShopMarketing, InterestChoice } from './marketing/ShopMarketing';
import { enablePush, pushSupported, pushToken } from './shopPush';
import { INK, SUB, LINE, LIJN, BG, OK, RED, btnRij as btn, ghostRij as ghost, inputRij as input, card, linkBtn as link, keuzeRegel, kies, nieuw, Vak, Blok } from './front/vorm'; // knoppen, velden en kleuren uit het thema
import { euro, vanafPrijs, Vanaf } from './front/geld';
import { RIJ_MINSTENS, opVerkoop } from './front/storeData';
import { fotoSoort } from './front/fotoSoort';

const GOLD = 'var(--v-ster, #b45309)';
const BADGE_BG = { sale: '#b91c1c', bestseller: INK, new: '#1d4ed8', restocked: '#166534', low_stock: '#c2410c' }; // labels in de vorige vorm
const eur = euro;
const num1 = (v) => String(v).replace('.', ',');
const mem = { get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* geen opslag */ } } };

/** Anonieme sessie-ID (willekeurig, alleen in deze browser). De server bewaart alleen een hash.
 *  AVG/Telecommunicatiewet: zonder toestemming voor statistiek alleen een ID voor dit tabblad
 *  (sessionStorage, weg na sluiten); een blijvende ID (localStorage) pas na toestemming. Intrekken
 *  haalt de blijvende ID weer weg. */
const newId = () => { try { const a = new Uint8Array(16); window.crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); } catch { return null; } };
const tab = { get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };
const SID_OK = /^[A-Za-z0-9_-]{16,64}$/;
let memSid = null;
export function getSid() {
  const lasting = getConsent().analytics;
  let s = lasting ? mem.get('nimbi_sid') : tab.get('nimbi_sid');
  if (!lasting) { try { window.localStorage.removeItem('nimbi_sid'); } catch { /* geen opslag */ } }
  if (!s || !SID_OK.test(s)) {
    s = (lasting && tab.get('nimbi_sid')) || memSid || newId() || `${Date.now().toString(36)}${Array.from({ length: 4 }, () => (performance.now() * 1e6 % 36 | 0).toString(36)).join('')}`;
    if (lasting) mem.set('nimbi_sid', s); else tab.set('nimbi_sid', s);
  }
  memSid = s;
  return s;
}
let EVENTS_URL = null;
export function setEventsUrl(slug) { EVENTS_URL = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/events`; }
// Laatste klik op een widget (per product), zodat "in winkelwagen" bij die widget telt.
export function rememberWidget(ref, widget) { try { window.sessionStorage.setItem('nimbi-last-widget', JSON.stringify({ ref, widget, at: Date.now() })); } catch { /* geen opslag */ } }
export function widgetFor(ref) {
  try { const x = JSON.parse(window.sessionStorage.getItem('nimbi-last-widget') || 'null'); return x && x.ref === ref && Date.now() - x.at < 30 * 60000 ? x.widget : null; } catch { return null; }
}
export function sendEvents(events) {
  if (!EVENTS_URL || !events.length) return;
  fetch(EVENTS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: getSid(), events }), keepalive: true }).catch(() => {});
}

export function Stars({ n, size }) {
  const r = Math.round(Number(n) || 0);
  return (
    <span role="img" className={nieuw() ? "shop-sterren" : undefined} aria-label={tNLt`${num1(n)} van 5 sterren`} style={nieuw() ? undefined : { color: GOLD, fontSize: size, letterSpacing: 1 }}>
      {nieuw() ? [1, 2, 3, 4, 5].map((k) => <svg key={k} width={size || 15} height={size || 15} viewBox="0 0 20 20" fill={k <= r ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m10 1.9 2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.9l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" /></svg>) : <>{'★'.repeat(r)}{'☆'.repeat(5 - r)}</>}
    </span>
  );
}

/** Instellingen van de winkel (wat aan staat), één keer per pagina geladen. */
export function useWidgetConfig(api) {
  const [cfg, setCfg] = useState(null);
  useEffect(() => { api('/widgets/config').then(setCfg).catch(() => setCfg(null)); }, [api]);
  const lang = shopTextsKey();
  return useMemo(() => translateWidgetConfig(cfg), [cfg, lang]); // eslint-disable-line react-hooks/exhaustive-deps -- lang: andere taal = opnieuw vertalen
}

const BELANG = ['sale', 'own', 'low_stock', 'bestseller', 'new', 'restocked'];
const eenLabel = (items) => [...items].sort((a, b) => (BELANG.indexOf(a.kind) + 1 || 99) - (BELANG.indexOf(b.kind) + 1 || 99)).slice(0, 1); // één label per product, het belangrijkste
/** Label bij een product. Vorm en kleur komen uit het thema (front/vormCss.js); alleen de aanbieding heeft een eigen kleur. */
export function Badges({ items: alle }) {
  if (!alle?.length) return null;
  const items = nieuw() ? eenLabel(alle) : alle;
  return <div className="shop-badges" style={nieuw() ? undefined : { display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>{items.map((b) => <span key={b.kind} className="shop-badge" data-soort={nieuw() ? b.kind : undefined} style={nieuw() ? undefined : { background: BADGE_BG[b.kind] || INK, color: !BADGE_BG[b.kind] || b.kind === 'bestseller' ? 'var(--shop-bg, #fff)' : '#fff', fontWeight: 700, padding: '2px 6px' }}>{tNL(b.label)}</span>)}</div>;
}
const ALGEMEEN = ['new', 'low_stock', 'restocked'];
/** Een label dat op meer dan de helft van een rij staat, zegt niets meer over een product: daar weglaten. Een korte rij blijft zoals hij is. */
export function rustigeLabels(items) {
  const list = items || [];
  if (list.length < 4) return list;
  const vaak = ALGEMEEN.filter((k) => list.filter((p) => (p.badges || []).some((b) => b.kind === k)).length > list.length / 2);
  return vaak.length ? list.map((p) => (p.badges?.length ? { ...p, badges: p.badges.filter((b) => !vaak.includes(b.kind)) } : p)) : list;
}
export function MiniRating({ rating }) {
  if (!rating?.count) return null;
  return <div style={{ fontSize: 12, color: SUB }}><Stars n={rating.average} /> {num1(rating.average)} ({rating.count})</div>;
}

// Absolute productlink: een relatieve 'p/…' werd op /p/<ref> en categoriepagina's een verkeerd pad (/p/p/…).
// p: product (ref + slug → /p/<naam>--<ref>) of alleen een ref.
export function productHref(p) {
  const path = window.location.pathname;
  const i = path.lastIndexOf('/p/');
  const root = i >= 0 ? path.slice(0, i) : marketRoot(BASE_PATH); // BASE_PATH (src/config.js) plus de submap van een markt
  return `${root}${productPath(p)}`;
}

function Card({ p, go, onClick }) {
  return (
    <a href={productHref(p)} onClick={(e) => { e.preventDefault(); onClick?.(p); go(productPath(p)); }}
      className="shop-wcard" style={nieuw() ? undefined : { flex: '0 0 170px', scrollSnapAlign: 'start', color: INK, textDecoration: 'none' }}>
      <Vak als={kies('div', 'span')} className="shop-wcard-media" style={nieuw() ? undefined : PRODUCT_MEDIA}>{p.image && <img onLoad={nieuw() ? fotoSoort : undefined} loading="lazy" decoding="async" width={kies(170, 250)} height={kies(213, 312)} alt="" {...thumbImg(p.image, kies(170, 250))} style={nieuw() ? undefined : PRODUCT_IMG} />}</Vak>
      <Badges items={p.badges} />
      {nieuw() ? <>{p.brand && <span className="shop-wcard-merk">{p.brand}</span>}<span className="shop-wcard-naam">{p.title}</span></> : <><div style={{ fontSize: 12, color: SUB, marginTop: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>{p.brand}</div><div style={{ fontSize: 14, margin: '2px 0 4px', lineHeight: 1.3 }}>{p.title}</div></>}
      <MiniRating rating={p.rating} />
      <Vak als={kies('div', 'span')} className={nieuw() ? "shop-wcard-prijs" : undefined} style={nieuw() ? undefined : { fontSize: 14, fontWeight: 700 }}>{p.list_price && <s style={nieuw() ? undefined : { color: SUB, fontWeight: 400, marginRight: 6 }}>{eur(p.list_price)}</s>}{nieuw() && vanafPrijs(p) && <small className="shop-vanaf">{tNL("vanaf")} </small>}{eur(p.price)}</Vak>
    </a>
  );
}

/** Een rij met één product: foto links, naam, prijs en knop rechts, zodat er geen lege plek naast staat. */
export function EenProduct({ p, go, onClick }) {
  const open = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onClick?.(p); go(productPath(p)); };
  return (
    <a className="shop-wcard shop-eenproduct" href={productHref(p)} onClick={open}>
      <span className="shop-wcard-media">{p.image && <img loading="lazy" decoding="async" onLoad={fotoSoort} width={420} height={420} alt="" {...thumbImg(p.image, 420)} />}</span>
      <span className="shop-eenproduct-tekst">
        <Badges items={p.badges} />
        {p.brand && <span className="shop-wcard-merk">{p.brand}</span>}
        <span className="shop-wcard-naam">{p.title}</span>
        <MiniRating rating={p.rating} />
        <span className="shop-wcard-prijs">{p.list_price && <s>{eur(p.list_price)}</s>}<Vanaf p={p} />{eur(p.price)}</span>
        <span className="shop-eenproduct-knop" style={ghost}>{tNL("Bekijken")}</span>
      </span>
    </a>
  );
}

/** Eén productlijst als rij (horizontaal scrollen), met vertoning en klik voor de statistiek. */
function Block({ b, go, meta }) {
  const seen = useRef(false);
  const ref = useRef(null);
  useEffect(() => {
    if (seen.current || !ref.current) return undefined;
    const fire = () => { if (!seen.current) { seen.current = true; sendEvents([{ type: 'rec_view', widget: b.widget }]); } };
    if (!('IntersectionObserver' in window)) { fire(); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { fire(); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [b.widget]);
  const fill = b.type === 'cart_fill' && meta?.fills_remaining ? tNLt`Nog ${eur(meta.fills_remaining)} voor gratis verzending${meta.fills_merchant && !merchantHidden() ? ` bij ${meta.fills_merchant.name}` : ''}` : null;
  return (
    <section ref={ref} className={nieuw() ? `shop-rij${b.products.length < 4 ? ` shop-rij--weinig shop-rij--${b.products.length}` : ''}` : undefined} aria-label={tShop(b.title)} style={nieuw() ? undefined : { marginTop: 36 }}>
      <Vak als={kies('h2', 'div')} className={nieuw() ? "shop-rij-kop" : undefined} style={nieuw() ? undefined : { fontSize: 18, margin: '0 0 4px' }}>{nieuw() ? <><h2>{tShop(b.title)}</h2>{fill && <p>{fill}</p>}</> : tShop(b.title)}</Vak>{!nieuw() && (fill && <div style={{ fontSize: 13, color: SUB, marginBottom: 8 }}>{fill}</div>)}
      <div className={nieuw() ? "shop-rij-baan" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 16, overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 6, marginTop: 8 }}>
        {kies(b.products, rustigeLabels(b.products)).map((p, _, lijst) => { const Kaart = nieuw() && lijst.length === 1 ? EenProduct : Card; return <Kaart key={p.ref} p={p} go={go} onClick={() => { rememberWidget(p.ref, b.widget); sendEvents([{ type: 'rec_click', widget: b.widget, ref: p.ref }]); }} />; })}
      </div>
    </section>
  );
}

/**
 * Alle widgets voor een pagina. page: home | product | category | footer | cart | search_empty.
 * fallback: wat te tonen als er (nog) geen enkele lijst is.
 */
export function WidgetRows({ api, page, refId = null, category = null, cart = null, go, token = null, fallback = null }) {
  const [data, setData] = useState(null);
  const cartRefs = cart ? [...new Set(cart.quote.parts.flatMap((p) => p.lines.map((l) => l.ref)))] : [];
  const cartKey = cartRefs.join('|');
  useEffect(() => {
    const q = new URLSearchParams({ page, sid: getSid() });
    if (refId) q.set('ref', refId);
    if (category) q.set('category', category);
    if (cart?.id) q.set('cart', cart.id);
    if (cartKey) q.set('cart_refs', cartKey);
    let alive = true;
    api(`/widgets?${q}`, { token }).then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setData({ blocks: [] }); });
    return () => { alive = false; };
  }, [api, page, refId, category, cart?.id, cartKey, token]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return page === 'cart' ? <div className="shop-wacht" /> : null; // winkelwagen: footer uit beeld tot dit er is
  if (!data.blocks.length) return fallback;
  // Bijna lege lijst met bestsellers of trending: overslaan zodra er een volle rij naast staat.
  const vol = data.blocks.some((b) => b.products.length >= RIJ_MINSTENS);
  const blocks = data.blocks.filter((b) => !(vol && opVerkoop(b.type) && b.products.length < RIJ_MINSTENS));
  return <div>{blocks.map((b) => <Block key={b.widget} b={b} go={go} meta={data.meta} />)}</div>;
}

// ── Productpagina ────────────────────────────────────────────────────────────
function minutesText(m) { const h = Math.floor(m / 60); const mm = m % 60; return h ? tNLt`${h} u ${mm} min` : tNLt`${mm} min`; }
function dayText(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return tNL('vandaag');
  if (diff === 1) return tNL('morgen');
  return d.toLocaleDateString(shopLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
}
const FIT = { small: 'Valt klein, neem een maat groter', true: 'Valt normaal, neem je eigen maat', large: 'Valt groot, neem een maat kleiner' };

// Kanalen voor het alarm: e-mail altijd; push en WhatsApp alleen als de winkel ze aanzette.
const CHANNEL_LABELS = { email: 'E-mail', push: 'Melding in deze browser', whatsapp: 'WhatsApp' };
function AlertForm({ api, refId, kind, skuRef, onDone, channels = ['email'] }) {
  const opts = (channels || ['email']).filter((c) => c === 'email' || c === 'whatsapp' || (c === 'push' && pushSupported()));
  const [channel, setChannel] = useState('email');
  const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [consent, setConsent] = useState(false);
  const [target, setTarget] = useState(''); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const body = { kind, sku_ref: skuRef || null, target_price: target || null };
      if (channel === 'email') body.email = email;
      if (channel === 'whatsapp') Object.assign(body, { channel, phone, consent });
      if (channel === 'push') {
        // Pas na deze klik vraagt de browser om toestemming; een bestaande aanmelding met alarmen hergebruiken.
        const cur = pushToken();
        const st = cur ? await api('/push/status', { method: 'POST', body: { push_token: cur } }).catch(() => null) : null;
        const tok = st?.subscribed && st.topics.includes('alerts') ? cur
          : (await enablePush(api, { topics: [...new Set([...(st?.topics || []), 'alerts'])] })).push_token;
        Object.assign(body, { channel, push_token: tok });
      }
      const d = await api(`/products/${encodeURIComponent(refId)}/alerts`, { method: 'POST', body });
      setMsg(d.message); onDone?.();
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  if (msg) return <div role="status" style={{ fontSize: 14, color: OK, margin: '8px 0' }}>{msg}</div>;
  const choose = opts.length > 1;
  return (
    <FormErrors error={err}><form onSubmit={send} style={{ border: LIJN, padding: 12, margin: '8px 0', background: BG }}>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{choose
        ? (kind === 'price' ? tNL('Laat het me weten als de prijs zakt') : tNL('Laat het me weten als hij weer op voorraad is'))
        : (kind === 'price' ? tNL('Mail me als de prijs zakt') : tNL('Mail me als hij weer op voorraad is'))}</div>
      {choose && (
        <div role="radiogroup" aria-label={tNL('Hoe wil je het horen?')} style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 14, marginBottom: 8 }}>
          {opts.map((c) => (
            <label key={c} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
              <input type="radio" name={`alarm-kanaal-${kind}`} value={c} checked={channel === c} onChange={() => { setChannel(c); setErr(null); }} /> {tNL(CHANNEL_LABELS[c])}
            </label>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        {channel === 'email' && <Field name={tNL('Je e-mailadres')} field="email" style={{ flex: '1 1 200px', marginBottom: 0 }}><input style={input} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>}
        {channel === 'whatsapp' && <Field name={tNL('Je mobiele nummer')} field="phone" style={{ flex: '1 1 200px', marginBottom: 0 }}><input style={input} type="tel" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>}
        {kind === 'price' && <Field name={tNL('Doelprijs (optioneel)')} field="target_price" style={{ flex: '0 1 160px', marginBottom: 0 }}><input style={input} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>}
        <button type="submit" style={btn} disabled={busy || (channel === 'whatsapp' && !consent)}>{channel === 'push' ? tNL('Melding aanzetten') : tNL('Aanmelden')}</button>
      </div>
      {channel === 'whatsapp' && (
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, marginTop: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 2 }} />
          <span>{tNL('Ik wil hierover één WhatsApp-bericht van deze winkel ontvangen.')}</span>
        </label>
      )}
      <Err text={err} />
      <div style={{ fontSize: 12, color: SUB, marginTop: 6 }}>{channel === 'push'
        ? tNL('Je browser vraagt om toestemming. Je krijgt één melding; uitzetten kan altijd in je browser of bij Mijn account.')
        : channel === 'whatsapp' ? tNL('We gebruiken je nummer alleen voor dit ene bericht.')
          : tNL('Je krijgt één mail, met een link om je af te melden.')}</div>
    </form></FormErrors>
  );
}

/** Laagste-prijsgarantie: "Elders goedkoper gezien?" (alleen als de winkel het aanzet; de winkelier beoordeelt). */
function PriceMatchForm({ api, refId, text }) {
  const [f, setF] = useState({ url: '', price: '', email: '' }); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const send = async (e) => {
    e.preventDefault(); setErr(null);
    try { const d = await api(`/products/${encodeURIComponent(refId)}/price-match`, { method: 'POST', body: f }); setMsg(d.message); } catch (x) { setErr(x); }
  };
  if (msg) return <div role="status" style={{ fontSize: 14, color: OK, margin: '8px 0' }}>{msg}</div>;
  return (
    <FormErrors error={err}><form onSubmit={send} style={{ border: LIJN, padding: 12, margin: '8px 0', background: BG }}>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{tNL('Elders goedkoper gezien?')}</div>
      {text && <div style={{ fontSize: 13, color: SUB, marginBottom: 8 }}>{text}</div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Field name={tNL('Link naar het product bij de andere winkel')} field="url" style={{ flex: '1 1 260px', marginBottom: 0 }}><input style={input} type="url" required value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
        <Field name={tNL('Prijs bij de andere winkel')} field="price" style={{ flex: '0 1 180px', marginBottom: 0 }}><input style={input} inputMode="decimal" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
        <Field name={tNL('Je e-mailadres')} field="email" style={{ flex: '1 1 200px', marginBottom: 0 }}><input style={input} type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <button type="submit" style={btn}>{tNL('Versturen')}</button>
      </div>
      <Err text={err} />
      <div style={{ fontSize: 12, color: SUB, marginTop: 6 }}>{tNL('We gebruiken je e-mailadres alleen om je over deze melding te mailen.')}</div>
    </form></FormErrors>
  );
}

/**
 * Alles naast het product: levertijd, social proof, laagste prijs, acties, pasvorm, andere aanbieders, alarmen, JSON-LD.
 * icon(naam): eigen pictogram in plaats van het emoji-teken (productpagina High-end: SVG, geen tofu zonder emoji-letter).
 */
export function ProductExtras({ api, refId, variant, product, go, onData = null, icon = null, hideDelivery = false }) {
  const [d, setD] = useState(null);
  const [alert, setAlert] = useState(null);
  const [priceMatch, setPriceMatch] = useState(false);
  useEffect(() => {
    setD(null); setAlert(null); setPriceMatch(false);
    api(`/products/${encodeURIComponent(refId)}/insights?sid=${encodeURIComponent(getSid())}`)
      .then((x) => { setD(x); onData?.(x); }).catch(() => setD(null));
  }, [api, refId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gestructureerde gegevens voor zoekmachines (Product, Offer, AggregateRating met echte reviews).
  useEffect(() => {
    if (!d?.structured_data) return undefined;
    const s = document.createElement('script');
    s.type = 'application/ld+json'; s.dataset.nimbi = 'product';
    s.textContent = JSON.stringify(d.structured_data).replace(/</g, '\\u003c');
    document.head.appendChild(s);
    return () => { s.remove(); };
  }, [d]);
  if (!d) return null;
  const allOut = product.variants.every((v) => !v.in_stock);
  const variantOut = variant && !variant.in_stock;
  const row = { fontSize: 14, margin: '6px 0', display: 'flex', gap: 8, alignItems: 'center' };
  const ic = (name) => (icon ? icon(name) : <ProIcon name={name} size={16} />);
  return (
    <div style={{ margin: '4px 0 14px' }}>
      {d.rating && <a href="#reviews" style={{ ...row, color: INK, textDecoration: 'none' }}><Stars n={d.rating.average} /> <span>{num1(d.rating.average)}{nieuw() ? ", " : " · "}{tNLt`${d.rating.count} reviews`}</span></a>}
      {d.lowest_price_30d?.show && <div style={{ fontSize: 12, color: SUB }}>{tNLt`Laagste prijs in de 30 dagen voor deze actie: ${eur(d.lowest_price_30d.price)}`}</div>}
      {d.promotions?.map((p) => <div key={p.text} style={{ ...row, color: RED, fontWeight: 600 }}>{ic('tag')} {p.text}</div>)}
      {d.delivery && !allOut && !hideDelivery && <div style={{ ...row, color: OK }}>{ic('truck')} {d.delivery.kind ? deliveryText(d.delivery)
        : d.delivery.order_within_minutes != null
          ? tNLt`Bestel binnen ${minutesText(d.delivery.order_within_minutes)}, ${dayText(d.delivery.delivery_date)} in huis`
          : tNLt`Nu besteld, ${dayText(d.delivery.delivery_date)} in huis`}</div>}
      {d.low_stock && !allOut && <div style={{ ...row, color: '#c2410c', fontWeight: 600 }}>{tNLt`Nog maar ${d.low_stock.stock} op voorraad`}</div>}
      {d.sold_recently && <div style={row}>{ic('flame')} {tNLt`${d.sold_recently.count}× verkocht in de afgelopen ${d.sold_recently.days} dagen`}</div>}
      {d.viewers_now && <div style={{ ...row, color: SUB }}>{ic('eye')} {tNLt`${d.viewers_now} anderen bekijken dit nu`}</div>}
      {d.fit && <div style={row}>{ic('ruler')} {tNL(FIT[d.fit.verdict])}</div>}
      {(allOut || variantOut) && d.alerts?.stock && <AlertForm api={api} refId={refId} kind="stock" skuRef={variantOut ? variant.sku_ref : null} channels={d.alerts.channels?.stock} />}
      {!allOut && d.alerts?.price && (alert === 'price' ? <AlertForm api={api} refId={refId} kind="price" channels={d.alerts.channels?.price} />
        : <button type="button" className="shop-tap" style={{ ...link, fontSize: 13, color: SUB, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setAlert('price')}>{ic('bell')} {tNL('Prijsalarm instellen')}</button>)}
      {!allOut && d.price_match?.enabled && (priceMatch ? <PriceMatchForm api={api} refId={refId} text={d.price_match.text} />
        : <div><button type="button" className="shop-tap" style={{ ...link, fontSize: 13, color: SUB }} onClick={() => setPriceMatch(true)}>{tNL('Elders goedkoper gezien?')}</button></div>)}
      {d.other_sellers && !merchantHidden() && (
        <div style={{ border: LIJN, marginTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, padding: '8px 10px', background: BG }}>{tNLt`Ook verkrijgbaar bij ${d.other_sellers.length} andere ${d.other_sellers.length === 1 ? 'winkel' : 'winkels'}`}</div>
          {d.other_sellers.map((o) => (
            <a key={o.ref} href={productHref(o)} onClick={(e) => { e.preventDefault(); go(productPath(o)); }}
              style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderTop: LIJN, color: INK, textDecoration: 'none', fontSize: 14 }}>
              <span>{o.merchant?.name}{o.merchant?.shipping_cost != null ? <span style={{ color: SUB }}>{nieuw() ? ", " : " · "}{o.merchant.shipping_cost > 0 ? tNLt`verzending ${eur(o.merchant.shipping_cost)}` : tNL('gratis verzending')}</span> : null}</span>
              <b style={{ color: o.in_stock ? INK : SUB }}>{o.in_stock ? eur(o.price) : tNL('Uitverkocht')}</b>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Reviews ──────────────────────────────────────────────────────────────────
function Distribution({ dist, count, active, onPick }) {
  return (
    <div style={{ minWidth: 220 }}>
      {[5, 4, 3, 2, 1].map((n) => {
        const c = dist?.[n] || 0; const pct = count ? Math.round((c / count) * 100) : 0;
        return (
          <button key={n} type="button" onClick={() => onPick(active === n ? null : n)} aria-pressed={active === n} disabled={!c}
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'none', border: 0, padding: '2px 0', cursor: c ? 'pointer' : 'default', fontSize: 13, color: INK, fontWeight: active === n ? 700 : 400 }}>
            <span style={kies({ width: 28 }, { width: 28, display: 'inline-flex', gap: 4, alignItems: 'center' })}>{n} {nieuw() ? <ProIcon name="star" size={12} /> : " ★"}</span>
            <span style={{ flex: 1, height: 8, background: kies('#eee', LINE), position: 'relative' }}><span style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: GOLD }} /></span>
            <span style={{ width: 28, textAlign: 'right', color: SUB }}>{c}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Reviews({ api, refId, token, cfg = null, summary = null }) {
  const [r, setR] = useState(null);
  const [stars, setStars] = useState(null); const [sort, setSort] = useState('newest');
  const [f, setF] = useState({ rating: 5, title: '', body: '', name: '', email: '', photos: [], photo_consent: false });
  const [open, setOpen] = useState(false); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const [helped, setHelped] = useState({});
  const [zoom, setZoom] = useState(null);
  const zoomRef = useDialog(!!zoom, () => setZoom(null)); // focus vast in het venster, Escape sluit
  const rc = cfg?.reviews || {};
  const errId = `rv-err-${String(refId).replace(/[^A-Za-z0-9_-]/g, '')}`;
  // Klantfoto's: alleen als de winkel het vraagt, en alleen met een vinkje dat de klant zelf zet (standaard uit).
  const askPhotoConsent = !!(cfg?.ugc?.enabled && cfg?.ugc?.review_photos?.ask_consent);
  useEffect(() => {
    const q = new URLSearchParams({ sort, ...(stars ? { stars: String(stars) } : {}) });
    api(`/products/${encodeURIComponent(refId)}/reviews?${q}`).then(setR).catch(() => {});
  }, [api, refId, stars, sort]);
  const send = async (e) => { e.preventDefault(); setErr(null); try { const d = await api(`/products/${encodeURIComponent(refId)}/reviews`, { method: 'POST', token, body: { ...f, photo_consent: askPhotoConsent && f.photos.length > 0 && f.photo_consent === true } }); setMsg(d.message); setOpen(false); } catch (x) { setErr(x.message); } };
  const upload = async (file) => {
    if (!file) return; setBusy(true); setErr(null);
    try {
      const base = `${API_BASE_URL}/api/store/${encodeURIComponent(shopSlug())}`;
      const res = await fetch(`${base}/reviews/photos`, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || j.ok === false) throw new Error(translateError(j.message) || tNL('Uploaden mislukt.'));
      setF((x) => ({ ...x, photos: [...x.photos, j.data.url].slice(0, 5) }));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const helpful = async (id) => { if (helped[id]) return; setHelped((h) => ({ ...h, [id]: true })); try { const d = await api(`/reviews/${id}/helpful`, { method: 'POST' }); setR((x) => ({ ...x, reviews: x.reviews.map((y) => (y.id === id ? { ...y, helpful: d.helpful } : y)) })); } catch { /* telt niet */ } };
  return (
    <Vak als={kies('div', 'section')} id="reviews" className={nieuw() ? "shop-mening" : undefined} aria-labelledby="reviews-kop" style={nieuw() ? undefined : { marginTop: 40, maxWidth: 820 }}>
      <h2 id="reviews-kop" className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL('Reviews')} {r?.count ? <span className={nieuw() ? "shop-mening-cijfer" : undefined} style={nieuw() ? undefined : { fontSize: 15, fontWeight: 400 }}><Stars n={r.average} /> {num1(r.average)} ({r.count})</span> : null}</h2>
      <Blok>
      {summary && (
        <div style={(nieuw() ? { ...card, fontSize: 16, lineHeight: 1.55 } : { background: BG, border: `1px solid ${LINE}`, padding: 12, marginBottom: 14, fontSize: 14 })}>
          <div style={{ fontWeight: 700, marginBottom: kies(4, 6) }}>{tNL('Wat klanten zeggen')}</div>
          <div>{summary.summary}</div>
          {(summary.pros?.length > 0 || summary.cons?.length > 0) && <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 6 }}>
            {summary.pros?.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, color: OK }}>{summary.pros.map((x) => <li key={x}>{x}</li>)}</ul>}
            {summary.cons?.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, color: RED }}>{summary.cons.map((x) => <li key={x}>{x}</li>)}</ul>}
          </div>}
          <div style={{ fontSize: kies(12, 14), color: SUB, marginTop: kies(6, 10) }}>{tNLt`Automatisch samengevat uit ${summary.review_count} reviews.`}</div>
        </div>
      )}
      {r?.count > 0 && (
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 12 }}>
          {rc.distribution !== false && <Distribution dist={r.distribution} count={r.count} active={stars} onPick={setStars} />}
          <label style={{ fontSize: kies(13, 15) }}>{tNL('Sorteren')}{' '}
            <select style={kies({ ...input, width: 'auto', padding: '5px 8px' }, { ...input, width: 'auto' })} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">{tNL('Nieuwste')}</option><option value="helpful">{tNL('Meest nuttig')}</option><option value="highest">{tNL('Hoogste score')}</option><option value="lowest">{tNL('Laagste score')}</option>
            </select></label>
          {stars && <button type="button" style={link} onClick={() => setStars(null)}>{tNLt`Alleen ${stars} sterren, filter wissen`}</button>}
        </div>
      )}
      {(nieuw() ? r?.reviews?.map((x) => (
        <div key={x.id} style={{ borderTop: LIJN, padding: '20px 0', fontSize: 16, lineHeight: 1.55 }}>
          <Stars n={x.rating} size={17} /><div style={{ fontSize: 18, fontWeight: 700, margin: '6px 0 2px' }}>{x.title}</div><span style={{ color: SUB, fontSize: 14 }}>{x.name}{x.verified ? `, ${tNL('Geverifieerde koper')}` : ''}, {new Date(x.created_at).toLocaleDateString(shopLocale())}</span>
          {x.body && <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>{x.body}</div>}
          {x.photos?.length > 0 && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{x.photos.map((u) => <button key={u} type="button" onClick={() => setZoom(u)} style={{ padding: 0, border: 0, background: 'none', cursor: 'zoom-in' }}><img src={u} alt={tNL('Foto bij review')} style={{ width: 64, height: 64, objectFit: 'cover' }} /></button>)}</div>}
          {x.reply && <div style={{ marginTop: 6, color: SUB }}>{tNL('Reactie van de winkel')}: {x.reply}</div>}
          <button type="button" className="shop-tap" style={{ ...link, fontSize: 14, color: SUB, marginTop: 8 }} disabled={helped[x.id]} onClick={() => helpful(x.id)}>{tNL('Nuttig')}{x.helpful ? ` (${x.helpful})` : ''}</button>
        </div>
      )) : r?.reviews?.map((x) => (
        <div key={x.id} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0', fontSize: 14 }}>
          <Stars n={x.rating} /> <b>{x.title}</b> <span style={{ color: SUB }}>· {x.name}{x.verified ? ` · ✓ ${tNL('Geverifieerde koper')}` : ''} · {new Date(x.created_at).toLocaleDateString(shopLocale())}</span>
          {x.body && <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>{x.body}</div>}
          {x.photos?.length > 0 && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{x.photos.map((u) => <button key={u} type="button" onClick={() => setZoom(u)} style={{ padding: 0, border: 0, background: 'none', cursor: 'zoom-in' }}><img src={u} alt={tNL('Foto bij review')} style={{ width: 64, height: 64, objectFit: 'cover' }} /></button>)}</div>}
          {x.reply && <div style={{ marginTop: 6, color: SUB }}>{tNL('Reactie van de winkel')}: {x.reply}</div>}
          <button type="button" style={{ ...link, fontSize: 12, color: SUB, marginTop: 4 }} disabled={helped[x.id]} onClick={() => helpful(x.id)}>{tNL('Nuttig')}{x.helpful ? ` (${x.helpful})` : ''}</button>
        </div>
      )))}
      {zoom && <div ref={zoomRef} role="dialog" aria-modal="true" aria-label={tNL('Foto bij review')} onClick={() => setZoom(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, cursor: 'zoom-out' }}>
        <button type="button" aria-label={tNL('Sluiten')} onClick={() => setZoom(null)} style={(nieuw() ? { position: 'absolute', right: 14, top: 10, background: 'none', border: 0, color: '#fff', width: 48, height: 48, cursor: 'pointer' } : { position: 'absolute', right: 14, top: 10, background: 'none', border: 0, color: '#fff', fontSize: 30, cursor: 'pointer' })}>{nieuw() ? <ProIcon name="close" size={26} /> : "×"}</button>
        <img src={zoom} alt={tNL('Foto bij review')} style={{ maxWidth: '92vw', maxHeight: '88vh' }} /></div>}
      {/* Omnibus: altijd zichtbaar hoe reviews gecontroleerd worden, ook als er nog geen reviews zijn. */}
      {rc.verification_text && <p className={nieuw() ? "shop-klein" : undefined} style={kies({ fontSize: 12, color: SUB, marginTop: 10 }, { margin: '0 0 16px', maxWidth: '76ch' })}>{rc.verification_text}</p>}
      {msg && <p style={{ color: OK, fontSize: 14 }}>{msg}</p>}
      {!open ? <button type="button" style={ghost} onClick={() => setOpen(true)}>{tNL('Schrijf een review')}</button> : (
        <form onSubmit={send} aria-describedby={err ? errId : undefined} style={kies({ border: `1px solid ${LINE}`, padding: 14, marginTop: 8 }, { ...card, margin: '16px 0 0' })}>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Sterren')}<select style={input} value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Titel')}<input style={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={120} /></label>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Je ervaring')}<textarea style={{ ...input, minHeight: 90 }} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={3000} /></label>
          {rc.photos !== false && <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: kies(13, 14), fontWeight: 600 }}>{tNL("Foto's (optioneel, max 5)")} <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || f.photos.length >= 5} onChange={(e) => upload(e.target.files?.[0])} /></label>
            {f.photos.length > 0 && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{f.photos.map((u) => <img key={u} src={u} alt="" style={{ width: 56, height: 56, objectFit: 'cover' }} />)}</div>}
            {askPhotoConsent && f.photos.length > 0 && (
              <label style={(nieuw() ? { ...keuzeRegel, fontSize: 14, marginTop: 8 } : { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, marginTop: 8 })}>
                <input type="checkbox" checked={f.photo_consent === true} onChange={(e) => setF({ ...f, photo_consent: e.target.checked })} style={{ marginTop: 2 }} />
                <span>{cfg.ugc.review_photos.consent_text || tNL("Mijn foto mag met mijn voornaam in de fotogalerij van de winkel. Intrekken kan altijd via de klantenservice.")}</span>
              </label>
            )}
          </div>}
          {!token && <><label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Naam')}<input style={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('E-mailadres (wordt niet getoond)')}<input style={input} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label></>}
          <button type="submit" style={btn} disabled={busy} aria-describedby={err ? errId : undefined}>{tNL('Versturen')}</button>
          {err && <div id={errId} role="alert" style={{ color: RED, fontSize: 13, marginTop: 6 }}>{err}</div>}
        </form>
      )}
      </Blok>
    </Vak>
  );
}

// ── Vragen en antwoorden ─────────────────────────────────────────────────────
export function Questions({ api, refId }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(false); const [f, setF] = useState({ question: '', name: '', email: '' }); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { api(`/products/${encodeURIComponent(refId)}/questions`).then((d) => setList(d.questions)).catch(() => setList([])); }, [api, refId]);
  const send = async (e) => { e.preventDefault(); setErr(null); try { const d = await api(`/products/${encodeURIComponent(refId)}/questions`, { method: 'POST', body: f }); setMsg(d.message); setOpen(false); setF({ question: '', name: '', email: '' }); } catch (x) { setErr(x.message); } };
  if (!list) return null;
  return (
    <Vak als={kies('div', 'section')} className={nieuw() ? "shop-mening" : undefined} aria-labelledby="vragen-kop" style={nieuw() ? undefined : { marginTop: 36, maxWidth: 820 }}>
      <h2 id="vragen-kop" className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL('Vragen en antwoorden')}</h2>
      <Blok>
      {list.map((q) => (
        <div key={q.id} style={(nieuw() ? { borderTop: LIJN, padding: '20px 0', fontSize: 16, lineHeight: 1.55 } : { borderTop: `1px solid ${LINE}`, padding: '10px 0', fontSize: 14 })}>
          <div><b>{tNL('V')}:</b> {q.question} <span style={{ color: SUB }}>{!nieuw() && ("· ")}{q.name}</span></div>
          <div style={{ marginTop: 4 }}><b>{tNL('A')}:</b> {q.answer}</div>
        </div>
      ))}
      {!list.length && !msg && <p className={nieuw() ? "shop-intro" : undefined} style={kies({ fontSize: 14, color: SUB }, { marginBottom: 16 })}>{tNL('Nog geen vragen over dit product.')}</p>}
      {msg && <p style={{ color: OK, fontSize: 14 }}>{msg}</p>}
      {!open ? <button type="button" style={ghost} onClick={() => setOpen(true)}>{tNL('Stel een vraag')}</button> : (
        <form onSubmit={send} style={kies({ border: `1px solid ${LINE}`, padding: 14, marginTop: 8 }, { ...card, margin: '16px 0 0' })}>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Je vraag')}<textarea style={{ ...input, minHeight: 70 }} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} maxLength={1000} required /></label>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('Naam')}<input style={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          <label className={nieuw() ? "shop-veldlabel" : undefined} style={nieuw() ? undefined : { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>{tNL('E-mailadres (optioneel, voor het antwoord)')}<input style={input} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <button type="submit" style={btn}>{tNL('Versturen')}</button>
          {err && <div role="alert" style={{ color: RED, fontSize: 13, marginTop: 6 }}>{err}</div>}
        </form>
      )}
      </Blok>
    </Vak>
  );
}

// ── Winkelwagen: gratis verzending ───────────────────────────────────────────
// Laatst bekende stand per winkelwagen. De winkelwagen wacht er kort op, zodat de balk er meteen bij staat en de regels
// daarna niet omlaag schuiven (ShopCart.jsx). Vers opgehaald: dan vraagt de balk het niet nog een keer.
let verzendstand = { id: null, parts: null, vers: false };
const onderweg = new Map(); // winkelwagen → lopend verzoek
export const kentVerzendstand = (id) => verzendstand.id === id;
/** Haalt op hoeveel er nog tot gratis verzending is; een fout is ook een antwoord (dan geen balk). */
export function laadVerzendstand(api, id) {
  if (!onderweg.has(id)) onderweg.set(id, api(`/cart/${id}/shipping-progress`).then((d) => d.parts || [], () => null).then((parts) => { verzendstand = { id, parts, vers: true }; }).finally(() => onderweg.delete(id)));
  return onderweg.get(id);
}
export function FreeShippingBar({ api, cart }) {
  const [parts, setParts] = useState(() => (cart?.id && kentVerzendstand(cart.id) ? verzendstand.parts : null));
  const sig = cart ? `${cart.id}:${cart.quote.subtotal}:${cart.country}` : '';
  useEffect(() => {
    if (!cart?.id) return undefined;
    if (kentVerzendstand(cart.id) && verzendstand.vers) { verzendstand.vers = false; setParts(verzendstand.parts); return undefined; }
    let leeft = true;
    laadVerzendstand(api, cart.id).then(() => { verzendstand.vers = false; if (leeft) setParts(verzendstand.parts); });
    return () => { leeft = false; };
  }, [api, sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const met = (parts || []).filter((p) => p.free_from != null);
  // Zonder winkeliersnamen zegt drie keer "Gratis verzending" niets: dan alleen wat er nog bij moet, of één keer dat het gratis is.
  const nogNiet = met.filter((p) => p.remaining > 0);
  const show = kies((parts || []).filter((p) => p.free_from != null), merchantHidden() ? (nogNiet.length ? nogNiet : met.slice(0, 1)) : met);
  if (!show.length) return null;
  return (
    <div className={nieuw() ? "shop-gratis" : undefined} style={nieuw() ? undefined : { border: `1px solid ${LINE}`, padding: 12, marginBottom: 16, background: BG }}>
      {show.map((p) => {
        const done = p.remaining <= 0; const pct = (nieuw() ? done ? 100 : Math.min(96, Math.round((p.subtotal / p.free_from) * 100)) : Math.min(100, Math.round((p.subtotal / p.free_from) * 100))); // vol pas als het bedrag gehaald is
        return (
          <div key={p.merchant_id ?? 'own'} style={kies({ margin: '4px 0 10px' }, { color: done ? OK : INK })}>
            <div style={nieuw() ? undefined : { fontSize: 14, color: done ? OK : INK, fontWeight: 600 }}>{done ? tNLt`Gratis verzending${show.length > 1 && p.merchant && !merchantHidden() ? ` bij ${p.merchant.name}` : ''} ✓`
              : tNLt`Nog ${eur(p.remaining)} tot gratis verzending${show.length > 1 && p.merchant && !merchantHidden() ? ` bij ${p.merchant.name}` : ''}`}</div>
            <div role="progressbar" aria-label={tNL('Gratis verzending')} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={nieuw() ? undefined : { height: 6, background: '#e5e7eb', marginTop: 6 }}><div style={kies({ height: 6, width: `${pct}%`, background: done ? OK : INK }, { width: `${pct}%` })} /></div>
          </div>
        );
      })}
    </div>
  );
}

// ── Winkelscore (footer) ─────────────────────────────────────────────────────
export function ShopRating({ api, go }) {
  const [s, setS] = useState(null);
  useEffect(() => { api('/reviews/summary').then(setS).catch(() => {}); }, [api]);
  if (!s || (!s.count && !s.external?.length)) return null;
  return (
    <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 12, color: INK }}>
      {s.count > 0 && <div><Stars n={s.average} /> <b>{num1(s.average)}</b>{nieuw() ? "/5, " : "/5 · "}{kies(tNLt`${s.count} productreviews`, s.count === 1 ? tNL('1 review') : tNLt`${s.count} productreviews`)}</div>}
      {s.external.map((x) => {
        const body = <><b>{x.label}</b> {num1(x.score)}/{x.scale}{x.count ? kies(` · ${tNLt`${x.count} reviews`}`, `, ${tNLt`${x.count} reviews`}`) : ''}</>;
        return x.url ? <a key={x.kind} href={x.url} target="_blank" rel="noopener noreferrer" style={{ color: INK }}>{body}</a> : <span key={x.kind}>{body}</span>;
      })}
      {go && <button type="button" style={{ ...link, fontSize: 13, color: SUB }} onClick={() => go('/beoordelen')}>{tNL('Winkel beoordelen')}</button>}
    </div>
  );
}

// ── Recente aankopen (alleen plaats + product) ───────────────────────────────
export function RecentPurchases({ api, cfg, go }) {
  const [list, setList] = useState([]); const [i, setI] = useState(-1);
  const on = !!cfg?.social_proof?.recent_purchases?.enabled;
  useEffect(() => { if (on && mem.get('nimbi-rp-off') !== '1') api('/recent-purchases').then(setList).catch(() => {}); }, [api, on]);
  useEffect(() => {
    if (!list.length) return undefined;
    let n = 0;
    const start = setTimeout(() => setI(0), 8000);
    const t = setInterval(() => { n += 1; if (n >= Math.min(3, list.length)) { setI(-1); clearInterval(t); return; } setI(n); }, 15000);
    return () => { clearTimeout(start); clearInterval(t); };
  }, [list]);
  const p = i >= 0 ? list[i] : null;
  if (!p) return null;
  const ago = p.minutes_ago < 60 ? tNLt`${Math.max(1, p.minutes_ago)} min geleden` : tNLt`${Math.round(p.minutes_ago / 60)} uur geleden`;
  return (
    <div role="status" style={{ position: 'fixed', left: 16, bottom: 16, zIndex: 30, background: 'var(--shop-bg, #fff)', border: LIJN, boxShadow: '0 8px 24px rgba(0,0,0,.12)', display: 'flex', gap: 10, alignItems: 'center', padding: 10, maxWidth: 340, fontSize: 13 }}>
      {p.image && <img src={p.image} alt="" style={productThumb({ width: 44, height: 56 })} />}
      <button type="button" onClick={() => go(productPath(p))} style={{ background: 'none', border: 0, textAlign: 'left', cursor: 'pointer', padding: 0, color: INK, fontSize: 13 }}>
        {p.city ? tNLt`Iemand uit ${p.city} kocht` : tNL('Iemand kocht')} <b>{p.title}</b><div style={{ color: SUB }}>{ago}</div>
      </button>
      <button type="button" aria-label={tNL('Sluiten')} onClick={() => { setI(-1); mem.set('nimbi-rp-off', '1'); }} className={nieuw() ? "shop-kruis" : undefined} style={nieuw() ? undefined : { background: 'none', border: 0, cursor: 'pointer', fontSize: 16, color: SUB }}>{nieuw() ? <ProIcon name="close" size={16} /> : "×"}</button>
    </div>
  );
}

// ── Nieuwsbrief-popup ────────────────────────────────────────────────────────
export function NewsletterPopup({ api, cfg, slug }) {
  const n = cfg?.newsletter;
  const key = `nimbi-nl:${slug}`;
  const [show, setShow] = useState(false); const [email, setEmail] = useState(''); const [ok, setOk] = useState(false); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const mk = useShopMarketing(api, slug); const [interests, setInterests] = useState([]); // voorkeuren (alleen als de winkel ze vraagt)
  useEffect(() => {
    if (!n?.enabled) return undefined;
    const last = Number(mem.get(key) || 0);
    if (Date.now() - last < 30 * 86400000) return undefined;
    const open = () => { setShow(true); mem.set(key, String(Date.now())); };
    const t = n.delay_seconds > 0 ? setTimeout(open, n.delay_seconds * 1000) : null;
    const exit = (e) => { if (n.exit_intent && e.clientY <= 0) open(); };
    document.addEventListener('mouseout', exit);
    return () => { if (t) clearTimeout(t); document.removeEventListener('mouseout', exit); };
  }, [n?.enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  const dialogRef = useDialog(show, () => setShow(false)); // focus vast in het venster, Escape sluit
  if (!show) return null;
  const send = async (e) => { e.preventDefault(); setErr(null); try { const d = await api('/newsletter', { method: 'POST', body: { email, consent: ok, source: 'popup', ...(interests.length ? { interests } : {}) } }); setMsg(d.message); } catch (x) { setErr(x.message); } };
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={n.title} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={() => setShow(false)}>
      <div onClick={(e) => e.stopPropagation()} style={(nieuw() ? { background: 'var(--shop-bg, #fff)', maxWidth: 460, width: '100%', boxSizing: 'border-box', padding: 'clamp(24px, 6vw, 40px)', borderRadius: 'var(--v-vlak-hoek, 0)', position: 'relative' } : { background: 'var(--shop-bg, #fff)', maxWidth: 420, width: '100%', padding: 22, position: 'relative' })}>
        <button type="button" aria-label={tNL('Sluiten')} onClick={() => setShow(false)} className={nieuw() ? "shop-kruis" : undefined} style={(nieuw() ? { position: 'absolute', right: 6, top: 6 } : { position: 'absolute', right: 10, top: 6, background: 'none', border: 0, fontSize: 22, cursor: 'pointer' })}>{nieuw() ? <ProIcon name="close" size={18} /> : "×"}</button>
        <h2 className={nieuw() ? "shop-kop2" : undefined} style={kies({ marginTop: 0, fontSize: 20 }, { border: 0, padding: '0 36px 0 0' })}>{n.title}</h2>
        <p className={nieuw() ? "shop-intro" : undefined} style={nieuw() ? undefined : { fontSize: 14 }}>{n.text}</p>
        {msg ? <p role="status" style={{ color: OK, fontSize: 14 }}>{msg}</p> : (
          <form onSubmit={send}>
            <Field name={tNL('Je e-mailadres')} field="email"><input style={input} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <InterestChoice cfg={mk} value={interests} onChange={setInterests} />
            <label style={kies({ display: 'flex', gap: 8, fontSize: 13, margin: '10px 0' }, { ...keuzeRegel, fontSize: 14, margin: '14px 0 18px' })}><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> <span>{n.consent_text}</span></label>
            <button type="submit" style={{ ...btn, width: '100%' }}>{tNL('Inschrijven')}</button>
            {err && <div role="alert" style={{ color: RED, fontSize: 13, marginTop: 6 }}>{err}</div>}
          </form>
        )}
      </div>
    </div>
  );
}

// ── Shopassistent ────────────────────────────────────────────────────────────
/** plek: 'product' of 'kassa' (winkelwagen, afrekenen, bedankt). Opmaak en plaats: front/vormCss.js. */
export function Assistant({ api, cfg, go, plek = null }) {
  const a = cfg?.assistant;
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy]);
  if (!a?.enabled) return null;
  const send = async (e) => {
    e.preventDefault();
    const q = text.trim(); if (!q || busy) return;
    const next = [...msgs, { role: 'user', content: q }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const d = await api('/assistant', { method: 'POST', body: { messages: next.map(({ role, content }) => ({ role, content })) } });
      setMsgs([...next, { role: 'assistant', content: d.reply, products: d.products }]);
    } catch (x) { setMsgs([...next, { role: 'assistant', content: x.message }]); } finally { setBusy(false); }
  };
  if (!open && nieuw()) return <div className="shop-hulp" data-plek={plek || undefined}><button type="button" className="shop-hulpknop" title={a.name} onClick={() => setOpen(true)} style={ghost}><ProIcon name="chat" size={20} /><span>{a.name}</span></button></div>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 40, ...btn, borderRadius: 999, padding: '12px 18px', boxShadow: '0 6px 20px rgba(0,0,0,.2)', display: 'inline-flex', alignItems: 'center', gap: 8 }}><ProIcon name="chat" size={18} />{a.name}</button>;
  return (
    <div role="dialog" aria-label={a.name} className={nieuw() ? "shop-venster" : undefined} style={nieuw() ? undefined : { position: 'fixed', right: 16, bottom: 16, zIndex: 40, width: 'min(380px, calc(100vw - 32px))', height: 'min(560px, calc(100vh - 100px))', background: 'var(--shop-bg, #fff)', border: `1px solid ${LINE}`, boxShadow: '0 12px 32px rgba(0,0,0,.18)', display: 'flex', flexDirection: 'column' }}>
      <div className={nieuw() ? "shop-vensterkop" : undefined} style={nieuw() ? undefined : { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderBottom: `1px solid ${LINE}`, fontWeight: 700 }}>{a.name}<button type="button" className={nieuw() ? "shop-kruis" : undefined} aria-label={tNL('Sluiten')} onClick={() => setOpen(false)} style={nieuw() ? undefined : { background: 'none', border: 0, fontSize: 20, cursor: 'pointer' }}>{nieuw() ? <ProIcon name="close" size={18} /> : "×"}</button></div>
      <div style={(nieuw() ? { flex: 1, overflowY: 'auto', padding: 18, fontSize: 15, lineHeight: 1.5 } : { flex: 1, overflowY: 'auto', padding: 12, fontSize: 14 })} aria-live="polite">
        <div style={kies({ background: BG, padding: '8px 10px', marginBottom: 8 }, { marginBottom: 14 })}>{a.greeting}</div>
        {msgs.map((m, i) => (
          <div key={i} style={{ margin: '8px 0', textAlign: m.role === 'user' ? 'right' : 'left' }}>
            <div style={(nieuw() ? { display: 'inline-block', background: m.role === 'user' ? INK : BG, color: m.role === 'user' ? 'var(--shop-bg, #fff)' : INK, padding: '10px 14px', borderRadius: 'min(var(--v-vlak-hoek), 14px)', maxWidth: '85%', textAlign: 'left', whiteSpace: 'pre-line' } : { display: 'inline-block', background: m.role === 'user' ? INK : BG, color: m.role === 'user' ? 'var(--shop-bg, #fff)' : INK, padding: '8px 10px', maxWidth: '85%', textAlign: 'left', whiteSpace: 'pre-line' })}>{m.content}</div>
            {m.products?.length > 0 && <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 6 }}>{m.products.map((p) => (
              <button key={p.ref} type="button" onClick={() => { setOpen(false); go(productPath(p)); }} style={{ flex: '0 0 110px', background: 'var(--shop-bg, #fff)', border: LIJN, padding: 6, textAlign: 'left', cursor: 'pointer', fontSize: 12, color: INK }}>
                {p.image && <img src={p.image} alt="" style={productThumb({ width: '100%', height: 110 })} />}<div style={{ lineHeight: 1.25, marginTop: 4 }}>{p.title}</div><b>{nieuw() && vanafPrijs(p) && <small className="shop-vanaf">{tNL("vanaf")} </small>}{eur(p.price)}</b>
              </button>))}</div>}
          </div>
        ))}
        {busy && <div style={{ color: SUB }}>{tNL('Even zoeken…')}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={send} style={{ display: 'flex', gap: 6, padding: 10, borderTop: LIJN }}>
        <input style={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={tNL('Stel je vraag')} aria-label={tNL('Stel je vraag')} maxLength={500} />
        <button type="submit" style={btn} disabled={busy}>{tNL('Stuur')}</button>
      </form>
      <div style={{ fontSize: kies(11, 12), color: SUB, padding: kies('0 10px 8px', '0 12px 12px') }}>{tNL('Je chat met een AI-assistent. Antwoorden kunnen fouten bevatten.')}</div>
    </div>
  );
}

// ── Verlanglijst delen ───────────────────────────────────────────────────────
export function WishlistShare({ api, token, cfg }) {
  const [url, setUrl] = useState(null); const [err, setErr] = useState(null); const [copied, setCopied] = useState(false);
  if (!token || cfg?.wishlist_share?.enabled === false) return null;
  const share = async () => { setErr(null); try { const d = await api('/account/wishlist/share', { method: 'POST', token }); setUrl(d.url); } catch (x) { setErr(x.message); } };
  const stop = async () => { try { await api('/account/wishlist/unshare', { method: 'POST', token }); setUrl(null); } catch (x) { setErr(x.message); } };
  return (
    <div style={{ margin: '0 0 16px', fontSize: 14 }}>
      {!url ? <button type="button" style={ghost} onClick={share}>{tNL('Verlanglijst delen')}</button> : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input style={{ ...input, flex: '1 1 260px' }} readOnly value={url} aria-label={tNL('Link naar je verlanglijst')} onFocus={(e) => e.target.select()} />
          <button type="button" style={ghost} onClick={() => { navigator.clipboard?.writeText(url).then(() => setCopied(true)).catch(() => {}); }}>{copied ? tNL('Gekopieerd') : tNL('Kopiëren')}</button>
          <button type="button" style={link} onClick={stop}>{tNL('Stoppen met delen')}</button>
        </div>
      )}
      {err && <div role="alert" style={{ color: RED, fontSize: 13, marginTop: 6 }}>{err}</div>}
    </div>
  );
}
export function SharedWishlist({ api, shareToken, go }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { api(`/wishlists/${encodeURIComponent(shareToken)}`).then(setD).catch((e) => setErr(e.message)); }, [api, shareToken]);
  if (err) return <p role="alert" style={{ color: RED }}>{err}</p>;
  if (!d) return <div style={{ color: SUB }}>{tNL('Laden…')}</div>;
  return (
    <div>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{d.owner ? tNLt`Verlanglijst van ${d.owner}` : tNL('Verlanglijst')}</h1>
      {!d.products.length && <p style={{ color: SUB }}>{tNL('Deze verlanglijst is leeg.')}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: kies('repeat(auto-fill, minmax(170px, 1fr))', 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))'), gap: kies(18, 'clamp(24px, 3vw, 40px) clamp(12px, 1.6vw, 24px)') }}>{d.products.map((p) => <Card key={p.ref} p={p} go={go} />)}</div>
    </div>
  );
}

// ── Winkelier beoordelen ─────────────────────────────────────────────────────
export function MerchantReviewForm({ api, cfg }) {
  const [merchants, setMerchants] = useState([]);
  const [f, setF] = useState({ order_number: '', email: '', merchant: '', rating: 5, body: '', name: '' });
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { api('/facets').then((d) => { setMerchants(d.merchants || []); if (d.merchants?.length === 1) setF((x) => ({ ...x, merchant: d.merchants[0].slug })); }).catch(() => {}); }, [api]);
  if (cfg && cfg.reviews?.merchant_reviews === false) return <p style={{ color: SUB }}>{tNL('Winkeliers beoordelen staat uit.')}</p>;
  const send = async (e) => { e.preventDefault(); setErr(null); try { const d = await api('/merchant-reviews', { method: 'POST', body: f }); setMsg(d.message); } catch (x) { setErr(x.message); } };
  const lab = { display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600 };
  return (
    <div style={{ maxWidth: 520 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL('Beoordeel je bestelling')}</h1>
      <p style={{ fontSize: 14, color: SUB }}>{tNL('Hoe ging het bezorgen en de service? Vul je bestelnummer en e-mailadres in; je beoordeling komt online na controle.')}</p>
      {msg ? <p role="status" style={{ color: OK }}>{msg}</p> : (
        <form onSubmit={send}>
          <label style={lab}>{tNL('Bestelnummer')}<input style={input} value={f.order_number} onChange={(e) => setF({ ...f, order_number: e.target.value })} required /></label>
          <label style={lab}>{tNL('E-mailadres van je bestelling')}<input style={input} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
          {merchants.length > 0 && <label style={lab}>{tNL('Winkel')}<select style={input} value={f.merchant} onChange={(e) => setF({ ...f, merchant: e.target.value })} required><option value="">{tNL('Kies de winkel')}</option>{merchants.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}</select></label>}
          <label style={lab}>{tNL('Sterren')}<select style={input} value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
          <label style={lab}>{tNL('Je ervaring (optioneel)')}<textarea style={{ ...input, minHeight: 80 }} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={2000} /></label>
          <label style={lab}>{tNL('Naam (optioneel)')}<input style={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <button type="submit" style={btn}>{tNL('Versturen')}</button>
          {err && <div role="alert" style={{ color: RED, fontSize: 13, marginTop: 6 }}>{err}</div>}
        </form>
      )}
    </div>
  );
}

/** Score van de winkelier op de productpagina ("Verkocht door X ★ 4,6 (12)"). */
export function MerchantScore({ api, slug: merchantSlug }) {
  const [m, setM] = useState(null);
  useEffect(() => { if (merchantSlug) api(`/merchants/${encodeURIComponent(merchantSlug)}/reviews`).then(setM).catch(() => {}); }, [api, merchantSlug]);
  if (!m?.count) return null;
  return <span style={{ marginLeft: 6 }}><Stars n={m.average} /> {num1(m.average)} ({m.count})</span>;
}
