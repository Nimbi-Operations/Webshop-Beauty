// Productpagina in de stijl Beauty en verzorging (layout.product_page = 'beauty'). Alleen de weergave: staat en
// handelingen (variant, aantal, in winkelwagen, nu kopen, valideren) komen uit Product in ShopPage, net als bij de
// stijl High-end, zodat varianten, voorbestellen, personalisatie, snel afrekenen, verlanglijst, vragen, reviews en
// aanbevelingen gewoon werken.
// Links de foto's onder elkaar (telefoon: veeg door), rechts merk, naam, textuur en inhoud, prijs met prijs per 100 ml,
// huidtype/behoefte/bevat/zonder als filterlinks, tinten als kleurstalen, inhoud als keuzevakken en de knop.
// Daaronder "Past in je routine" (BeautyRoutine.jsx), omschrijving, "Zo gebruik je het" in stappen, ingrediënten
// uitklapbaar met uitleg per stof (inciInfo) en de klanttests (reviews). Opmaak: front/beautyCss.js.

import React, { useContext, useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ProductExtras, Reviews, Questions, WidgetRows, MerchantScore } from '../ShopWidgets';
import { Personalisation, PreorderNotice, SizeChart, swatchColor } from '../checkout/ProductPlus';
import { BuyNowButton, ExpressPayButtons } from '../checkout/ExpressButtons';
import { StoreAvailability } from '../omni/OmniStorefront';
import { ProductQuestionLink } from '../service/ShopService';
import { CmsBlocks } from './CmsViews';
import { ShopLook } from './proKit';
import { toonPrijs } from './geld';
import { ProIcon } from './ProIcons';
import { shownAttributes, attrLabel, attrValue } from './ProProduct';
import { merchantHidden } from '../merchantVisibility';
import { tShop, winkelWoord } from './shopTexts';
import { deliveryText as estimateText, returnCheckText } from '../levering';
import { productAlt, useSchuifFocus } from '../legal/a11y';
import { ReportLink } from '../legal/LegalPages';
import UgcGallery from './UgcGallery';
import ProductSafety from './ProductSafety';
import { BTY_KEYS, attrGet, attrHref, beautyFacts, imgAttrs, inciInfo, metaLine, otherAttributes, parseVolume, salePct, splitIngredients, unitPrice, unitPriceText, usageSteps } from './beautyKit';
import { FitsRoutine } from './BeautyRoutine';
import { nieuw } from './vorm'; // vorige of nieuwe vorm van de winkel

