// Deel van ShopPage.jsx (de winkel, /shop/:slug): zoekveld met suggesties en zoeken met een foto.
import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../../config.js';
import { tNL, tNLt } from '../../i18n/tNL';
import { translateError } from '../../i18n/translateError';
import { getSid } from './ShopWidgets';
import { productPath } from './productPath';
import { shopSlug } from './checkout/ui';
import { shopHeaders, productThumb } from './front/themeKit';
import { ProIcon } from './front/ProIcons';
import { INK, SUB, LIJN, input, eur, shopLang, track } from './shopBasis';
import { ProductGrid, catLabels, useNarrow } from './ShopCatalog';
import { nieuw } from './front/vorm'; // vorige of nieuwe vorm van de winkel

// Zoeken met een foto (alleen als de winkel het aanzet): de foto gaat alleen naar de zoekfunctie en wordt niet
// bewaard. De uitkomst blijft in deze tab (sessionStorage), zodat terug van een product weer de resultaten toont.
const PHOTO_KEY = 'nimbi-shop-photo';
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX = 5 * 1024 * 1024;
function usePhotoSearch(api) {
  const [on, setOn] = useState(false);
  useEffect(() => { let live = true; api('/search/ai').then((d) => { if (live) setOn(!!d?.photo_search); }).catch(() => {}); return () => { live = false; }; }, [api]);
  return on;
}
async function sendPhoto(file) {
  const slug = shopSlug();
  const qs = new URLSearchParams({ sid: getSid() || '', limit: '48' });
  const lang = shopLang();
  if (lang !== 'nl') qs.set('lang', lang);
  const res = await fetch(`${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/search/photo?${qs}`, { method: 'POST', headers: { ...shopHeaders(slug), 'Content-Type': file.type }, body: file });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) throw new Error(translateError(j.message) || tNL("Zoeken met je foto lukte niet. Probeer het opnieuw."));
  return j.data;
}
function PhotoButton({ go }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const ref = React.useRef(null);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr(null);
    if (!PHOTO_TYPES.includes(file.type)) { setErr(tNL("Gebruik een foto in jpg, png of webp.")); return; }
    if (file.size > PHOTO_MAX) { setErr(tNL("De foto is te groot: maximaal 5 MB.")); return; }
    setBusy(true);
    try {
      const d = await sendPhoto(file);
      try { window.sessionStorage.setItem(PHOTO_KEY, JSON.stringify({ query: d.query, products: d.products, total: d.total })); } catch { /* geen opslag */ }
      go('/foto');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <input ref={ref} type="file" accept={PHOTO_TYPES.join(',')} onChange={pick} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} aria-label={tNL("Zoeken met een foto")} title={tNL("Zoeken met een foto")}
        style={{ background: 'none', border: 0, padding: '0 8px', cursor: busy ? 'wait' : 'pointer', color: SUB, display: 'inline-flex', alignItems: 'center' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
        </svg>
      </button>
      {(busy || err) && (
        <span role={err ? 'alert' : 'status'} style={{ position: 'absolute', top: '100%', right: 0, zIndex: 11, background: '#fff', border: LIJN, padding: '6px 10px', fontSize: 13, width: 240, color: err ? '#991b1b' : INK }}>
          {err || tNL("Je foto wordt bekeken…")}
          {!err && <span style={{ display: 'block', color: SUB, marginTop: 2 }}>{tNL("We bewaren je foto niet.")}</span>}
        </span>
      )}
    </span>
  );
}
function PhotoResults({ go }) {
  const [d] = useState(() => { try { return JSON.parse(window.sessionStorage.getItem(PHOTO_KEY) || 'null'); } catch { return null; } });
  if (!d) return <p style={{ fontSize: 15 }}>{tNL("Kies een foto met de cameraknop in het zoekveld.")}</p>;
  return (
    <div>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 20, margin: '0 0 6px' }}>{tNL("Producten die op je foto lijken")}</h1>
      {d.query && <p style={{ fontSize: 14, color: SUB, margin: '0 0 6px' }}>{tNL("We zagen")}: <button type="button" style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, color: INK }} onClick={() => go(`/?q=${encodeURIComponent(d.query)}`)}>{d.query}</button></p>}
      <p style={{ fontSize: 13, color: SUB, margin: '0 0 16px' }}>{tNL("Je foto is alleen gebruikt om te zoeken en is niet bewaard.")}</p>
      {d.products?.length ? <ProductGrid items={d.products} go={go} /> : <p style={{ fontSize: 15 }}>{tNL("Niets gevonden dat op je foto lijkt. Probeer een andere foto of zoek met woorden.")}</p>}
    </div>
  );
}

