// Afrekenen van de storefront (vervangt de oude Checkout in ShopPage.jsx):
// - postcodecheck, bezorgen/afhalen met moment, cadeauverpakking en -bericht
// - express: "Direct kopen" komt hier met ?express=<winkelwagen> (los van de gewone winkelwagen);
//   ingelogd met ?snel=1: één bevestigingsstap met standaardadres en de vorige betaalmethode;
//   Apple Pay op de pagina en Google Pay via Mollie (alleen als de winkel ze aanzet); ?betaal=googlepay kiest
//   Google Pay alvast (knop op product- en winkelwagenpagina, ExpressButtons.jsx)
// - adresboek van het account, toestemming voor server-side events, begin_checkout-event.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { metUitvoering } from '../front/keuze';
import { INK, SUB, btn, ghost, input, linkBtn, card, keuzeRegel, eurText, Err, Field, FormErrors, Check, errText, usePlusConfig, shopSlug, LineProps, BG, LIJN, TestMelding } from './ui';
import { useRegelFotos, RegelFoto } from '../front/regelFoto';
import { BonRegel, LeegBlad } from '../front/Blad'; // regel in het overzicht en de lege pagina
import { useNarrow } from '../ShopCatalog';
import AddressFields from './AddressFields';
import SocialLogin from './SocialLogin';
import DeliveryPicker from './DeliveryPicker';
import { track, consentForCheckout } from './consent';
import { LoyaltyCheckout, InviteCodeField, currentInviteCode } from '../omni/OmniStorefront'; // omnichannel
import CheckoutFields, { fieldValues } from './CheckoutFields';
import { zendingen, partDeliveries, returnPolicyLines } from '../levering';
import { merchantHidden } from '../merchantVisibility';
import { Betaalwijzen } from '../front/Kassa'; // betaalwijzen boven de knop
import { ProIcon } from '../front/ProIcons';
import { useShopMarketing, WhatsAppOptIn } from '../marketing/ShopMarketing'; // WhatsApp-vinkjes
import { lastPromotion } from '../growth/promoTracking'; // banner-toerekening
import { countryName, tShop, winkelWoord } from '../front/shopTexts'; // land en winkelteksten in de taal van de bezoeker
import { ProductConsents } from './ProductTypes'; // toestemmingen bij digitaal en afspraak
import { readCartGift } from '../front/cartGift';
import { kies, nieuw } from '../front/vorm'; // vorige of nieuwe vorm van de winkel

export const METHOD_NAMES = { ideal: 'iDEAL', creditcard: 'Creditcard', bancontact: 'Bancontact', paypal: 'PayPal', klarna: 'Klarna', in3: 'in3', riverty: 'Riverty', belfius: 'Belfius', kbc: 'KBC/CBC', eps: 'EPS',
  przelewy24: 'Przelewy24', trustly: 'Trustly', twint: 'TWINT', billie: 'Billie', banktransfer: 'Overboeking', paybybank: 'Pay by Bank', satispay: 'Satispay', blik: 'BLIK', mybank: 'MyBank', alma: 'Alma', googlepay: 'Google Pay' };
const fromBook = (a) => ({ street: a?.street || '', houseNr: a?.houseNr || '', houseNrExt: a?.houseNrExt || '', postcode: a?.postcode || '', city: a?.city || '' });
const itemsOf = (q) => (q?.parts || []).flatMap((p) => p.lines || []).filter((l) => !l.extra).map((l) => ({ ref: l.ref, title: l.title, brand: l.brand, price: l.price, quantity: l.quantity, variant: l.size || undefined }));

