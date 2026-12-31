// Donker thema: één schakelaar in het accountmenu die de hele app donker maakt.
//
// De app heeft duizenden vaste (lichte) kleuren in losse componenten, dus een
// kleurenpalet per component haalt nooit "overal donker". Daarom keert dit
// thema het werkvlak als geheel om (filter op <html>, zoals Dark Reader):
// licht wordt donker, tinten blijven gelijk (hue-rotate 180 na invert).
// Wat al donker is (zijbalk, menu's, palet, zwarte kopbalk) en beeld (foto,
// video, canvas) wordt teruggedraaid, zodat het er net zo uitziet als altijd.
// Nimbi Command is van zichzelf donker (data-nimbi-focus="dark"): daar doet
// het thema niets.
//
// Een filter op <html> maakt (anders dan op een ander element) geen nieuw
// anker voor position:fixed, dus modals en popovers blijven op hun plek.
// Eén stand per apparaat (localStorage), net als het bedragen-oogje.
// Eigen donker scherm binnen de app? Zet data-nd-behoud op de wortel.

import { useEffect, useSyncExternalStore } from 'react';
import { lsGet, lsSet } from './safeStorage';

const KEY = 'nimbi.donker';
const EVENT = 'nimbi:donker';

export function isDonker() {
  return lsGet(KEY) === '1';
}

export function zetDonker(aan) {
  lsSet(KEY, aan ? '1' : '0');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

export function wisselDonker() {
  zetDonker(!isDonker());
}

function abonneer(fn) {
  const opOpslag = (e) => { if (!e.key || e.key === KEY) fn(); };
  window.addEventListener(EVENT, fn);
  window.addEventListener('storage', opOpslag);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener('storage', opOpslag);
  };
}

/** Herrendert bij elke wissel (ook vanuit een ander tabblad). */
export function useDonker() {
  return useSyncExternalStore(abonneer, isDonker, () => false);
}

/** Business-root (MainApp): zet de klasse op <html> zolang er iemand ingelogd is. */
export function useDonkerThemaActief(actief = true) {
  const aan = useDonker();
  useEffect(() => {
    const root = document.documentElement;
    const op = !!(actief && aan);
    root.classList.toggle('nimbi-donker', op);
    const stop = op ? startDonkerVlakken() : null;
    return () => { root.classList.remove('nimbi-donker'); if (stop) stop(); };
  }, [actief, aan]);
}

// ── Donkere vlakken ────────────────────────────────────────────────────────
// Grote zwarte vlakken in een pagina (hero's, KPI-tegels, "Vooruitontvangen")
// zouden door het omkeren lichtgrijs worden. De scanner zoekt ze op (groot,
// achtergrond bijna zwart, niet doorzichtig) en zet data-nd-donker; de CSS legt
// er een laag overheen die alles daaronder precies terugdraait (backdrop-filter,
// kleuren blijven kloppen). Kleine zwarte knoppen en tabs blijven licht: op een
// donker scherm is dat juist de markering.
//
// Een ::after-laag vraagt een positie: is het vlak static, dan wordt het
// relative, maar alleen als geen absoluut gepositioneerd kind zich nu aan een
// voorouder buiten het vlak ophangt (dan blijft het vlak licht). Heeft het vlak
// al een eigen ::after, dan gebruiken we ::before; zijn beide bezet, overslaan.

const VLAK = 'data-nd-donker';
const NIET_SCANNEN = `${'.nzb-side,.nzb-pbar,.nzb-phone,.nzb-scrim,.nzb-pan[data-overlay],[data-zijbalk-menu],[data-zijbalk-palet],.nzm,.nzp-root,[data-nd-behoud]'},[data-blacktopbar]`;
const MIN_BREED = 160;
const MIN_HOOG = 56;

/** Bijna zwart en (bijna) dekkend: rgb(a) uit getComputedStyle. */
export function isDonkerVlakKleur(kleur) {
  const m = /rgba?\(([^)]+)\)/.exec(kleur || '');
  if (!m) return false;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return a >= 0.85 && (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.2;
}

const leeg = (c) => c === 'none' || c === 'normal' || c === '';

function hangtAbsBuiten(el) {
  for (const d of el.querySelectorAll('*')) {
    if (getComputedStyle(d).position === 'absolute' && d.offsetParent && !el.contains(d.offsetParent)) return true;
  }
  return false;
}

let overslaan = NIET_SCANNEN;

