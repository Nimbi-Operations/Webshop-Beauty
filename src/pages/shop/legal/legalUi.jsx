// Gedeelde opmaak van de wettelijke pagina's (herroepen, melden, sortering, toegankelijkheid): dezelfde
// huisstijlvariabelen als ShopPage.jsx en het retourportaal. Field koppelt naam, hulptekst en foutmelding aan het
// veld (label for, aria-describedby, aria-invalid), zodat schermlezers de fout bij het veld voorlezen.

import React from 'react';
import { INK, SUB, BG, RED, LIJN, label as labelStyle, kies } from '../front/vorm';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker

export { INK, SUB, LINE, BG, LIJN, OK, btn, ghostDienst as ghost, inputDienst as input, label as labelStyle, card, linkTekst as linkBtn, keuzeRegel } from '../front/vorm';
export const page = () => kies({ maxWidth: 760, margin: '0 auto' }, { maxWidth: 760 });
/** Opsomming en inleiding op een tekstpagina. */
export const lijst = { listStyle: 'disc', margin: 0, paddingLeft: 20, lineHeight: 1.65 };
export const inleiding = { fontSize: 16, lineHeight: 1.6, marginBottom: 28 };
/** Titel met een heel lang woord: zo groot als in de kolom past. --v-kop-letter is hoe breed een letter van de kop in deze stijl is. */
export const langeTitel = (titel) => {
  const n = Math.max(...String(titel).split(/\s+/).map((w) => w.length));
  return n > 12 ? { fontSize: `min(var(--v-kop), calc(min(100vw - 40px, 740px) / (${n} * var(--v-kop-letter))))` } : undefined;
};

export function Err({ text, id }) {
  return text ? <div id={id} role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{text}</div> : null;
}
export function Note({ children, tone = 'info' }) {
  const c = tone === 'ok' ? { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' } : tone === 'warn' ? { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' } : { background: BG, color: INK, border: LIJN };
  return <div role="status" style={{ ...c, padding: '10px 12px', margin: '10px 0', fontSize: 14, lineHeight: 1.5 }}>{children}</div>;
}

/** Veld met naam, optionele hulptekst en foutmelding die aan het invoerveld gekoppeld zijn. */
export function Field({ id, name, hint = null, error = null, children }) {
  const hintId = hint ? `${id}-hint` : null;
  const errId = error ? `${id}-err` : null;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  const child = React.Children.only(children);
  return (
    <div style={{ marginBottom: kies(14, 18) }}>
      <label htmlFor={id} style={labelStyle}>{name}</label>
      {React.cloneElement(child, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined })}
      {hint && <div id={hintId} style={{ fontSize: kies(12, 13), color: SUB, marginTop: kies(4, 6) }}>{hint}</div>}
      {error && <div id={errId} role="alert" style={{ fontSize: 13, color: RED, marginTop: 4 }}>{error}</div>}
    </div>
  );
}

/** Fout van de API: bij een veld (e.field) onder dat veld, anders bovenaan. */
export function splitError(e) {
  if (!e) return { field: null, text: null };
  return { field: e.field || null, text: e.message || null };
}

export const dateTime = (v) => (v ? new Date(v).toLocaleString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const day = (v) => (v ? new Date(v).toLocaleDateString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '');