function Summary({ q, api }) {
  const foto = useRegelFotos(api, (q?.parts || []).flatMap((p) => p.lines || []).filter((l) => !l.extra));
  if (!q) return null;
  const row = (l, v, bold) => (nieuw() ? <BonRegel naam={l} bedrag={v} totaal={bold} /> : <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 17 : 14, fontWeight: bold ? 700 : 400, margin: '6px 0' }}><span>{l}</span><span>{v}</span></div>);
  const lines = (q.parts || []).flatMap((p) => p.lines || []);
  const { kosten, levering } = zendingen(q.parts, { verborgen: merchantHidden() });
  return (
    <div className={nieuw() ? "shop-bon" : undefined} style={nieuw() ? undefined : { background: BG, border: LIJN, padding: 16 }}>
      {nieuw() && (<h2 className="shop-bonkop">{tNL("Je bestelling")}</h2>)}
      {lines.map((l, i) => (
        <div key={`${l.sku_ref}-${i}`} className={nieuw() ? "shop-bonitem" : undefined} style={nieuw() ? undefined : { display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, padding: '8px 0', borderBottom: LIJN }}>
          {!l.extra && <RegelFoto src={foto(l)} px={kies(48, 56)} />}
          <div style={{ flex: 1, minWidth: 0 }}>{l.quantity > 1 ? `${l.quantity} × ` : ''}{kies(l.title, metUitvoering(l))}{!nieuw() && <>{l.color ? ` · ${l.color}` : ''}{l.size ? ` · ${l.size}` : ''}</>}<LineProps line={l} /></div><div style={{ whiteSpace: 'nowrap' }}>{eurText(l.total)}</div>
        </div>
      ))}
      {row(tNL("Subtotaal"), eurText(q.subtotal))}
      {q.discount > 0 && row(tNL("Korting"), `-${eurText(q.discount)}`)}
      {nieuw() ? <>{kosten.map((k) => <BonRegel key={k.key} naam={k.naam} bedrag={k.bedrag > 0 ? eurText(k.bedrag) : tNL("Gratis")} />)}{levering.map((t) => <div key={t} className="shop-delivery-estimate"><ProIcon name="truck" size={16} />{t}</div>)}</> : <>{(q.parts || []).map((p, i) => <div key={i}>{row(p.shipping_name || tNL("Verzending"), p.shipping > 0 ? eurText(p.shipping) : tNL("Gratis"))}</div>)}{partDeliveries(q.parts).map((d) => <div key={d.key} className="shop-delivery-estimate" style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#166534', margin: '2px 0 6px' }}>
        <ProIcon name="truck" size={14} />{(q.parts || []).length > 1 && d.name ? `${d.name}: ${d.text}` : d.text}</div>)}</>}
      {row(tNL("Totaal"), eurText(q.total), true)}
      <div className={nieuw() ? "shop-klein" : undefined} style={nieuw() ? undefined : { fontSize: 12, color: SUB }}>{tNLt`Inclusief ${eurText(q.vat)} btw`}</div>
      {q.gift_applied > 0 && <>{(q.gift_cards || []).map((g) => <div key={g.last4}>{row(tNLt`Cadeaubon …${g.last4}`, `-${eurText(g.applied)}`)}</div>)}{row(tNL("Nog te betalen"), eurText(q.amount_due), true)}</>}
    </div>
  );
}

function useApplePay(enabled) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    try { setOk(!!window.ApplePaySession && window.ApplePaySession.canMakePayments()); } catch { setOk(false); }
  }, [enabled]);
  return ok;
}

/** Adres en bezorgdag voor de bedankpagina: alleen in dit tabblad, de server geeft ze daar bewust niet zonder inloggen. */
function bewaarBezorging(q, f, addr, delivery) {
  try {
    window.sessionStorage.setItem('nimbi-bezorging', JSON.stringify({ totaal: q?.total ?? null, levering: zendingen(q?.parts, { verborgen: merchantHidden() }).levering,
      adres: ['ship', undefined].includes(delivery?.method) ? [[f.firstName, f.lastName].filter(Boolean).join(' '), [addr.street, addr.houseNr, addr.houseNrExt].filter(Boolean).join(' '), [addr.postcode, addr.city].filter(Boolean).join(' ')].filter(Boolean) : [] }));
  } catch { /* geen opslag: de bedankpagina toont dan alleen de producten */ }
}

const groep = { border: 0, padding: 0, margin: '0 0 24px', minWidth: 0 }; // bij elkaar horende keuzes, zonder eigen kader
/** Uitleg over retourneren onder de betaalknop. De eigen tekst van de winkel staat er altijd heel bij. */
export function RetourUitleg({ info, country }) {
  const eigen = info?.terms?.returnsText ? tShop(info.terms.returnsText) : '';
  const regels = returnPolicyLines(info, country).join(' ');
  if (nieuw()) return <>{regels && <p className="shop-return-policy shop-klein">{regels}</p>}{eigen && eigen !== regels && <p className="shop-klein" style={{ whiteSpace: 'pre-line' }}>{eigen}</p>}</>;
  return <>{eigen && <p style={{ fontSize: 13, color: SUB, whiteSpace: 'pre-line' }}>{eigen}</p>}{regels && <p className="shop-return-policy" style={{ fontSize: 13, color: SUB }}>{regels}</p>}</>;
}

