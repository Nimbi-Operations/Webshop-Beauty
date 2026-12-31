// Storefront: de winkel op BASE_PATH (src/config.js). Alles via de publieke Storefront-API
// (/api/store/:slug): catalogus, product, winkelwagen, afrekenen (Mollie of testbetaling),
// bedankpagina, bestelling volgen (met factuur), klantaccount en wachtwoord herstellen.
// Paden (onder de root): /, /p/:ref, /winkelwagen, /afrekenen, /bedankt, /bestelling, /account, /wachtwoord,
// /abonnementen (kiezen en starten), /abonnement?token= (beheren via de link uit de mail),
// /verlanglijst/:token (gedeelde verlanglijst), /beoordelen (winkelier beoordelen), /retourneren (retourportaal,
// returns/ReturnPortal.jsx). Slimme widgets: ShopWidgets.jsx.
// Winkelinrichting (front/): huisstijl, aankondiging, kop met menu, footer, homepage-secties, /producten,
// /categorie/<pad>, wachtwoordpagina en voorbeeld.
// Webshop > CMS (front/CmsViews.jsx): /pagina/<slug> (ook landingspagina's), /merk/<slug>, /deal/<slug>, /deals en
// statische blokken per plek (aankondiging, onder het menu, homepage, boven overzichten, product, winkelwagen,
// afrekenen, boven de footer).

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { API_BASE_URL, SHOP_SLUG, BASE_PATH } from '../../config.js';
import { tNL } from '../../i18n/tNL';
import { laadFoutmeldingen } from '../../i18n/translateError';
import useGrowthTracking from './growth/useGrowthTracking';
import { laadVerzendstand, WidgetRows, ShopRating, RecentPurchases, NewsletterPopup, Assistant, SharedWishlist, MerchantReviewForm, useWidgetConfig, setEventsUrl } from './ShopWidgets';
import { refFromPath } from './productPath';
import { setMerchantHidden, withMerchantPrivacy } from './merchantVisibility';
import ConsentBanner from './checkout/ConsentBanner';
import { AppointmentPage } from './checkout/ProductTypes'; // digitaal, afspraak, virtueel passen
import useWebMcp from './agents/webmcp'; // WebMCP-tools voor AI-browsers (per winkel aan/uit)
import { setShopSlug } from './checkout/ui';
import { btn, kies, nieuw, zetVorm } from './front/vorm';
import ApplySelect from './ApplySelect'; // taal en valuta: pas wisselen na Toepassen
import { useShopTheme, ThemeStyle, AnnouncementBar, ShopHeader, ShopFooter, PasswordPage, PreviewBanner, useShopHead, useMenuItems, categoryFromSlug } from './front/ShopChrome';
import HomeSections from './front/HomeSections';
import EditorBrug, { EditDeel } from './front/EditorBrug'; // visuele editor (Nimbi CMS > Webshop)
import { CmsPageView, DealsOverview, CmsBlocks, CmsAnnouncement } from './front/CmsViews';
import { BlogIndex, BlogArticle } from './front/BlogViews'; // blog: kaarten op /blog, artikelpagina
import { StoreIcons } from './front/StoreChrome'; // kop in warenhuisstijl (layout.header = store)
import { InviteBanner } from './omni/OmniStorefront'; // omnichannel
import { winkelStart } from './front/themeKit';
import { SHOP_LANGUAGES, shopDict, translateTheme, translateTree, setShopTexts } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { ShopLook, zetFotoBasis } from './front/proKit';
import UgcGallery from './front/UgcGallery'; // klantfoto's en social (shoppable galerij)
import { ProHeaderIcons } from './front/ProChrome';
import { stijlenVan, useStijlen } from './front/stijlen'; // stijlen per branche, los geladen
import { seasonAnnouncement } from './levering';
import { useShopService, applyAb, ContactPage, MessagesPage, SERVICE_PATHS } from './service/ShopService';
import { marketRoot } from './service/marketState';
import { useShopMarketing, MailPreferences } from './marketing/ShopMarketing'; // webshop-marketing
import { initPromoTracking } from './growth/promoTracking'; // banner-meting
import { useShopDonkerActief, zetShopDonker, shopDonkerCss } from './front/shopDonker'; // donkere modus (knop in de footer)
import { LEGAL_PATHS, MAIN_ID, LegalRoutes, legalFooterLinks, SkipLink, ReportLink } from './legal/LegalPages'; // herroepen, melden, sortering, toegankelijkheid
import { A11Y_CSS } from './legal/a11y';
import { useCatalogus, BrandIndex, BrandSalePage, SellPage, KeuzehulpResultBar } from './front/CatalogusViews'; // merken A-Z, sale per merk, verkopen, keuzehulp
import { keuzehulpOrder } from './front/catalogusKit';
import { ReturnPortal, BeautyHeader } from './shopStijldelen';
import { INK, LIJN, CUR, eur, EU, store, shopLang, useApi, useRoute, safeDecode, screenTitle, useRouteMessage, zetValuta, zetWinkelnaam, zetMeetadres } from './shopBasis';
import { ProductGrid, findCategory, categoryTitle, CategoryCatalog, Catalog } from './ShopCatalog';
import { PhotoResults, SearchBox } from './ShopSearch';
import { Product } from './ShopProduct';
import { Cart, Checkout, ThankYou } from './ShopCart';
import { Lookup } from './ShopOrders';
import { Account, NewPassword, Redirecting, useWishlist, Wishlist, QuickOrder } from './ShopAccount';
import { SubscriptionPlans, ManageSubscription } from './ShopBusiness';
import { useCompare, CompareBar, Compare } from './ShopCompare';
import { KassaKop, KassaVoet } from './front/Kassa'; // rustige kop en voet bij het afrekenen
import { DienstBlad } from './front/Blad'; // servicemenu naast account, bestelling, retour en contact

