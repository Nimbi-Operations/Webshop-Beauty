// Vormgeving van knoppen, velden, kaarten en lijnen in de winkel, op één plek. Alles verwijst naar variabelen van het
// thema: front/vormCss.js zet per stijl de waarden, zodat winkelwagen, account, afrekenen en retour bij de rest passen.
// Een onderdeel dat een eigen knop of veld tekent, neemt deze stijlen over in plaats van ze over te typen.
//
// Twee vormen. Een winkel die een stijl kiest krijgt de nieuwe vorm: Nimbi zet dan
// layout.vorm op 2. Een winkel die al bestond heeft die waarde niet en blijft precies zoals hij was, ook met eigen
// kleuren of een eigen letter. Zijn waarden staan hier als "vorige vorm".

import { createElement, Fragment, forwardRef } from 'react';

/** Gebruikt dit thema de nieuwe vorm? */
export const nieuweVorm = (layout) => layout?.vorm === 2;
let aan = false;
/** De nieuwe vorm voor de winkel die nu in beeld is (gezet door zetVorm). */
export const nieuw = () => aan;
/** Element waarvan de soort per vorm verschilt: <Vak als={kies('div', 'span')}>. */
export const Vak = forwardRef(({ als, ...rest }, ref) => createElement(als, { ...rest, ref }));
/** Een vak eromheen dat alleen in de nieuwe vorm bestaat; in de vorige vorm staat de inhoud er direct. */
export const Blok = ({ children, ...rest }) => (aan ? createElement('div', { ...rest, children }) : createElement(Fragment, { children }));
/** Een waarde per vorm: kies(vorige, nieuwe). */
export const kies = (vorige, nieuwe) => (aan ? nieuwe : vorige);

export const INK = 'var(--shop-text, #111)';
export const SUB = 'var(--shop-muted, #6b7280)';
export const LINE = 'var(--shop-border, #e5e7eb)';
export const BG = 'var(--shop-surface, #fafafa)';
export const OK = 'var(--v-goed, #166534)';
export const RED = 'var(--v-fout, #991b1b)';
/** Scheidingslijn tussen regels en blokken: dikte en soort horen bij het thema. */
export const LIJN = 'var(--v-lijn, 1px solid var(--shop-border, #e5e7eb))';

const knop = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxSizing: 'border-box', textAlign: 'center', textDecoration: 'none', cursor: 'pointer',
  borderRadius: 'var(--v-knop-hoek, var(--shop-radius, 0))', fontWeight: 'var(--v-knop-dik, 600)', textTransform: 'var(--v-knop-vorm, none)', letterSpacing: 'var(--v-knop-spatie, normal)',
};
const btnNieuw = { ...knop, background: 'var(--v-knop, var(--shop-primary, #111))', color: 'var(--v-knop-tekst, var(--shop-button-text, #fff))', border: '1px solid var(--v-knop, var(--shop-primary, #111))', padding: '10px var(--v-knop-pad, 22px)', minHeight: 'var(--v-knop-hoog, 48px)', fontSize: 'var(--v-knop-maat, 15px)' };
const ghostNieuw = { ...knop, background: 'var(--v-stil, transparent)', color: INK, border: 'var(--v-stil-rand, 1px solid var(--shop-border, #e5e7eb))', padding: '8px 16px', minHeight: 44, fontSize: 'var(--v-stil-maat, 14px)' };
const inputNieuw = {
  width: '100%', boxSizing: 'border-box', borderStyle: 'solid', borderColor: 'var(--v-veld-kleur, var(--shop-border, #e5e7eb))', borderWidth: 'var(--v-veld-dikte, 1px)', borderRadius: 'var(--v-veld-hoek, var(--shop-radius, 0))',
  padding: 'var(--v-veld-pad, 10px 12px)', minHeight: 'var(--v-veld-hoog, 48px)', fontSize: 16, backgroundColor: 'var(--v-veld, var(--shop-bg, #fff))', color: INK,
};
const labelNieuw = { display: 'block', fontSize: 'var(--v-label-maat, 14px)', fontWeight: 'var(--v-label-dik, 600)', color: INK, margin: 0, padding: '0 0 6px' };
const linkNieuw = { background: 'none', border: 0, padding: 0, color: INK, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', fontSize: 'inherit', fontFamily: 'inherit' };
const cardNieuw = { border: 'var(--v-vlak-rand, 1px solid var(--shop-border, #e5e7eb))', borderTop: 'var(--v-vlak-boven, var(--v-vlak-rand, 1px solid var(--shop-border, #e5e7eb)))', borderRadius: 'var(--v-vlak-hoek, 0)', padding: 'var(--v-vlak-pad, 20px)', margin: '0 0 20px', background: 'var(--v-vlak, transparent)' };
const keuzeNieuw = { display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.45, cursor: 'pointer' };

// De vorige vorm van dezelfde onderdelen.
const hoek = 'var(--shop-radius, 0)'; const dun = `1px solid ${LINE}`; const vlak = 'var(--shop-bg, #fff)';
const btnVorig = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: hoek, padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghostVorig = { background: vlak, color: INK, border: dun, borderRadius: hoek, padding: '9px 14px', fontSize: 14, cursor: 'pointer' };
const inputVorig = { width: '100%', boxSizing: 'border-box', border: dun, padding: '10px 12px', fontSize: 16, background: vlak, color: INK };
const linkVorig = { background: 'none', border: 0, padding: 0, color: INK, textDecoration: 'underline', cursor: 'pointer', fontSize: 14 };

/** Knop, stille knop, veld, naam boven een veld en knop die eruitziet als een link. */
export let btn; export let ghost; export let input; export let label; export let linkBtn;
/** Dezelfde onderdelen in productrijen, reviews en vragen: in de vorige vorm een maat kleiner. */
export let btnRij; export let ghostRij; export let inputRij;
/** Op de pagina's voor retour, herroepen en service. linkTekst: een link midden in een zin. */
export let ghostDienst; export let inputDienst; export let linkTekst;
/** Blok met een formulier of een deel van een pagina erin, en een vinkje of keuzerondje met tekst ernaast. */
export let card; export let keuzeRegel;
/** Zet de vorm van de winkel die getekend wordt (ShopPage, vóór het tekenen). */
export function zetVorm(layout) {
  aan = nieuweVorm(layout);
  btn = kies(btnVorig, btnNieuw); ghost = kies(ghostVorig, ghostNieuw); input = kies(inputVorig, inputNieuw);
  label = kies({ display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' }, labelNieuw);
  linkBtn = kies(linkVorig, linkNieuw); linkTekst = kies({ ...linkVorig, fontSize: 'inherit', fontFamily: 'inherit' }, linkNieuw);
  btnRij = kies({ ...btnVorig, padding: '10px 16px', fontSize: 14 }, btnNieuw); ghostRij = kies({ ...ghostVorig, padding: '8px 12px' }, ghostNieuw); inputRij = kies({ ...inputVorig, padding: '9px 11px' }, inputNieuw);
  inputDienst = kies({ ...inputVorig, fontSize: 15 }, inputNieuw); // op een telefoon maakt de basis-css er 16 van
  ghostDienst = kies({ ...ghostVorig, textDecoration: 'none', display: 'inline-block' }, ghostNieuw);
  card = kies({ border: dun, padding: 16, marginBottom: 16, background: vlak }, cardNieuw);
  keuzeRegel = kies({ display: 'flex', gap: 8, fontSize: 14 }, keuzeNieuw);
}
zetVorm(null);
