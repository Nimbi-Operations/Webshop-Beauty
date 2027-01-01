// Deel van ShopPage.jsx (de winkel, /shop/:slug): gedeelde basis van de pagina's: kleuren en knoppen, prijzen in de gekozen valuta,
// de API van de winkel, de route in het adres, paginatitels en de meting van zoekopdrachten.
import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../../config.js';
import { tNL } from '../../i18n/tNL';
import { translateError } from '../../i18n/translateError';
import { getSid } from './ShopWidgets';
import { shopHeaders, winkelLijst } from './front/themeKit';
import { metMailtaal } from './mailTaal.js'; // taal van de bezoeker mee bij verzoeken waar een klantmail uit volgt
import { shopLocale, winkelWoord } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { withMarket } from './service/marketState';
import { euro } from './front/geld';
import { INK, SUB, LINE, BG, LIJN, btn, ghost, input, label } from './front/vorm'; // knoppen, velden en kleuren uit het thema

// Prijzen tonen in de gekozen valuta (afrekenen blijft in euro: eurReal).
let CUR = { code: 'EUR', rate: 1 };
const eurReal = euro;
const eur = (v) => {
  if (v == null) return '';
  if (CUR.code === 'EUR') return eurReal(v);
  try { return `≈ ${new Intl.NumberFormat(shopLocale(), { style: 'currency', currency: CUR.code }).format(Number(v) * CUR.rate)}`; } catch { return eurReal(v); }
};
const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
const store = { get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* geen opslag */ } } };
const textOnly = (html) => String(html || '').replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();