export default function CheckoutPlus({ api, cart: mainCart, info, token, account, root }) {
  const slug = shopSlug();
  const plus = usePlusConfig(api, slug) || {};
  const mk = useShopMarketing(api, slug);
  const [wa, setWa] = useState({ order_updates: false, marketing: false }); // nooit vooraf aangevinkt
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const expressId = /^[0-9a-f-]{36}$/i.test(params.get('express') || '') ? params.get('express') : null;
  const [expressCart, setExpressCart] = useState(null);
  const cart = expressId ? expressCart : mainCart;
  const [profile, setProfile] = useState(null);
  const [quick, setQuick] = useState(params.get('snel') === '1');
  const a0 = account?.addresses?.find((a) => a.default_shipping) || account?.addresses?.[0] || {};
  const [f, setF] = useState({ email: account?.email || '', phone: account?.phone || '', firstName: a0.firstName || account?.first_name || '', lastName: a0.lastName || account?.last_name || '',
    company: a0.company || '', notes: '', accept: false, marketing: false, po: '' });
  const [addr, setAddr] = useState(fromBook(a0));
  const [billId, setBillId] = useState('');
  const [delivery, setDelivery] = useState({ method: 'ship' });
  const [gift, setGift] = useState({ wrap: false, message: '' });
  useEffect(() => { const g = readCartGift(slug); if (g) setGift(g); }, [slug]); // cadeaukeuze uit het mandje (front/cartGift.js)
  const [extra, setExtra] = useState({}); // eigen velden
  const [method, setMethod] = useState('pay');
  const [psp, setPsp] = useState(null); // gekozen betaalprovider (null = de standaard van de winkel)
  // ?betaal=googlepay: vanaf de Google Pay-knop op de product- of winkelwagenpagina (ExpressPayButtons).
  const [mollieMethod, setMollieMethod] = useState(() => (params.get('betaal') === 'googlepay' ? 'googlepay' : null));
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [biz, setBiz] = useState(null);
  const [productConsents, setProductConsents] = useState({});
  const [loyalty, setLoyalty] = useState(null); const [invite, setInvite] = useState(currentInviteCode); // omnichannel
  const formRef = useRef(null);
  const began = useRef(false);
  const apple = useApplePay(!!plus.express?.apple_pay);

  useEffect(() => { if (expressId) api(`/cart/${expressId}`, { token }).then(setExpressCart).catch(setErr); }, [api, expressId, token]);
  useEffect(() => { if (token) api('/account/business', { token }).then(setBiz).catch(() => {}); }, [api, token]);
  useEffect(() => {
    if (!token) { setProfile(null); return; }
    api('/checkout-plus/express', { token }).then((p) => {
      setProfile(p);
      const s = p.shipping_address;
      if (s) { setAddr(fromBook(s)); setF((x) => ({ ...x, email: x.email || p.email, phone: x.phone || p.phone || '', firstName: s.firstName || x.firstName, lastName: s.lastName || x.lastName, company: s.company || x.company })); }
      if (p.billing_address) setBillId(p.billing_address.id);
      if (p.last_method) setMollieMethod((m) => m || p.last_method);
    }).catch(() => {});
  }, [api, token]);
  useEffect(() => {
    if (!cart?.quote?.parts?.length || began.current) return;
    began.current = true;
    track('begin_checkout', { items: itemsOf(cart.quote), value: cart.quote.total });
  }, [cart]);
  // Offerte met bezorgkeuze en cadeauverpakking (alleen als er iets anders gekozen is dan gewoon verzenden).
  // Een afhaalpunt van de vervoerder kost hetzelfde als verzenden: daarvoor is geen nieuwe offerte nodig.
  const anders = !['ship', 'parcel_point'].includes(delivery.method);
  const wantPreview = anders || gift.wrap;
  useEffect(() => {
    if (!cart?.id || !wantPreview) { setPreview(null); return undefined; }
    const t = setTimeout(() => {
      api('/checkout-plus/quote', { method: 'POST', token, body: { cart_id: cart.id, address: { country: cart.country, postcode: addr.postcode, houseNr: addr.houseNr }, delivery: anders ? delivery : undefined, gift: { wrap: gift.wrap } } })
        .then((d) => { setPreview(d.quote); setErr(null); }).catch((e) => { setPreview(null); setErr(e); });
    }, 300);
    return () => clearTimeout(t);
  }, [api, token, cart?.id, cart?.country, wantPreview, anders ? delivery : null, gift.wrap, addr.postcode, addr.houseNr]); // eslint-disable-line react-hooks/exhaustive-deps

  const smal = useNarrow('(max-width: 960px)'); // telefoon: het overzicht ook ingeklapt boven het formulier
  if (expressId && !expressCart) return <div style={{ color: SUB }}>{errText(err) || tNL("Laden…")}</div>;
  if (!cart?.quote?.parts?.length) return (nieuw() ? <LeegBlad titel={winkelWoord("Afrekenen", 'titel')} tekst={tNL("Je winkelwagen is leeg.")} go={(to) => window.location.assign(`${root || ''}${to}`)} /> : <div><h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Afrekenen")}</h1><p style={{ color: SUB }}>{tNL("Je winkelwagen is leeg.")}</p><a href={`${root || ''}/`} style={{ color: INK }}>{tNL("Verder winkelen")}</a></div>);
  const q = (wantPreview && preview) || cart.quote;
  const providers = info?.payments?.providers || [];
  const chosen = (psp && providers.some((p) => p.key === psp) ? psp : null) || info?.payments?.default || null;
  const hasMollie = providers.some((p) => p.key === 'mollie');
  const onMollie = chosen === 'mollie';
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const book = profile?.addresses || account?.addresses || [];
  const bill = book.find((a) => a.id === billId) || null;

  const body = (extra = {}) => ({
    customer: { email: f.email, phone: f.phone || null, marketing_opt_in: f.marketing },
    shipping_address: { firstName: f.firstName, lastName: f.lastName, company: f.company || null, ...addr, houseNrExt: addr.houseNrExt || null, country: cart.country, phone: f.phone || null },
    billing_address: bill ? { firstName: bill.firstName, lastName: bill.lastName, company: bill.company || null, street: bill.street, houseNr: bill.houseNr, houseNrExt: bill.houseNrExt || null, postcode: bill.postcode, city: bill.city, country: bill.country } : undefined,
    accept_terms: f.accept, notes: f.notes || null, po_number: f.po || null,
    return_url: `${window.location.origin}${root}/bedankt${expressId ? '?express=1' : ''}`,
    payment_method: method === 'invoice' ? 'invoice' : undefined,
    payment_provider: method === 'invoice' ? undefined : (chosen || undefined),
    delivery: delivery.method === 'ship' ? undefined : delivery,
    gift: gift.wrap || gift.message.trim() ? { wrap: gift.wrap, message: gift.message.trim() || null } : undefined,
    checkout_fields: plus.checkout_fields?.length ? fieldValues(plus.checkout_fields, extra, { country: cart.country, giftwrap: gift.wrap }) : undefined,
    consent: consentForCheckout(),
    mollie_method: method === 'invoice' || !onMollie ? undefined : (mollieMethod || undefined),
    loyalty_points: loyalty?.points || undefined, referral_code: invite || undefined,
    whatsapp: wa.order_updates || wa.marketing ? wa : undefined, promotion: lastPromotion(),
    product_consents: q?.product_consents?.length ? productConsents : undefined,
    ...extra,
  });
  const submit = async (extra) => api(`/cart/${cart.id}/checkout`, { method: 'POST', token, body: body(extra) });
  const check = () => {
    if (formRef.current && !formRef.current.reportValidity()) { setQuick(false); return false; }
    return true;
  };
  const pay = async (e, extra = {}) => {
    if (e) e.preventDefault();
    setErr(null);
    if (!check()) return;
    setBusy(true);
    try { const d = await submit(extra); bewaarBezorging(q, f, addr, delivery); window.location.assign(d.payment_url); } catch (x) { setErr(x); setBusy(false); }
  };
  const applePay = () => {
    setErr(null);
    if (!check()) return;
    const S = window.ApplePaySession;
    const session = new S(3, { countryCode: 'NL', currencyCode: 'EUR', supportedNetworks: ['visa', 'masterCard', 'amex', 'maestro', 'vPay'], merchantCapabilities: ['supports3DS'],
      total: { label: document.title || 'Webshop', amount: Number(q.amount_due ?? q.total).toFixed(2) } });
    session.onvalidatemerchant = async (ev) => {
      try { session.completeMerchantValidation(await api('/checkout-plus/applepay/session', { method: 'POST', body: { validation_url: ev.validationURL, domain: window.location.hostname } })); }
      catch (x) { session.abort(); setErr(x); }
    };
    session.onpaymentauthorized = async (ev) => {
      try { const d = await submit({ apple_pay_token: ev.payment.token, mollie_method: undefined, payment_provider: 'mollie' }); session.completePayment(S.STATUS_SUCCESS); bewaarBezorging(q, f, addr, delivery); window.location.assign(d.payment_url); }
      catch (x) { session.completePayment(S.STATUS_FAILURE); setErr(x); }
    };
    session.begin();
  };

  const g2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }; // vorige vorm
  const due = q.amount_due ?? q.total;
  const payLabel = busy ? tNL("Bezig…") : method === 'invoice' ? tNL("Bestellen op rekening") : due > 0
    ? (mollieMethod && onMollie ? tNLt`Betalen met ${METHOD_NAMES[mollieMethod] || mollieMethod} (${eurText(due)})` : tNLt`Betalen ${eurText(due)}`) : tNL("Bestellen met cadeaubon");
  const canQuick = quick && token && profile?.enabled !== false && profile?.shipping_address;
  const termsBox = info?.terms?.termsUrl && (
    <Check field="accept_terms" checked={f.accept} onChange={set('accept')} required={info.terms.requireAccept !== false}>
      {tNL("Ik ga akkoord met de")} <a href={info.terms.termsUrl} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("algemene voorwaarden")}</a>{info.terms.privacyUrl && <> {tNL("en de")} <a href={info.terms.privacyUrl} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("privacyverklaring")}</a></>}.</Check>
  );
  const payButtons = (
    <>
      {nieuw() && (method !== 'invoice' && due > 0 && <Betaalwijzen volgende={!(mollieMethod && onMollie)} />)}
      <button type="submit" style={{ ...btn, width: '100%', marginTop: kies(12, 16), opacity: busy ? 0.6 : 1 }} disabled={busy || !info?.payments?.available}>{payLabel}</button>
      {mollieMethod && onMollie && method !== 'invoice' && <button type="button" style={{ ...linkBtn, fontSize: 13, marginTop: 6 }} onClick={() => setMollieMethod(null)}>{tNL("Andere betaalmethode kiezen")}</button>}
      {apple && hasMollie && method !== 'invoice' && due > 0 && <button type="button" onClick={applePay} disabled={busy} aria-label={tNL("Betalen met Apple Pay")} lang="nl"
        style={{ WebkitAppearance: '-apple-pay-button', ApplePayButtonType: 'buy', ApplePayButtonStyle: 'black', display: 'block', width: '100%', height: kies(44, 48), marginTop: 10, border: 0, cursor: 'pointer', background: '#000', color: '#fff' }} />}
      {plus.express?.google_pay && hasMollie && method !== 'invoice' && due > 0 && !info?.payments?.test && (
        <button type="button" style={{ ...ghost, width: '100%', marginTop: 10, fontWeight: 600 }} disabled={busy} onClick={(e) => pay(e, { mollie_method: 'googlepay', payment_provider: 'mollie' })}>{tNL("Betalen met Google Pay")}</button>
      )}
    </>
  );

  if (canQuick) {
    const s = profile.shipping_address;
    return (
      <FormErrors error={err}><form ref={formRef} onSubmit={pay} className={nieuw() ? "shop-twee" : undefined} style={nieuw() ? undefined : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
        <div>
          <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Snel afrekenen")}</h1>
          <TestMelding info={info} />
          <div style={(nieuw() ? { ...card, fontSize: 16, lineHeight: 1.6 } : { border: LIJN, padding: 14, fontSize: 14, lineHeight: 1.6 })}>
            <div><b>{tNL("Bezorgen op")}</b>: {[s.firstName, s.lastName].filter(Boolean).join(' ')}, {[s.street, s.houseNr, s.houseNrExt].filter(Boolean).join(' ')}, {s.postcode} {s.city}</div>
            <div><b>{tNL("E-mail")}</b>: {f.email}</div>
            {mollieMethod && onMollie && <div><b>{tNL("Betalen met")}</b>: {METHOD_NAMES[mollieMethod] || mollieMethod} <span style={{ color: SUB }}>{tNL("zoals de vorige keer")}</span></div>}
            {!onMollie && chosen && providers.length > 1 && <div><b>{tNL("Betalen via")}</b>: {providers.find((p) => p.key === chosen)?.name}</div>}
            <button type="button" style={{ ...linkBtn, marginTop: 8 }} onClick={() => setQuick(false)}>{tNL("Gegevens of bezorging wijzigen")}</button>
          </div>
          <div style={{ marginTop: 14 }}><ProductConsents q={q} value={productConsents} onChange={setProductConsents} />{termsBox}</div>
        </div>
        <div className={nieuw() ? "shop-twee-zij" : undefined}><Summary q={q} api={api} /><TestMelding info={info} betalen style={{ margin: '14px 0 0' }} /><Err text={err} />{payButtons}</div>
      </form></FormErrors>
    );
  }

  return (
    <FormErrors error={err}><form ref={formRef} onSubmit={pay} className={nieuw() ? "shop-twee" : undefined} style={nieuw() ? undefined : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
      <div>
        <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{winkelWoord("Afrekenen", 'titel')}</h1>
        <TestMelding info={info} />
        {expressId && <p className={nieuw() ? "shop-intro" : undefined} style={nieuw() ? undefined : { fontSize: 14, color: SUB, marginTop: -6 }}>{tNL("Je rekent alleen dit artikel af. Je winkelwagen blijft bewaard.")}</p>}
        {nieuw() ? <>{smal && (
          <details className="shop-boninhoud">
            <summary>{tNL("Je bestelling")}<ProIcon name="down" size={16} /><b>{eurText(due)}</b></summary>
            <Summary q={q} api={api} />
          </details>
        )}<div className="shop-stappen">
        <section className="shop-stap" aria-labelledby="stap-gegevens"><h2 className="shop-kop2" id="stap-gegevens">{tNL("Je gegevens")}</h2>
        {!token && <SocialLogin api={api} />}
        <Field name={tNL("E-mailadres")} field="customer.email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email"
          onBlur={() => { if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) api(`/cart/${cart.id}`, { method: 'PUT', body: { email: f.email }, token }).catch(() => {}); }} /></Field>
        </section>
        <section className="shop-stap" aria-labelledby="stap-adres"><h2 className="shop-kop2" id="stap-adres">{tNL("Bezorgadres")}</h2>
        {book.length > 0 && (
          <Field name={tNL("Opgeslagen adres")}>
            <select style={input} defaultValue="" onChange={(e) => { const a = book.find((x) => x.id === e.target.value); if (a) { setAddr(fromBook(a)); setF((x) => ({ ...x, firstName: a.firstName || x.firstName, lastName: a.lastName || x.lastName, company: a.company || '' })); } }}>
              <option value="">{tNL("Kies een adres uit je adresboek")}</option>
              {book.map((a) => <option key={a.id || a.street} value={a.id}>{[a.label, `${a.street} ${a.houseNr || ''}`.trim(), a.city].filter(Boolean).join(', ')}</option>)}
            </select>
          </Field>
        )}
        <div className="shop-veldrij">
          <Field name={tNL("Voornaam")}><input style={input} value={f.firstName} onChange={set('firstName')} autoComplete="given-name" /></Field>
          <Field name={tNL("Achternaam")} field="shipping_address.lastName"><input style={input} required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" /></Field>
        </div>
        <Field name={tNL("Bedrijf, optioneel")}><input style={input} value={f.company} onChange={set('company')} autoComplete="organization" /></Field>
        {biz?.status === 'approved' && <Field name={tNL("Inkoopordernummer of referentie")}><input style={input} value={f.po} onChange={set('po')} maxLength={40} /></Field>}
        <AddressFields prefix="shipping_address." api={api} lookup={!!plus.address_lookup} country={cart.country} value={addr} onChange={setAddr} />
        <div className="shop-klein" style={{ marginBottom: 18 }}>{tNL("Land")}: {countryName(cart.country)}</div>
        {book.length > 1 && (
          <Field name={tNL("Factuuradres")}>
            <select style={input} value={billId} onChange={(e) => setBillId(e.target.value)}>
              <option value="">{tNL("Zelfde als het bezorgadres")}</option>
              {book.map((a) => <option key={a.id} value={a.id}>{[a.label, `${a.street} ${a.houseNr || ''}`.trim(), a.city].filter(Boolean).join(', ')}</option>)}
            </select>
          </Field>
        )}
        <Field name={wa.order_updates || wa.marketing ? tNL("Mobiel nummer voor WhatsApp en de bezorger") : tNL("Telefoon voor de bezorger, optioneel")} field={['customer.phone', 'shipping_address.phone']}><input style={input} type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" required={wa.order_updates || wa.marketing} /></Field>
        </section>
        <section className="shop-stap" aria-labelledby="stap-afronden"><h2 className="shop-kop2" id="stap-afronden">{tNL("Afronden")}</h2>
        <DeliveryPicker api={api} token={token} cartId={cart.id} cartKey={cart.item_count} address={{ country: cart.country, postcode: addr.postcode, houseNr: addr.houseNr }} value={delivery} onChange={setDelivery} />
        {(plus.gift?.wrap || plus.gift?.message) && (
          <fieldset style={groep}>
            <legend className="shop-kop3">{tNL("Cadeau")}</legend>
            {plus.gift.wrap && <label style={{ ...keuzeRegel, marginBottom: 12 }}><input type="checkbox" checked={gift.wrap} onChange={(e) => setGift({ ...gift, wrap: e.target.checked })} />
              {tShop(plus.gift.wrap_label)}{plus.gift.wrap_price > 0 ? `, + ${eurText(plus.gift.wrap_price)}` : ''}</label>}
            {plus.gift.message && <Field name={tNL("Cadeaubericht, optioneel")} hint={tNLt`${gift.message.length} van ${plus.gift.message_max} tekens. We sturen het mee met de bestelling.`}>
              <textarea style={{ ...input, minHeight: 64 }} maxLength={plus.gift.message_max} value={gift.message} onChange={(e) => setGift({ ...gift, message: e.target.value })} /></Field>}
          </fieldset>
        )}
        <CheckoutFields defs={plus.checkout_fields} values={extra} onChange={setExtra} country={cart.country} giftwrap={gift.wrap} />
        {invite != null && <InviteCodeField value={invite} onChange={setInvite} />}
        <Field name={tNL("Opmerking, optioneel")}><input style={input} value={f.notes} onChange={set('notes')} maxLength={500} /></Field>
        <ProductConsents q={q} value={productConsents} onChange={setProductConsents} />
        {termsBox}
        <label style={{ ...keuzeRegel, marginBottom: 12 }}><input type="checkbox" checked={f.marketing} onChange={set('marketing')} />{tNL("Stuur mij aanbiedingen per mail")}</label>
        <WhatsAppOptIn cfg={mk} value={wa} onChange={setWa} />
        </section></div></> : <>{!token && <SocialLogin api={api} />}<Field name={tNL("E-mailadres")} field="customer.email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email"
          onBlur={() => { if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) api(`/cart/${cart.id}`, { method: 'PUT', body: { email: f.email }, token }).catch(() => {}); }} /></Field>{book.length > 0 && (
          <Field name={tNL("Opgeslagen adres")}>
            <select style={input} defaultValue="" onChange={(e) => { const a = book.find((x) => x.id === e.target.value); if (a) { setAddr(fromBook(a)); setF((x) => ({ ...x, firstName: a.firstName || x.firstName, lastName: a.lastName || x.lastName, company: a.company || '' })); } }}>
              <option value="">{tNL("Kies een adres uit je adresboek")}</option>
              {book.map((a) => <option key={a.id || a.street} value={a.id}>{[a.label, `${a.street} ${a.houseNr || ''}`.trim(), a.city].filter(Boolean).join(' · ')}</option>)}
            </select>
          </Field>
        )}<div style={g2}>
          <Field name={tNL("Voornaam")}><input style={input} value={f.firstName} onChange={set('firstName')} autoComplete="given-name" /></Field>
          <Field name={tNL("Achternaam")} field="shipping_address.lastName"><input style={input} required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" /></Field>
        </div><Field name={tNL("Bedrijf, optioneel")}><input style={input} value={f.company} onChange={set('company')} autoComplete="organization" /></Field>{biz?.status === 'approved' && <Field name={tNL("Inkoopordernummer of referentie")}><input style={input} value={f.po} onChange={set('po')} maxLength={40} /></Field>}<AddressFields prefix="shipping_address." api={api} lookup={!!plus.address_lookup} country={cart.country} value={addr} onChange={setAddr} /><div style={{ fontSize: 14, color: SUB, marginBottom: 12 }}>{tNL("Land")}: {countryName(cart.country)}</div>{book.length > 1 && (
          <Field name={tNL("Factuuradres")}>
            <select style={input} value={billId} onChange={(e) => setBillId(e.target.value)}>
              <option value="">{tNL("Zelfde als het bezorgadres")}</option>
              {book.map((a) => <option key={a.id} value={a.id}>{[a.label, `${a.street} ${a.houseNr || ''}`.trim(), a.city].filter(Boolean).join(' · ')}</option>)}
            </select>
          </Field>
        )}<Field name={wa.order_updates || wa.marketing ? tNL("Mobiel nummer voor WhatsApp en de bezorger") : tNL("Telefoon voor de bezorger, optioneel")} field={['customer.phone', 'shipping_address.phone']}><input style={input} type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" required={wa.order_updates || wa.marketing} /></Field><DeliveryPicker api={api} token={token} cartId={cart.id} cartKey={cart.item_count} address={{ country: cart.country, postcode: addr.postcode, houseNr: addr.houseNr }} value={delivery} onChange={setDelivery} />{(plus.gift?.wrap || plus.gift?.message) && (
          <fieldset style={{ border: LIJN, padding: '10px 12px', margin: '0 0 12px' }}>
            <legend style={{ fontSize: 13, fontWeight: 600 }}>{tNL("Cadeau")}</legend>
            {plus.gift.wrap && <label style={{ display: 'flex', gap: 8, fontSize: 14, marginBottom: 8 }}><input type="checkbox" checked={gift.wrap} onChange={(e) => setGift({ ...gift, wrap: e.target.checked })} />
              {plus.gift.wrap_label}{plus.gift.wrap_price > 0 ? ` · + ${eurText(plus.gift.wrap_price)}` : ''}</label>}
            {plus.gift.message && <Field name={tNL("Cadeaubericht, optioneel")} hint={tNLt`${gift.message.length} van ${plus.gift.message_max} tekens. We sturen het mee met de bestelling.`}>
              <textarea style={{ ...input, minHeight: 64 }} maxLength={plus.gift.message_max} value={gift.message} onChange={(e) => setGift({ ...gift, message: e.target.value })} /></Field>}
          </fieldset>
        )}<CheckoutFields defs={plus.checkout_fields} values={extra} onChange={setExtra} country={cart.country} giftwrap={gift.wrap} />{invite != null && <InviteCodeField value={invite} onChange={setInvite} />}<Field name={tNL("Opmerking, optioneel")}><input style={input} value={f.notes} onChange={set('notes')} maxLength={500} /></Field><ProductConsents q={q} value={productConsents} onChange={setProductConsents} />{termsBox}<label style={{ display: 'flex', gap: 8, fontSize: 14 }}><input type="checkbox" checked={f.marketing} onChange={set('marketing')} />{tNL("Stuur mij aanbiedingen per mail")}</label><WhatsAppOptIn cfg={mk} value={wa} onChange={setWa} /></>}
      </div>
      <div className={nieuw() ? "shop-twee-zij" : undefined}>
        <Summary q={q} api={api} />
        <LoyaltyCheckout api={api} token={token} q={q} onChange={setLoyalty} />
        {biz?.status === 'approved' && biz.payment_terms_days != null && due > 0 && (
          <fieldset style={kies({ border: LIJN, padding: 12, marginTop: 12 }, groep)}>
            <legend className={nieuw() ? "shop-kop3" : undefined} style={nieuw() ? undefined : { fontSize: 13, fontWeight: 600 }}>{tNL("Betaalwijze")}</legend>
            <label style={kies({ display: 'flex', gap: 8, fontSize: 14, marginBottom: 6 }, { ...keuzeRegel, padding: '8px 0' })}><input type="radio" name="method" checked={method === 'pay'} onChange={() => setMethod('pay')} />{tNL("Direct betalen")}</label>
            <label style={kies({ display: 'flex', gap: 8, fontSize: 14 }, { ...keuzeRegel, padding: '8px 0' })}><input type="radio" name="method" checked={method === 'invoice'} onChange={() => setMethod('invoice')} />{tNLt`Op rekening, binnen ${biz.payment_terms_days} dagen`}</label>
          </fieldset>
        )}
        {providers.length > 1 && method !== 'invoice' && due > 0 && (
          <fieldset style={kies({ border: LIJN, padding: 12, marginTop: 12 }, groep)}>
            <legend className={nieuw() ? "shop-kop3" : undefined} style={nieuw() ? undefined : { fontSize: 13, fontWeight: 600 }}>{tNL("Betalen via")}</legend>
            {providers.map((p) => (
              <label key={p.key} style={kies({ display: 'flex', gap: 8, fontSize: 14, marginBottom: 6 }, { ...keuzeRegel, padding: '8px 0' })}>
                <input type="radio" name="psp" checked={chosen === p.key} onChange={() => setPsp(p.key)} />{p.name}
              </label>
            ))}
          </fieldset>
        )}
        <TestMelding info={info} betalen style={{ margin: '14px 0 0' }} />
        {!info?.payments?.available && <Err text={tNL("Afrekenen is nog niet mogelijk in deze winkel.")} />}
        <Err text={err} />
        {payButtons}
        <RetourUitleg info={info} country={cart.country} />
      </div>
    </form></FormErrors>
  );
}
