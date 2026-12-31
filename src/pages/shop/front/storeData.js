// Gegevens voor de warenhuissecties (categorie- en merktegels, campagneblok, productrij, blog, footerkolommen),
// alleen via de bestaande Storefront-API (/products, /facets, /categories, /collections, /widgets/list, /pages,
// /cms/brands). Eén keer per paginalading per vraag (cache per winkel), daarnaast de HTTP-cache van de API.
// Zonder geüpload beeld kiest een tegel automatisch een productfoto uit die categorie of van dat merk.

import { useEffect, useState } from 'react';
import { safeImg } from './themeKit';
import { tShop } from './shopTexts';
import { kies } from './vorm'; // vorige of nieuwe vorm van de winkel

const enc = encodeURIComponent;
const caches = new WeakMap();
function cacheOf(api) { let c = caches.get(api); if (!c) { c = new Map(); caches.set(api, c); } return c; }
/** Eén keer laden per sleutel; bij een fout niets onthouden (volgende keer opnieuw) en null. */
export function loadOnce(api, key, load) {
  const c = cacheOf(api);
  if (!c.has(key)) {
    const entry = { done: false, value: null, promise: null };
    entry.promise = Promise.resolve().then(load).then((v) => { entry.done = true; entry.value = v; return v; }).catch(() => { c.delete(key); return null; });
    c.set(key, entry);
  }
  return c.get(key).promise;
}
/** Kwam het antwoord al met de pagina mee, dan staat het er bij de eerste weergave (api.begin: ShopPage, useApi). */
function vooraf(api, key, path) {
  const c = cacheOf(api);
  if (c.has(key) || !api.begin) return;
  const value = api.begin(path);
  if (value) c.set(key, { done: true, value, promise: Promise.resolve(value) });
}
/** [waarde, klaar]; key = null: niets laden. */
export function useLoad(api, key, load) {
  const peek = () => { const e = key ? cacheOf(api).get(key) : null; return e?.done ? e.value : undefined; };
  const [state, setState] = useState(() => ({ key, value: peek() }));
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    loadOnce(api, key, load).then((v) => { if (alive) setState((s) => (s.key === key && s.value === v ? s : { key, value: v })); });
    return () => { alive = false; };
  }, [api, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? [state.value, state.value !== undefined] : [peek(), false];
}

// ── Producten uit een bron ───────────────────────────────────────────────────
/** API-pad voor { type, value }. */
export function sourceUrl(src, limit = 12) {
  if (!src?.type) return null;
  const v = String(src.value || '');
  switch (src.type) {
    case 'list': return `/widgets/list/${enc(v || 'new')}?limit=${limit}`;
    case 'collection': return v ? `/collections/${enc(v)}?limit=${limit}` : null;
    case 'category': return v ? `/products?limit=${limit}&categories=${enc(v)}` : null;
    case 'search': return v ? `/products?limit=${limit}&search=${enc(v)}` : null;
    case 'brand': return v ? `/products?limit=${limit}&brands=${enc(v)}` : null;
    default: return null;
  }
}
/** "Shop alles"-link bij een bron. */
export function sourceLink(src) {
  if (!src) return { type: 'all' };
  switch (src.type) {
    case 'category': return { type: 'category', value: src.value };
    case 'collection': return { type: 'collection', value: src.value };
    case 'search': return { type: 'search', value: src.value };
    case 'brand': return { type: 'url', value: `/?merk=${enc(src.value)}` };
    case 'list': return src.value === 'sale' ? { type: 'url', value: '/producten?sale=1' } : src.value === 'new' ? { type: 'url', value: '/producten?sort=newest' } : { type: 'all' };
    default: return { type: 'all' };
  }
}
/** Producten van een bron: [producten, klaar, naam van de lijst]; bij een fout een lege lijst. */
export function useSourceProducts(api, src, limit = 12) {
  const url = sourceUrl(src, limit);
  if (url) vooraf(api, `p|${url}`, url);
  const [d, ready] = useLoad(api, url ? `p|${url}` : null, () => api(url));
  return [Array.isArray(d?.products) ? d.products : [], ready || !url, d?.title || null];
}
// Lijsten die op verkoop of beoordelingen steunen: in een jonge winkel staan er maar een paar producten in, of geen.
const OP_VERKOOP = ['bestsellers', 'trending', 'top_rated'];
export const RIJ_MINSTENS = 4;
export const opVerkoop = (lijst) => OP_VERKOOP.includes(lijst);
/**
 * Producten voor een rij. Een te korte rij bestsellers, trending of best beoordeeld wordt aangevuld met andere producten uit
 * de winkel. aangevuld = true: de rij mag dan niet meer "Bestsellers" heten. Is er niets om mee aan te vullen: geen rij.
 * → [producten, klaar, aangevuld, naam van de lijst]
 */