function bekijk(el) {
  if (el.closest(overslaan) || (el.parentElement && el.parentElement.closest(`[${VLAK}]`))) return;
  const had = el.hasAttribute(VLAK);
  if (el.offsetWidth < MIN_BREED || el.offsetHeight < MIN_HOOG) { if (had) el.removeAttribute(VLAK); return; }
  const cs = getComputedStyle(el);
  if (!isDonkerVlakKleur(cs.backgroundColor)) { if (had) el.removeAttribute(VLAK); return; }
  if (had) return;
  const laag = leeg(getComputedStyle(el, '::after').content) ? 'a' : leeg(getComputedStyle(el, '::before').content) ? 'b' : '';
  if (!laag) return;
  if (!cs.position || cs.position === 'static') {
    if (hangtAbsBuiten(el)) return;
    el.setAttribute(VLAK, `${laag}r`);
  } else {
    el.setAttribute(VLAK, laag);
  }
  // Binnen een teruggedraaid vlak nooit nog eens terugdraaien.
  el.querySelectorAll(`[${VLAK}]`).forEach((d) => d.removeAttribute(VLAK));
}

// ── Kleur met betekenis ────────────────────────────────────────────────────
// Omkeren maakt van rood op wit een bijna witte tint: de tint klopt nog, maar
// "fout" is niet meer te zien. De scanner zoekt daarom randen, tekst en smalle
// strepen op waarvan de kleur iets zegt en geeft ze in het donker een tint die
// na de omkering herkenbaar rood, oranje, groen of blauw is. Een veld zonder
// zo'n rand krijgt de gewone grijze veldrand.

const RAND = 'data-nd-rand';
const TEKST = 'data-nd-tekst';
const STREEP = 'data-nd-kleur';
const METEN = 'meet';
const STREEP_MAX = 14;
const ROOD_MAX = 120;

