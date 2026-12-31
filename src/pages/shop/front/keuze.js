// Hoe heet de keuze op de productpagina? "Kies eerst een maat" klopt niet bij een opslag, inhoud of uitvoering.
// Een branchestijl geeft zijn eigen naam met keuzeNaam(maten) (front/stijl<Naam>.js).
import { tNL, tNLt } from '../../../i18n/tNL';

const KLEDINGMAAT = /^(xxs|xs|s|m|l|x{1,4}l|\d{1,3}([.,]5)?([/-]\d{1,3})?|one size)$/i;
/** Naam van de keuze zonder branchestijl: kleding- en schoenmaten heten Maat, al het andere Uitvoering. */
export function keuzeNaamVan(maten) {
  const lijst = (maten || []).map((x) => String(x || '').trim()).filter(Boolean);
  return lijst.length && lijst.every((x) => KLEDINGMAAT.test(x)) ? tNL("Maat") : tNL("Uitvoering");
}
/** Melding als er nog niets gekozen is. */
export const kiesMelding = (naam) => (!naam || naam === tNL("Maat") ? tNL("Kies eerst een maat.") : tNLt`Maak eerst een keuze bij ${naam}.`);
/** Filter op maat met de naam die de winkel op de productpagina gebruikt. Een eigen naam uit een filtersjabloon blijft. */
export function maatFilter(f, keuzeNaam) {
  if (f?.key !== 'size' || f.label !== 'Maat' || !keuzeNaam) return f;
  const namen = [...new Set((f.values || []).map((v) => keuzeNaam([v.value])))];
  return namen.length ? { ...f, label: namen.length === 1 ? namen[0] : tNL("Uitvoering") } : f;
}
/** Schrijfwijzen van één maat: "Xl" is "XL" en "2XL" is "XXL". */
export const maatSleutel = (v) => String(v).trim().toLowerCase().replace(/^([2-9])x(?=[sl]$)/, (_, n) => 'x'.repeat(Number(n)));
const LETTERMAAT = /^(\d{0,2}x{0,4}[sml])([/-]\d{0,2}x{0,4}[sml])?$/i;
/** Zo schrijf je een maat op: letters groot ("Xl" → "XL"), al het andere zoals de winkel het schrijft. */
export const maatNaam = (v) => { const s = String(v ?? '').trim(); return LETTERMAAT.test(s) ? s.toUpperCase() : s; };
/**
 * Dezelfde maat in een andere schrijfwijze ("Xl" en "XL", "2XL" en "XXL") is één regel in het filter, met de aantallen opgeteld. waarden houdt
 * de echte waarden vast: daarop zoekt de winkel. more telt mee, zodat "Toon 12 meer" klopt.
 */
export function maatSamen(f) {
  if (f?.key !== 'size') return f;
  const alle = new Map();
  const voeg = (lijst) => (lijst || []).filter((v) => {
    const k = maatSleutel(v.value); const al = alle.get(k);
    if (al) { al.count += v.count || 0; al.waarden.push(v.value); return false; }
    alle.set(k, { ...v, label: maatNaam(v.label || v.value), count: v.count || 0, waarden: [v.value] }); return true;
  }).map((v) => alle.get(maatSleutel(v.value)));
  const values = voeg(f.values); const extra = Array.isArray(f.extra) ? voeg(f.extra) : f.extra;
  if (alle.size === (f.values || []).length + (f.extra || []).length) return f;
  return { ...f, values, extra, more: Math.max(0, (f.more || 0) - ((f.extra || []).length - (extra || []).length)) };
}
/** De knop zolang er nog niets gekozen is: per keuze een hele zin, want in een andere taal verandert de woordvolgorde of de hoofdletter. */
export function kiesKnop(naam) {
  switch (naam) {
    case tNL("Maat"): return tNL("Kies een maat");
    case tNL("Opslag"): return tNL("Kies opslag");
    case tNL("Schermmaat"): return tNL("Kies schermmaat");
    case tNL("Lengte"): return tNL("Kies lengte");
    case tNL("Aantal"): return tNL("Kies aantal");
    default: return tNL("Kies uitvoering");
  }
}
/** Kleur en maat van een regel, zonder wat de titel zelf al zegt ("Plantenbak 80 cm" hoeft niet nog eens "80 cm"). */
export const uitvoeringVan = (l) => [l.color, l.size].filter((v) => v && !String(l.title || '').toLowerCase().endsWith(` ${String(v).toLowerCase()}`));
/** Titel met die kleur en maat erachter. */
export const metUitvoering = (l) => [l.title, ...uitvoeringVan(l)].join(', ');
