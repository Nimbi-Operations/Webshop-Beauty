// Bedragen in de winkel, op één plek: "€ 4.890,00". Nederland en Duitsland schrijven punt en komma hetzelfde. De spatie
// na het euroteken is vast, zodat een bedrag nooit over twee regels valt (ook niet midden in een knop).
import { createElement } from 'react';
import { tNL } from '../../../i18n/tNL';
import { nieuw } from './vorm'; // een winkel met de vorige vorm houdt zijn bedragen en prijs zoals ze waren

const NL = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const euro = (v) => {
  if (v == null || v === '') return '';
  return nieuw() ? `€\u00a0${NL.format(Number(v))}` : `€ ${Number(v).toFixed(2).replace('.', ',')}`;
};

/** Nog geen uitvoering gekozen en de prijzen lopen uiteen: de laagste prijs (getoond met "vanaf", zoals op de kaart). Anders null. */
export function fromPriceOf(variants, chosen) {
  if (chosen) return null;
  const list = variants || []; const leverbaar = list.filter((v) => v.in_stock !== false);
  const prices = (leverbaar.length ? leverbaar : list).map((v) => Number(v.price)).filter((x) => Number.isFinite(x));
  return prices.length > 1 && Math.max(...prices) > Math.min(...prices) + 0.004 ? Math.min(...prices) : null;
}

/** Wat de productpagina als prijs toont: { price, list, from }. from: het is de laagste prijs, er is nog niets gekozen. */
export function toonPrijs(variants, chosen, base) {
  const laagste = nieuw() ? fromPriceOf(variants, chosen) : null;
  if (laagste != null) return { price: laagste, list: null, from: true };
  const v = chosen || base;
  return { price: v?.price, list: v?.list_price, from: false };
}

/** Op een kaart: er is ook een duurdere uitvoering, dus voor de prijs hoort "vanaf". */
export const vanafPrijs = (p) => Number(p?.price_max) > Number(p?.price) + 0.004;
/** Dat woord voor de prijs, in de nieuwe vorm. Zonder duurdere uitvoering komt er niets. */
export const Vanaf = ({ p }) => (nieuw() && vanafPrijs(p) ? createElement('small', { className: 'shop-vanaf' }, tNL("vanaf"), ' ') : null);

/** Een aantal met punten: 4.890. */
export const getal = (n) => (n == null ? '' : Number(n).toLocaleString('nl-NL'));

/** Laagste en hoogste prijs voor een productkaart, uit de uitvoeringen die er zijn. */
export function prijsBereik(variants) {
  const list = variants || []; const leverbaar = list.filter((v) => v.in_stock !== false);
  const prices = (leverbaar.length ? leverbaar : list).map((v) => Number(v.price)).filter((x) => Number.isFinite(x));
  return prices.length ? { price: Math.min(...prices), price_max: Math.max(...prices) } : { price: undefined };
}
