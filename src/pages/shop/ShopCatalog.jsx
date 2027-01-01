// Deel van ShopPage.jsx (de winkel, /shop/:slug): productkaarten, filters, categorieën en de catalogus.
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { WidgetRows, Badges, MiniRating, productHref, rustigeLabels } from './ShopWidgets';
import { productPath } from './productPath';
import { Err } from './formFields'; // naam en foutmelding bij het veld
import { CmsBlocks, BrandTeaser } from './front/CmsViews';
import { nodeSlug, PRODUCT_MEDIA, PRODUCT_IMG } from './front/themeKit';
import { tShop, winkelWoord } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
import { ShopLook, cardChips, kaartImg, fotoMaten, eersteFotos, aantalProducten } from './front/proKit';
import { getal } from './front/geld';
import { maatFilter, maatNaam, maatSamen, maatSleutel } from './front/keuze'; // naam van de keuze: maat, inhoud, opslag
import { ProProductGrid } from './front/ProCards';
import { CategoryHero, SortPills } from './front/CategoryHero';
import { stijl } from './front/stijlen'; // stijlen per branche, los geladen
import { returnCheckText } from './levering';
import { RankingNote } from './legal/LegalPages'; // herroepen, melden, sortering, toegankelijkheid
import { productAlt } from './legal/a11y';
import { catalogFromQuery, catalogToSearch } from './front/catalogusKit';
import { BeautyProductGrid, BeautyCategoryNav, BeautyCategoryWait } from './shopStijldelen';
import { INK, SUB, LINE, LIJN, BG, btn, ghost, input, eur, SHOP_NAME, setLastQuery, track, zetPaginatitel } from './shopBasis';
import { fotoSoort } from './front/fotoSoort';
import { linkBtn, kies, nieuw, Vak } from './front/vorm';

// ── Catalogus ────────────────────────────────────────────────────────────────
/** eerst: zoveel foto's staan bij het openen in beeld en krijgen voorrang (alleen bij het overzicht zelf, niet bij rijen verderop). */
function ProductGrid({ items: alle, go, onPick = null, eerst = 0, rij = false }) {
  const items = useMemo(() => (nieuw() ? rustigeLabels(alle) : alle), [alle]);
  const look = useContext(ShopLook);
  if (look.theme?.layout?.card_style === 'pro') return <ProProductGrid items={items} go={go} onPick={onPick} eerst={eerst} />;
  if (look.theme?.layout?.card_style === 'beauty') return <BeautyProductGrid items={items} go={go} onPick={onPick} />;
  const maten = fotoMaten(look.theme?.layout);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: kies('var(--shop-grid, repeat(auto-fill, minmax(170px, 1fr)))', 'var(--shop-grid, repeat(auto-fill, minmax(min(200px, 40vw), 1fr)))'), gap: kies(18, 'clamp(28px, 3vw, 48px) clamp(12px, 1.6vw, 24px)') }}>
      {items.map((p, i) => (
        <a key={p.ref} href={productHref(p)} onClick={(e) => { e.preventDefault(); if (onPick) onPick(p, i); go(productPath(p)); }} className={nieuw() ? "shop-wcard" : undefined} style={nieuw() ? undefined : { color: INK, textDecoration: 'none' }}>
          <Vak als={kies('div', 'span')} className={nieuw() ? "shop-wcard-media" : undefined} style={nieuw() ? undefined : PRODUCT_MEDIA}>{p.image && <img {...eersteFotos(i, eerst)} {...(kaartImg(p.image, maten) || { src: p.image })} onLoad={nieuw() ? fotoSoort : undefined} alt={productAlt(p)} style={nieuw() ? undefined : PRODUCT_IMG} />}</Vak>
          <Badges items={p.badges} />
          {nieuw() ? <>{p.brand && <span className="shop-wcard-merk">{p.brand}</span>}<span className="shop-wcard-naam">{p.title}</span></> : <><div style={{ fontSize: 12, color: SUB, marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{p.brand}</div><div style={{ fontSize: 14, margin: '2px 0 4px', lineHeight: 1.3 }}>{p.title}</div></>}
          <MiniRating rating={p.rating} />
          <CardColors p={p} />
          <Vak als={kies('div', 'span')} className={nieuw() ? "shop-wcard-prijs" : undefined} style={nieuw() ? undefined : { fontSize: 14, fontWeight: 700 }}>{p.list_price && <s style={nieuw() ? undefined : { color: SUB, fontWeight: 400, marginRight: 6 }}>{eur(p.list_price)}</s>}{eur(p.price)}{nieuw() && (p.sale_pct ? <span style={{ color: 'var(--shop-sale, #b91c1c)', marginLeft: 8 }}>-{p.sale_pct}%</span> : null)}</Vak>{!nieuw() && (p.sale_pct ? <div style={{ fontSize: 12, color: 'var(--shop-sale, #b91c1c)', fontWeight: 700 }}>-{p.sale_pct}%</div> : null)}
          {p.in_stock === false && <div className={nieuw() ? "shop-klein" : undefined} style={nieuw() ? undefined : { fontSize: 12, color: '#b91c1c' }}>{tNL("Uitverkocht")}</div>}
        </a>
      ))}
    </div>
  );
}

/** Kaart: "3 kleuren" met hoogstens 4 bolletjes als het product meer kleuren heeft (zelfde regel als de pro-kaart). */
export function CardColors({ p }) {
  const c = (p?.colors || []).filter(Boolean).length > 1 ? cardChips(p).find((x) => x.key === 'colors') : null;
  if (!c) return null;
  return (
    <div className="shop-card-colors" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: SUB, margin: '0 0 4px' }}>
      {c.dots?.length > 0 && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{c.dots.map((d, k) => <i key={k} data-kleur="" style={{ width: 10, height: 10, borderRadius: 999, background: d, border: '1px solid #d1d5db', marginLeft: k ? -3 : 0 }} />)}</span>}
      {c.label}
    </div>
  );
}