function SearchBox({ api, go, pro = false }) {
  const [q, setQ] = useState('');
  const [s, setS] = useState(null);
  const narrow = useNarrow();
  useEffect(() => {
    if (q.trim().length < 2) { setS(null); return undefined; }
    const t = setTimeout(() => api(`/suggest?q=${encodeURIComponent(q)}`).then(setS).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [api, q]);
  const photoOn = usePhotoSearch(api);
  const pick = (to) => { setS(null); setQ(''); go(to); };
  const item = { display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 0, padding: '8px 12px', cursor: 'pointer', fontSize: 14, color: INK };
  const n = s ? (s.queries?.length || 0) + s.products.length + s.brands.length + s.categories.length : 0;
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) pick(`/?q=${encodeURIComponent(q.trim())}`); }} style={{ flex: '1 1 220px', position: 'relative' }}>
      {pro && <ProIcon name="search" size={18} style={{ color: SUB, flex: '0 0 auto' }} />}
      <input style={pro ? undefined : { ...input, padding: '8px 12px' }} type="search" placeholder={pro && !narrow ? tNL("Zoek op product, merk of categorie") : tNL("Zoek een product of merk")} value={q} onChange={(e) => setQ(e.target.value)} aria-autocomplete="list" aria-label={tNL("Zoeken")} />
      {photoOn && <PhotoButton go={go} />}
      {pro && <button type="submit" className="shop-pro-search-btn">{tNL("Zoeken")}</button>}
      {s && n > 0 && (
        <div role="listbox" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: LIJN, zIndex: 10, boxShadow: '0 8px 24px rgba(0,0,0,.08)' }}>
          {s.corrected_query && <button type="button" style={{ ...item, color: SUB }} onClick={() => pick(`/?q=${encodeURIComponent(s.corrected_query)}`)}>{tNL("Bedoel je")}: <b style={{ color: INK }}>{s.corrected_query}</b>?</button>}
          {(s.queries || []).map((x) => <button key={`q${x}`} type="button" style={item} onClick={() => pick(`/?q=${encodeURIComponent(x)}`)}><ProIcon name="search" size={14} style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: 6 }} />{x}</button>)}
          {s.brands.map((b) => <button key={`b${b}`} type="button" style={item} onClick={() => pick(`/?merk=${encodeURIComponent(b)}`)}>{tNL("Merk")}: <b>{b}</b></button>)}
          {s.categories.map((c) => <button key={`c${c}`} type="button" style={item} onClick={() => pick(`/?categorie=${encodeURIComponent(c)}`)}>{tNL("Categorie")}: <b>{catLabels(s.categories).get(c)}</b></button>)}
          {s.products.map((p) => <button key={p.ref} type="button" style={{ ...item, display: 'flex', gap: 10, alignItems: 'center' }} onClick={() => { track([{ type: 'click', ref: p.ref, query: q }]); pick(productPath(p)); }}>
            {p.image && <img src={p.image} alt="" style={productThumb({ width: 32, height: 40, padding: 1 })} />}<span style={{ flex: 1 }}>{p.title}</span><span>{eur(p.price)}</span></button>)}
          {s.total > s.products.length && <button type="button" style={{ ...item, fontWeight: 700 }} onClick={() => pick(`/?q=${encodeURIComponent(q.trim())}`)}>{tNLt`Alle ${s.total} resultaten`}</button>}
        </div>
      )}
    </form>
  );
}

export { PhotoResults, SearchBox };
