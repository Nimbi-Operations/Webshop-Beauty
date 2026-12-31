// Productkaarten in de stijl Beauty en verzorging (layout.card_style = 'beauty'): het product vrijstaand op een
// getinte vlakkleur (de foto past erin, wit valt weg tegen de tint), tinten als kleurstippen, huidtype als chip, merk,
// naam, inhoud ("30, 50 en 100 ml") en prijs met oude prijs en de prijs per 100 ml bij één inhoud. De tweede foto
// (textuur) komt bij aanwijzen met de muis of bij vegen over de foto; die wordt pas dan opgehaald.
// Alleen korting en voorraad als label. Zelfde rooster als de gewone kaarten (--shop-grid), zodat de productrij
// (StoreSections, .shop-carousel-track) er ook mee werkt. Opmaak: front/beautyCss.js.

import React, { useContext, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ShopLook, colorDot, productImg } from './proKit';
import { fotoSoort } from './fotoSoort';
import { tShop } from './shopTexts';
import { productPath } from '../productPath';
import { productAlt } from '../legal/a11y';
import { BTY_KEYS, CARD_SIZES, imgAttrs, cardFlags, cardVolume, cardUnitPrice, unitPriceText, salePct } from './beautyKit';
import { useAttrMap } from './BeautyRoutine';
import { nieuw } from './vorm'; // vorige of nieuwe vorm van de winkel

function Shades({ colors }) {
  const list = [...new Set((colors || []).filter(Boolean))];
  if (!list.length) return null;
  const dots = list.map(colorDot).filter(Boolean);
  return (
    <span className="shop-bty-dots">
      {dots.length > 0 && <span aria-hidden="true" className="shop-bty-dots-row">{dots.slice(0, 5).map((d, k) => <i key={k} data-kleur="" style={{ background: d }} />)}</span>}
      {list.length > 1 ? tNLt`${list.length} tinten` : tShop(list[0])}
    </span>
  );
}

// Tweede foto per product: een keer ophalen (productpagina-API), daarna uit het geheugen.
const second = new Map();
function useSecondImage(p) {
  const { api } = useContext(ShopLook);
  const [img, setImg] = useState(() => second.get(p.ref) || null);
  const asked = useRef(false);
  const load = () => {
    if (asked.current || !api) return;
    asked.current = true;
    if (second.has(p.ref)) { setImg(second.get(p.ref)); return; }
    api(`/products/${encodeURIComponent(p.ref)}`).then((d) => {
      const u = (d?.images || []).find((x) => x && x !== p.image) || null;
      second.set(p.ref, u); setImg(u);
    }).catch(() => second.set(p.ref, null));
  };
  return [img, load];
}

export function BeautyCard({ p, i = 0, go, onPick = null, root = '', money, skin = null, eager = false }) {
  const img = productImg(p.image);
  const to = productPath(p);
  const flags = cardFlags(p);
  const vol = cardVolume(p);
  const unit = cardUnitPrice(p);
  const sale = salePct(p.price, p.list_price) > 0;
  const from = Number(p.price_max) > Number(p.price) + 0.004;
  const [alt, loadAlt] = useSecondImage(p);
  const [showAlt, setShowAlt] = useState(false);
  const touch = useRef(null);
  const media = {
    onPointerEnter: (e) => { if (e.pointerType === 'mouse') { loadAlt(); setShowAlt(true); } },
    onPointerLeave: (e) => { if (e.pointerType === 'mouse') setShowAlt(false); },
    onTouchStart: (e) => { loadAlt(); touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; },
    onTouchEnd: (e) => {
      const t = touch.current; touch.current = null;
      if (!t || !alt) return;
      const dx = e.changedTouches[0].clientX - t.x; const dy = e.changedTouches[0].clientY - t.y;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5) setShowAlt(dx < 0);
    },
  };
  return (
    <a href={`${root}${to}`} className="shop-bty-card" data-bty-card="1" data-tint={i % 4}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); if (onPick) onPick(p, i); go(to); }}>
      <div className="shop-bty-card-media" data-alt={showAlt && alt ? '1' : '0'} {...media}>
        {img && <img className={nieuw() ? "shop-bty-card-foto" : undefined} onLoad={nieuw() ? fotoSoort : undefined} loading={eager ? 'eager' : 'lazy'} decoding="async" width="400" height="500" {...imgAttrs(img, CARD_SIZES)} alt={productAlt(p)} />}
        {alt && productImg(alt) && <img className="shop-bty-card-alt" loading="lazy" decoding="async" width="400" height="500" {...imgAttrs(productImg(alt), CARD_SIZES)} alt="" aria-hidden="true" />}
        {flags.length > 0 && <div className="shop-bty-flags">{flags.map((f) => <span key={f.kind} className="shop-bty-flag" data-kind={f.kind}>{f.label}</span>)}</div>}
        {alt && <span className="shop-bty-card-pager" aria-hidden="true"><i data-on={showAlt ? '0' : '1'} /><i data-on={showAlt ? '1' : '0'} /></span>}
      </div>
      <div className="shop-bty-card-body">
        {/* Altijd aanwezig (vaste hoogte): het huidtype komt later binnen en mag de kaart niet laten verspringen. */}
        <div className="shop-bty-card-tags">
          <Shades colors={p.colors} />
          {skin && <span className="shop-bty-chip">{skin}</span>}
        </div>
        {p.brand && <span className="shop-bty-card-brand">{p.brand}</span>}
        <span className="shop-bty-card-title">{p.title}</span>
        {vol && <span className="shop-bty-card-vol">{vol}</span>}
        <span className="shop-bty-card-price">
          {from && <span className="shop-bty-unit">{tNL("vanaf")}</span>}
          <b data-sale={sale ? '1' : '0'}>{money(p.price)}</b>
          {sale && <s><span className="shop-sr-only">{tNL("Oude prijs")} </span>{money(p.list_price)}</s>}
        </span>
        {unit && <span className="shop-bty-unit">{unitPriceText(unit, money)}</span>}
      </div>
    </a>
  );
}

/** Rooster met beauty-kaarten (zelfde props als ProductGrid in ShopPage). */
export function BeautyProductGrid({ items, go, onPick = null }) {
  const { root = '', money } = useContext(ShopLook);
  const skins = useAttrMap(BTY_KEYS.skin);
  return (
    <div className="shop-bty-grid">
      {(items || []).map((p, i) => <BeautyCard key={p.ref} p={p} i={i} go={go} onPick={onPick} root={root} money={money} skin={skins?.get(p.ref) || null} />)}
    </div>
  );
}
