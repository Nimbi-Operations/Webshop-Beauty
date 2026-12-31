// Foto bij een regel in de winkelwagen en bij het afrekenen. De winkelwagen geeft zelf geen beeld mee: één keer per
// product ophalen en onthouden. Bij kleurvarianten de foto van de gekozen kleur.
import React, { useEffect, useState } from 'react';
import { productImg, thumbImg } from './proKit';
import { imagesFor } from './colorways';
import { fotoSoort } from './fotoSoort';
import { nieuw } from './vorm'; // vorige of nieuwe vorm van de winkel

const producten = new Map(); // ref → product
const onderweg = new Map(); // ref → lopende aanvraag, gedeeld door twee overzichten op dezelfde pagina
const HOOGSTENS = 12;

export function useRegelFotos(api, regels, aan = true) {
  const [, teken] = useState(0);
  const refs = [...new Set((regels || []).filter((l) => l.ref && !l.image).map((l) => l.ref))].slice(0, HOOGSTENS);
  const sleutel = refs.join('|');
  useEffect(() => {
    if (!aan || !api) return undefined;
    let leeft = true;
    const mist = refs.filter((r) => !producten.has(r));
    // Lukt het ophalen niet, dan vergeten we het, zodat een volgende pagina het opnieuw probeert.
    const haal = (r) => {
      if (!onderweg.has(r)) onderweg.set(r, api(`/products/${encodeURIComponent(r)}`).then((d) => { producten.set(r, d); }).catch(() => {}).finally(() => onderweg.delete(r)));
      return onderweg.get(r);
    };
    Promise.all(mist.map(haal)).then(() => { if (leeft && mist.length) teken((n) => n + 1); });
    return () => { leeft = false; };
  }, [api, sleutel, aan]); // eslint-disable-line react-hooks/exhaustive-deps
  return (l) => {
    const p = producten.get(l.ref);
    const v = p ? (p.variants || []).find((x) => x.sku_ref === l.sku_ref) : null;
    return productImg(l.image) || (p ? productImg(imagesFor(p, v?.colorway ?? null)[0]) : null);
  };
}

/** Vast vlak, ook zonder foto: dan verspringt de regel niet als de foto binnenkomt. De naam staat ernaast, dus geen alt. */
export function RegelFoto({ src, px = 72 }) {
  return <span className={`shop-mandfoto${px < 72 ? ' shop-mandfoto--klein' : ''}`}>{src && <img alt="" width={px} height={px} decoding="async" onLoad={nieuw() ? fotoSoort : undefined} {...thumbImg(src, px)} />}</span>;
}