// Voor tests en andere onderdelen blijven deze namen via dit bestand te vinden.
export { screenTitle } from './shopBasis';
export { CardColors } from './ShopCatalog';
export { keepRefInUrl, leaveGoneProduct, Product } from './ShopProduct';
export { CartNotices } from './ShopCart';
export { sortSizes, sizeStock, Compare } from './ShopCompare';

// Foto die niet laadt: geen kapot plaatje, maar het rustige vlak dat eronder ligt (zie .shop-foto-stuk in front/vormCss.js).
const fotoStuk = (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('shop-foto-stuk'); };
const fotoGoed = (e) => { if (e.target.tagName === 'IMG') e.target.classList.remove('shop-foto-stuk'); };

// Testwinkel: een regel onder de footer, gewoon in de pagina. Vast in beeld lag hij op een telefoon over de koopknop.
// checkout-info komt vaak na de eerste weergave binnen; omdat er niets meer onder staat, verschuift er dan niets.
// Bij het afrekenen staat de melding ook bij de betaalknop (checkout/CheckoutPlus.jsx).
const TEST_STRIP = { background: '#fffbeb', color: '#92400e', fontSize: 13, lineHeight: 1.4, textAlign: 'center', padding: '10px 16px' };
function TestShopStrip() {
  const text = tNL("Testwinkel: bestellingen worden niet echt betaald of verzonden.");
  return <div role="region" aria-label={tNL("Testmodus")} className="shop-test-notice" style={TEST_STRIP}>{text}</div>;
}