// Kleurnamen uit feeds → een bolletje (anders alleen de naam).
const SWATCH = { zwart: '#111', black: '#111', wit: '#fff', white: '#fff', grijs: '#9ca3af', grey: '#9ca3af', gray: '#9ca3af', blauw: '#2563eb', blue: '#2563eb', navy: '#1e3a8a', rood: '#dc2626', red: '#dc2626',
  groen: '#16a34a', green: '#16a34a', geel: '#facc15', yellow: '#facc15', roze: '#f472b6', pink: '#f472b6', paars: '#7c3aed', purple: '#7c3aed', oranje: '#f97316', orange: '#f97316',
  bruin: '#92400e', brown: '#92400e', beige: '#e7d8b8', camel: '#c19a6b', creme: '#f5f0e1', cream: '#f5f0e1', goud: '#d4af37', gold: '#d4af37', zilver: '#c0c0c0', silver: '#c0c0c0', khaki: '#b5a46b', taupe: '#8b7d6b', bordeaux: '#7f1d1d',
  meerkleurig: 'conic-gradient(#ef4444, #f59e0b, #facc15, #22c55e, #2563eb, #7c3aed, #ef4444)' };
// De kleurfilter heeft vaste basiskleuren (feeds/025): die vertalen we; een andere waarde blijft zoals hij is.
const colorLabel = (v) => ({ Zwart: tNL('Zwart'), Wit: tNL('Wit'), Grijs: tNL('Grijs'), Blauw: tNL('Blauw'), Rood: tNL('Rood'),
  Groen: tNL('Groen'), Geel: tNL('Geel'), Oranje: tNL('Oranje'), Roze: tNL('Roze'), Paars: tNL('Paars'), Bruin: tNL('Bruin'),
  Beige: tNL('Beige'), Zilver: tNL('Zilver'), Goud: tNL('Goud'), Meerkleurig: tNL('Meerkleurig') })[v] || v;
const swatchOf = (v) => { const k = String(v || '').toLowerCase().split(/[\s/-]+/).find((w) => SWATCH[w]); return k ? SWATCH[k] : null; };
const lastPart = (path) => String(path || '').split('>').map((x) => x.trim()).filter(Boolean).pop() || path;
// Korte namen voor categoriepaden; eindigen er meer op hetzelfde woord ("Jassen"), dan ook het niveau erboven.
const catLabels = (paths) => {
  const parts = paths.map((p) => String(p || '').split('>').map((x) => x.trim()).filter(Boolean));
  const seen = {};
  for (const ps of parts) { const k = (ps[ps.length - 1] || '').toLowerCase(); seen[k] = (seen[k] || 0) + 1; }
  return new Map(paths.map((p, i) => { const ps = parts[i]; const last = ps[ps.length - 1] || p; return [p, seen[last.toLowerCase()] > 1 && ps.length > 1 ? ps.slice(-2).join(' › ') : last]; }));
};
const FACET_PARAM = { brand: 'brands', category: 'categories', merchant: 'merchants', size: 'sizes', color: 'colors' };
// Standaardnamen van de filters komen Nederlands uit de API; die vertalen we hier.
// Een eigen naam uit een filtersjabloon (Webshop > Zoeken) laten we staan: die kiest de winkel zelf.
const FACET_NL = { category: 'Categorie', brand: 'Merk', merchant: 'Winkel', size: 'Maat', color: 'Kleur', price: 'Prijs', sale: 'Sale' };
const facetLabel = (f) => {
  if (f.label !== FACET_NL[f.key]) return f.label;
  return ({ category: tNL("Categorie"), brand: tNL("Merk"), merchant: tNL("Winkel"), size: tNL("Maat"), color: tNL("Kleur"), price: tNL("Prijs"), sale: tNL("Sale") })[f.key];
};

