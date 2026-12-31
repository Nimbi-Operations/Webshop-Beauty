// Deel van ShopPage.jsx (de winkel, /shop/:slug): de winkelwagen met cadeaukaart en overzicht, en de ingangen van afrekenen en bedankt.
import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { WidgetRows, FreeShippingBar, kentVerzendstand, laadVerzendstand, productHref } from './ShopWidgets';
import { productPath } from './productPath';
import { merchantHidden } from './merchantVisibility';
import { QuickCheckoutButton, ExpressPayButtons } from './checkout/ExpressButtons';
import { usePlusConfig, shopSlug, shopRoot, LineProps, TestMelding } from './checkout/ui';
import { Err, Field, FormErrors } from './formFields'; // naam en foutmelding bij het veld
import { countryName, winkelWoord } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { useRegelFotos, RegelFoto } from './front/regelFoto'; // foto bij een regel in de winkelwagen
import { ProIcon } from './front/ProIcons';
import { zendingen, partDeliveries } from './levering';
import { uitvoeringVan } from './front/keuze';
import { useShopMarketing, GiftProgress } from './marketing/ShopMarketing'; // webshop-marketing
import { BracketingHint } from './sizing/SizeAdvice'; // maatadvies en retourpreventie
import { CheckoutPlus, ThankYouPlus } from './shopStijldelen';
import { SUB, btn, ghost, input, eurReal, eur, BG, LIJN } from './shopBasis';
import { OK, RED, linkBtn, kies, nieuw, Blok } from './front/vorm';
import { BonRegel, LeegBlad } from './front/Blad'; // regel in het overzicht en de lege winkelwagen
import { Betaalwijzen, Uitklap } from './front/Kassa'; // betaalwijzen boven de knop, codes ingeklapt
import { QuoteRequest } from './ShopBusiness';