const shopLang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };
function useApi(slug) {
  const base = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}`;
  const lang = shopLang();
  const adres = useCallback((path, method = 'GET') => {
    // Productteksten in de gekozen taal (als de winkel ze vertaald heeft).
    const withLang = method === 'GET' && lang !== 'nl' && /^\/products/.test(path) ? `${path}${path.includes('?') ? '&' : '?'}lang=${encodeURIComponent(lang)}` : path;
    return `${base}${withMarket(withLang, method)}`;
  }, [base, lang]);
  const api = useCallback(async (path, { method = 'GET', body, token, raw } = {}) => {
    // Toegang na de wachtwoordpagina of een voorbeeldlink (sessionStorage, front/themeKit.js).
    const res = await fetch(adres(path, method), { method, headers: { ...shopHeaders(slug), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(metMailtaal(path, method, body, lang)) : undefined });
    if (raw && res.ok) return res.blob();
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) { const e = new Error(translateError(j.message) || tNL("Er ging iets mis.")); e.field = j.field; e.status = res.status; e.code = j.code; e.redirect = j.redirect; throw e; }
    // Meldingen van de server ("Bedankt voor je review.") in de taal van de bezoeker.
    return j.data && typeof j.data === 'object' && typeof j.data.message === 'string' ? { ...j.data, message: translateError(j.data.message) } : j.data;
  }, [adres, slug, lang]);
  api.begin = (path) => winkelLijst(slug, adres(path)); // productlijst die al met de pagina meekwam (front/storeData.js)
  return api;
}

// root: /shop/<slug>, of '' op een eigen domein.
function useRoute(root) {
  const read = () => ({ path: window.location.pathname.slice(root.length) || '/', query: new URLSearchParams(window.location.search) });
  const [route, setRoute] = useState(read);
  useEffect(() => { const on = () => setRoute(read()); window.addEventListener('popstate', on); return () => window.removeEventListener('popstate', on); });
  const go = useCallback((to) => { window.history.pushState(null, '', `${root}${to}`); setRoute(read()); window.scrollTo(0, 0); }, [root]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...route, go, root };
}

const safeDecode = (v) => { try { return decodeURIComponent(v); } catch { return null; } };
// ── Paginatitels (WCAG 2.4.2) ───────────────────────────────────────────────
// Schermen zonder eigen titel krijgen "<scherm> · <winkel>"; product-, blog-, merk- en CMS-schermen zetten hun titel zelf.
let SHOP_NAME = '';
const SCREEN_TITLES = {
  '/winkelwagen': () => tNL("Winkelwagen"), '/afrekenen': () => winkelWoord("Afrekenen", 'titel'), '/bedankt': () => tNL("Bedankt voor je bestelling"),
  '/bestelling': () => tNL("Bestelling volgen"), '/retourneren': () => tNL("Retourneren"), '/wachtwoord': () => tNL("Nieuw wachtwoord"),
  '/voorkeuren': () => tNL("Mailvoorkeuren"), '/verlanglijst': () => tNL("Verlanglijst"), '/vergelijken': () => tNL("Vergelijken"),
  '/snel-bestellen': () => tNL("Snel bestellen"), '/abonnementen': () => tNL("Abonnementen"), '/contact': () => tNL("Contact"),
  '/berichten': () => tNL("Berichten"), '/herroepen': () => tNL("Overeenkomst herroepen"), '/melden': () => tNL("Illegale inhoud melden"),
  '/sortering': () => tNL("Hoe we zoekresultaten sorteren"), '/toegankelijkheid': () => tNL("Toegankelijkheidsverklaring"),
};
// Zet de server een titel voor zoekmachines in de pagina (title[data-nimbi-ssr]), dan blijft die staan op de pagina waar
// de bezoeker binnenkomt: een zoekmachine leest de titel nog een keer nadat de winkel geladen is.
const startAdres = () => (typeof window === 'undefined' ? '' : `${window.location.pathname}${window.location.search}`);
const START = { adres: startAdres(), titel: typeof document === 'undefined' ? '' : document.querySelector('title[data-nimbi-ssr]')?.textContent || '' };
/** Paginatitel zetten; op de eerste pagina gaat de titel van de server voor. */
export function zetPaginatitel(titel) {
  if (!titel) return;
  document.title = START.titel && startAdres() === START.adres ? START.titel : titel;
}
// heading: de naam van het scherm als die uit de route volgt (categoriepagina); search: zoekterm (?q= op / of /producten).
export function screenTitle(path, shopName, { account = null, sale = false, search = '', heading = null } = {}) {
  const own = heading || ((path === '/' || path === '/producten') && search ? `${tNL("Zoekresultaten")}: ${search}`
    : path === '/account' ? (account ? tNL("Mijn account") : tNL("Inloggen"))
    : path === '/producten' ? (sale ? tNL("Sale") : tNL("Alle producten"))
      : SCREEN_TITLES[path]?.());
  return own ? `${own} · ${shopName}` : shopName;
}
/** Tekst voor een role="status"-regel: de nieuwe paginatitel na een klik naar een ander scherm (niet bij het laden). */
function useRouteMessage(path) {
  const [msg, setMsg] = useState('');
  const start = useRef(path); const moved = useRef(false);
  useEffect(() => {
    if (!moved.current && path === start.current) return undefined;
    moved.current = true;
    const t = setTimeout(() => setMsg(document.title), 800); // schermen met een eigen titel zetten die na het laden
    return () => clearTimeout(t);
  }, [path]);
  return msg;
}

// ── Zoekinzichten (anoniem, alleen tellingen): klik op zoekresultaat, product bekeken, in winkelwagen ──
let TRACK_URL = null;
const LASTQ = 'nimbi-shop-lastq';
const lastQuery = () => { try { return window.sessionStorage.getItem(LASTQ) || null; } catch { return null; } };
const setLastQuery = (q) => { try { if (q) window.sessionStorage.setItem(LASTQ, q); else window.sessionStorage.removeItem(LASTQ); } catch { /* geen opslag */ } };
function track(events) {
  if (!TRACK_URL || !events.length) return;
  // Met de anonieme sessie-ID: ook voor "anderen bekeken ook", recent bekeken en "voor jou".
  fetch(TRACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: getSid(), events }), keepalive: true }).catch(() => {});
}

// Zetters: ShopApp zet deze waarden, een import is alleen te lezen.
const zetValuta = (v) => { CUR = v; };
const zetWinkelnaam = (v) => { SHOP_NAME = v; };
const zetMeetadres = (v) => { TRACK_URL = v; };

export {
  INK, SUB, LINE, BG, LIJN, btn, ghost, input, label, CUR, eurReal, eur, EU, store, textOnly, shopLang, useApi, useRoute, safeDecode, SHOP_NAME, useRouteMessage,
  lastQuery, setLastQuery, track, zetValuta, zetWinkelnaam, zetMeetadres
};