const enc = encodeURIComponent;
const cap = (s) => { const t = String(s || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
function nav(go, to) { return (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }; }

/** Tinten: kleurstalen als ronde knoppen; zonder bekende kleur een knop met de naam. */
function Shades({ shades, dotOf }) {
  const on = shades.find((x) => x.on);
  return (
    <div>
      <p className="shop-bty-pick-label">{tNL("Tint")}{on && <b>{cap(on.name)}</b>}<span style={{ marginLeft: 'auto' }}>{tNLt`${shades.length} tinten`}</span></p>
      <div className="shop-bty-shades" role="group" aria-label={tNL("Tint")}>
        {shades.map((x) => {
          const dot = dotOf(x.color || x.name);
          const label = x.out ? tNLt`${cap(x.name)}, uitverkocht` : cap(x.name);
          return dot
            ? <button key={x.key} type="button" className="shop-bty-shade" data-kleur="" style={{ background: dot }} aria-pressed={x.on} aria-label={label} data-out={x.out ? '1' : '0'} onClick={x.pick} />
            : <button key={x.key} type="button" className="shop-bty-shade shop-bty-shade--text" aria-pressed={x.on} data-out={x.out ? '1' : '0'} onClick={x.pick}>{cap(x.name)}</button>;
        })}
      </div>
    </div>
  );
}

export function BeautyProductView(props) {
  const { p, img, variant, setVariant, qty, setQty, msg, err, setErr, setIns, extras, plus = {}, pers, setPers, missing, preorder, add, ready, lineFor,
    api, go, token, wish, compare, wcfg, root = '', eur, swatchOf, textOnly, Err } = props;
  const { info } = useContext(ShopLook);
  // Telefoon: is de koopknop uit beeld, dan staat onderaan een balk met prijs en dezelfde knop (binnen duimbereik).
  const addRef = useRef(null);
  const [barOn, setBarOn] = useState(false);
  useEffect(() => {
    const node = addRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  const colorways = Array.isArray(props.colorways) ? props.colorways : [];
  const pickColorway = props.pickColorway || (() => {});
  const sizeVariants = Array.isArray(props.sizeVariants) ? props.sizeVariants : (p.variants || []);
  const base = props.baseVariant !== undefined ? props.baseVariant : (p.variants || [])[0];
  const images = (Array.isArray(props.images) ? props.images : (p.images || [])).slice(0, 7);
  const lead = images[img] || images[0];
  const ordered = lead ? [lead, ...images.filter((u) => u !== lead)] : images;
  const galerij = useSchuifFocus(ordered.length);
  const { price, list, from } = toonPrijs(sizeVariants, variant, base); // nog niets gekozen en de prijzen verschillen: "vanaf"
  const pct = salePct(price, list);
  const attrs = p.attributes || {};
  // Tinten: kleurvarianten (elk een eigen tint), of varianten die alleen in kleur verschillen.
  const shadeMode = colorways.length > 1 ? 'colorway'
    : sizeVariants.filter((v) => v.color).length > 1 && !sizeVariants.some((v) => v.size) ? 'variant' : null;
  const shades = shadeMode === 'colorway'
    ? colorways.map((c) => ({ key: c.key, name: c.label || c.color, color: c.color, out: c.in_stock === false && !preorder, on: c.key === props.colorway, pick: () => { pickColorway(c.key); setErr(null); } }))
    : shadeMode === 'variant'
      ? sizeVariants.map((v) => ({ key: v.sku_ref, name: v.color, color: v.color, out: !v.in_stock && !preorder, on: variant?.sku_ref === v.sku_ref, pick: () => { setVariant(v); setErr(null); } }))
      : [];
  const showSizes = shadeMode !== 'variant' && sizeVariants.length > 1;
  // Inhoud van klein naar groot (30, 50, 100 ml), ook als de feed ze anders aanlevert.
  const sizeList = [...sizeVariants].sort((a, b) => (parseVolume(a.size)?.amount ?? Infinity) - (parseVolume(b.size)?.amount ?? Infinity));
  // Meerdere inhouden: de kleinste die te bestellen is staat meteen gekozen (in een beautywinkel is er geen
  // "goede maat" om eerst te kiezen); de klant kan wisselen.
  const firstSize = showSizes && !variant ? sizeList.find((v) => v.in_stock || preorder) : null;
  useEffect(() => { if (firstSize) setVariant(firstSize); }, [firstSize?.sku_ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosenSize = variant?.size || (sizeVariants.length === 1 ? sizeVariants[0]?.size : null);
  const meta = metaLine(attrs, chosenSize);
  const unit = unitPrice(price, parseVolume(chosenSize) || parseVolume(attrGet(attrs, 'inhoud')));
  const facts = beautyFacts(attrs);
  const desc = textOnly(p.description);
  const use = usageSteps(attrGet(attrs, 'gebruik'));
  const inci = splitIngredients(attrGet(attrs, 'ingredienten'));
  const notes = attrGet(attrs, 'geurnoten');
  const active = attrGet(attrs, BTY_KEYS.active);
  const rest = otherAttributes(shownAttributes(attrs)).slice(0, 16);
  const parts = String(p.category || '').split('>').map((x) => x.trim()).filter(Boolean);
  const m = p.merchant || {};
  const anyStock = sizeVariants.some((v) => v.in_stock);
  const estimate = anyStock ? estimateText(p.delivery) : null;
  const returnText = returnCheckText(info);
  const service = [
    estimate ? { icon: 'truck', text: estimate } : null,
    m.free_shipping_from != null ? { icon: 'box', text: Number(m.free_shipping_from) === 0 ? tNL("Gratis verzending") : tNLt`Gratis verzending vanaf ${eur(m.free_shipping_from)}` } : null,
    returnText ? { icon: 'return', text: returnText } : null,
  ].filter(Boolean);
  const stockLow = variant && variant.in_stock && variant.stock != null && variant.stock <= 5;
  const maxQty = Math.max(1, Math.min(10, variant && !variant.in_stock && preorder ? 10 : variant?.stock ?? 10));
  const soldOut = variant ? (!variant.in_stock && !preorder) : (!anyStock && !preorder);
  const dotOf = (c) => swatchColor(c, plus.swatches, swatchOf);
  return (
    <>
      <nav aria-label={tNL("Kruimelpad")} className="shop-bty-crumbs shop-bty-pdp-crumbs">
        <a href={root || '/'} onClick={nav(go, '/')}>{tNL("Home")}</a>
        {parts.map((part, i) => {
          const path = parts.slice(0, i + 1).join(' > ');
          return <React.Fragment key={path}><span aria-hidden="true">/</span><a href={`${root}/producten?categorie=${enc(path)}`} onClick={nav(go, `/producten?categorie=${enc(path)}`)}>{tShop(part)}</a></React.Fragment>;
        })}
      </nav>
      <div className="shop-bty-pdp">
        <div style={{ minWidth: 0 }}>
          <div ref={galerij} role="group" aria-label={tNL("Foto's")} className="shop-bty-gallery" data-n={Math.min(ordered.length, 3)} data-even={ordered.length >= 4 && ordered.length % 2 === 0 ? '1' : '0'}>
            {ordered.map((u, i) => (
              <figure key={u}><img loading={i < 2 ? 'eager' : 'lazy'} fetchpriority={i === 0 ? 'high' : undefined} width="800" height="1000" decoding="async" {...imgAttrs(u, '(max-width:900px) 88vw, 60vw')} alt={i === 0 ? (p.image_alt?.[u] || productAlt(p, colorways.find((c) => c.key === props.colorway)?.label || null)) : (p.image_alt?.[u] || '')} /></figure>
            ))}
          </div>
          {ordered.length > 1 && <p className="shop-bty-gallery-count" aria-hidden="true">{tNLt`${ordered.length} foto's, veeg voor meer`}</p>}
        </div>
        <div className="shop-bty-buy">
          <div>
            {p.brand && <a className="shop-bty-brandlink" href={`${root}/?merk=${enc(p.brand)}`} onClick={nav(go, `/?merk=${enc(p.brand)}`)}>{p.brand}</a>}
            <h1>{p.title}</h1>
            {meta && <p className="shop-bty-meta">{meta}</p>}
          </div>
          <div>
            <div className="shop-bty-price">
              <b data-sale={pct ? '1' : '0'}>{nieuw() && (from && <small className="shop-vanaf">{tNL("vanaf")} </small>)}{eur(price)}</b>
              {pct > 0 && <s><span className="shop-sr-only">{tNL("Oude prijs")} </span>{eur(list)}</s>}
              {pct > 0 && <em>−{pct}%</em>}
            </div>
            <p className="shop-bty-price-sub">{[unitPriceText(unit, eur), tNL("Inclusief btw")].filter(Boolean).join(', ')}</p>
          </div>
          {facts.length > 0 && (
            <dl className="shop-bty-facts">
              {facts.map((x) => <div key={x.key}><dt>{x.label}</dt><dd>{x.filter ? <a href={`${root}${attrHref(x.key, x.value)}`} onClick={nav(go, attrHref(x.key, x.value))}>{attrValue(x.value)}</a> : attrValue(x.value)}</dd></div>)}
            </dl>
          )}
          {shades.length > 1 && <Shades shades={shades} dotOf={dotOf} />}
          {showSizes && (
            <div>
              <p className="shop-bty-pick-label">{tNL("Inhoud")}<SizeChart chart={extras?.size_chart} /></p>
              <div className="shop-bty-sizes" role="group" aria-label={tNL("Inhoud")}>
                {sizeList.map((v) => {
                  const orderable = v.in_stock || !!preorder;
                  return (
                    <button key={v.sku_ref} type="button" className="shop-bty-size" disabled={!orderable} aria-pressed={variant?.sku_ref === v.sku_ref}
                      title={!v.in_stock && preorder ? preorder.text : undefined} onClick={() => { setVariant(v); setErr(null); }}>
                      <span>{v.size || cap(v.color) || tNL("Standaard")}</span><span className="shop-sr-only">, </span><small>{eur(v.price)}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <PreorderNotice preorder={preorder} variant={variant} />
          <StoreAvailability api={api} refId={p.ref} variant={variant} />
          <Personalisation fields={extras?.personalisation} values={pers} onChange={setPers} missing={missing} />
          {props.typeBox || null}
          <ProductExtras api={api} refId={p.ref} variant={variant} product={p} go={go} onData={setIns} hideDelivery={!!estimate}
            icon={(name) => <ProIcon name={name} size={15} style={{ display: 'inline-block', verticalAlign: '-2px' }} />} />
          <div>
            <div className="shop-bty-add-row" ref={addRef}>
              <select aria-label={tNL("Aantal")} value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                {Array.from({ length: maxQty }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
              </select>
              <button type="button" className="shop-bty-add" onClick={add} disabled={soldOut} style={soldOut ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}>
                {soldOut ? tNL("Uitverkocht") : winkelWoord("In winkelwagen")}{!soldOut && price != null && <span className="shop-bty-add-price">{eur(Number(price) * qty)}</span>}
              </button>
              {wish && <button type="button" className="shop-bty-wish" aria-pressed={wish.refs.includes(p.ref)} aria-label={wish.refs.includes(p.ref) ? tNL("Op je verlanglijst") : tNL("Op verlanglijst")}
                onClick={() => wish.toggle(p.ref)}><ProIcon name="heart" /></button>}
            </div>
            {stockLow && <p className="shop-bty-small" style={{ margin: '10px 0 0' }}>{tNLt`Nog ${variant.stock} op voorraad`}</p>}
          </div>
          {(plus.express?.buy_now || compare) && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {plus.express?.buy_now && <BuyNowButton className="shop-bty-ghost" api={api} go={go} line={lineFor} validate={ready} onError={setErr} />}
              {compare && <button type="button" className="shop-bty-ghost" aria-pressed={compare.refs.includes(p.ref)} onClick={() => compare.toggle(p.ref)}>
                {compare.refs.includes(p.ref) ? tNL("Niet vergelijken") : tNL("Vergelijken")}</button>}
            </div>
          )}
          {(plus.express?.apple_pay || plus.express?.google_pay) && <div style={{ maxWidth: 420 }}><ExpressPayButtons api={api} go={go} plus={plus} token={token} root={root} express validate={ready}
            estimate={(price ?? 0) * qty} getCart={async () => { const c = await api('/cart', { method: 'POST', body: { lines: [lineFor()] } }); if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar.")); return c; }} /></div>}
          <Err text={err} />
          {msg && <div role="status" style={{ fontSize: 14 }}>{msg} <a href={`${root}/winkelwagen`} onClick={nav(go, '/winkelwagen')} className="shop-bty-link" style={{ fontWeight: 600 }}>{tNL("Naar winkelwagen")}</a></div>}
          {service.length > 0 && <ul className="shop-bty-service">{service.map((x) => <li key={x.icon}><ProIcon name={x.icon} size={16} />{x.text}</li>)}</ul>}
          <ProductQuestionLink api={api} go={go} refId={p.ref} />
          {p.merchant && !merchantHidden() && <div className="shop-bty-small">{tNL("Verkocht en verzonden door")} <b style={{ color: 'var(--shop-text)' }}>{p.merchant.name}</b>{wcfg?.reviews?.merchant_reviews !== false && <MerchantScore api={api} slug={p.merchant.slug} />}</div>}
          <ReportLink go={go} root={root} refId={p.ref} />
        </div>
      </div>
      <FitsRoutine p={p} need={attrGet(attrs, BTY_KEYS.need)} skin={attrGet(attrs, BTY_KEYS.skin)} go={go} />
      {(desc || use.length > 0 || inci.length > 0 || notes || rest.length > 0 || p.safety) && (
        <section className="shop-bty-about" aria-labelledby="shop-bty-about-h">
          <div>
            <h2 id="shop-bty-about-h">{tNL("Over dit product")}</h2>
            {desc && <p className="shop-bty-desc">{desc}</p>}
            <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 16 }} />
          </div>
          <div>
            {use.length > 0 && (
              <div className="shop-bty-block">
                <h3>{tNL("Zo gebruik je het")}</h3>
                <ol className="shop-bty-howto">{use.map((x, i) => <li key={`${i}-${x.slice(0, 12)}`}>{x}</li>)}</ol>
              </div>
            )}
            {notes && <div className="shop-bty-block"><h3>{tNL("Geurnoten")}</h3><p>{notes}</p></div>}
            {inci.length > 0 && (
              <details className="shop-bty-block shop-bty-incibox">
                <summary><h3>{tNL("Ingrediënten")}</h3><span className="shop-bty-small">{active ? tNLt`${inci.length} stoffen, draait om ${active.toLowerCase()}` : tNLt`${inci.length} stoffen`}</span></summary>
                <p className="shop-bty-small">{tNL("In de volgorde van de verpakking: van veel naar weinig. Tik op een stof voor uitleg.")}</p>
                <ul className="shop-bty-incilist">
                  {inci.map((x, i) => {
                    const info = inciInfo(x);
                    return (
                      <li key={`${i}-${x}`}>
                        {info ? (
                          <details>
                            <summary><span lang="en">{x}</span><span className="shop-sr-only">: </span><small>{info.kind}</small></summary>
                            <p>{info.text}</p>
                          </details>
                        ) : <div className="shop-bty-inci-plain"><span lang="en">{x}</span></div>}
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
            {rest.length > 0 && <div className="shop-bty-block"><h3>{tNL("Details")}</h3><dl>{rest.map(([k, v]) => <React.Fragment key={k}><dt>{attrLabel(k)}</dt><dd>{attrValue(v)}</dd></React.Fragment>)}</dl></div>}
            {p.safety && <div className="shop-bty-block"><ProductSafety safety={p.safety} /></div>}
          </div>
        </section>
      )}
      {barOn && !soldOut && (
        <div className="shop-bty-stickybuy">
          <div><span className="shop-bty-stickybuy-name">{p.title}{chosenSize ? `, ${chosenSize}` : ''}</span><b>{eur(Number(price) * qty)}</b></div>
          <button type="button" className="shop-bty-add" onClick={add}>{winkelWoord("In winkelwagen")}</button>
        </div>
      )}
      <div className="shop-bty-more">
        <section className="shop-bty-tests" aria-labelledby="bty-tests-h">
          <h2 id="bty-tests-h">{tNL("Klanttests")}</h2>
          <p className="shop-bty-small">{tNL("Ervaringen van klanten. Zet je huidtype in je review, dan zien anderen of het product bij hun huid past.")}</p>
          <Reviews api={api} refId={p.ref} token={token} cfg={wcfg} summary={props.ins?.review_summary || null} />
        </section>
        {wcfg?.ugc?.enabled && wcfg?.ugc?.product?.enabled !== false && <UgcGallery api={api} go={go} root={root} placement="product" refId={p.ref} />}
        {wcfg?.reviews?.questions !== false && <Questions api={api} refId={p.ref} />}
        <WidgetRows api={api} page="product" refId={p.ref} go={go} token={token} />
      </div>
    </>
  );
}