function Facet({ f, sel, toggle, setRange, setSale }) {
  const [min, setMin] = useState(''); const [max, setMax] = useState('');
  const [open, setOpen] = useState(false); const [zoek, setZoek] = useState('');
  const box = { borderTop: LIJN, padding: kies('12px 0', '18px 0') };
  const label = facetLabel(f);
  const head = <div style={(nieuw() ? { fontSize: 15, fontWeight: 700, marginBottom: 10 } : { fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 })}>{label}</div>;
  if (f.type === 'range') {
    const apply = (e) => { e.preventDefault(); setRange(min, max); };
    return (
      <form style={box} onSubmit={apply}>{head}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input style={kies({ ...input, padding: '6px 8px' }, { ...input, minHeight: 44, padding: '6px 10px' })} inputMode="decimal" placeholder={`€ ${kies(f.min, getal(f.min))}`} value={min} onChange={(e) => setMin(e.target.value)} aria-label={tNL("Prijs vanaf")} onBlur={apply} />
          {nieuw() ? <span aria-hidden="true" style={{ flex: "0 0 10px", height: 1, background: SUB }} /> : <span>–</span>}
          <input style={kies({ ...input, padding: '6px 8px' }, { ...input, minHeight: 44, padding: '6px 10px' })} inputMode="decimal" placeholder={`€ ${kies(f.max, getal(f.max))}`} value={max} onChange={(e) => setMax(e.target.value)} aria-label={tNL("Prijs tot")} onBlur={apply} />
        </div>
      </form>
    );
  }
  if (f.type === 'toggle') return <div style={box}><label className={nieuw() ? "shop-filterregel" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 8, fontSize: 14, cursor: 'pointer' }}><input type="checkbox" checked={!!f.selected} onChange={(e) => setSale(e.target.checked)} />{label} <span style={{ color: SUB }}>({f.count})</span></label></div>;
  const chosen = sel[f.key] || [];
  // "en N meer": met extra (overige waarden van de server) een knop die alles toont; zonder (oudere server) alleen tekst.
  const extra = Array.isArray(f.extra) ? f.extra : [];
  const all = open ? [...f.values, ...extra] : f.values;
  const term = zoek.trim().toLowerCase();
  const shown = open && term ? all.filter((v) => String(v.label || colorLabel(v.value) || v.value).toLowerCase().includes(term) || String(v.value).toLowerCase().includes(term)) : all;
  const meer = f.more > 0 && extra.length > 0
    ? <>
        <button type="button" className={nieuw() ? "shop-tap" : undefined} style={kies({ background: 'none', border: 0, padding: '6px 0 0', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', color: INK, font: 'inherit' }, { ...linkBtn, marginTop: 8 })} aria-expanded={open} onClick={() => { setOpen(!open); setZoek(''); }}>{open ? tNL("Minder tonen") : tNLt`Toon ${f.more} meer`}</button>
        {open && f.more > extra.length && <div style={{ fontSize: 12, color: SUB }}>{tNLt`en ${f.more - extra.length} meer`}</div>}
      </>
    : f.more > 0 ? <div style={{ fontSize: 12, color: SUB }}>{tNLt`en ${f.more} meer`}</div> : null;
  const zoekVeld = open && all.length > 15
    ? <input style={kies({ ...input, padding: '6px 8px', marginBottom: 8 }, { ...input, minHeight: 44, padding: '6px 10px', marginBottom: 10 })} type="search" value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder={tNL("Zoeken")} aria-label={tNLt`Zoek in ${label}`} />
    : null;
  const leeg = open && term && !shown.length ? <div style={{ fontSize: 13, color: SUB }}>{tNL("Niets gevonden.")}</div> : null;
  if (f.type === 'swatch') {
    return (
      <div style={box}>{head}{zoekVeld}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {shown.map((v) => {
            const on = chosen.includes(v.value); const c = swatchOf(v.value);
            return (
              <button key={v.value} type="button" onClick={() => toggle(f.key, v.value)} aria-pressed={on} title={`${colorLabel(v.value)} (${v.count})`}
                style={(nieuw() ? { display: 'flex', gap: 6, alignItems: 'center', border: `1px solid ${on ? INK : LINE}`, background: 'var(--shop-bg, #fff)', color: INK, boxShadow: on ? `inset 0 0 0 1px ${INK}` : undefined, minHeight: 44, padding: '0 12px', fontSize: 14, cursor: 'pointer', borderRadius: 'var(--v-merk-hoek, 0)' } : { display: 'flex', gap: 6, alignItems: 'center', border: `1px solid ${on ? INK : LINE}`, background: '#fff', padding: '4px 8px', fontSize: 13, cursor: 'pointer', borderRadius: 999 })}>
                {c && <span data-kleur="" style={{ width: 14, height: 14, borderRadius: 999, background: c, border: '1px solid #d1d5db' }} />}{colorLabel(v.value)}
              </button>
            );
          })}
        </div>{leeg}{meer}
      </div>
    );
  }
  const labels = f.key === 'category' ? catLabels(all.map((v) => v.value)) : null;
  return (
    <div style={box}>{head}{zoekVeld}
      {shown.map((v) => {
        const on = f.key === 'merchant' ? chosen.includes(v.value) : chosen.map((x) => String(x).toLowerCase()).includes(String(v.value).toLowerCase());
        return (
          <label key={v.value} title={v.value} className={nieuw() ? "shop-filterregel" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 8, fontSize: 14, padding: '3px 0', cursor: 'pointer' }}>
            <input type="checkbox" checked={on} onChange={() => toggle(f.key, v.waarden || v.value)} />
            <span style={{ flex: 1 }}>{labels ? labels.get(v.value) : (v.label || v.value)}</span><span style={{ color: SUB }}>{kies(v.count, getal(v.count))}</span>
          </label>
        );
      })}
      {leeg}{meer}
    </div>
  );
}

const emptySel = { brand: [], category: [], merchant: [], size: [], color: [] };

/** Knoop in de categorieboom bij een pad (hoofdletters maken niet uit), met de weg ernaartoe. */
function findCategory(tree, path) {
  const want = String(path || '').split('>').map((x) => x.trim().toLowerCase()).filter(Boolean).join(' > ');
  const walk = (nodes, trail) => {
    for (const n of nodes || []) {
      const t = [...trail, n];
      if (n.path.toLowerCase() === want) return t;
      if (want.startsWith(`${n.path.toLowerCase()} > `)) { const f = walk(n.children, t); if (f) return f; }
    }
    return null;
  };
  return want ? walk(tree, []) : null;
}

// Titel zoals "Heren horloges" / "Meisjes jurken": de doelgroep erbij als die in het pad zit. De doelgroep herkennen aan
// de Nederlandse naam (name_nl, als de boom vertaald is). In een andere taal de vertaalde hele titel uit de woordenlijst
// van de winkel, anders alleen de categorienaam (het kruimelpad toont de doelgroep al).
function categoryTitle(trail) {
  const node = trail[trail.length - 1];
  const nl = (n) => n?.name_nl || n?.name;
  const aud = ['Dames', 'Heren', 'Kinderen'].includes(nl(trail[0])) ? trail[0] : null;
  const who = aud && nl(aud) === 'Kinderen' && ['Meisjes', 'Jongens'].includes(nl(trail[1])) ? trail[1] : aud;
  if (!who || who === node) return node.name;
  const nlTitle = `${nl(who)} ${nl(node)}`;
  if (!node.name_nl) return nlTitle;
  const t = tShop(nlTitle);
  return t !== nlTitle ? t : node.name;
}

// Categorieën zijn navigatie, geen filter: kruimelpad, titel en de subcategorieën als knoppen (zoals een modewinkel).
function CategoryNav({ tree, path, go, showTitle, showTrail = true, attrs = null, attr = '', setAttr = null }) {
  const look = useContext(ShopLook); // eigen categoriekop per stijl
  // Stijl Beauty: eigen categoriekop met filters op huid en ingrediënt (front/BeautySections.jsx).
  if (look.theme?.layout?.category_header === 'beauty') return <BeautyCategoryNav tree={tree} path={path} go={go} root={look.root || ''} attrs={attrs} attr={attr} setAttr={setAttr} />;
  const trail = findCategory(tree, path);
  const node = trail ? trail[trail.length - 1] : null;
  const kids = node ? node.children : (tree || []);
  // Eigen webadres van de categorie (eigen categorieboom), anders afgeleid van het pad.
  const href = (n) => `categorie/${nodeSlug(n)}`;
  const open = (e, n) => { e.preventDefault(); go(`/categorie/${nodeSlug(n)}`); };
  const crumb = { color: SUB, textDecoration: 'none' };
  if (!node && !kids.length) return null;
  return (
    <div style={{ marginBottom: 18 }}>
      {trail && showTrail && (
        <nav aria-label={tNL("Kruimelpad")} className="shop-crumbs" style={{ fontSize: 14, marginBottom: 8 }}>
          <a className="shop-tap" href="./" onClick={(e) => { e.preventDefault(); go('/producten'); }} style={crumb}>{tNL("Alle producten")}</a>
          {trail.map((n, i) => (
            <span key={n.path}>
              <span aria-hidden="true" style={{ color: SUB, margin: '0 6px' }}>/</span>
              {i === trail.length - 1 ? <span aria-current="page" style={{ color: INK, textDecoration: 'underline' }}>{n.name}</span> : <a className="shop-tap" href={href(n)} onClick={(e) => open(e, n)} style={crumb}>{n.name}</a>}
            </span>
          ))}
        </nav>
      )}
      {node && showTitle && <h1 className={nieuw() ? "shop-kop shop-kop--rubriek" : undefined} style={nieuw() ? undefined : { fontSize: 26, margin: '0 0 12px', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.5 }}>{categoryTitle(trail)}{nieuw() && (node.count > 0 && <span className="shop-kop-aantal" aria-hidden="true">{getal(node.count)}</span>)}</h1>}
      {kids.length > 0 && (
        <div className={nieuw() ? "shop-rubriekrij" : undefined} role="group" aria-label={tNL("Categorieën")} style={nieuw() ? undefined : { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: node ? 'center' : 'flex-start' }}>
          {kids.map((k) => (
            <a key={k.path} href={href(k)} onClick={(e) => open(e, k)} style={nieuw() ? undefined : { border: `1px solid ${LINE}`, borderRadius: 999, padding: '7px 16px', fontSize: 14, color: INK, textDecoration: 'none', background: 'var(--shop-bg, #fff)' }}>{k.name} <span style={nieuw() ? undefined : { color: SUB, fontSize: 12 }}>{kies(k.count, getal(k.count))}</span></a>
          ))}
        </div>
      )}
    </div>
  );
}

// Categoriepagina (/categorie/...): de categorie uit het pad plus de overige filters uit het adres (?maat=42).
// useMemo: een nieuwe query bij elke render zette de gekozen filters steeds terug (bijv. na een klik op het hartje).
function CategoryCatalog({ catPath, query, ...rest }) {
  const q = useMemo(() => { const x = new URLSearchParams(query); x.set('categorie', catPath); return x; }, [catPath, query]);
  return <Catalog {...rest} query={q} listing pathCategory={catPath} />;
}

// listing: een productoverzicht (alle producten, categorie, collectie, zoeken/filter) → CMS-blokken "boven overzichten".
function Catalog({ api, go, query, collection = null, addLines = null, embedded = false, tree = null, root = '', listing = false, pathCategory = null, titled = false }) {
  const look = useContext(ShopLook);
  const [bundles, setBundles] = useState([]);
  const [bmsg, setBmsg] = useState(null);
  const [attrs, setAttrs] = useState([]);
  const [attrsReady, setAttrsReady] = useState(false); // beauty-filters houden hun plek vrij tot de kenmerken er zijn
  const [cols, setCols] = useState([]);
  const [col, setCol] = useState(null);
  const fromQuery = () => ({ ...emptySel, ...catalogFromQuery(query).sel }); // ?merk=A|B&maat=&kleur= (keuzehulp, catalogusKit)
  const [search, setSearch] = useState(query.get('q') || '');
  const [sel, setSel] = useState(fromQuery);
  const [f, setF] = useState({ sort: query.get('sort') || '', attr: '', min: '', max: '', ...catalogFromQuery(query).extra, sale: query.get('sale') === '1' }); // ?sale=1 en ?sort= uit links (Sale-menu, Shop alles)
  const [res, setRes] = useState(null);
  const [items, setItems] = useState([]);
  const [offset, setOffset] = useState(0);
  const [err, setErr] = useState(null);
  const [fallback, setFallback] = useState([]);
  const [showFilters, setShowFilters] = useState(() => { try { return window.matchMedia('(min-width: 800px)').matches; } catch { return true; } });
  // Slim zoeken: filters die de winkel uit de zoekterm haalde; weghalen = zoeken zoals getypt.
  const [understand, setUnderstand] = useState(true);
  useEffect(() => {
    api('/attributes').then(setAttrs).catch(() => {}).finally(() => setAttrsReady(true));
    if (!collection) { api('/collections').then(setCols).catch(() => {}); api('/bundles').then(setBundles).catch(() => {}); }
  }, [api, collection]);
  useEffect(() => { setSearch(query.get('q') || ''); setSel(fromQuery()); setOffset(0); setUnderstand(true); if (query.get('sale') || query.get('sort') || query.get('keuzehulp') || query.get('kenmerk')) setF((x) => ({ ...x, ...(query.get('keuzehulp') || query.get('kenmerk') ? catalogFromQuery(query).extra : {}), sale: query.get('sale') === '1', sort: query.get('sort') || x.sort })); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gekozen filters in het adres (zonder nieuwe stap in de geschiedenis): terug, vernieuwen en delen houden de selectie.
  const syncUrl = !embedded && !collection && (listing || !!search);
  useEffect(() => {
    if (!syncUrl) return;
    try {
      const next = catalogToSearch(window.location.search, sel, f, { omitCategory: pathCategory });
      if (next !== window.location.search) window.history.replaceState(window.history.state, '', `${window.location.pathname}${next}${window.location.hash}`);
    } catch { /* geen geschiedenis: filters werken toch */ }
  }, [syncUrl, sel, f.min, f.max, f.attr, f.sale, f.sort, pathCategory]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const [ak, av] = f.attr ? f.attr.split('=') : [];
    const qs = new URLSearchParams({ limit: '24', offset: String(offset), facets: 'true', ...(f.sort ? { sort: f.sort } : {}), ...(search ? { search } : {}),
      ...(ak ? { attr_key: ak, attr_value: av } : {}), ...(f.min ? { min_price: f.min } : {}), ...(f.max ? { max_price: f.max } : {}), ...(f.sale ? { sale: 'true' } : {}), ...(understand ? {} : { understand: 'false' }) });
    for (const [k, p] of Object.entries(FACET_PARAM)) if (sel[k].length) qs.set(p, sel[k].join('|'));
    const url = collection ? `/collections/${encodeURIComponent(collection)}?${new URLSearchParams({ limit: '24', offset: String(offset), ...(f.sort ? { sort: f.sort } : {}) })}` : `/products?${qs}`;
    setErr(null);
    api(url).then((d) => {
      if (d.redirect) { if (/^https?:\/\//i.test(d.redirect)) window.location.assign(d.redirect); else go(d.redirect); return; }
      setCol(d.collection || null); setRes(d); setItems((x) => (offset ? [...x, ...d.products] : d.products));
      setLastQuery(search || null);
    }).catch((e) => setErr(e.message));
  }, [api, f, sel, search, offset, collection, understand]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (collection && col?.title) zetPaginatitel(SHOP_NAME ? `${col.title} · ${SHOP_NAME}` : col.title); }, [collection, col?.title]); // paginatitel collectie (WCAG 2.4.2)
  // Niets gevonden: laat in elk geval de populairste producten zien.
  useEffect(() => {
    if (!collection && search && res && res.total === 0 && !res.redirect) api('/products?limit=8').then((d) => setFallback(d.products || [])).catch(() => setFallback([]));
    else setFallback([]);
  }, [api, res, search, collection]);
  const toggle = (key, value) => { setSel((s) => { const klein = (x) => String(x).trim().toLowerCase(); const lijst = [].concat(value); const waarden = lijst.map(klein); const has = s[key].some((x) => waarden.includes(klein(x))); return { ...s, [key]: has ? s[key].filter((x) => !waarden.includes(klein(x))) : (key === 'category' ? lijst : [...s[key], ...lijst]) }; }); setOffset(0); };
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); setOffset(0); };
  const clearAll = () => { setSel(emptySel); setF((x) => ({ ...x, attr: '', min: '', max: '', sale: false })); setOffset(0); };
  const smal = useNarrow();
  const leeg = !!res && !res.total && !!search && !Object.values(sel).some((x) => x.length) && !f.min && !f.max && !f.sale && !f.attr; // niets gevonden: niets te filteren of te sorteren
  const sel2 = (nieuw() ? { ...input, width: 'auto', minWidth: 150, minHeight: 46, padding: '8px 12px', fontSize: 15 } : { ...input, width: 'auto', minWidth: 150, padding: '8px 10px', fontSize: 14 });
  const facets = res?.facets || [];
  // Een stijl kan de kenmerkfilters vooraan zetten, per categorie kiezen welke tellen en filternamen aanpassen.
  const looks = look?.winkel?.filters || {};
  const attrFilters = (looks.attrs ? looks.attrs(attrs, sel.category[0] || pathCategory) : attrs).map((a) => (
    <div key={a.key} className="shop-filter-attr" style={{ borderTop: LIJN, padding: '12px 0' }}>
      <select style={{ ...sel2, width: '100%' }} value={f.attr.startsWith(`${a.key}=`) ? f.attr : ''} onChange={set('attr')} aria-label={a.label}><option value="">{a.label}</option>{a.values.map((v) => <option key={v.value} value={`${a.key}=${v.value}`}>{v.value} ({v.products})</option>)}</select>
    </div>
  ));
  // De categorie staat in het kruimelpad, niet als filterknop.
  const chips = [...Object.entries(sel).filter(([k]) => k !== 'category' || !tree).flatMap(([k, vals]) => vals.filter((v, i) => k !== 'size' || vals.findIndex((x) => maatSleutel(x) === maatSleutel(v)) === i).map((v) => ({ k, v, label: k === 'category' ? tShop(lastPart(v)) : k === 'size' ? maatNaam(v) : v }))),
    ...(f.min || f.max ? [{ k: 'price', label: (nieuw() ? f.max ? tNLt`${`€ ${f.min || 0}`} tot ${`€ ${f.max}`}` : tNLt`Vanaf ${`€ ${f.min}`}` : `€ ${f.min || '0'} – ${f.max || '…'}`) }] : []), ...(f.sale ? [{ k: 'sale', label: tNL("Sale") }] : [])];
  const onPick = (p, i) => { if (search) track([{ type: 'click', ref: p.ref, query: search, position: offset + i + 1 }]); };
  const total = res?.total || 0;
  // CMS: blokken boven het overzicht (met merk/categorie als context) en een merkkop bij precies één merk.
  const oneBrand = sel.brand.length === 1 ? sel.brand[0] : null;
  const oneCat = sel.category.length === 1 ? sel.category[0] : null;
  // Stijl High-end: donkere categoriekop met kruimelpad, merken en voordelen; sorteren als knoppen.
  const hero = look.theme?.layout?.category_header === 'hero' && listing && !search && !collection;
  let heroEl = null;
  if (hero) {
    const trail = tree && oneCat ? findCategory(tree, oneCat) : null;
    const node = trail ? trail[trail.length - 1] : null;
    const crumbs = [{ label: tNL("Home"), to: '/' }, { label: tNL("Alle producten"), to: '/producten' },
      ...(trail || []).map((n) => ({ label: n.name, to: `/categorie/${nodeSlug(n)}` }))];
    const title = node ? categoryTitle(trail) : (oneBrand || (f.sale ? tNL("Sale") : tNL("Alle producten")));
    const eyebrow = trail && trail.length > 1 ? trail[trail.length - 2].name : (oneBrand ? tNL("Merk") : tNL("Collectie"));
    const uspSec = (look.theme?.home?.sections || []).find((x) => x?.type === 'usp_bar' && x.enabled !== false);
    const usps = (uspSec?.settings?.items || []).map((x) => x?.text).filter(Boolean).slice(0, 4);
    if (!usps.length) { if (returnCheckText(look.info)) usps.push(returnCheckText(look.info)); usps.push(tNL("Veilig betalen")); }
    heroEl = <CategoryHero crumbs={crumbs} eyebrow={eyebrow} title={title} total={res ? total : null} facets={facets} usps={usps} resultsId="shop-results" root={root} go={go}
      onBrand={(b) => toggle('brand', b)} laden={nieuw() ? undefined : !res && !err} />;
  }
  // Ook zolang de resultaten laden staat de filterknop er al, anders schuift de lijst op een telefoon omlaag.
  const filterKnop = !collection && (!res || facets.some((fc) => fc.key !== 'category')) ? (
    <button type="button" className="shop-filter-knop" style={{ ...ghost, ...(smal ? {} : { width: '100%', marginBottom: 6 }) }} onClick={() => setShowFilters((x) => !x)} aria-expanded={showFilters}>{showFilters ? tNL("Filters verbergen") : tNLt`Filters${chips.length ? ` (${chips.length})` : ''}`}</button>
  ) : null;
  const sorteer = hero ? <SortPills value={f.sort} onChange={(v) => { setF((x) => ({ ...x, sort: v })); setOffset(0); }} total={res ? total : null} /> : (
            <select style={sel2} value={f.sort} onChange={set('sort')} aria-label={tNL("Sorteren")}>
              <option value="">{tNL("Aanbevolen")}</option><option value="popular">{tNL("Populair")}</option><option value="newest">{tNL("Nieuwste")}</option>
              <option value="price_asc">{tNL("Prijs laag-hoog")}</option><option value="price_desc">{tNL("Prijs hoog-laag")}</option><option value="title">{tNL("Naam")}</option>
            </select>
  );
  const chipRij = (
          <>
            {chips.map((c) => (
              <button key={`${c.k}-${c.v || c.label}`} type="button" style={{ ...ghost, padding: '5px 10px', fontSize: 13, borderRadius: 999 }}
                onClick={() => { if (c.k === 'price') { setF((x) => ({ ...x, min: '', max: '' })); setOffset(0); } else if (c.k === 'sale') { setF((x) => ({ ...x, sale: false })); setOffset(0); } else toggle(c.k, c.v); }}
                aria-label={tNLt`Filter ${c.label} weghalen`}>{c.label} ×</button>
            ))}
            {chips.length > 1 && <button type="button" style={(nieuw() ? { background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, minHeight: 44 } : { background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 13 })} onClick={clearAll}>{tNL("Alles wissen")}</button>}
          </>
  );
  return (
    <div>
      {heroEl}
      <Err text={err} />
      {col && <div style={{ marginBottom: 20 }}>{col.image && <img src={col.image} alt="" style={{ width: '100%', maxHeight: 260, objectFit: 'cover', marginBottom: 12 }} />}<h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 26, margin: 0 }}>{col.title}</h1>{col.description && <p style={{ color: SUB }}>{col.description}</p>}</div>}
      {(listing || search || chips.length > 0) && <CmsBlocks api={api} placement="category_top" brand={oneBrand} category={oneCat} root={root} go={go} />}
      {oneBrand && !collection && <BrandTeaser api={api} brand={oneBrand} root={root} go={go} variant="header" />}
      {/* Collecties en voordeelsets alleen in de hele catalogus, niet op een categoriepagina. */}
      {!collection && !search && !embedded && !sel.category.length && cols.length > 0 && (
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginBottom: 18, paddingBottom: 4 }}>
          {cols.map((c) => (
            <a key={c.handle} href={`c/${c.handle}`} onClick={(e) => { e.preventDefault(); go(`/c/${encodeURIComponent(c.handle)}`); }}
              style={{ flex: '0 0 auto', border: LIJN, padding: c.image ? 0 : '10px 16px', color: INK, textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
              {c.image && <img src={c.image} alt="" style={{ width: 64, height: 64, objectFit: 'cover' }} />}<span style={{ paddingRight: c.image ? 14 : 0 }}>{c.title}</span>
            </a>
          ))}
        </div>
      )}
      {!collection && !search && !sel.category.length && bundles.length > 0 && addLines && (
        <div style={{ marginBottom: 20 }}>
          <h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL("Voordeelsets")}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {bundles.map((b) => (<div key={b.handle} style={{ border: LIJN, padding: 12 }}>
              {b.image && <img src={b.image} alt="" style={{ width: '100%', height: 160, objectFit: 'cover' }} />}
              <div style={{ fontWeight: 700, marginTop: 6 }}>{b.title}</div><div style={{ fontSize: 13, color: SUB }}>{b.items.map((i) => `${i.quantity}× ${i.title || ''}`).join(', ')}</div>
              <div style={{ fontWeight: 700, margin: '6px 0' }}>{eur(b.price)}</div>
              <button type="button" style={btn} onClick={async () => { try { await addLines([{ ref: b.ref, sku_ref: 'bundle', quantity: 1 }]); setBmsg(tNL("In je winkelwagen gelegd.")); } catch (e) { setBmsg(e.message); } }}>{winkelWoord("In winkelwagen")}</button>
            </div>))}
          </div>
          {bmsg && <p style={{ fontSize: 14 }}>{bmsg}</p>}
        </div>
      )}
      {res?.banner && (
        <a href={res.banner.link || undefined} onClick={(e) => { if (res.banner.link && res.banner.link.startsWith('/')) { e.preventDefault(); go(res.banner.link); } }}
          style={{ display: 'flex', gap: 16, alignItems: 'center', background: BG, border: LIJN, padding: res.banner.image ? 0 : 16, marginBottom: 16, color: INK, textDecoration: 'none' }}>
          {res.banner.image && <img src={res.banner.image} alt="" style={{ width: 200, maxWidth: '40%', height: 110, objectFit: 'cover' }} />}
          <div style={{ padding: res.banner.image ? 12 : 0 }}>{res.banner.title && <div style={{ fontSize: 18, fontWeight: 700 }}>{res.banner.title}</div>}{res.banner.text && <div style={{ fontSize: 14, color: SUB }}>{res.banner.text}</div>}</div>
        </a>
      )}
      {/* Startpagina-lijsten alleen in de hele catalogus: een categorie is geen chip meer, dus apart uitsluiten. */}
      {!collection && !search && !embedded && !sel.category.length && chips.length === 0 && offset === 0 && (nieuw() ? <div className="shop-thuisrijen"><WidgetRows api={api} page="home" go={go} /></div> : <WidgetRows api={api} page="home" go={go} />)}
      {/* Overzicht zonder zoekterm, categorie, collectie of donkere kop: toch één paginatitel (toegankelijkheid, SEO). */}
      {nieuw() && (listing && (!embedded || titled) && !search && !collection && !hero && !sel.category.length && !(tree && look.theme?.layout?.category_header === 'beauty' && !oneBrand && !f.sale) && <h1 className="shop-kop shop-kop--los">{oneBrand || (f.sale ? tNL("Sale") : tNL("Alle producten"))}</h1>)}
      {!collection && !search && tree && <CategoryNav tree={tree} path={sel.category[0] || null} go={go} showTitle={!embedded && !hero} showTrail={!hero}
        attrs={attrsReady ? attrs : null} attr={f.attr} setAttr={(v) => { setF((x) => ({ ...x, attr: v })); setOffset(0); }} />}
      {!collection && !search && !tree && (pathCategory || sel.category.length === 1) && look.theme?.layout?.category_header === 'beauty' && <BeautyCategoryWait />}
      {!collection && !search && sel.category.length === 1 && chips.length === (tree ? 0 : 1) && offset === 0 && <WidgetRows key={sel.category[0]} api={api} page="category" category={sel.category[0]} go={go} />}
      {search && res?.corrected_query && <p style={{ fontSize: 15 }}>{tNLt`Geen resultaten voor "${search}". We tonen resultaten voor "${res.corrected_query}".`}</p>}
      {/* De kop staat er al (onzichtbaar) zolang de resultaten laden, zodat de lijst niet omlaag schuift als hij verschijnt. */}
      {search && !res?.corrected_query && <h1 className={nieuw() ? "shop-kop shop-kop--los" : undefined} style={(nieuw() ? { visibility: res ? undefined : 'hidden' } : { fontSize: 20, margin: '0 0 12px', visibility: res ? undefined : 'hidden' })}>{res ? tNLt`${total} resultaten voor "${search}"` : search}</h1>}{!nieuw() && (listing && (!embedded || titled) && !search && !collection && !hero && !sel.category.length && !(tree && look.theme?.layout?.category_header === 'beauty' && !oneBrand && !f.sale) && <h1 style={{ fontSize: 22, margin: '0 0 12px' }}>{oneBrand || (f.sale ? tNL("Sale") : tNL("Alle producten"))}</h1>)}
      {search && res?.understood?.filters?.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '-4px 0 12px', fontSize: 14 }}>
          <span style={{ color: SUB }}>{tNL("Gefilterd op")}:</span>
          {res.understood.filters.map((x) => <span key={`${x.key}-${x.value}`} style={{ border: LIJN, borderRadius: 999, padding: '3px 10px' }}>{understoodLabel(x)}</span>)}
          <button type="button" style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, color: INK }} onClick={() => { setUnderstand(false); setOffset(0); }}>{tNL("Zoek zonder deze filters")}</button>
        </div>
      )}
      {/* Op een telefoon staan Filters en sorteren samen boven de lijst; het paneel opent eronder. */}
      {smal && !leeg && <div className="shop-lijst-balk" id={hero ? 'shop-results' : undefined} style={{ scrollMarginTop: hero ? 90 : undefined }}>{filterKnop}{sorteer}</div>}
      {smal && !leeg && <div className="shop-lijst-regel">
            {chipRij}
            {!search && <span style={{ visibility: res ? undefined : 'hidden' }}>{nieuw() ? aantalProducten(total) : tNLt`${total} producten`}</span>}
            <RankingNote go={go} root={root} />
      </div>}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {kies(filterKnop, filterKnop && !leeg) && (!smal || showFilters) && (
          <aside className={nieuw() ? "shop-filters" : undefined} style={{ flex: '1 1 220px', maxWidth: showFilters && !smal ? 280 : 'none', minWidth: 200 }} aria-label={tNL("Filters")}>
            {smal ? <button type="button" className="shop-filter-dicht" style={ghost} onClick={() => setShowFilters(false)} aria-expanded>{tNL("Filters verbergen")}</button> : filterKnop}
            {showFilters && <>
              {looks.specsFirst && attrFilters}
              {facets.filter((fc) => fc.key !== 'category').map((fc) => <Facet key={`${fc.key}-${fc.key === 'price' ? `${f.min}-${f.max}` : ''}`} f={looks.label?.(maatSamen(fc)) || maatFilter(maatSamen(fc), stijl(look.theme?.layout?.product_page)?.keuzeNaam)} sel={sel}
                toggle={toggle} setRange={(a, b) => { setF((x) => ({ ...x, min: a, max: b })); setOffset(0); }} setSale={(v) => { setF((x) => ({ ...x, sale: v })); setOffset(0); }} />)}
              {!looks.specsFirst && attrFilters}
            </>}
          </aside>
        )}
        {/* Tot de resultaten er zijn een schermhoogte vrijhouden: anders staat de voettekst in beeld en springt die weg. */}
        <div id={hero && !smal ? 'shop-results' : undefined} style={{ flex: '999 1 420px', minWidth: 0, minHeight: res || embedded ? undefined : '100vh', scrollMarginTop: hero ? 140 : undefined }}>
          {kies(hero && !smal, hero && !smal && !leeg) && sorteer}
          {kies(!smal, !smal && !leeg) && <div className={nieuw() ? "shop-lijstkop" : undefined} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            {chipRij}
            <span style={{ flex: 1 }} />
            {!search && !hero && <span style={{ color: SUB, fontSize: 14 }}>{nieuw() ? aantalProducten(total) : tNLt`${total} producten`}</span>}
            {!hero && sorteer}
            <RankingNote go={go} root={root} />
          </div>}
          {res && total === 0 && (
            <div className={kies("shop-leeg", "shop-leeg shop-nietsgevonden")} style={nieuw() ? undefined : { padding: '24px 0' }}>
              <p className={nieuw() ? "shop-intro" : undefined} style={nieuw() ? undefined : { fontSize: 15 }}>{search ? tNLt`Niets gevonden voor "${search}". Probeer een ander woord of minder filters.` : tNL("Geen producten met deze filters.")}</p>
              {chips.length > 0 && <button type="button" style={ghost} onClick={clearAll}>{tNL("Filters wissen")}</button>}
              {search && <WidgetRows key={search} api={api} page="search_empty" go={go}
                fallback={fallback.length > 0 ? <><h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18, marginTop: 24 }}>{tNL("Populair in de winkel")}</h2><ProductGrid items={fallback} go={go} /></> : null} />}
            </div>
          )}
          <ProductGrid items={items} go={go} onPick={onPick} eerst={4} />
          {items.length < total && <div style={{ textAlign: 'center', marginTop: 24 }}><button type="button" style={{ ...ghost, minHeight: 44 }} onClick={() => setOffset(items.length)}>{tNL("Meer laden")}</button></div>}
        </div>
      </div>
    </div>
  );
}

// Smal scherm (telefoon): kortere teksten waar de ruimte op is.
function useNarrow(query = '(max-width: 800px)') {
  const get = () => { try { return window.matchMedia(query).matches; } catch { return false; } };
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    let m; try { m = window.matchMedia(query); } catch { return undefined; }
    const on = () => setNarrow(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, [query]);
  return narrow;
}

// Slim zoeken: labels voor de filters die de winkel uit de zoekterm haalde.
const understoodLabel = (x) => (x.key === 'max_price' ? `${tNL("tot")} ${eur(x.value)}` : x.key === 'min_price' ? `${tNL("vanaf")} ${eur(x.value)}`
  : x.key === 'color' ? colorLabel(String(x.value).charAt(0).toUpperCase() + String(x.value).slice(1)) : x.value);

export { ProductGrid, colorLabel, swatchOf, lastPart, catLabels, findCategory, categoryTitle, CategoryCatalog, Catalog, useNarrow };
