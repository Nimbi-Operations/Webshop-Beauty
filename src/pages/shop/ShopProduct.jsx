// Deel van ShopPage.jsx (de winkel, /shop/:slug): de productpagina.
import { winkelWoord } from './front/shopTexts';
import React, { useContext, useEffect, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { WidgetRows, ProductExtras, Reviews, Questions, MerchantScore, widgetFor } from './ShopWidgets';
import { productPath } from './productPath';
import { merchantHidden } from './merchantVisibility';
import { ProductTypeBox, productTypeLine, productTypeMissing } from './checkout/ProductTypes'; // digitaal, afspraak, virtueel passen
import { BuyNowButton, ExpressPayButtons } from './checkout/ExpressButtons';
import { useProductExtras, ProductVideo, VideoThumb, videoMode, SizeChart, Personalisation, personalisationState, PreorderNotice, swatchColor } from './checkout/ProductPlus';
import { usePlusConfig, shopSlug } from './checkout/ui';
import { Err } from './formFields'; // naam en foutmelding bij het veld
import { track as trackShop } from './checkout/consent';
import { CmsBlocks, BrandTeaser } from './front/CmsViews';
import { StoreAvailability } from './omni/OmniStorefront'; // omnichannel
import { productThumb } from './front/themeKit';
import { ShopLook } from './front/proKit';
import { toonPrijs } from './front/geld';
import { colorwaysOf, initialColorway, variantsFor, imagesFor, switchColorway, shownVariant, firstVariant } from './front/colorways'; // kleurvarianten
import { ColorwayChoice } from './front/ColorwayChoice';
import { keuzeNaamVan, kiesMelding } from './front/keuze'; // naam van de keuze: maat, inhoud, opslag
import UgcGallery from './front/UgcGallery'; // klantfoto's en social (shoppable galerij)
import { ProProductView, shownAttributes, attrLabel, attrValue } from './front/ProProduct';
import { stijl } from './front/stijlen'; // stijlen per branche, los geladen
import { ProIcon } from './front/ProIcons';
import { ProductQuestionLink } from './service/ShopService';
import { FollowBrandButton } from './marketing/ShopMarketing'; // webshop-marketing
import { SizeAdviceNote } from './sizing/SizeAdvice'; // maatadvies en retourpreventie
import ProductSafety from './front/ProductSafety'; // productveiligheid (GPSR)
import { ReportLink } from './legal/LegalPages'; // herroepen, melden, sortering, toegankelijkheid
import { productAlt } from './legal/a11y';
import { BeautyProductView } from './shopStijldelen';
import { INK, SUB, LIJN, LINE, btn, ghost, input, label, eur, textOnly, SHOP_NAME, lastQuery, track, zetPaginatitel } from './shopBasis';
import { swatchOf } from './ShopCatalog';
import { kies, nieuw } from './front/vorm'; // vorige of nieuwe vorm van de winkel

// ── Product ──────────────────────────────────────────────────────────────────
/**
 * Oude productlink (bijv. één kleur die nu bij een model hoort, of een adres zonder of met een oude naam):
 * de API geeft het product onder zijn huidige ref en naam. Dan de adresbalk op /p/<naam>--<ref> zetten
 * zonder extra stap in de geschiedenis (terug blijft werken).
 */
export function keepRefInUrl(asked, actual, slug = '') {
  if (!actual) return;
  try {
    const path = window.location.pathname;
    if (!/\/p\/[^/]+\/?$/.test(path)) return;
    const next = path.replace(/\/p\/[^/]+(\/?)$/, `${productPath({ ref: actual, slug })}$1`);
    if (next === path) return;
    window.history.replaceState(window.history.state, '', `${next}${window.location.search}${window.location.hash}`);
  } catch { /* geen geschiedenis (test, oude browser): link werkt toch */ }
}

/**
 * Product dat te lang uitverkocht is (de API geeft 410 met redirect): naar zijn categorie (of de startpagina), zonder
 * de oude productlink in de geschiedenis (terug gaat dan niet steeds weer naar de doorverwijzing).
 */
export function leaveGoneProduct(root, to) {
  const target = `${root}${String(to || '/').startsWith('/') ? to : '/'}`;
  try {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  } catch { window.location.replace(target); }
}

export function Product({ api, refId, addToCart, go, token, wish, compare, wcfg, root = '' }) {
  const [p, setP] = useState(null);
  const [img, setImg] = useState(0);
  const [variant, setVariant] = useState(null);
  const [cw, setCw] = useState(null); // gekozen kleur (alleen bij een product met kleurvarianten)
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [ins, setIns] = useState(null);
  const extras = useProductExtras(api, refId);
  const plus = usePlusConfig(api, shopSlug()) || {};
  const [pers, setPers] = useState({}); const [missing, setMissing] = useState([]);
  const [pt, setPt] = useState({ kind: null, service: null }); // digitaal of afspraak (checkout/ProductTypes.jsx)
  const look = useContext(ShopLook);
  const [showVideo, setShowVideo] = useState(false); // video in de galerij, pas na een klik
  useEffect(() => { setShowVideo(false); }, [refId]);
  useEffect(() => { if (p?.title) zetPaginatitel(SHOP_NAME ? `${p.title} · ${SHOP_NAME}` : p.title); }, [p?.title]); // paginatitel (WCAG 2.4.2)
  useEffect(() => { setP(null); setVariant(null); setPers({}); setMissing([]); api(`/products/${encodeURIComponent(refId)}`).then((d) => { const cw0 = initialColorway(d); setP(d); setCw(cw0); setImg(0); keepRefInUrl(refId, d.ref, d.slug); track([{ type: 'view', ref: d.ref }]); trackShop('view_item', { items: [{ ref: d.ref, title: d.title, brand: d.brand, price: d.variants[0]?.price, quantity: 1 }] }); setVariant(firstVariant(d, cw0)); }).catch((e) => { if (e.code === 'gone' && e.redirect) leaveGoneProduct(root, e.redirect); else setErr(e.message); }); }, [api, refId, root]);
  if (err && !p) return <Err text={err} />;
  if (!p) return <div style={{ color: SUB, minHeight: '100vh' }}>{tNL("Laden…")}</div>;
  const preorder = extras?.preorder || null;
  // Kleurvarianten: kleurkeuze boven de maten; foto's, maten, prijs en voorraad volgen de gekozen kleur.
  const colorways = colorwaysOf(p);
  const sizeVariants = variantsFor(p, cw);
  const gallery = imagesFor(p, cw);
  const base = shownVariant(p, cw);
  const prijs = toonPrijs(sizeVariants, variant, variant || base); // nog niets gekozen: de laagste prijs met "vanaf"
  const pickColorway = (key) => { setCw(key); setImg(0); setVariant(switchColorway(p, key, variant, { preorder: !!preorder })); setErr(null); };
  const lineFor = () => { const props = personalisationState(extras?.personalisation, pers).properties; return { ref: p.ref, sku_ref: variant.sku_ref, quantity: qty, ...(props ? { properties: props } : {}), ...productTypeLine(pt) }; };
  const ready = () => {
    if (!variant) {
      const maten = sizeVariants.map((v) => v.size).filter(Boolean);
      setErr(kiesMelding((stijl(look.theme?.layout?.product_page)?.keuzeNaam || keuzeNaamVan)(maten) || tNL("Uitvoering")));
      return false;
    }
    const st = personalisationState(extras?.personalisation, pers);
    setMissing(st.missing);
    if (st.missing.length) { setErr(tNL("Vul de verplichte personalisatie in.")); return false; }
    const ptMissing = productTypeMissing(pt);
    if (ptMissing) { setErr(ptMissing); return false; }
    setErr(null); return true;
  };
  const add = async () => {
    if (!ready()) return;
    try { await addToCart(lineFor()); track([{ type: 'cart', ref: p.ref, query: lastQuery(), widget: widgetFor(p.ref) || undefined }]); trackShop('add_to_cart', { items: [{ ref: p.ref, title: p.title, brand: p.brand, price: variant.price, quantity: qty, variant: variant.size || undefined }] }); setMsg(tNL("In je winkelwagen gelegd.")); } catch (e) { setErr(e.message); }
  };
  const hasVideo = !!videoMode(extras?.video);
  // Stijl High-end: zelfde gegevens en functies, andere opmaak (front/ProProduct.jsx).
  if (look.theme?.layout?.product_page === 'pro') {
    return <ProProductView p={p} img={img} setImg={setImg} variant={variant} setVariant={setVariant} qty={qty} setQty={setQty} msg={msg} err={err} setErr={setErr}
      ins={ins} setIns={setIns} extras={extras} plus={plus} pers={pers} setPers={setPers} missing={missing} preorder={preorder} add={add} ready={ready} lineFor={lineFor}
      api={api} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} eur={eur} swatchOf={swatchOf} textOnly={textOnly} Err={Err}
      colorways={colorways} colorway={cw} pickColorway={pickColorway} images={gallery} sizeVariants={sizeVariants} baseVariant={base}
      typeBox={<ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />} />;
  }
  // Stijl Beauty en verzorging: zelfde gegevens en functies, andere opmaak (front/BeautyProduct.jsx).
  if (look.theme?.layout?.product_page === 'beauty') {
    return <BeautyProductView p={p} img={img} setImg={setImg} variant={variant} setVariant={setVariant} qty={qty} setQty={setQty} msg={msg} err={err} setErr={setErr}
      ins={ins} setIns={setIns} extras={extras} plus={plus} pers={pers} setPers={setPers} missing={missing} preorder={preorder} add={add} ready={ready} lineFor={lineFor}
      api={api} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} eur={eur} swatchOf={swatchOf} textOnly={textOnly} Err={Err}
      colorways={colorways} colorway={cw} pickColorway={pickColorway} images={gallery} sizeVariants={sizeVariants} baseVariant={base}
      typeBox={<ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />} />;
  }
  return (
    <>
    <div className={nieuw() ? "shop-pdp" : undefined} style={nieuw() ? undefined : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32 }}>
      <div className={nieuw() ? "shop-pdp-beeld" : undefined}>
        {showVideo && hasVideo ? <ProductVideo video={extras.video} start style={{ marginTop: 0 }} />
          : <div className={nieuw() ? "shop-pdp-foto" : undefined} style={nieuw() ? undefined : { aspectRatio: '3 / 4', background: '#fff' }}>{gallery[img] && <img src={gallery[img]} alt={p.image_alt?.[gallery[img]] || productAlt(p, colorways.find((c) => c.key === cw)?.label || null)} style={nieuw() ? undefined : { width: '100%', height: '100%', objectFit: 'contain' }} />}</div>}
        {(gallery.length > 1 || hasVideo) && <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>{gallery.slice(0, 8).map((u, i) => (
          <button key={u} type="button" onClick={() => { setShowVideo(false); setImg(i); }} aria-label={tNLt`Foto ${i + 1} van ${Math.min(gallery.length, 8)}`} aria-pressed={i === img && !showVideo} style={{ padding: 0, border: `2px solid ${i === img && !showVideo ? INK : 'transparent'}`, background: 'none', cursor: 'pointer' }}><img src={u} alt="" style={productThumb({ width: 56, height: 72 })} /></button>))}
          {hasVideo && <VideoThumb video={extras.video} active={showVideo} onClick={() => setShowVideo(true)} size={24} style={{ width: 60, height: 76, padding: 0, border: `2px solid ${showVideo ? INK : 'transparent'}` }} />}</div>}
      </div>
      <div>
        <div style={(nieuw() ? { fontSize: 15, color: SUB } : { fontSize: 13, color: SUB, textTransform: 'uppercase', letterSpacing: 0.4 })}>{p.brand}</div>
        <h1 className={nieuw() ? "shop-pdp-naam" : undefined} style={nieuw() ? undefined : { fontSize: 24, margin: '4px 0 10px' }}>{p.title}</h1>
        {p.brand && <BrandTeaser api={api} brand={p.brand} root={root} go={go} />}
        {p.brand && <FollowBrandButton api={api} slug={shopSlug()} brand={p.brand} token={token} />}
        {nieuw() ? <div className="shop-pdp-prijs">{prijs.from && <small className="shop-vanaf">{tNL("vanaf")} </small>}{eur(prijs.price)}{Number(prijs.list ?? 0) > Number(prijs.price ?? 0) && <s><span className="shop-sr-only">{tNL("Oude prijs")} </span>{eur(prijs.list)}</s>}</div> : <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>{eur(variant?.price ?? base?.price)}{(variant?.list_price ?? 0) > (variant?.price ?? 0) && <s style={{ color: SUB, fontWeight: 400, marginLeft: 8, fontSize: 16 }}>{eur(variant.list_price)}</s>}</div>}
        <ProductExtras api={api} refId={p.ref} variant={variant} product={p} go={go} onData={setIns} />
        <ColorwayChoice colorways={colorways} value={cw} onPick={pickColorway} dotOf={(c) => swatchColor(c, plus.swatches, swatchOf)} labelStyle={label} />
        <div style={label}>{tNL("Maat")}<SizeChart chart={extras?.size_chart} /></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {sizeVariants.map((v) => { const orderable = v.in_stock || !!preorder; const dot = v.color && !colorways.length ? swatchColor(v.color, plus.swatches, swatchOf) : null; return (
            <button key={v.sku_ref} type="button" disabled={!orderable} onClick={() => setVariant(v)} title={!v.in_stock && preorder ? preorder.text : undefined}
              style={(nieuw() ? { ...ghost, minWidth: 48, display: 'inline-flex', gap: 6, alignItems: 'center', borderColor: variant?.sku_ref === v.sku_ref ? INK : LINE, boxShadow: variant?.sku_ref === v.sku_ref ? `inset 0 0 0 1px ${INK}` : 'none', fontWeight: variant?.sku_ref === v.sku_ref ? 700 : 500, opacity: v.in_stock ? 1 : orderable ? 0.75 : 0.4, textDecoration: orderable ? 'none' : 'line-through' } : { ...ghost, minWidth: 48, display: 'inline-flex', gap: 6, alignItems: 'center', borderColor: variant?.sku_ref === v.sku_ref ? INK : LINE, fontWeight: variant?.sku_ref === v.sku_ref ? 700 : 400, opacity: v.in_stock ? 1 : orderable ? 0.75 : 0.4, textDecoration: orderable ? 'none' : 'line-through' })}>
              {dot && <span aria-hidden="true" data-kleur="" style={{ width: 14, height: 14, borderRadius: 999, background: dot, border: '1px solid #d1d5db' }} />}
              {[v.size, colorways.length ? null : v.color].filter(Boolean).join(kies(' · ', ', ')) || tNL("Standaard")}</button>
          ); })}
        </div>
        <SizeAdviceNote api={api} product={p} sizes={sizeVariants.map((v) => v.size).filter(Boolean)} token={token} selected={variant?.size || null} hideGuest={!!ins?.fit} go={go}
          onPick={(size) => { const v = sizeVariants.find((x) => x.size === size && (x.in_stock || !!preorder)); if (v) { setVariant(v); setErr(null); } }} />
        <PreorderNotice preorder={preorder} variant={variant} />
        <StoreAvailability api={api} refId={p.ref} variant={variant} />
        <Personalisation fields={extras?.personalisation} values={pers} onChange={setPers} missing={missing} />
        <ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />
        <div className={nieuw() ? "shop-pdp-koop" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
          <select style={{ ...input, width: kies(80, 84) }} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label={tNL("Aantal")}>{Array.from({ length: Math.max(1, Math.min(10, variant && !variant.in_stock && preorder ? 10 : variant?.stock ?? 10)) }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
          <button type="button" style={kies(btn, { ...btn, flex: '1 1 200px' })} onClick={add}>{winkelWoord("In winkelwagen")}</button>
          {plus.express?.buy_now && <BuyNowButton api={api} go={go} line={lineFor} validate={ready} onError={setErr} />}
          {wish && <button type="button" aria-pressed={wish.refs.includes(p.ref)} aria-label={tNL("Op verlanglijst")} style={{ ...ghost, fontSize: 18, padding: '7px 12px' }} onClick={() => wish.toggle(p.ref)}><ProIcon name="heart" size={18} style={wish.refs.includes(p.ref) ? { fill: 'currentColor' } : undefined} /></button>}
          {compare && <button type="button" aria-pressed={compare.refs.includes(p.ref)} style={ghost} onClick={() => compare.toggle(p.ref)}>{compare.refs.includes(p.ref) ? tNL("Niet vergelijken") : tNL("Vergelijken")}</button>}
        </div>
        {(plus.express?.apple_pay || plus.express?.google_pay) && <div style={{ maxWidth: 360, marginBottom: 12 }}><ExpressPayButtons api={api} go={go} plus={plus} token={token} root={root} express validate={ready}
          estimate={(variant?.price ?? base?.price ?? 0) * qty} getCart={async () => { const c = await api('/cart', { method: 'POST', body: { lines: [lineFor()] } }); if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar.")); return c; }} /></div>}
        <Err text={err} />
        <ProductQuestionLink api={api} go={go} refId={p.ref} />
        {msg && <div role="status" style={{ fontSize: 14, color: '#166534', marginBottom: 12 }}>{msg} <a href="../winkelwagen" onClick={(e) => { e.preventDefault(); go('/winkelwagen'); }} style={{ color: INK }}>{tNL("Naar winkelwagen")}</a></div>}
        {p.merchant && !merchantHidden() && <div style={{ fontSize: 14, color: SUB, marginBottom: 12 }}>{tNL("Verkocht en verzonden door")} <b style={{ color: INK }}>{p.merchant.name}</b>{wcfg?.reviews?.merchant_reviews !== false && <MerchantScore api={api} slug={p.merchant.slug} />}{p.merchant.shipping_days ? kies(` · ${p.merchant.shipping_days}`, `, ${p.merchant.shipping_days}`) : ''}</div>}
        {p.description && <div style={(nieuw() ? { fontSize: 16, lineHeight: 1.65, whiteSpace: 'pre-line', borderTop: LIJN, marginTop: 24, paddingTop: 20 } : { fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-line', borderTop: `1px solid ${LINE}`, paddingTop: 16 })}>{textOnly(p.description)}</div>}
        <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 16 }} />
        {shownAttributes(p.attributes).length > 0 && <dl style={{ fontSize: 14, marginTop: 16, display: 'grid', gridTemplateColumns: kies('max-content 1fr', 'minmax(120px, max-content) 1fr'), gap: kies('4px 16px', '10px 20px') }}>{shownAttributes(p.attributes).slice(0, 20).map(([k, v]) => <React.Fragment key={k}><dt style={{ color: SUB }}>{attrLabel(k)}</dt><dd style={{ margin: 0 }}>{attrValue(v)}</dd></React.Fragment>)}</dl>}
        <ProductSafety safety={p.safety} />
        <ReportLink go={go} root={root} refId={p.ref} style={{ marginTop: 16 }} />
      </div>
    </div>
    <Reviews api={api} refId={p.ref} token={token} cfg={wcfg} summary={ins?.review_summary || null} />
    {wcfg?.ugc?.enabled && wcfg?.ugc?.product?.enabled !== false && <UgcGallery api={api} go={go} root={root} placement="product" refId={p.ref} />}
    {wcfg?.reviews?.questions !== false && <Questions api={api} refId={p.ref} />}
    <WidgetRows api={api} page="product" refId={p.ref} go={go} token={token} />
    </>
  );
}
