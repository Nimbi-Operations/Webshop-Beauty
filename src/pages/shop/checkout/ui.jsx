// Gedeelde stijl en hulpjes van de afrekenen-onderdelen (zelfde uitstraling als ShopPage.jsx), plus de
// publieke instellingen van "afrekenen extra" (één keer per winkel geladen).
import React, { useEffect, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { applyAb } from '../service/abState';
import { SHOP_SLUG, BASE_PATH } from '../../../config.js';
import { INK, SUB } from '../front/vorm';

export { INK, SUB, LINE, BG, LIJN, OK, RED, btn, ghost, input, label, linkBtn, card, keuzeRegel } from '../front/vorm';
export { euro as eurText } from '../front/geld';

export { Err, Field, FormErrors, Check, errText } from '../formFields'; // naam, hulptekst en fout bij het veld

/**
 * Melding in een testwinkel, gewoon in de pagina: boven in de winkelwagen en het afrekenen en bij de betaalknop. Zo ziet
 * een bezoeker het voordat hij bestelt, en ligt er nooit iets over een knop.
 */
export function TestMelding({ info, betalen = false, style }) {
  if (!info?.payments?.test) return null;
  return (
    <p className="shop-testmelding" role="note" style={{ margin: '0 0 20px', padding: '12px 14px', border: '1px solid #f0c36d', borderRadius: 6, background: '#fffbeb', color: '#7a3a0a', fontSize: 15, lineHeight: 1.45, fontWeight: 600, ...style }}>
      {betalen ? tNL("Deze winkel staat in de testmodus: er wordt niets afgeschreven.") : tNL("Testwinkel: bestellingen worden niet echt betaald of verzonden.")}
    </p>
  );
}

const cache = new Map();
/** Publieke instellingen van afrekenen extra (null tot geladen; bij een fout: alles uit). */
export function usePlusConfig(api, slug) {
  const [cfg, setCfg] = useState(() => cache.get(slug)?.value || null);
  useEffect(() => {
    let alive = true;
    if (!cache.has(slug)) cache.set(slug, { promise: api('/checkout-plus/config').catch(() => ({})) });
    const c = cache.get(slug);
    c.promise.then((v) => { c.value = v; if (alive) setCfg(v); });
    return () => { alive = false; };
  }, [api, slug]);
  return applyAb('checkout', cfg); // A/B-test op afrekenopties (service/abState.js)
}
// Slug van de winkel: ShopApp zet hem (setShopSlug); anders die uit de configuratie (src/config.js).
let currentSlug = '';
export const setShopSlug = (slug) => { currentSlug = slug || ''; };
export const shopSlug = () => currentSlug || SHOP_SLUG;
/** Basispad van de winkel (BASE_PATH, eventueel met de submap van een markt), afgeleid van de huidige pagina. */
export const shopRoot = (page) => { const p = window.location.pathname; const i = p.lastIndexOf(`/${page}`); return i >= 0 ? p.slice(0, i) : BASE_PATH; };

/** Regeleigenschappen (personalisatie) en pre-order onder een regel in winkelwagen of bestelling. */
export function LineProps({ line }) {
  const props = line?.properties_display || [];
  if (!props.length && !line?.preorder) return null;
  return (
    <div style={{ fontSize: 13, color: SUB, marginTop: 2 }}>
      {props.map((p) => <div key={p.label}>{p.label}: <span style={{ color: INK }}>{p.value}</span></div>)}
      {line.preorder && <div style={{ color: '#92400e' }}>{line.preorder.text}</div>}
    </div>
  );
}
