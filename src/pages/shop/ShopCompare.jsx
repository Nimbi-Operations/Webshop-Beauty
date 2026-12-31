// Deel van ShopPage.jsx (de winkel, /shop/:slug): producten vergelijken: de balk onderin en de vergelijkpagina.
import React, { useContext, useEffect, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { productHref } from './ShopWidgets';
import { productPath } from './productPath';
import { merchantHidden } from './merchantVisibility';
import { swatchColor } from './checkout/ProductPlus';
import { usePlusConfig, shopSlug } from './checkout/ui';
import { productThumb } from './front/themeKit';
import { tShop } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { shownAttributes, attrLabel, attrValue } from './front/ProProduct';
import { ProIcon } from './front/ProIcons';
import { INK, SUB, LIJN, LINE, eur, store } from './shopBasis';
import { colorLabel, swatchOf, lastPart, useNarrow } from './ShopCatalog';
import { stijl } from './front/stijlen';
import { keuzeNaamVan } from './front/keuze';
import { ShopLook } from './front/proKit';
import { LeegBlad } from './front/Blad'; // nog niets om te vergelijken
import { kies, nieuw } from './front/vorm'; // vorige of nieuwe vorm van de winkel

// ── Vergelijken en bestellijsten ─────────────────────────────────────────────
function useCompare(slug) {
  const key = `nimbi-shop-compare:${slug}`;
  const [refs, setRefs] = useState(() => { try { return JSON.parse(store.get(key) || '[]'); } catch { return []; } });
  const toggle = (ref) => setRefs((cur) => { const next = cur.includes(ref) ? cur.filter((x) => x !== ref) : [...cur, ref].slice(-4); store.set(key, JSON.stringify(next)); return next; });
  const clear = () => { store.set(key, null); setRefs([]); };
  return { refs, toggle, clear };
}

// Balk onderin zodra er iets te vergelijken is: zonder balk zag je na "Vergelijken" niets gebeuren
// (de enige ingang was een link in de footer).
const COMPARE_BAR_CSS = '.shop-cmpbar{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:35;width:min(560px,calc(100vw - 32px))}'
  + '@media (max-width:720px){.shop-cmpbar{bottom:76px}}@media (max-width:520px){.shop-cmpbar-empty{display:none}}';
function CompareBar({ api, compare, go, root }) {
  const [info, setInfo] = useState({});
  const refs = compare.refs;
  useEffect(() => {
    const missing = refs.filter((r) => !info[r]);
    if (!missing.length) return undefined;
    let live = true;
    Promise.all(missing.map((r) => api(`/products/${encodeURIComponent(r)}`).then((p) => [r, { title: p.title, image: p.images?.[0] || null }]).catch(() => [r, { title: '', image: null }])))
      .then((pairs) => { if (live) setInfo((cur) => ({ ...cur, ...Object.fromEntries(pairs) })); });
    return () => { live = false; };
  }, [api, refs, info]);
  if (!refs.length) return null;
  const n = refs.length;
  const open = (e) => { e.preventDefault(); go('/vergelijken'); };
  return (
    <div className="shop-cmpbar" role="region" aria-label={tNL("Vergelijken")}>
      <style>{COMPARE_BAR_CSS}</style>
      <div style={(nieuw() ? { background: 'var(--shop-bg, #fff)', color: INK, border: '1px solid var(--shop-text, #111)', borderRadius: 'var(--v-vlak-hoek, 0)', boxShadow: '0 8px 24px rgba(0,0,0,.14)', display: 'flex', alignItems: 'center', gap: 12, padding: 10 } : { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, boxShadow: '0 8px 24px rgba(0,0,0,.14)', display: 'flex', alignItems: 'center', gap: 12, padding: 10 })}>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {[0, 1, 2, 3].map((i) => {
            const r = refs[i]; const it = r ? info[r] : null;
            return (
              <div key={i} className={r ? undefined : 'shop-cmpbar-empty'} style={{ width: 40, height: 52, border: `1px ${r ? 'solid' : 'dashed'} ${LINE}`, background: '#fff', position: 'relative' }}>
                {it?.image && <img src={it.image} alt={it.title || ''} title={it.title || ''} style={productThumb({ width: '100%', height: '100%', padding: 2 })} />}
                {r && <button type="button" aria-label={tNLt`${it?.title || tNL("Product")} weghalen`} onClick={() => compare.toggle(r)}
                  style={{ position: 'absolute', top: -7, right: -7, width: 18, height: 18, borderRadius: 999, border: LIJN, background: '#fff', color: SUB, fontSize: 12, lineHeight: '14px', padding: 0, cursor: 'pointer' }}>×</button>}
              </div>
            );
          })}
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: SUB }}>
          {n === 1 ? tNL("Kies nog een product om te vergelijken.") : tNLt`${n} producten gekozen.`}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <a href={`${root}/vergelijken`} onClick={open} style={(nieuw() ? { background: INK, color: 'var(--shop-bg, #fff)', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', borderRadius: 'var(--v-knop-hoek, var(--shop-radius, 0))', fontSize: 14, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' } : { background: INK, color: 'var(--shop-bg, #fff)', padding: '8px 12px', fontSize: 13, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' })}>{tNL("Bekijk vergelijking")}</a>
          <button type="button" onClick={compare.clear} style={{ background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer', padding: 0, fontSize: 12 }}>{tNL("Wissen")}</button>
        </div>
      </div>
    </div>
  );
}
// Vergelijkpagina: productkaarten bovenaan, daaronder per kenmerk een rij. Vaste kolombreedte zodat twee
// producten niet over de hele pagina uitgerekt worden; de kenmerkkolom blijft staan bij horizontaal scrollen.
const compareCss = () => [
  '.shop-cmp-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px 24px;margin:8px 0 28px}',
    ...(nieuw() ? [] : ['.shop-cmp-head h1{font-family:var(--shop-font-heading,inherit);font-size:clamp(26px,3vw,36px);font-weight:500;line-height:1.1;margin:0}']),
  (nieuw() ? '.shop-cmp-head .shop-kop{margin:0}.shop-cmp-head p{margin:12px 0 0;font-size:15px;color:var(--shop-muted,#6b7280)}' : '.shop-cmp-head p{margin:6px 0 0;font-size:14px;color:var(--shop-muted,#6b7280)}'),
  (nieuw() ? '.shop-cmp-link{background:none;border:0;padding:0;min-height:44px;font:inherit;font-size:14px;color:var(--shop-text,#111);text-decoration:underline;text-underline-offset:3px;cursor:pointer}' : '.shop-cmp-link{background:none;border:0;padding:0;font:inherit;font-size:14px;color:var(--shop-text,#111);text-decoration:underline;text-underline-offset:3px;cursor:pointer}'),
  '.shop-cmp-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}',
  '.shop-cmp-t{border-collapse:separate;border-spacing:0;table-layout:fixed;width:100%;min-width:calc(170px + var(--cmp-cols) * 200px);max-width:calc(170px + var(--cmp-cols) * 360px)}.shop-cmp-labcol{width:170px}',
  '.shop-cmp-t th,.shop-cmp-t td{text-align:left;vertical-align:top;padding:14px 18px;border-bottom:1px solid var(--shop-border,#e5e7eb);font-size:14px;line-height:1.45;background:var(--shop-bg,#fff)}',
  '.shop-cmp-t thead th,.shop-cmp-t thead td{border-bottom:0;padding:0 18px 24px;font-weight:400}',
  '.shop-cmp-t tbody tr:first-child>*{border-top:1px solid var(--shop-text,#111)}',
  '.shop-cmp-t tbody tr:nth-child(even)>*{background:color-mix(in srgb,var(--shop-text,#111) 3%,var(--shop-bg,#fff))}',
  (nieuw() ? '.shop-cmp-t tbody th{font-size:14px;font-weight:600;color:var(--shop-muted,#6b7280)}' : '.shop-cmp-t tbody th{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--shop-muted,#6b7280)}'),
  '.shop-cmp-lab{position:sticky;left:0;z-index:1}',
  '.shop-cmp-t tbody td,.shop-cmp-t thead th{text-align:center}.shop-cmp-chips,.shop-cmp-colors{justify-content:center}',
  '.shop-cmp-t thead .shop-cmp-lab{vertical-align:bottom}',
  (nieuw() ? '.shop-cmp-t thead th{height:1px}.shop-cmp-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;height:100%}' : '.shop-cmp-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}'),
  (nieuw() ? '.shop-cmp-img{position:relative;display:block;width:100%;aspect-ratio:var(--v-foto-verh,3/4);background:var(--v-foto,#fff);border-radius:var(--v-foto-hoek,0);overflow:hidden;margin-bottom:14px}' : '.shop-cmp-img{position:relative;display:block;width:100%;aspect-ratio:3/4;background:#fff;border:1px solid var(--shop-border,#e5e7eb);margin-bottom:14px}'),
  (nieuw() ? '.shop-cmp-img a{display:block;width:100%;height:100%}.shop-cmp-img img{width:100%;height:100%;object-fit:var(--v-foto-pas,contain);mix-blend-mode:var(--v-foto-meng,normal);padding:var(--v-foto-lucht,4%);box-sizing:border-box;display:block}' : '.shop-cmp-img a{display:block;width:100%;height:100%}.shop-cmp-img img{width:100%;height:100%;object-fit:contain;object-position:center;padding:4%;box-sizing:border-box;display:block}'),
  (nieuw() ? '.shop-cmp-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border-radius:var(--v-veld-hoek,0);border:1px solid var(--shop-border,#e5e7eb);background:var(--shop-bg,#fff);color:var(--shop-text,#111);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}' : '.shop-cmp-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:999px;border:1px solid var(--shop-border,#e5e7eb);background:#fff;color:var(--shop-text,#111);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}'),
  '.shop-cmp-x:hover{border-color:var(--shop-text,#111)}',
  (nieuw() ? '.shop-cmp-brand{font-size:13px;color:var(--shop-muted,#6b7280)}' : '.shop-cmp-brand{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--shop-muted,#6b7280)}'),
  '.shop-cmp-title{font-size:15px;font-weight:600;line-height:1.35;color:var(--shop-text,#111);text-decoration:none}',
  '.shop-cmp-title:hover{text-decoration:underline;text-underline-offset:3px}',
  (nieuw() ? '.shop-cmp-price{font-size:16px;margin:2px 0 12px}.shop-cmp-price small{font-size:12px;color:var(--shop-muted,#6b7280);margin-right:4px}' : '.shop-cmp-price{font-size:16px;margin-top:2px}.shop-cmp-price small{font-size:12px;color:var(--shop-muted,#6b7280);margin-right:4px}'),
  (nieuw() ? '.shop-cmp-card .shop-cmp-cta{margin-top:auto}.shop-cmp-cta{margin-top:12px;width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 16px;border:1px solid var(--shop-text,#111);border-radius:var(--v-knop-hoek,var(--shop-radius,0));background:transparent;color:var(--shop-text,#111);font:inherit;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none}' : '.shop-cmp-cta{margin-top:12px;width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:42px;padding:0 16px;border:1px solid var(--shop-text,#111);border-radius:var(--shop-radius,0);background:transparent;color:var(--shop-text,#111);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none}'),
  '.shop-cmp-cta:hover{background:var(--shop-text,#111);color:var(--shop-bg,#fff)}',
  (nieuw() ? '.shop-cmp-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;aspect-ratio:var(--v-foto-verh,3/4);border-radius:var(--v-foto-hoek,0);background:var(--shop-surface,#fafafa);padding:16px;text-align:center;font-size:14px;color:var(--shop-muted,#6b7280);margin-bottom:12px}' : '.shop-cmp-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;aspect-ratio:3/4;border:1px dashed var(--shop-border,#d1d5db);padding:16px;text-align:center;font-size:14px;color:var(--shop-muted,#6b7280);margin-bottom:12px}'),
  '.shop-cmp-add strong{color:var(--shop-text,#111);font-weight:600}',
  '.shop-cmp-toggle{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;color:var(--shop-text,#111);text-transform:none;letter-spacing:0;font-weight:400}',
  '.shop-cmp-toggle input{width:16px;height:16px;margin:0;accent-color:var(--shop-primary,#111)}',
  '.shop-cmp-wacht{display:block;width:70%;height:16px;background:var(--shop-surface,#f3f4f6)}',
  '.shop-cmp-chips{display:flex;flex-wrap:wrap;gap:6px}',
  (nieuw() ? '.shop-cmp-chip{display:inline-flex;align-items:center;justify-content:center;min-width:34px;max-width:100%;min-height:30px;padding:4px 8px;box-sizing:border-box;border:1px solid var(--shop-border,#e5e7eb);background:var(--shop-bg,#fff);border-radius:min(var(--v-merk-hoek,0px),14px);font-size:14px;line-height:1.3;overflow-wrap:anywhere}' : '.shop-cmp-chip{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:28px;padding:0 8px;box-sizing:border-box;border:1px solid var(--shop-border,#e5e7eb);background:#fff;border-radius:var(--shop-radius,0);font-size:13px}'),
  '.shop-cmp-chip--off{color:var(--shop-muted,#9ca3af);background:transparent;text-decoration:line-through}',
  '.shop-cmp-colors{display:flex;flex-wrap:wrap;gap:6px 14px}',
  '.shop-cmp-dot{display:inline-block;width:12px;height:12px;border-radius:999px;border:1px solid rgba(0,0,0,.18);margin-right:6px;vertical-align:-1px}',
    ...(nieuw() ? [] : ['.shop-cmp-empty{max-width:520px;margin:24px auto;padding:40px 24px;text-align:center;border:1px dashed var(--shop-border,#d1d5db)}', '.shop-cmp-empty h1{font-family:var(--shop-font-heading,inherit);font-size:28px;font-weight:500;margin:0 0 8px}', '.shop-cmp-empty p{color:var(--shop-muted,#6b7280);margin:0 0 20px}', '.shop-cmp-empty .shop-cmp-cta{display:inline-flex;margin:0}']),
  // Mobiel: twee producten passen naast elkaar; de plek voor een extra product valt weg, meer dan twee scrollt opzij.
  (nieuw() ? '@media (max-width:720px){.shop-cmp-t{min-width:calc(var(--cmp-n) * 150px)}.shop-cmp-addcol{display:none}' : '@media (max-width:720px){.shop-cmp-labcol{width:84px}.shop-cmp-t{min-width:calc(84px + var(--cmp-n) * 136px)}.shop-cmp-addcol{display:none}'),
  (nieuw() ? '.shop-cmp-t th,.shop-cmp-t td{padding:10px 6px}.shop-cmp-t thead th,.shop-cmp-t thead td{padding:0 6px 18px}.shop-cmp-toggle{min-height:44px;margin:-20px 0 12px;font-size:14px}.shop-cmp-cta{min-height:44px;padding:0 8px;font-size:13px}' : '.shop-cmp-t th,.shop-cmp-t td{padding:10px 6px}.shop-cmp-t thead th,.shop-cmp-t thead td{padding:0 6px 18px}.shop-cmp-toggle{min-height:44px;margin:-20px 0 12px;font-size:14px}.shop-cmp-cta{min-height:38px;padding:0 8px;font-size:13px}'),
  (nieuw() ? '.shop-cmp-t .shop-cmp-naam th{padding:14px 6px 0;border-bottom:0;font-size:13px}.shop-cmp-t tbody tr:nth-child(even)>*{background:var(--shop-bg,#fff)}.shop-cmp-t tbody td{padding-top:4px}.shop-cmp-title{font-size:14px}.shop-cmp-x{top:4px;right:4px}}' : '.shop-cmp-t tbody th{font-size:11px;letter-spacing:.04em}.shop-cmp-title{font-size:14px}.shop-cmp-x{width:28px;height:28px;top:6px;right:6px}}'),
].join('');
const SIZE_ORDER = ['xxxs', 'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl'];
// Maten op een logische volgorde: getallen oplopend (36, 37.5, 38), dan XS–XXL, dan de rest op naam.
export function sortSizes(list) {
  const key = (s) => {
    const t = String(s).trim().toLowerCase();
    const n = parseFloat(t.replace(',', '.'));
    if (/^\d/.test(t) && !Number.isNaN(n)) return [0, n, t];
    const i = SIZE_ORDER.indexOf(t);
    return i >= 0 ? [1, i, t] : [2, 0, t];
  };
  return [...list].sort((a, b) => { const x = key(a); const y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]); });
}
// Alle maten van een product, één keer per maat; op voorraad als minstens één variant met die maat leverbaar is.
export function sizeStock(variants) {
  const m = new Map();
  for (const v of variants || []) { if (!v.size) continue; const s = String(v.size).trim(); m.set(s, m.get(s) || !!v.in_stock); }
  return sortSizes([...m.keys()]).map((s) => ({ size: s, inStock: m.get(s) }));
}
// Kenmerken die al een eigen rij of plek op de kaart hebben.
/** Een artikelcode of verwijzing uit de feed ("wn-stalen-stof") is geen kenmerk voor een klant. */
export const isCode = (v) => /^[a-z0-9]+(?:[-_][a-z0-9]+){2,}$/.test(String(v ?? '').trim());
const COMPARE_OWN = new Set(['kleur', 'kleuren', 'color', 'colour', 'maat', 'maten', 'size', 'merk', 'brand', 'prijs', 'price', 'categorie', 'category']);
export function Compare({ api, compare, go }) {
  const [items, setItems] = useState(null);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const look = useContext(ShopLook);
  const plus = usePlusConfig(api, shopSlug()) || {};
  useEffect(() => { Promise.all(compare.refs.map((r) => api(`/products/${encodeURIComponent(r)}`).catch(() => null))).then((x) => setItems(x.filter(Boolean))); }, [api, compare.refs]);
  const smal = useNarrow('(max-width: 720px)');
  const gestapeld = smal && nieuw(); // op een telefoon de naam van een kenmerk boven de waarden
  const style = <style>{compareCss()}</style>;
  // Tijdens het laden staan de kolommen er al: het aantal is bekend, dus de footer en de kop verspringen niet.
  const laadt = !items && compare.refs.length > 0;
  const kolommen = laadt ? compare.refs.map((ref) => ({ ref })) : items || [];
  if (!kolommen.length) {
    return (nieuw() ? <LeegBlad titel={tNL("Vergelijken")} tekst={tNL("Kies bij een product Vergelijken om het hier naast andere te zetten.")} go={go} /> : <div className="shop-cmp-empty">{style}
        <h1>{tNL("Vergelijken")}</h1>
        <p>{tNL("Kies bij een product Vergelijken om het hier naast andere te zetten.")}</p>
        <button type="button" className="shop-cmp-cta" onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
      </div>);
  }
  const shown = new Map((items || []).map((p) => [p.ref, Object.fromEntries(shownAttributes(p.attributes).filter(([k, v]) => !COMPARE_OWN.has(attrLabel(k).toLowerCase()) && !(nieuw() && isCode(v))))]));
  const keys = [...new Set((items || []).flatMap((p) => Object.keys(shown.get(p.ref))))].slice(0, 20);
  const prices = (p) => p.variants.map((v) => v.price).filter((v) => v != null);
  const colorsOf = (p) => [...new Set(p.variants.map((v) => v.color).filter(Boolean).map((c) => String(c).trim()))];
  const stockText = (p) => (p.variants.some((v) => v.in_stock) ? tNL("Op voorraad") : tNL("Uitverkocht"));
  // De keuze heet zoals op de productpagina ("Opslag", "Framemaat"); bij gemengde producten Uitvoering, bij kleding Maten.
  const namen = [...new Set((items || []).map((p) => p.variants.map((v) => v.size).filter(Boolean)).filter((m) => m.length).map((m) => (stijl(look?.theme?.layout?.product_page)?.keuzeNaam || keuzeNaamVan)(m)))];
  const keuzeKop = !nieuw() || !namen.length || (namen.length === 1 && namen[0] === tNL("Maat")) ? tNL("Maten") : namen.length === 1 ? namen[0] : tNL("Uitvoering");
  // [label, waarde om te vergelijken, weergave]
  const alle = [
    [tNL("Categorie"), (p) => (p.category ? tShop(lastPart(p.category)) : '-')],
    [keuzeKop, (p) => sizeStock(p.variants).map((x) => `${x.size}${x.inStock ? '' : '-'}`).join(',') || stockText(p), (p) => {
      const sizes = sizeStock(p.variants);
      if (!sizes.length) return stockText(p);
      return <div className="shop-cmp-chips">{sizes.map((x) => (x.inStock
        ? <span key={x.size} className="shop-cmp-chip">{x.size}</span>
        : <span key={x.size} className="shop-cmp-chip shop-cmp-chip--off" title={tNL("Uitverkocht")}><s>{x.size}</s></span>))}</div>;
    }],
    [tNL("Kleur"), (p) => colorsOf(p).join(',') || '-', (p) => {
      const cs = colorsOf(p);
      if (!cs.length) return '-';
      return <div className="shop-cmp-colors">{cs.map((c) => { const dot = swatchColor(c, plus.swatches, swatchOf); return <span key={c}>{dot && <span className="shop-cmp-dot" data-kleur="" style={{ background: dot }} aria-hidden="true" />}{colorLabel(c.charAt(0).toUpperCase() + c.slice(1))}</span>; })}</div>;
    }],
    ...(merchantHidden() ? [] : [[tNL("Verkocht door"), (p) => p.merchant?.name || '-']]),
    ...keys.map((k) => [attrLabel(k), (p) => (shown.get(p.ref)[k] == null ? '-' : attrValue(shown.get(p.ref)[k]))]),
  ];
  const rows = kies(alle, alle.filter(([, val]) => (items || []).some((p) => val(p) !== '-'))); // een rij met alleen streepjes zegt niets
  const differs = (val) => new Set(items.map((p) => String(val(p)).toLowerCase())).size > 1;
  const visible = laadt ? [] : onlyDiff && items.length > 1 ? rows.filter(([, val]) => differs(val)) : rows;
  const addCol = kolommen.length < 4;
  const cols = kolommen.length + (addCol ? 1 : 0);
  // Op een telefoon boven de tabel: de kenmerkkolom is daar smaller dan de tekst, die liep onder de knop ernaast door.
  const verschillen = kolommen.length > 1 && <label className="shop-cmp-toggle"><input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />{tNL("Alleen verschillen tonen")}</label>;
  return (
    <div className={`shop-cmp${laadt ? ' shop-wacht' : ''}`} aria-busy={laadt || undefined}>{style}
      {laadt && <div role="status" className="shop-sr-only">{tNL("Laden…")}</div>}
      <div className="shop-cmp-head">
        <div>
          <h1 className={nieuw() ? "shop-kop" : undefined}>{tNL("Vergelijken")}</h1>
          <p>{kolommen.length === 1 ? tNL("Je hebt één product gekozen. Kies bij een ander product Vergelijken om ze naast elkaar te zien.") : tNLt`${kolommen.length} van 4 producten`}</p>
        </div>
        <button type="button" className="shop-cmp-link" onClick={() => { compare.clear(); go('/'); }}>{tNL("Alles wissen")}</button>
      </div>
      {smal && verschillen}
      <div className="shop-cmp-scroll">
        <table className="shop-cmp-t" style={{ '--cmp-cols': cols, '--cmp-n': kolommen.length }}>
          <colgroup>{!gestapeld && <col className="shop-cmp-labcol" />}{kolommen.map((p) => <col key={p.ref} />)}{addCol && <col className="shop-cmp-addcol" />}</colgroup>
          <thead><tr>
            {!gestapeld && <td className="shop-cmp-lab">{!smal && verschillen}</td>}
            {kolommen.map((p) => {
              if (laadt) return <th key={p.ref} scope="col"><div className="shop-cmp-card"><div className="shop-cmp-img" /><span className="shop-cmp-wacht" /></div></th>;
              const ps = prices(p); const min = ps.length ? Math.min(...ps) : null; const from = ps.length > 1 && Math.max(...ps) > min;
              const open = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(productPath(p)); };
              return (
                <th key={p.ref} scope="col">
                  <div className="shop-cmp-card">
                    <div className="shop-cmp-img">
                      <a href={productHref(p)} onClick={open} tabIndex={-1} aria-hidden="true">{p.images?.[0] && <img src={p.images[0]} alt="" loading="lazy" />}</a>
                      <button type="button" className="shop-cmp-x" aria-label={tNLt`${p.title} weghalen`} title={tNL("Weghalen")} onClick={() => compare.toggle(p.ref)}><ProIcon name="close" size={16} /></button>
                    </div>
                    {p.brand && <div className="shop-cmp-brand">{p.brand}</div>}
                    <a className="shop-cmp-title" href={productHref(p)} onClick={open}>{p.title}</a>
                    {min != null && <div className="shop-cmp-price">{from && <small>{tNL("vanaf")}</small>}{eur(min)}</div>}
                    <a className="shop-cmp-cta" href={productHref(p)} onClick={open}>{tNL("Bekijk product")}</a>
                  </div>
                </th>
              );
            })}
            {addCol && <td className="shop-cmp-addcol">
              <div className="shop-cmp-add"><strong>{tNL("Nog een product toevoegen")}</strong>{tNL("Kies Vergelijken bij een product.")}</div>
              <button type="button" className="shop-cmp-cta" style={{ width: '100%' }} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
            </td>}
          </tr></thead>
          <tbody>
            {visible.map(([label, val, render]) => (<React.Fragment key={label}>
              {/* Op een telefoon staat de naam boven de waarden, over de hele breedte: in een smalle kolom breken woorden. */}
              {gestapeld && <tr className="shop-cmp-naam"><th scope="rowgroup" colSpan={kolommen.length}>{label}</th></tr>}
              <tr>
                {!gestapeld && <th scope="row" className="shop-cmp-lab">{label}</th>}
                {items.map((p) => <td key={p.ref}>{render ? render(p) : val(p)}</td>)}
                {addCol && <td className="shop-cmp-addcol" aria-hidden="true" />}
              </tr>
            </React.Fragment>))}
            {!laadt && !visible.length && <tr>{!gestapeld && <td className="shop-cmp-lab" />}<td colSpan={cols} style={{ color: SUB }}>{tNL("Geen verschillen gevonden.")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export { useCompare, CompareBar };