// ── Winkelwagen ──────────────────────────────────────────────────────────────
function Summary({ q }) {
  if (!q) return null;
  const row = (l, v, bold) => (nieuw() ? <BonRegel naam={l} bedrag={v} totaal={bold} /> : <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 17 : 14, fontWeight: bold ? 700 : 400, margin: '6px 0' }}><span>{l}</span><span>{v}</span></div>);
  const { kosten, levering } = zendingen(q.parts, { verborgen: merchantHidden() });
  return (
    <div style={nieuw() ? undefined : { background: BG, border: LIJN, padding: 16 }}>
      {nieuw() && (<h2 className="shop-bonkop">{tNL("Overzicht")}</h2>)}
      {row(tNL("Subtotaal"), eur(q.subtotal))}
      {q.discount > 0 && row(tNL("Korting"), `-${eur(q.discount)}`)}
      {nieuw() ? <>{kosten.map((k) => <BonRegel key={k.key} naam={k.naam} bedrag={k.bedrag > 0 ? eur(k.bedrag) : tNL("Gratis")} />)}{levering.map((t) => <div key={t} className="shop-delivery-estimate"><ProIcon name="truck" size={16} />{t}</div>)}</> : <>{merchantHidden() ? (() => { const s = q.parts.reduce((t, p) => t + Number(p.shipping || 0), 0); return row(tNL("Verzending"), s > 0 ? eur(s) : tNL("Gratis")); })()
        : q.parts.map((p, i) => <div key={i}>{row(`${tNL("Verzending")}${q.parts.length > 1 && p.merchant ? ` ${p.merchant.name}` : ''}`, p.shipping > 0 ? eur(p.shipping) : tNL("Gratis"))}</div>)}{partDeliveries(q.parts).map((d) => <div key={d.key} className="shop-delivery-estimate" style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#166534', margin: '2px 0 6px' }}>
        <ProIcon name="truck" size={14} />{q.parts.length > 1 && d.name && !merchantHidden() ? `${d.name}: ${d.text}` : d.text}</div>)}</>}
      {row(tNL("Totaal"), eurReal(q.total), true)}
      <div className={nieuw() ? "shop-klein" : undefined} style={nieuw() ? undefined : { fontSize: 12, color: SUB }}>{tNLt`Inclusief ${eur(q.vat)} btw`}</div>
      {q.gift_applied > 0 && <>{(q.gift_cards || []).map((g) => <div key={g.last4}>{row(tNLt`Cadeaubon …${g.last4}`, `-${eur(g.applied)}`)}</div>)}{row(tNL("Nog te betalen"), eur(q.amount_due), true)}</>}
    </div>
  );
}
function GiftInput({ update, cart, setErr }) {
  const [code, setCode] = useState('');
  const add = () => update({ gift_card_code: code }).then(() => setCode('')).catch(setErr);
  return (
    <div style={{ marginTop: 12 }}>
      <Field name={tNL("Cadeaubon of tegoed")} field="gift_card_code" style={{ marginBottom: 0 }} after={<button type="button" style={ghost} onClick={add}>{tNL("Toevoegen")}</button>}>
        <input style={input} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
      </Field>
      {(cart.quote.gift_cards || []).map((g) => <div key={g.last4} style={{ fontSize: 14, color: kies('#166534', OK), marginTop: 6 }}>{tNLt`Cadeaubon …${g.last4}: ${eur(g.applied)} gebruikt`} <button type="button" className={nieuw() ? "shop-tap" : undefined} style={(nieuw() ? linkBtn : { background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer' })} onClick={() => update({ remove_gift_card: g.last4 })}>{tNL("Weghalen")}</button></div>)}
    </div>
  );
}

/**
 * Meldingen boven de winkelwagen: aantal teruggezet naar de voorraad (adjusted, van de server) en artikelen die niet
 * meer leverbaar zijn. Ook als de winkelwagen daardoor leeg is, anders lijkt het alsof hij zomaar leeg is.
 */
export function CartNotices({ cart }) {
  const titles = new Map((cart?.quote?.parts || []).flatMap((p) => p.lines || []).map((l) => [`${l.ref}|${l.sku_ref}`, l.title]));
  return (
    <>
      {(cart?.adjusted || []).map((a) => (
        <div key={`adj-${a.ref}-${a.sku_ref}`} role="status" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>
          {tNLt`Nog maar ${a.quantity} op voorraad van ${titles.get(`${a.ref}|${a.sku_ref}`) || tNL("dit artikel")}. We hebben het aantal aangepast.`}
        </div>
      ))}
      {cart?.unavailable?.length > 0 && <Err text={tNL("Een of meer artikelen zijn niet meer leverbaar en zijn weggehaald.")} />}
    </>
  );
}

/** Tijdens het laden: de plek van de regels en het overzicht, zodat er daarna niets verspringt. Nooit "leeg" als dat nog niet zeker is. */
function CartWacht() {
  const vlak = (hoogte, style) => <span className="shop-wachtvlak" style={{ height: hoogte, ...style }} />;
  return (
    <div className="shop-wacht" aria-busy="true">
      <div role="status" className="shop-sr-only">{tNL("Laden…")}</div>
      {nieuw() && (<h1 className="shop-kop">{tNL("Winkelwagen")}</h1>)}
      <div className={nieuw() ? "shop-twee" : undefined} style={nieuw() ? undefined : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
        <div>{!nieuw() && (<h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1>)}{[0, 1].map((i) => <React.Fragment key={i}>{vlak(kies(72, 92), { margin: '14px 0 29px' })}</React.Fragment>)}</div>
        <div>{vlak(kies(280, 320))}</div>
      </div>
    </div>
  );
}
const WACHT_OP_BALK = 800; // hooguit zo lang wachten op de balk voor gratis verzending
/** Is de stand voor gratis verzending bekend (of duurt het te lang)? Dan mogen de regels in beeld. */
function useVerzendstandKlaar(api, id, nodig) {
  const [klaar, setKlaar] = useState(null);
  const wacht = !!id && nodig && !kentVerzendstand(id) && klaar !== id;
  useEffect(() => {
    if (!wacht) return undefined;
    let leeft = true; const ja = () => { if (leeft) setKlaar(id); };
    const t = setTimeout(ja, WACHT_OP_BALK);
    laadVerzendstand(api, id).then(ja);
    return () => { leeft = false; clearTimeout(t); };
  }, [api, id, wacht]);
  return !wacht;
}

function Cart({ info, cart, laadt = false, update, go, countries, api, token, account, wcfg }) {
  const plusCfg = usePlusConfig(api, shopSlug()) || {};
  const mk = useShopMarketing(api, shopSlug()); // cadeau bij besteding (marketing/ShopMarketing.jsx)
  const [code, setCode] = useState('');
  const [err, setErr] = useState(null);
  const foto = useRegelFotos(api, (cart?.quote?.parts || []).flatMap((p) => p.lines || []));
  const balkKlaar = useVerzendstandKlaar(api, cart?.quote?.parts?.length ? cart.id : null, wcfg?.free_shipping_bar?.enabled !== false);
  if (laadt || !balkKlaar) return <CartWacht />;
  const leeg = (
    <>
      <LeegBlad titel={tNL("Je winkelwagen is leeg.").replace(/\.$/, '')} go={go}>{cart && <CartNotices cart={cart} />}</LeegBlad>
      <WidgetRows api={api} page="search_empty" go={go} token={token} />
    </>
  );
  if (!cart) return (nieuw() ? leeg : <div className="shop-leeg"><h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1><p style={{ color: SUB }}>{tNL("Je winkelwagen is leeg.")}</p><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button></div>);
  const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ...l, merchant: p.merchant }))).filter((l) => !l.free_gift); // het cadeau staat in GiftProgress
  const setLines = (fn) => update({ lines: fn(lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) }))) }).catch(setErr);
  if (!lines.length) return (nieuw() ? leeg : <div className="shop-leeg"><h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1><CartNotices cart={cart} /><p style={{ color: SUB }}>{tNL("Je winkelwagen is leeg.")}</p><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button></div>);
  return (
    <FormErrors error={err}>
    {nieuw() && (<h1 className="shop-kop">{tNL("Winkelwagen")}</h1>)}
    {nieuw() && <TestMelding info={info} />}
    {/* veldrij-ok: twee kolommen met secties */}
    <div className={nieuw() ? "shop-twee" : undefined} style={nieuw() ? undefined : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
      <div>{!nieuw() && (<h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1>)}{!nieuw() && <TestMelding info={info} />}
        {wcfg?.free_shipping_bar?.enabled !== false && <FreeShippingBar api={api} cart={cart} />}
        <GiftProgress gift={cart.gift} cfg={mk} onDecline={(id) => update({ decline_gift: id }).catch(setErr)} onRestore={(id) => update({ restore_gift: id }).catch(setErr)} />
        <BracketingHint api={api} lines={lines} token={token} onKeepOnly={(ref, color, size) => setLines((ls) => ls.filter((_, j) => !(lines[j].ref === ref && String(lines[j].color || '').toLowerCase() === String(color || '').toLowerCase() && lines[j].size && lines[j].size !== size)))} />
        <CartNotices cart={cart} />
        <Blok className="shop-mandregels">{lines.map((l, i) => (
          <div key={`${l.sku_ref}-${i}`} className="shop-mandregel">
            <RegelFoto src={foto(l)} />
            <div className="shop-mandtekst">
              <a className="shop-mandnaam" href={productHref(l)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(productPath(l)); }} style={nieuw() ? undefined : { fontSize: 15 }}>{l.title}</a>
              <div className={nieuw() ? "shop-mandnoot" : undefined} style={nieuw() ? undefined : { fontSize: 13, color: SUB }}>{[l.bundle ? `${tNL("Set")}: ${l.bundle}` : null, ...(nieuw() ? uitvoeringVan(l) : [l.color, l.size]), l.brand, merchantHidden() ? null : l.merchant?.name].filter(Boolean).join(kies(' · ', ', '))}</div>
              <LineProps line={l} />
            </div>
            <select className="shop-mandaantal" style={{ ...input, width: kies(70, 78), minHeight: kies(44, 46), padding: kies('6px 8px', '6px 10px') }} aria-label={tNLt`Aantal ${l.title}`} value={l.quantity} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))}>
              {Array.from({ length: 10 }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select>
            <div className="shop-mandprijs" style={nieuw() ? undefined : { fontSize: 15 }}>{l.price_rule && l.list_price > l.price && <s style={kies({ color: SUB, fontSize: 12, display: 'block' }, { color: SUB, fontSize: 13, fontWeight: 400, display: 'block' })}>{eur(l.list_price * l.quantity)}</s>}{eur(l.total)}</div>
            <button type="button" className="shop-mandweg" aria-label={`${tNL("Verwijderen")}: ${l.title}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>{nieuw() ? <ProIcon name="close" size={18} /> : "×"}</button>
          </div>
        ))}</Blok>
      </div>
      <div className={nieuw() ? "shop-twee-zij shop-bon" : undefined}>{!nieuw() && (<Field name={tNL("Bezorgen in")}>
          <select style={input} value={cart.country} onChange={(e) => update({ country: e.target.value }).catch(setErr)}>{countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select>
        </Field>)}
        {cart.quote.undeliverable?.length > 0 && <Err text={tNL("Naar dit land kan niet alles in je winkelwagen bezorgd worden.")} />}
        <Summary q={cart.quote} />
        {nieuw() && (<Field name={tNL("Bezorgen in")} style={{ margin: '18px 0 0' }}>
          <select style={input} value={cart.country} onChange={(e) => update({ country: e.target.value }).catch(setErr)}>{countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select>
        </Field>)}
        <Err text={err} />
        {nieuw() && (<Betaalwijzen />)}
        <button type="button" style={kies({ ...btn, width: '100%', marginTop: 12, minHeight: 48 }, { ...btn, width: '100%', marginTop: 16 })} disabled={cart.quote.undeliverable?.length > 0} onClick={() => go('/afrekenen')}>{winkelWoord("Afrekenen")}</button>
        {token && account?.addresses?.length > 0 && plusCfg.express?.one_step && <QuickCheckoutButton go={go} disabled={cart.quote.undeliverable?.length > 0} />}
        <ExpressPayButtons api={api} go={go} plus={plusCfg} token={token} getCart={async () => cart} estimate={cart.quote.amount_due ?? cart.quote.total} disabled={cart.quote.undeliverable?.length > 0} />
        {/* Codes en offerte onder Afrekenen en ingeklapt: de meeste kopers hebben ze niet nodig. Is er een code in gebruik of klopt hij niet, dan staat het open. */}
        <Uitklap titel={tNL("Kortingscode of cadeaubon")} open={!!(cart.voucher && !cart.voucher.automatic) || cart.quote.gift_cards?.length > 0}>
        <Field name={tNL("Kortingscode")} field="voucher_code" error={cart.voucher && !cart.voucher.ok ? cart.voucher.reason : null} style={{ margin: kies('16px 0 0', 0) }}
          after={<button type="button" style={ghost} onClick={() => update({ voucher_code: code }).catch(setErr)}>{tNL("Toepassen")}</button>}>
          <input style={input} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
        </Field>
        {nieuw() && <>{cart.voucher?.ok && !cart.voucher.automatic && (<div style={{ fontSize: 14, color: OK, marginTop: 6 }}>{tNLt`Code ${cart.voucher.code} toegepast.`} <button type="button" className="shop-tap" style={linkBtn} onClick={() => update({ voucher_code: '' })}>{tNL("Weghalen")}</button></div>)}<GiftInput update={update} cart={cart} setErr={setErr} /></>}
        </Uitklap>
        {kies(cart.voucher?.ok, cart.voucher?.ok && cart.voucher.automatic)
          && (nieuw() ? <div style={{ fontSize: 14, color: OK, marginTop: 10 }}>{tNLt`Actie: ${cart.voucher.description || cart.voucher.code}`}{cart.voucher.rejected?.reason ? <div style={{ color: RED }}>{cart.voucher.rejected.reason}</div> : null}</div> : cart.voucher.automatic
            ? <div style={{ fontSize: 14, color: '#166534', marginTop: 6 }}>{tNLt`Actie: ${cart.voucher.description || cart.voucher.code}`}{cart.voucher.rejected?.reason ? <div style={{ color: '#991b1b' }}>{cart.voucher.rejected.reason}</div> : null}</div>
            : <div style={{ fontSize: 14, color: '#166534', marginTop: 6 }}>{tNLt`Code ${cart.voucher.code} toegepast.`} <button type="button" style={{ background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => update({ voucher_code: '' })}>{tNL("Weghalen")}</button></div>)}{!nieuw() && (<GiftInput update={update} cart={cart} setErr={setErr} />)}
        <QuoteRequest api={api} cart={cart} token={token} account={account} />
      </div>
    </div>
    <WidgetRows api={api} page="cart" cart={cart} go={go} token={token} />
    </FormErrors>
  );
}

// ── Afrekenen ────────────────────────────────────────────────────────────────
// Afrekenen en bedankpagina: zie checkout/CheckoutPlus.jsx en checkout/ThankYouPlus.jsx.
function Checkout(props) { return <CheckoutPlus {...props} />; }
function ThankYou(props) { return <ThankYouPlus root={shopRoot('bedankt')} {...props} />; }

export { Cart, Checkout, ThankYou };