const ontleed = (kleur) => {
  const m = /rgba?\(([^)]+)\)/.exec(kleur || '');
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
};
const lichtheid = ({ r, g, b }) => {
  const f = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/** Wat een kleur zegt: 'fout', 'let_op', 'goed', 'info', of '' (grijs, zacht of paars). */
export function kleurBetekenis(kleur) {
  const k = ontleed(kleur);
  if (!k || k.a <= 0.5) return '';
  const max = Math.max(k.r, k.g, k.b);
  const verschil = max - Math.min(k.r, k.g, k.b);
  if (verschil <= 60) return '';
  const zesde = max === k.r ? ((k.g - k.b) / verschil + 6) % 6 : max === k.g ? (k.b - k.r) / verschil + 2 : (k.r - k.g) / verschil + 4;
  const tint = zesde * 60;
  if (tint < 15 || tint >= 335) return 'fout';
  if (tint < 70) return 'let_op';
  if (tint < 175) return 'goed';
  return tint < 245 ? 'info' : '';
}

function randBetekenis(cs) {
  const zijden = ['Top', 'Right', 'Bottom', 'Left']
    .filter((z) => parseFloat(cs[`border${z}Width`]) > 0 && cs[`border${z}Style`] !== 'none')
    .map((z) => kleurBetekenis(cs[`border${z}Color`]));
  return zijden.length && zijden.every((z) => z === zijden[0]) ? zijden[0] : '';
}

// Tekst die voor een lichte ondergrond gekozen is; lichte tekst staat op een zwarte
// knop, en die wordt in het donker juist licht.
function tekstBetekenis(el, cs) {
  if (el.parentElement && getComputedStyle(el.parentElement).color === cs.color) return '';
  const zegt = kleurBetekenis(cs.color);
  return zegt && lichtheid(ontleed(cs.color)) < 0.32 ? zegt : '';
}

// Een gevuld rood vlak met lichte tekst of een icoon (Verwijderen, een teller, een foutmelding)
// werd bijna wit en leek dan op de gewone hoofdknop. Het houdt zijn eigen kleur.
function isRoodVlak(el, cs) {
  if (kleurBetekenis(cs.backgroundColor) !== 'fout' || el.offsetHeight > ROOD_MAX) return false;
  const vlak = ontleed(cs.backgroundColor);
  const opschrift = ontleed(cs.color);
  return vlak.a >= 0.85 && lichtheid(vlak) < 0.3 && !!opschrift && lichtheid(opschrift) > 0.5
    && (!!el.textContent.trim() || el.matches('button,a,[role="button"]'));
}

// Een rode streep wordt helder rood; elke andere kleur (medewerker, soort) houdt zijn eigen tint.
function streepBetekenis(el, cs) {
  if (isRoodVlak(el, cs)) return 'rood';
  if (el.textContent.trim()) return '';
  const smal = Math.min(el.offsetWidth, el.offsetHeight);
  if (!(smal >= 1 && smal <= STREEP_MAX)) return '';
  const k = ontleed(cs.backgroundColor);
  if (!k || k.a <= 0.5 || Math.max(k.r, k.g, k.b) - Math.min(k.r, k.g, k.b) <= 60 || lichtheid(k) < 0.08) return '';
  if (kleurBetekenis(cs.backgroundColor) === 'fout') return 'fout';
  return el.childElementCount ? '' : 'eigen';
}

function markeerKleuren(els) {
  // Eerst alles op zijn eigen kleur, dan in een keer lezen, dan pas schrijven.
  els.forEach((el) => {
    if (el.matches(VELD)) el.setAttribute(RAND, METEN);
    else if (el.hasAttribute(RAND)) el.setAttribute(RAND, METEN);
    if (el.hasAttribute(TEKST)) el.setAttribute(TEKST, METEN);
    if (el.hasAttribute(STREEP)) el.setAttribute(STREEP, METEN);
  });
  els.map((el) => {
    if (el.closest(BUITEN_KLEUR)) return { el };
    const cs = getComputedStyle(el);
    const streep = streepBetekenis(el, cs);
    if (streep === 'eigen' || streep === 'rood') return { el, streep };
    const rand = randBetekenis(cs);
    // Blauw om het veld waar je in staat is focus, geen betekenis.
    return { el, rand: rand === 'info' && el === document.activeElement ? '' : rand, tekst: tekstBetekenis(el, cs), streep };
  }).forEach(({ el, rand, tekst, streep }) => {
    zet(el, RAND, rand);
    zet(el, TEKST, tekst);
    zet(el, STREEP, streep);
  });
}

function zet(el, naam, waarde) {
  if (waarde) { if (el.getAttribute(naam) !== waarde) el.setAttribute(naam, waarde); }
  else if (el.hasAttribute(naam)) el.removeAttribute(naam);
}

function scan(root) {
  if (!root || root.nodeType !== 1 || !root.isConnected) return;
  if (document.documentElement.getAttribute('data-nimbi-focus') === 'dark') return;
  const els = [root, ...root.querySelectorAll('*')];
  els.forEach(bekijk);
  markeerKleuren(els.filter((el) => el instanceof HTMLElement));
}

/** Start de scanner; geeft een stopfunctie terug (die ook alle markeringen weghaalt). ook: selector van wat in dit scherm licht moet blijven. */
export function startDonkerVlakken(ook = '') {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
  overslaan = ook ? `${NIET_SCANNEN},${ook}` : NIET_SCANNEN;
  const wacht = new Set();
  let timer = null;
  const verwerk = () => {
    timer = null;
    const lijst = [...wacht];
    wacht.clear();
    // Alleen de bovenste wortels: een kind van een andere wortel komt vanzelf mee.
    lijst.filter((n) => !lijst.some((m) => m !== n && m.contains(n))).forEach(scan);
  };
  const plan = (n) => {
    wacht.add(n);
    if (!timer) timer = setTimeout(verwerk, 150); // throttle: animaties wijzigen elke frame een style
  };
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => { if (n.nodeType === 1) plan(n); });
      else if (m.target === document.documentElement) plan(document.body);
      else if (m.target.nodeType === 1) plan(m.target);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'aria-invalid'] });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-nimbi-focus'] });
  const opResize = () => plan(document.body);
  // Een veld dat zijn rand via :focus kleurt, geeft bij verlaten geen wijziging door.
  const opVerlaten = (e) => { if (e.target instanceof HTMLElement && e.target.matches(VELD)) plan(e.target); };
  window.addEventListener('resize', opResize);
  document.addEventListener('focusout', opVerlaten);
  plan(document.body);
  return () => {
    mo.disconnect();
    window.removeEventListener('resize', opResize);
    document.removeEventListener('focusout', opVerlaten);
    if (timer) clearTimeout(timer);
    [VLAK, RAND, TEKST, STREEP].forEach((naam) => document.querySelectorAll(`[${naam}]`).forEach((d) => d.removeAttribute(naam)));
  };
}