/** Geen winkel op dit adres, of hij is even niet bereikbaar. Er is dan geen thema: een rustige pagina in de letter van het apparaat. */
function GeenWinkel({ tekst }) {
  return (
    <main className="nimbi-shop" style={{ minHeight: '100vh', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28, padding: 'clamp(24px, 8vw, 120px)', fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', color: '#16181d', background: '#fff' }}>
      <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 18 10 7h28l4 11M6 18h36M6 18a6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0M9 24v17h30V24M19 41V31h10v10" /></svg>
      <h1 role="alert" style={{ margin: 0, maxWidth: '18ch', fontSize: 'clamp(32px, 5.4vw, 68px)', fontWeight: 700, lineHeight: 1.04, letterSpacing: '-.035em', textWrap: 'balance' }}>{String(tekst).replace(/\.$/, '')}</h1>
      <button type="button" style={{ ...btn, minHeight: 48, alignSelf: 'flex-start' }} onClick={() => window.location.reload()}>{tNL("Opnieuw proberen")}</button>
    </main>
  );
}

// Which shop: the slug and base path come from the configuration (src/config.js, VITE_SHOP_SLUG / VITE_BASE_PATH).
export default function ShopPage() {
  if (!/^[a-z0-9][a-z0-9-]{0,48}[a-z0-9]$/.test(SHOP_SLUG)) return <div style={{ fontFamily: 'system-ui, sans-serif', padding: 40 }}><p role="alert">VITE_SHOP_SLUG is not set to a valid shop slug.</p></div>;
  return <ShopApp slug={SHOP_SLUG} root={marketRoot(BASE_PATH)} />;
}

function ShopApp({ slug, root }) {
  setShopSlug(slug);
  const api = useApi(slug);
  zetMeetadres(`${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/events`);
  setEventsUrl(slug);
  const wcfg = withMerchantPrivacy(applyAb('widgets', useWidgetConfig(api))); // A/B-test op widgets; winkelier verbergen
  setMerchantHidden(wcfg?.show_merchant?.enabled === false);
  initPromoTracking(slug, useShopMarketing(api, slug)?.promotions); // banner-meting (growth/promoTracking.js)
  const { path, query, go } = useRoute(root);
  const th0 = useShopTheme(api, slug);
  const open = th0.ready && !th0.locked;
  const [rawTree, setTree] = useState(null);
  const [shop, setShop] = useState(() => { const s = winkelStart(slug)?.shop || null; if (s) zetWinkelnaam(s.name || ''); return s; }); const [info, setInfo] = useState(null); const [err, setErr] = useState(null);
  const [cart, setCart] = useState(null);
  const [cartLaadt, setCartLaadt] = useState(true); // tot bekend is of er een winkelwagen is: niet "leeg" tonen
  const [token, setTokenState] = useState(() => store.get(`nimbi-shop-token:${slug}`));
  const [account, setAccount] = useState(null);
  const [pages, setPages] = useState(null);
  const [hasPlans, setHasPlans] = useState(false);
  const [, rerender] = useState(0);
  const setCurrency = (code) => { const c = (info?.currencies || []).find((x) => x.code === code); zetValuta(c ? { code: c.code, rate: Number(c.rate) } : { code: 'EUR', rate: 1 }); store.set(`nimbi-shop-cur:${slug}`, CUR.code); rerender((n) => n + 1); };
  const setLanguage = (code) => { try { window.localStorage.setItem('nimbi_language', code); } catch { /* geen opslag */ } window.dispatchEvent(new Event('nimbi:language-changed')); rerender((n) => n + 1); };
  const wish = useWishlist(api, token, slug);
  const compare = useCompare(slug);
  const cartKey = `nimbi-shop-cart:${slug}`;
  const setToken = useCallback((t) => { store.set(`nimbi-shop-token:${slug}`, t); setTokenState(t); }, [slug]);
  const svc = useShopService({ api, slug, root, theme: th0, info, cart, update: cart ? (patch) => api(`/cart/${cart.id}`, { method: 'PUT', body: patch, token }).then(setCart) : null, path, query,
    setCur: (c) => { zetValuta(c); rerender((n) => n + 1); } }); // markt + A/B-thema
  // Winkelteksten (thema en categorienamen) in de taal van de bezoeker; de woordenlijst staat in het thema.
  const visitorLang = shopLang();
  zetVorm(svc.th.theme?.layout); // nieuwe of vorige vorm: vóór alles wat hieronder getekend wordt
  const textDict = useMemo(() => shopDict(svc.th.theme, visitorLang), [svc.th.theme, visitorLang]);
  setShopTexts(textDict, visitorLang);
  useEffect(() => { laadFoutmeldingen(visitorLang); }, [visitorLang]); // meldingen van de server in de taal van de bezoeker
  const shownTheme = useMemo(() => translateTheme(svc.th.theme, textDict, visitorLang), [svc.th.theme, textDict, visitorLang]);
  const th = useMemo(() => (shownTheme === svc.th.theme ? svc.th : { ...svc.th, theme: shownTheme }), [svc.th, shownTheme]);
  const stijlKlaar = useStijlen(th0.ready ? stijlenVan(th.theme) : []); // eigen bestand per branche
  const tree = useMemo(() => translateTree(rawTree, textDict, visitorLang), [rawTree, textDict, visitorLang]);

  zetFotoBasis(shop?.photo_base); // eigen productfoto's in de maat van het scherm (front/proKit.js)
  useEffect(() => {
    api('').then((s) => { setShop(s); zetWinkelnaam(s.name || ''); }).catch((e) => setErr(e.message));
  }, [api]);
  useEffect(() => {
    if (!open) return;
    api('/checkout-info').then((d) => { setInfo(d); const want = store.get(`nimbi-shop-cur:${slug}`); const c = (d.currencies || []).find((x) => x.code === want); if (c) zetValuta({ code: c.code, rate: Number(c.rate) }); }).catch(() => {});
    api('/pages').then(setPages).catch(() => {});
    api('/subscriptions').then((ps) => setHasPlans(ps.length > 0)).catch(() => {});
    const fromMail = new URLSearchParams(window.location.search).get('cart');
    if (fromMail && /^[0-9a-f-]{36}$/i.test(fromMail)) store.set(cartKey, fromMail);
    const id = store.get(cartKey);
    // Alleen een winkelwagen die er niet meer is weggooien; bij een storing (429, 5xx, geen netwerk) blijft hij bewaard.
    if (!id) { setCartLaadt(false); return; }
    // Op de winkelwagen zelf de stand voor gratis verzending meteen meevragen: die staat boven de regels, en Cart wacht er kort op.
    if (window.location.pathname.endsWith('/winkelwagen')) laadVerzendstand(api, id);
    api(`/cart/${id}`).then((c) => (c.checked_out ? store.set(cartKey, null) : setCart(c))).catch((x) => { if (x.status === 404 || x.status === 410) store.set(cartKey, null); }).finally(() => setCartLaadt(false));
  }, [api, cartKey, slug, open]);
  // Categorieboom: voor het grote categoriemenu en nette categorie-adressen (/categorie/dames/jassen).
  const needTree = open;
  useEffect(() => { if (needTree && !rawTree) api('/categories').then(setTree).catch(() => setTree([])); }, [api, needTree, rawTree]);
  const menu = useMenuItems(th.theme, { pages, categories: tree });
  useShopHead(path, { noindex: th.preview });
  useEffect(() => { if (token) api('/account', { token }).then(setAccount).catch(() => { setAccount(null); }); else setAccount(null); }, [api, token]);

  const countries = useMemo(() => {
    const list = new Set(info?.shipping?.countries || ['NL']);
    if (info?.shipping?.eu) EU.forEach((c) => list.add(c));
    return [...list].filter((c) => c.length === 2).sort((a, b) => (a === 'NL' ? -1 : b === 'NL' ? 1 : a.localeCompare(b)));
  }, [info]);
  const update = useCallback(async (patch) => { const c = await api(`/cart/${cart.id}`, { method: 'PUT', body: patch, token }); setCart(c); return c; }, [api, cart, token]);
  const addToCart = useCallback(async (line) => {
    if (!cart) { const c = await api('/cart', { method: 'POST', body: { lines: [line] } }); store.set(cartKey, c.id); setCart(c); return; }
    const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) })));
    const same = !line.service && lines.find((l) => !l.service && l.sku_ref === line.sku_ref && l.ref === line.ref && JSON.stringify(l.properties || null) === JSON.stringify(line.properties || null));
    if (same) same.quantity = Math.min(20, same.quantity + line.quantity); else lines.push(line);
    await update({ lines });
  }, [api, cart, cartKey, update]);
  const onPaid = useCallback(() => { store.set(cartKey, null); setCart(null); keuzehulpOrder(api, new URLSearchParams(window.location.search).get('checkout')); }, [cartKey, api]);
  const addLines = useCallback(async (more) => {
    if (!cart) { const c = await api('/cart', { method: 'POST', body: { lines: more } }); store.set(cartKey, c.id); setCart(c); return; }
    const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) })));
    await update({ lines: [...lines, ...more.map(({ ref, sku_ref, quantity }) => ({ ref, sku_ref, quantity }))] });
  }, [api, cart, cartKey, update]);

  useGrowthTracking({ slug, path, query, cartCount: cart?.item_count || 0, token }); // Groei: bezoek en funnel zonder cookies
  const catalogus = useCatalogus(api); // merken A-Z, sale per merk, aanmeldpagina winkeliers
  useWebMcp({ api, slug, root, go, addToCart }); // WebMCP-tools als de winkel het aan heeft en de browser het kent
  const donker = useShopDonkerActief();
  // Paginatitel per scherm (WCAG 2.4.2). useLayoutEffect loopt vóór de useEffect van product-, blog- en CMS-schermen,
  // die daarna hun eigen titel zetten. Na een klik naar een ander scherm leest een schermlezer de nieuwe titel voor.
  const catTrail = useMemo(() => {
    const m = path.match(/^\/categorie\/([a-z0-9/-]+)$/);
    const node = m && tree ? categoryFromSlug(tree, m[1]) : null;
    return node ? findCategory(tree, node.path) : null;
  }, [path, tree]);
  const routeTitle = shop?.name ? screenTitle(path, shop.name, { account, sale: query.get('sale') === '1', search: query.get('q') || '', heading: catTrail ? categoryTitle(catTrail) : null }) : null;
  useLayoutEffect(() => { if (routeTitle) document.title = routeTitle; }, [routeTitle, path]);
  const routeMsg = useRouteMessage(`${path}?${query.get('q') || ''}`); // ook een nieuwe zoekopdracht op hetzelfde scherm
  if (err) return <GeenWinkel tekst={err} />;
  if (!shop || !th.ready || !stijlKlaar) return <div style={{ fontFamily: 'system-ui, sans-serif', padding: 40, color: '#6b7280' }}>{tNL("Laden…")}</div>;
  // api, addToCart, addLines en cartCount: voor stijlen met eigen onderdelen die zelf iets ophalen of in de winkelwagen leggen
  const look = { theme: th.theme, info, money: eur, root, api, addToCart, addLines, cartCount: cart?.item_count || 0, tree };
  const frame = (children) => (
    <ShopLook.Provider value={look}>
      <div className="nimbi-shop" onErrorCapture={fotoStuk} onLoadCapture={fotoGoed} style={{ fontFamily: 'var(--shop-font-body, system-ui, sans-serif)', color: INK, background: 'var(--shop-bg, #fff)', minHeight: '100vh' }}>
        <ThemeStyle theme={th.theme} />
        <style>{shopDonkerCss()}</style>
        <style>{A11Y_CSS}</style>
        {th.preview && <PreviewBanner draft={th.draft} live={th.live} slug={slug} changes={th.changes} />}
        {children}
      </div>
    </ShopLook.Provider>
  );
  if (th.locked) return frame(<PasswordPage api={api} theme={th.theme} shop={shop} page={th.passwordPage} newsletter={wcfg?.newsletter} onUnlocked={th.unlocked} />);
  const product = path.match(/^\/p\/(.+)$/);
  const known = path === '/' || !!product || path.startsWith('/c/') || ['/winkelwagen', '/afrekenen', '/bedankt', '/bestelling', '/account', '/wachtwoord', '/voorkeuren'].includes(path) || path.startsWith('/pagina/') || path === '/blog' || path === '/verlanglijst' || path === '/snel-bestellen' || path === '/abonnementen' || path === '/abonnement' || path === '/vergelijken' || path === '/beoordelen' || path === '/retourneren' || /^\/verlanglijst\/[A-Za-z0-9_-]{20,64}$/.test(path)
    || path === '/producten' || /^\/categorie\/[a-z0-9/-]+$/.test(path) || SERVICE_PATHS.includes(path)
    || path === '/deals' || /^\/(merk|deal)\/[^/]+$/.test(path) || path === '/foto' || LEGAL_PATHS.includes(path) || /^\/afspraak\/\d{1,15}\.[A-Za-z0-9_-]{32}$/.test(path)
    || path === '/merken' || /^\/merk\/[^/]+\/sale(\/[a-z0-9/-]+)?$/.test(path) || catalogus === undefined || path === catalogus?.sellPath;
  const dienst = LEGAL_PATHS.includes(path) || ['/bestelling', '/retourneren', '/account', '/wachtwoord', '/voorkeuren', '/contact', '/berichten'].includes(path);
  const saleMatch = path.match(/^\/merk\/([^/]+)\/sale(?:\/([a-z0-9/-]+))?$/);
  const cmsMatch = path.match(/^\/(pagina|merk|deal)\/([^/]+)$/);
  const cmsKind = cmsMatch ? { pagina: 'page', merk: 'brand', deal: 'deal' }[cmsMatch[1]] : null;
  const cmsSlug = cmsMatch ? safeDecode(cmsMatch[2]) : null;
  const sharedWish = path.match(/^\/verlanglijst\/([A-Za-z0-9_-]{20,64})$/);
  // Homepage uit secties (Winkelinrichting); alleen de catalogus = de winkel zoals hij altijd was.
  const homeRoute = path === '/' && !query.get('q') && !query.get('merk') && !query.get('categorie');
  const customHome = homeRoute && th.theme.home.sections.some((x) => x.enabled !== false && x.type !== 'catalog');
  const catMatch = path.match(/^\/categorie\/([a-z0-9/-]+)$/);
  const catNode = catMatch && tree ? categoryFromSlug(tree, catMatch[1]) : null;
  // Kop in warenhuisstijl (layout.header 'store'): pictogrammen met naam (StoreIcons) in plaats van de pictogrammen hieronder.
  const storeHeader = th.theme.layout.header === 'store';
  // Kop in de stijl High-end (layout.header 'pro'): breed zoekveld met knop, ronde knoppen en winkelwagen als pil.
  const proHeader = th.theme.layout.header === 'pro';
  const accountLabel = account ? (account.first_name || tNL("Mijn account")) : null;
  look.winkel = { compare, wishCount: wish.refs.length, cartCount: cart?.item_count || 0, accountLabel, api, filters: null };
  // Kop: alleen favorieten, inloggen en winkelwagen als pictogram. Bestelling volgen, retourneren,
  // vergelijken, land, taal en valuta staan in de footer.
  const iconLink = (to, label, icon, count) => (
    <a href={`${root}${to}`} onClick={(e) => { e.preventDefault(); go(to); }} aria-label={count ? `${label} (${count})` : label} title={label}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: kies(40, 44), height: kies(40, 44), color: INK, textDecoration: 'none' }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icon}</svg>
      {count > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: 'var(--shop-accent, #111)', color: 'var(--shop-on-accent, #fff)', fontSize: 11, fontWeight: 700, lineHeight: '18px', textAlign: 'center' }}>{count > 99 ? '99+' : count}</span>}
    </a>
  );
  const tools = (
    <nav aria-label={tNL("Winkel")} style={{ display: 'flex', gap: 4, alignItems: 'center', minWidth: 0 }}>
      {iconLink('/verlanglijst', tNL("Favorieten"), <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />, wish.refs.length)}
      {iconLink('/account', account ? (account.first_name || tNL("Mijn account")) : tNL("Inloggen"), <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>, 0)}
      {iconLink('/winkelwagen', tNL("Winkelwagen"), <><path d="M6 7h15l-1.5 9h-12z" /><path d="M6 7 5 3H2" /><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /></>, cart?.item_count || 0)}
    </nav>
  );
  const selectStyle = { border: LIJN, ...kies({ padding: '4px 6px', fontSize: 13 }, { borderRadius: 'min(var(--v-veld-hoek, 0px), 10px)', minHeight: 40, padding: '0 8px', fontSize: 14 }), background: 'var(--shop-bg, #fff)', color: INK };
  const footerSettings = (
    <>
      {svc.selector}
      <ApplySelect label={tNL("Taal")} style={selectStyle} value={shopLang()} onApply={setLanguage}>
        {SHOP_LANGUAGES.map((l) => <option key={l.code} value={l.code} title={l.name} lang={l.code}>{l.short}</option>)}</ApplySelect>
      {info?.currencies?.length > 0 && !svc.market && <ApplySelect label={tNL("Valuta")} style={selectStyle} value={CUR.code} onApply={setCurrency}>
        <option value="EUR">EUR</option>{info.currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</ApplySelect>}
      <button type="button" className="shop-donker-knop" aria-pressed={donker} aria-label={tNL("Donkere modus")} title={donker ? tNL("Lichte modus") : tNL("Donkere modus")} onClick={() => zetShopDonker(!donker)}
        style={{ ...selectStyle, alignSelf: 'stretch', ...kies({ minHeight: 28, width: 32 }, { width: 40 }), padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {donker ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
            : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
        </svg>
      </button>
    </>
  );
  const kassa = nieuw() && path === '/afrekenen'; // alleen logo, terug en contact: geen menu, zoekveld of aanbiedingen
  const contact = { formulier: svc.footerLinks.length > 0, mail: th.theme.footer?.contact?.email || shop.support_email || null };
  return frame(
    <>
      <SkipLink />
      <ConsentBanner api={api} slug={slug} path={path} />{/* vooraan: met Tab meteen te bereiken, staat vast onderaan in beeld */}
      <div role="status" className="shop-sr-only">{routeMsg}</div>
      <EditorBrug actief={!!th.live} path={path} go={go} />
      {kassa ? <KassaKop theme={th.theme} shop={shop} root={root} go={go} contact={contact} /> : <>
      <EditDeel id="@aankondiging" leeg={tNL("Geen aankondiging. Klik om er een te maken.")}><AnnouncementBar theme={th.theme} root={root} go={go} slug={slug} /></EditDeel>
      <CmsAnnouncement api={api} theme={th.theme} root={root} go={go} slug={slug} />
      {seasonAnnouncement(info) && <div role="region" aria-label={`${tNL("Aankondiging")}: ${seasonAnnouncement(info)}`} className="shop-season-announcement" style={{ background: th.theme.announcement?.background || '#111', color: th.theme.announcement?.color || '#fff', fontSize: 14, textAlign: 'center', padding: '8px 16px' }}>{seasonAnnouncement(info)}</div>}
      <InviteBanner api={api} />
      <EditDeel id="@kop">
      {th.theme.layout.header === 'beauty' ? <BeautyHeader theme={th.theme} shop={shop} root={root} go={go} menu={menu} search={<SearchBox api={api} go={go} />}
        wishCount={wish.refs.length} cartCount={cart?.item_count || 0} accountLabel={accountLabel} /> : (
      <ShopHeader theme={th.theme} shop={shop} root={root} go={go} menu={menu} search={<SearchBox api={api} go={go} pro={proHeader} />} tools={storeHeader || proHeader ? null : tools} accountLabel={accountLabel}
        icons={storeHeader ? <StoreIcons root={root} go={go} wishCount={wish.refs.length} cartCount={cart?.item_count || 0} accountLabel={accountLabel} />
          : proHeader ? <ProHeaderIcons root={root} go={go} wishCount={wish.refs.length} cartCount={cart?.item_count || 0} accountLabel={accountLabel} />
          : null} />
      )}
      </EditDeel>
      {false}
      <CmsBlocks api={api} placement="header" root={root} go={go} frame />
      </>}
      {customHome && (
        <main id={MAIN_ID} tabIndex={-1} style={{ padding: '0 0 32px' }}>
          <CmsBlocks api={api} placement="home_top" root={root} go={go} frame />
          <HomeSections sections={th.theme.home.sections} api={api} go={go} root={root} wcfg={wcfg} ProductGrid={ProductGrid} title={shop.name}
            renderCatalog={({ embedded }) => <Catalog api={api} go={go} query={query} addLines={addLines} embedded={embedded} tree={tree} root={root} />} />
          {/* Klantfoto's op home: aan in de instellingen en niet al als sectie in het thema geplaatst. */}
          {wcfg?.ugc?.enabled && wcfg?.ugc?.home?.enabled && !(th.theme.home.sections || []).some((x) => x?.type === 'ugc_gallery' && x.enabled !== false)
            && <UgcGallery api={api} go={go} root={root} placement="gallery" />}
          <CmsBlocks api={api} placement="home_bottom" root={root} go={go} frame />
        </main>
      )}
      {!customHome && <main id={MAIN_ID} tabIndex={-1} style={{ maxWidth: kies('var(--shop-max, 1180px)', 'calc(var(--shop-max, 1180px) + var(--v-rand-buiten, 0px))'), margin: '0 auto', padding: kies('24px 16px 64px', 'clamp(20px, 2.6vw, 40px) var(--v-rand, 16px) 72px') }}>
        {svc.banner(path)}
        {homeRoute && <h1 className="shop-sr-only">{shop.name}</h1>}
        {homeRoute && <CmsBlocks api={api} placement="home_top" root={root} go={go} />}
        {path === '/' && <EditDeel id={homeRoute ? th.theme.home.sections.find((x) => x.type === 'catalog')?.id : null}><Catalog api={api} go={go} query={query} addLines={addLines} tree={tree} root={root} listing={!homeRoute} /></EditDeel>}
        {path === '/' && wcfg?.ugc?.enabled && wcfg?.ugc?.home?.enabled && <UgcGallery api={api} go={go} root={root} placement="gallery" style={{ padding: 0, margin: '32px 0 0' }} />}
        {homeRoute && <CmsBlocks api={api} placement="home_bottom" root={root} go={go} style={{ marginTop: 32 }} />}
        {path === '/producten' && query.get('keuzehulp') && <KeuzehulpResultBar quiz={query.get('keuzehulp')} go={go} />}
        {path === '/foto' && <PhotoResults go={go} />}
        {path === '/producten' && <Catalog key="all" api={api} go={go} query={query} addLines={addLines} embedded titled tree={tree} root={root} listing />}
        {catMatch && catNode && <CategoryCatalog key={path} catPath={catNode.path} api={api} go={go} query={query} tree={tree} root={root} />}
        {catMatch && tree && !catNode && <Redirecting api={api} path={path} go={go} />}
        {path.startsWith('/c/') && <Catalog key={path} api={api} go={go} query={query} collection={decodeURIComponent(path.slice(3))} root={root} listing />}
        {!known && <Redirecting api={api} path={path} go={go} />}
        {product && <Product api={api} refId={refFromPath(path)} addToCart={addToCart} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} />}
        {cmsKind && cmsSlug && <CmsPageView key={`${cmsKind}:${cmsSlug}`} api={api} go={go} root={root} kind={cmsKind} pageSlug={cmsSlug} wcfg={wcfg} ProductGrid={ProductGrid}
          renderCatalog={({ embedded }) => <Catalog api={api} go={go} query={query} addLines={addLines} embedded={embedded} root={root} />}
          renderNotFound={() => <Redirecting api={api} path={path} go={go} />} BlogArticle={BlogArticle} token={token} />}
        {((path.startsWith('/pagina/') && !cmsMatch) || (cmsMatch && !cmsSlug)) && <Redirecting api={api} path={path} go={go} />}
        {path === '/deals' && <DealsOverview api={api} go={go} root={root} />}
        {path === '/merken' && <BrandIndex api={api} go={go} root={root} />}
        {saleMatch && <BrandSalePage key={path} api={api} go={go} root={root} segment={safeDecode(saleMatch[1]) || ''} category={saleMatch[2] || null} ProductGrid={ProductGrid} />}
        {catalogus?.sellPath && path === catalogus.sellPath && <SellPage api={api} go={go} root={root} path={path} />}
        {path === '/blog' && <BlogIndex api={api} go={go} root={root} query={query} />}
        {path === '/verlanglijst' && <Wishlist api={api} wish={wish} go={go} token={token} wcfg={wcfg} />}
        {sharedWish && <SharedWishlist api={api} shareToken={sharedWish[1]} go={go} />}
        {path === '/beoordelen' && <MerchantReviewForm api={api} cfg={wcfg} />}
        {path === '/beoordelen' && <ReportLink go={go} root={root} label={tNL("Deze verkoper of zijn producten melden")} style={{ marginTop: 16 }} />}
        {path === '/vergelijken' && <Compare api={api} compare={compare} go={go} />}
        {path === '/snel-bestellen' && <QuickOrder api={api} addLines={addLines} go={go} />}
        {path === '/winkelwagen' && <CmsBlocks api={api} placement="cart" root={root} go={go} />}
        {path === '/winkelwagen' && <Cart info={info} cart={cart} laadt={cartLaadt && !cart} update={update} go={go} countries={countries} api={api} token={token} account={account} wcfg={wcfg} />}
        {path === '/abonnementen' && <SubscriptionPlans api={api} info={info} token={token} account={account} root={root} />}
        {path === '/abonnement' && <ManageSubscription api={api} query={query} />}
        {path === '/afrekenen' && <CmsBlocks api={api} placement="checkout" root={root} go={go} />}
        {path === '/afrekenen' && <Checkout api={api} cart={cart} info={info} token={token} account={account} root={root} />}
        {path === '/bedankt' && <ThankYou api={api} query={query} onPaid={onPaid} go={go} />}
        {/^\/afspraak\/[^/]+$/.test(path) && <AppointmentPage api={api} linkToken={path.split('/')[2]} />}
        {(dienst || !nieuw()) && <DienstBlad path={path} root={root} go={go} ingelogd={!!token}>
          <LegalRoutes path={path} api={api} token={token} account={account} query={query} go={go} />
          {path === '/bestelling' && <Lookup api={api} cartKey={cartKey} root={root} go={go} />}
          {path === '/retourneren' && <ReturnPortal api={api} token={token} account={account} root={root} query={query} go={go} info={info} />}
          {path === '/account' && <Account api={api} token={token} setToken={setToken} root={root} cartKey={cartKey} cart={cart} addLines={addLines} go={go} />}
          {path === '/wachtwoord' && <NewPassword api={api} query={query} setToken={setToken} go={go} />}
          {path === '/voorkeuren' && <MailPreferences api={api} t={query.get('t')} token={query.get('t') ? null : token} />}
          {path === '/contact' && <ContactPage api={api} query={query} go={go} info={info} />}
          {path === '/berichten' && <MessagesPage api={api} />}
        </DienstBlad>}
      </main>}
      {/* Bestsellers, nieuw binnen e.d. onderaan: niet op een categoriepagina, niet op de startpagina (eigen lijsten) en niet bij het afrekenen. */}
      {!customHome && !homeRoute && !catMatch && !query.get('categorie') && (product || path === '/' || path === '/producten' || path.startsWith('/c/') || path.startsWith('/pagina/') || path === '/blog' || path === '/verlanglijst') && (
        <section className={kies(undefined, 'shop-uitgelicht')} style={kies({ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '0 16px 24px' }, undefined)} aria-label={tNL("Uitgelicht")}>
          <WidgetRows key={`footer-${path}`} api={api} page="footer" go={go} />
        </section>
      )}
      {nieuw() && <Assistant api={api} cfg={wcfg} go={go} plek={product ? 'product' : ['/winkelwagen', '/afrekenen', '/bedankt'].includes(path) ? 'kassa' : null} />}
      {kassa ? <KassaVoet shop={shop} info={info} root={root} go={go} contact={contact} /> : <>
      <CmsBlocks api={api} placement="footer" root={root} go={go} frame />
      <EditDeel id="@footer">
      <ShopFooter theme={th.theme} shop={shop} info={info} pages={pages} root={root} go={go} api={api}
        before={wcfg?.external?.show_badge !== false ? <div className={kies(undefined, 'shop-voetscore')} style={kies({ paddingTop: 20, textAlign: 'center' }, undefined)}><ShopRating api={api} go={wcfg?.reviews?.merchant_reviews !== false ? go : null} /></div> : null}
        settings={footerSettings}
        extraLinks={[...svc.footerLinks, { id: 'volgen', label: tNL("Bestelling volgen"), link: { type: 'url', value: '/bestelling' } }, { id: 'retour', label: tNL("Retourneren"), link: { type: 'url', value: '/retourneren' } }, ...(compare.refs.length > 0 ? [{ id: 'vergelijk', label: `${tNL("Vergelijken")} (${compare.refs.length})`, link: { type: 'url', value: '/vergelijken' } }] : []), { id: 'snel', label: tNL("Snel bestellen"), link: { type: 'url', value: '/snel-bestellen' } }, ...(hasPlans ? [{ id: 'abo', label: tNL("Abonnementen"), link: { type: 'url', value: '/abonnementen' } }] : []),
          ...(catalogus?.brandsInFooter ? [{ id: 'merken', label: tNL("Alle merken"), link: { type: 'brands' } }] : []),
          ...(catalogus?.sellInFooter ? [{ id: 'verkopen', label: catalogus.sellTitle, link: { type: 'url', value: catalogus.sellPath } }] : []), ...legalFooterLinks()]} />
      </EditDeel>
      </>}
      {info?.payments?.test && <TestShopStrip />}
      {!['/vergelijken', '/afrekenen', '/bedankt'].includes(path) && <CompareBar api={api} compare={compare} go={go} root={root} />}
      <RecentPurchases api={api} cfg={wcfg} go={go} />
      {!kassa && <NewsletterPopup api={api} cfg={wcfg} slug={slug} />}
      {!nieuw() && <Assistant api={api} cfg={wcfg} go={go} />}
    </>
  );
}
