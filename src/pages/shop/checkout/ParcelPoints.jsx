// Afhaalpunt van de vervoerder kiezen bij het afrekenen: de punten bij de postcode van het adres, of bij een
// andere postcode (bijvoorbeeld van het werk). value: { carrier, code, postcode } of null.

import React, { useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { INK, SUB, ghost, input, label, linkBtn } from './ui';
import { Hours } from './DeliveryHours';
import { kies, nieuw } from '../front/vorm'; // vorige of nieuwe vorm van de winkel

const NL_PC = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/;
const FIRST = 5;
const afstand = (m) => (m == null ? null : m < 1000 ? tNLt`${Math.round(m / 10) * 10} m` : tNLt`${(m / 1000).toFixed(1).replace('.', ',')} km`);
const adres = (p) => [[p.street, p.house_nr, p.house_nr_ext].filter(Boolean).join(' '), [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');

export default function ParcelPoints({ api, token, cartId, address, value, onChange }) {
  const [search, setSearch] = useState(address?.postcode || '');
  const [asked, setAsked] = useState(address?.postcode || '');
  const [points, setPoints] = useState(null);
  const [err, setErr] = useState(null);
  const [all, setAll] = useState(false);
  const cur = useRef(value); cur.current = value;
  // Ander bezorgadres: weer zoeken bij dat adres.
  useEffect(() => { setSearch(address?.postcode || ''); setAsked(address?.postcode || ''); }, [address?.postcode]);
  const country = address?.country || 'NL';
  const valid = country !== 'NL' || NL_PC.test(String(asked).trim());
  useEffect(() => {
    if (!cartId || !valid || !String(asked).trim()) { setPoints(null); return undefined; }
    let alive = true;
    setPoints(null); setErr(null); setAll(false);
    api('/checkout-plus/parcel-points', { method: 'POST', token, body: { cart_id: cartId, address: { country, postcode: asked } } })
      .then((d) => {
        if (!alive) return;
        const list = d.points || [];
        setPoints(list);
        const v = cur.current;
        if (v && !list.some((p) => p.carrier === v.carrier && p.code === v.code)) onChange(null);
      })
      .catch((e) => { if (alive) { setErr(e.message); if (cur.current) onChange(null); } });
    return () => { alive = false; };
  }, [api, token, cartId, country, asked, valid]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoek = () => setAsked(String(search).trim());
  const chosen = (p) => value?.carrier === p.carrier && value?.code === p.code;
  const shown = all ? points : (points || []).filter((p, i) => i < FIRST || chosen(p));
  const meer = new Set((points || []).map((p) => p.carrier)).size > 1;
  return (
    <div className="shop-parcel-points" style={{ margin: '10px 0 0' }}>
      <label style={label} htmlFor="shop-parcel-postcode">{tNL("Afhaalpunten bij postcode")}</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <input id="shop-parcel-postcode" style={{ ...input, flex: 1, minWidth: 0, fontSize: 16 }} value={search} onChange={(e) => setSearch(e.target.value)} maxLength={10} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); zoek(); } }} />
        <button type="button" style={{ ...ghost, minHeight: 44 }} onClick={zoek}>{tNL("Zoeken")}</button>
      </div>
      <div role="status" style={{ fontSize: 13, color: SUB, marginTop: 6 }}>
        {!valid ? tNL("Vul een postcode in, bijvoorbeeld 1234 AB.") : err ? err : !points ? tNL("Afhaalpunten zoeken…") : points.length === 0 ? tNL("Geen afhaalpunten gevonden bij deze postcode.") : null}
      </div>
      {points?.length > 0 && (
        <div role="radiogroup" aria-label={tNL("Afhaalpunt")}>
          {shown.map((p) => (
            <label key={`${p.carrier}-${p.code}`} style={{ display: 'flex', gap: 10, padding: '10px 0', minHeight: 44, boxSizing: 'border-box', cursor: 'pointer', fontSize: 14 }}>
              <input type="radio" name="parcel-point" required checked={chosen(p)} onChange={() => onChange({ carrier: p.carrier, code: p.code, postcode: asked })} style={{ marginTop: 3 }} />
              <span style={{ color: INK, minWidth: 0 }}>
                <b>{p.name}</b>{meer ? kies(` · ${p.carrier_name}`, `, ${p.carrier_name}`) : ''}{p.distance_m != null && <span style={{ color: SUB }}>{nieuw() ? ", " : " · "}{afstand(p.distance_m)}</span>}
                <span style={{ display: 'block', color: SUB }}>{adres(p)}</span>
                {chosen(p) && <Hours hours={p.opening_hours} />}
              </span>
            </label>
          ))}
          {!all && points.length > shown.length && <button type="button" style={{ ...linkBtn, minHeight: 44 }} onClick={() => setAll(true)}>{tNLt`Toon alle ${points.length} afhaalpunten`}</button>}
        </div>
      )}
    </div>
  );
}