export function useRijProducten(api, src, limit = 12) {
  const [eigen, klaar, naam] = useSourceProducts(api, src, limit);
  const kort = klaar && src?.type === 'list' && opVerkoop(src.value) && eigen.length < RIJ_MINSTENS;
  const url = `/products?limit=${limit}`;
  const [d, bij] = useLoad(api, kort ? `p|${url}` : null, () => api(url));
  if (!kort) return [eigen, klaar, false, naam];
  if (!bij) return [[], false, true];
  const refs = new Set(eigen.map((p) => p.ref));
  const alles = [...eigen, ...(Array.isArray(d?.products) ? d.products : []).filter((p) => !refs.has(p.ref) && p.in_stock !== false)].slice(0, limit);
  return [alles.length < RIJ_MINSTENS ? [] : alles, true, true];
}
/** Eerste bruikbare productfoto (https of eigen bestand), of null. */
export const firstImage = (products, skip = 0) => (products || []).map((p) => safeImg(p?.image)).filter(Boolean)[skip] || null;
/** Een link (thema) → bron om een productfoto bij te zoeken: categorie, collectie of zoekopdracht. */
export function linkSource(link) {
  if (!link?.value) return null;
  if (link.type === 'category') return { type: 'category', value: link.value };
  if (link.type === 'collection') return { type: 'collection', value: link.value };
  if (link.type === 'search') return { type: 'search', value: link.value };
  const merk = link.type === 'url' && /^\/\?merk=([^&]+)$/.exec(link.value);
  if (merk) { try { return { type: 'brand', value: decodeURIComponent(merk[1]) }; } catch { return null; } }
  return null;
}
// Een sok, bikini of prullenbak zegt weinig over een hele afdeling: zulke soorten alleen als er niets anders is.
const BIJZAAK = /ondermode|ondergoed|sokken|lingerie|badmode|bikini|pyjama|nachtmode|badjas|huishoud|prullenbak/i;
/** Automatische productfoto bij een bron: de eerste met beeld, in de nieuwe vorm liefst een product dat de afdeling laat zien. */
export function useAutoImage(api, src, enabled = true, nr = 0) {
  const [products] = useSourceProducts(api, enabled ? src : null, kies(6, 24));
  const eigen = BIJZAAK.test(src?.value || ''); // de afdeling gaat zelf over sokken of badmode
  const typisch = kies(products, eigen ? products : products.filter((p) => !BIJZAAK.test(`${p.category || ''} ${p.title || ''}`)));
  return kies(firstImage(products), firstImage(typisch, nr) || firstImage(typisch) || firstImage(products));
}

// ── Merken, categorieën, blog ────────────────────────────────────────────────
/** Merken met de meeste producten (uit /facets). */
export function useTopBrands(api, n = 6, enabled = true) {
  const [d] = useLoad(api, enabled ? 'facets' : null, () => api('/facets'));
  return (d?.brands || []).map((b) => (typeof b === 'string' ? b : b.value)).filter(Boolean).slice(0, n);
}
/** Hoofdcategorieën van de winkel (Overig en lege overgeslagen). */
export function useTopCategories(api, n = 6, enabled = true) {
  const [tree] = useLoad(api, enabled ? 'categories' : null, () => api('/categories'));
  return (Array.isArray(tree) ? tree : []).filter((c) => c?.path && c.name !== 'Overig' && (c.count == null || c.count > 0)).slice(0, n)
    .map((c) => ({ ...c, name: tShop(c.name) })); // naam in de taal van de bezoeker (pad blijft de sleutel)
}
/** Merkpagina's uit het CMS: merknaam (kleine letters) → pad /merk/<slug>. */
export function useBrandPages(api, enabled = true) {
  const [list] = useLoad(api, enabled ? 'brandpages' : null, () => api('/cms/brands'));
  const map = new Map();
  for (const p of Array.isArray(list) ? list : []) if (p?.brand && p.slug) map.set(String(p.brand).toLowerCase(), typeof p.url === 'string' && /^\/merk\/[^/\s]+$/.test(p.url) ? p.url : `/merk/${enc(p.slug)}`);
  return map;
}
/** Link naar een merk: de merkpagina als die er is, anders de winkel gefilterd op het merk. */
export function brandLink(name, pagesMap) {
  const page = pagesMap?.get(String(name || '').toLowerCase());
  return { type: 'url', value: page || `/?merk=${enc(name)}` };
}
/** Gepubliceerde blogartikelen, nieuwste eerst. */
export function sortPosts(list) {
  return [...(list || [])].sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
}
export function useBlogPosts(api, enabled = true) {
  const [d, ready] = useLoad(api, enabled ? 'pages' : null, () => api('/pages'));
  return [sortPosts(d?.blog), ready];
}
/** Artikelen met hetzelfde trefwoord eerst, dan de nieuwste; zonder het artikel zelf. */
export function relatedPosts(posts, current, n = 3) {
  const tags = new Set((current?.tags || []).map((t) => String(t).toLowerCase()));
  const others = sortPosts(posts).filter((p) => p.slug !== current?.slug);
  const score = (p) => (p.tags || []).filter((t) => tags.has(String(t).toLowerCase())).length;
  return others.map((p, i) => ({ p, i, s: score(p) })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, n).map((x) => x.p);
}
/** Datum als "6 december 2026" in de taal van de winkel. */
export function longDate(v, lang = 'nl') {
  if (!v) return '';
  try { return new Date(v).toLocaleDateString(lang === 'nl' ? 'nl-NL' : lang, { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; }
}