// Geen overgangen in het donker thema: tussen Command (eigen donker, geen
// filter) en een andere tab wisselt de omkering in één frame; een vloeiende
// overgang van de filter of de schilkleur gaf daar juist een grijze flits.
//
// Omkeren: wit wordt #121212 en niet zwart, zodat vlakken en haarlijnen van elkaar
// los blijven (#e5e5e5 wordt #343434); tekst komt op #ebebeb, 's nachts niet fel.
// Eilanden en beeld krijgen vooraf de tegenbeweging, zodat ze na de omkering weer
// hun eigen kleur hebben. Beeld blijft iets gedimd.
const ROOT = 'html.nimbi-donker:not([data-nimbi-focus="dark"])';
const OM = 'invert(.9497) hue-rotate(180deg) brightness(1.55) brightness(.92)';
const TERUG = 'invert(.7927) hue-rotate(180deg) brightness(1.3321)';
const BEELD_TERUG = 'invert(.7488) hue-rotate(180deg) brightness(1.4101)';
const EILAND = '.nzb-side,.nzb-pbar,.nzb-phone,.nzb-scrim,.nzb-pan[data-overlay],[data-zijbalk-menu],[data-zijbalk-palet],.nzm,.nzp-root,[data-nd-behoud]';
// data-kleurvlak: een klein vlak waarvan de kleur zelf iets zegt (rood is buiten dienst).
// data-nd-kleur: een smalle streep, een stip of een rode knop, gevonden door de scanner.
// Rood krijgt eerst extra verzadiging: zonder wordt het bruin, met blijft witte tekst 4,5:1.
const ROOD = '[data-kleurvlak="rood"],[data-nd-kleur="rood"]';
const VLAK_KLEUR = `[data-kleurvlak],${ROOD}`;
const BEELD = 'img,video,canvas,picture,iframe,[data-nd-kleur="eigen"],[style*="background-image: url"]';
const BUITEN_KLEUR = `${EILAND},[data-nd-donker],[data-blacktopbar],[data-kleurvlak],picture,[style*="background-image: url"]`;
// Kleuren van voor de omkering; op het scherm worden ze rood, oranje, groen en blauw
// met minstens 4,5:1 op de donkere achtergrond.
export const BETEKENIS = { fout: '#ff8c7d', let_op: '#c89105', goed: '#46be87', info: '#5ab4ff' };
const VELD = 'input:not([type="checkbox"],[type="radio"],[type="range"],[type="color"]),select,textarea';

// Randen die alleen in het donker nodig zijn: om zwarte vlakken en meldingen, langs
// de zijbalk, en om invoervelden (3:1 op de achtergrond). Een veld met een foutrand of
// een andere rand die iets zegt houdt die kleur, ook met de cursor erin.
export const DONKER_CSS = `
${ROOT}{filter:${OM};background:#fff}
${ROOT} :is(${EILAND}){filter:${TERUG}}
${ROOT} :is(${BEELD}):not(:is(${EILAND},[data-nd-donker],[data-blacktopbar],${VLAK_KLEUR}) *):not(picture *){filter:${BEELD_TERUG}}
${ROOT} :is(${VLAK_KLEUR}):not(:is(${EILAND},[data-nd-donker],[data-blacktopbar],${VLAK_KLEUR}) *){filter:${TERUG}}
${ROOT} :is(${ROOD}):not(:is(${EILAND},[data-nd-donker],[data-blacktopbar],${VLAK_KLEUR}) *){filter:saturate(1.8) ${TERUG}}
${ROOT} [data-nd-donker$="r"]{position:relative}
${ROOT} [data-nd-donker^="a"]::after,${ROOT} [data-nd-donker^="b"]::before{content:"";position:absolute;inset:0;pointer-events:none;-webkit-backdrop-filter:${TERUG};backdrop-filter:${TERUG}}
${ROOT} [data-blacktopbar]{position:relative}
${ROOT} [data-blacktopbar]::after{content:"";position:absolute;inset:0;background:#fff;mix-blend-mode:difference;pointer-events:none;z-index:3}
${ROOT} [data-nd-donker]{outline:1px solid #dedede}
${ROOT} [data-melding]{outline:1px solid #cdcdcd}
${ROOT} .nzb-side{box-shadow:1px 0 0 #3a3a3a}
${ROOT} :is([data-nd-rand="meet"],[data-nd-tekst="meet"],[data-nd-kleur="meet"]){transition:none!important}
${Object.entries(BETEKENIS).map(([naam, kleur]) => `${ROOT} [data-nd-rand="${naam}"]{border-color:${kleur}!important}
${ROOT} :is(${VELD})[data-nd-rand="${naam}"]:focus{box-shadow:0 0 0 1px ${kleur}!important}
${ROOT} [data-nd-tekst="${naam}"]{color:${kleur}!important}`).join('\n')}
${ROOT} [data-nd-kleur="fout"]{background:${BETEKENIS.fout}!important}
${ROOT} :is(${VELD}):not(:focus,[data-nd-rand]):not(:is(${EILAND},[data-nd-donker],[data-blacktopbar]) *){border-color:#b8b8b8!important}
html.nimbi-donker .nimbi-shell,html.nimbi-donker .nimbi-shell>div>div{transition:none!important}
`;
