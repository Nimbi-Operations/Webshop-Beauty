// Stijl Beauty en verzorging (layout 'beauty'): pure hulpjes voor kaarten, productpagina, categoriekop en secties.
// Geen API-verzoeken, geen DOM: los te testen (beautyKit.test.js). Inhoud en prijs per 100 ml/g, kenmerken uit de
// feed (huidtype, finish, ingrediënten...), het kruimelpad uit de categorieboom en kortingen.

import { tNL, tNLt } from '../../../i18n/tNL';

const KEYS = ['header', 'card_style', 'product_page', 'category_header', 'footer'];
/** Gebruikt het thema iets van de stijl Beauty? (dan komt de CSS uit beautyCss.js in de pagina) */
export const usesBeauty = (layout = {}) => KEYS.some((k) => layout?.[k] === 'beauty');

const uniq = (list) => [...new Set((Array.isArray(list) ? list : []).map((x) => String(x ?? '').trim()).filter(Boolean))];
const toUnit = (n, u) => {
  if (u === 'l') return { amount: n * 1000, unit: 'ml' };
  if (u === 'cl') return { amount: n * 10, unit: 'ml' };
  if (u === 'kg') return { amount: n * 1000, unit: 'g' };
  return { amount: n, unit: u };
};
/**
 * Inhoud uit een maat of kenmerk: "50 ml", "3,5 g", "1 l", "5 x 2 ml" → { amount, unit } in ml of g.
 * Iets anders ("2 delen", "One size") → null.
 */
export function parseVolume(v) {
  const s = String(v ?? '').trim().toLowerCase().replace(/,/g, '.');
  let m = /^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(ml|cl|l|g|kg)$/.exec(s);
  if (m) return toUnit(Number(m[1]) * Number(m[2]), m[3]);
  m = /^(\d+(?:\.\d+)?)\s*(ml|cl|l|g|kg)$/.exec(s);
  return m && Number(m[1]) > 0 ? toUnit(Number(m[1]), m[2]) : null;
}

/**
 * Prijs per 100 ml of 100 g (eenheidsprijs). Bij een kleine inhoud (onder 15 ml/g, zoals een lippenstift) zegt dat
 * weinig: dan null. → { value, unit }
 */
export function unitPrice(price, volume) {
  const p = Number(price);
  if (!volume || !(p > 0) || !(volume.amount >= 15)) return null;
  return { value: Math.round((p / volume.amount) * 10000) / 100, unit: volume.unit };
}
/** "€ 90,00 per 100 ml" (money: prijs in de gekozen valuta). */
export const unitPriceText = (u, money) => (u ? tNLt`${money(u.value)} per 100 ${u.unit}` : null);

/** Kortingspercentage uit prijs en oude prijs (de lijst geeft niet altijd sale_pct). 0 = geen korting. */
export function salePct(price, list) {
  const p = Number(price); const l = Number(list);
  if (!(l > 0) || !(p >= 0) || l <= p + 0.004) return 0;
  return Math.max(1, Math.round((1 - p / l) * 100));
}

/**
 * Regel onder de naam op een kaart: de inhoud ("50 ml", of "30, 50 en 100 ml" bij meerdere), anders het aantal maten.
 * Tinten staan er apart onder (cardShades).
 */
export function cardVolume(p) {
  const sizes = uniq(p?.sizes);
  if (!sizes.length) return null;
  if (sizes.length === 1) return sizes[0];
  const vols = sizes.map(parseVolume);
  if (vols.every(Boolean) && vols.every((v) => v.unit === vols[0].unit) && sizes.every((s) => /\s*(ml|g)$/i.test(s))) {
    const nums = sizes.map((s) => s.replace(/\s*(ml|g)$/i, ''));
    return tNLt`${nums.slice(0, -1).join(', ')} en ${nums[nums.length - 1]} ${vols[0].unit}`;
  }
  return tNLt`${sizes.length} maten`;
}

/** Naam van de keuze op de productpagina. */
export const keuzeNaam = () => tNL("Inhoud");

/** Eenheidsprijs op een kaart: alleen bij één inhoud (anders verschilt hij per maat). */
export function cardUnitPrice(p) {
  const sizes = uniq(p?.sizes);
  return sizes.length === 1 ? unitPrice(p?.price, parseVolume(sizes[0])) : null;
}

// Labels op een kaart: korting en bijna uitverkocht (geen label nieuw op alles: dat zegt in een nieuwe winkel niets).
export function cardFlags(p) {
  const out = [];
  const pct = Number(p?.sale_pct) || salePct(p?.price, p?.list_price);
  if (pct || p?.has_sale) out.push({ kind: 'sale', label: pct ? `−${pct}%` : tNL("Sale") });
  if (p?.in_stock === false) out.push({ kind: 'out', label: tNL("Uitverkocht") });
  else if ((p?.badges || []).some((b) => b?.kind === 'low_stock')) out.push({ kind: 'low', label: tNL("Bijna uitverkocht") });
  return out;
}

/** Waarde van een kenmerk uit de feed, ook als de sleutel een voorvoegsel heeft ("additional.huidtype"). */
export function attrGet(attrs, key) {
  const want = String(key).toLowerCase();
  for (const [k, v] of Object.entries(attrs || {})) {
    if (String(k).toLowerCase().split(/[.:/]/).pop().trim() === want && v != null && typeof v !== 'object' && String(v).trim()) return String(v).trim();
  }
  return null;
}
// Kenmerken die de productpagina zelf een plek geeft (niet nog eens in de lijst met overige kenmerken).
export const BEAUTY_FACT_KEYS = ['huidtype', 'behoefte', 'werkstof', 'vrij_van', 'haartype', 'geurfamilie', 'finish', 'dekking'];
export const BEAUTY_TEXT_KEYS = ['gebruik', 'ingredienten', 'geurnoten'];
export const BEAUTY_META_KEYS = ['textuur', 'inhoud'];
const FACT_LABEL = () => ({ huidtype: tNL("Huidtype"), behoefte: tNL("Behoefte"), werkstof: tNL("Bevat"), vrij_van: tNL("Zonder"), haartype: tNL("Haartype"),
  geurfamilie: tNL("Geurfamilie"), finish: tNL("Finish"), dekking: tNL("Dekking") });
const FACT_FILTERS = ['huidtype', 'behoefte', 'werkstof', 'vrij_van', 'haartype', 'geurfamilie'];
/** Korte feiten onder de prijs: [{ key, label, value, filter }] (filter: het kenmerk is een filter in de winkel). */
export function beautyFacts(attrs) {
  const L = FACT_LABEL();
  return BEAUTY_FACT_KEYS.map((key) => ({ key, label: L[key], value: attrGet(attrs, key), filter: FACT_FILTERS.includes(key) }))
    .filter((x) => x.value);
}
/** Regel onder de titel: textuur en inhoud ("Balsem, 3,5 g"); een gekozen maat gaat voor de inhoud uit de feed. */
export function metaLine(attrs, chosenSize = null) {
  const vol = chosenSize && parseVolume(chosenSize) ? chosenSize : attrGet(attrs, 'inhoud');
  return [attrGet(attrs, 'textuur'), vol].filter(Boolean).join(', ') || null;
}
/** Kenmerken die nergens anders staan (voor de lijst Details). */
export function otherAttributes(shown) {
  const skip = new Set([...BEAUTY_FACT_KEYS, ...BEAUTY_TEXT_KEYS, ...BEAUTY_META_KEYS]);
  return (shown || []).filter(([k]) => !skip.has(String(k).toLowerCase().split(/[.:/]/).pop().trim()));
}
/** INCI-lijst als losse ingrediënten (komma's, niet binnen haakjes). */
export function splitIngredients(text) {
  const out = []; let depth = 0; let cur = '';
  for (const ch of String(text || '')) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim().replace(/\.$/, ''));
  return out;
}

/** Link naar de winkel gefilterd op een kenmerk: /producten?kenmerk=huidtype=Droge%20huid */
export const attrHref = (key, value) => `/producten?kenmerk=${encodeURIComponent(`${key}=${value}`)}`;

/**
 * Weg naar een categorie in de boom (hoofdletters maken niet uit): [knoop, ...]. Niet gevonden → null.
 * Ook bruikbaar als de winkel een andere boom heeft dan de feedpaden (dan alleen de titel uit het pad).
 */
export function findTrail(tree, path) {
  const want = String(path || '').split('>').map((x) => x.trim().toLowerCase()).filter(Boolean).join(' > ');
  if (!want) return null;
  const walk = (nodes, trail) => {
    for (const n of nodes || []) {
      const p = String(n.path || '').toLowerCase();
      const t = [...trail, n];
      if (p === want) return t;
      if (want.startsWith(`${p} > `)) { const f = walk(n.children, t); if (f) return f; }
    }
    return null;
  };
  return walk(tree, []);
}
/** Laatste stuk van een categoriepad ("Make-up > Teint" → "Teint"). */
export const lastPart = (path) => String(path || '').split('>').map((x) => x.trim()).filter(Boolean).pop() || '';

// ── Huidtest, routines en ingrediënten ────────────────────────────────────────
// Kenmerken (Webshop > Kenmerken) die deze stijl leest. behoefte: de rij in de kop, de tabs bij de routines en vraag 2
// van de huidtest; werkstof: het register A tot Z en "Bevat"; vrij_van: "Zonder"; huidtype: chips op de kaart.
export const BTY_KEYS = Object.freeze({ need: 'behoefte', skin: 'huidtype', active: 'werkstof', free: 'vrij_van' });

/** "Zo gebruik je het": de gebruikstekst uit de feed in stappen (een zin per stap). */
export function usageSteps(text) {
  const t = String(text || '').trim();
  if (!t) return [];
  return t.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/).map((x) => x.trim()).filter(Boolean);
}

/** Groepen voor een register A tot Z: [{ letter, items }]; Aloë staat onder A, cijfers onder #. */
export function azGroups(values, nameOf = (x) => x) {
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const map = new Map();
  for (const v of values || []) {
    const name = String(nameOf(v) || '').trim();
    if (!name) continue;
    const c = plain(name).charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(c) ? c : '#';
    if (!map.has(letter)) map.set(letter, []);
    map.get(letter).push(v);
  }
  return [...map.entries()].sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
    .map(([letter, items]) => ({ letter, items: items.sort((a, b) => plain(nameOf(a)).localeCompare(plain(nameOf(b)), 'nl')) }));
}

/** Variant die een routine in de winkelwagen legt: de kleinste inhoud die te bestellen is. */
export function smallestOrderable(variants) {
  const ok = (variants || []).filter((v) => v && v.in_stock !== false && v.sku_ref);
  return [...ok].sort((a, b) => (parseVolume(a.size)?.amount ?? Infinity) - (parseVolume(b.size)?.amount ?? Infinity))[0] || null;
}

// Huidtest: antwoord op vraag 1 → huidtype uit de feed (reserve als er voor de behoefte niets is).
export const SKIN_FEEL = Object.freeze({ strak: 'Droge huid', glimt: 'Vette huid', tzone: 'Gecombineerde huid', rustig: 'Normale huid' });
/**
 * Uitkomst van de huidtest: welke behoefte, welk huidtype, alleen zonder parfum, en hoeveel stappen.
 * answers: { feel, need, react, time }; stepCount: aantal stappen van de routine in de sectie.
 */
export function skinTestPlan(answers = {}, stepCount = 3) {
  const n = Math.max(1, Number(stepCount) || 3);
  const keep = answers.time === 'kort' && n > 2 ? [0, n - 1] : Array.from({ length: n }, (_, i) => i);
  return { need: answers.need || null, skin: SKIN_FEEL[answers.feel] || null, gentle: answers.react === 'vaak', steps: keep };
}

// Uitleg bij ingrediënten (INCI-naam, kleine letters, begin van de naam): soort stof en wat het is. Geen beloftes over
// wat het met je huid doet; alleen wat de stof is en waarom hij in een product zit.
const INCI = () => [
  ['aqua', tNL("Water"), tNL("De basis van de meeste crèmes en gels. Hierin lossen de andere stoffen op.")],
  ['rosa damascena flower water', tNL("Bloemenwater"), tNL("Water dat overblijft bij het stomen van rozenblaadjes.")],
  ['glycerin', tNL("Bevochtiger"), tNL("Trekt water aan. Gemaakt uit plantaardige olie.")],
  ['niacinamide', tNL("Vitamine"), tNL("Een vorm van vitamine B3, lost op in water.")],
  ['sodium hyaluronate', tNL("Bevochtiger"), tNL("Zout van hyaluronzuur, een stof die water bindt. Geeft een serum de gelachtige textuur.")],
  ['hydrolyzed sodium hyaluronate', tNL("Bevochtiger"), tNL("Hyaluronzuur in kleinere stukjes.")],
  ['ascorbic acid', tNL("Vitamine"), tNL("Zuivere vitamine C. Gevoelig voor licht en lucht, daarom in een donker flesje.")],
  ['ferulic acid', tNL("Plantenzuur"), tNL("Komt voor in granen en wordt vaak samen met vitamine C gebruikt.")],
  ['tocopherol', tNL("Vitamine"), tNL("Vitamine E. Houdt de oliën in het product langer goed.")],
  ['panthenol', tNL("Vitamine"), tNL("Provitamine B5, lost op in water.")],
  ['squalane', tNL("Olie"), tNL("Lichte olie uit olijven of suikerriet. Voelt niet vet aan.")],
  ['butyrospermum parkii', tNL("Plantenboter"), tNL("Sheaboter, uit de noten van de sheaboom. Vast bij kamertemperatuur.")],
  ['theobroma cacao', tNL("Plantenboter"), tNL("Cacaoboter, uit de bonen van de cacaoboom.")],
  ['caprylic/capric triglyceride', tNL("Olie"), tNL("Lichte olie uit kokos. Maakt een crème smeuïg.")],
  ['helianthus annuus', tNL("Olie"), tNL("Zonnebloemolie.")],
  ['simmondsia chinensis', tNL("Plantenwas"), tNL("Jojoba, een vloeibare was uit de zaden van de jojobastruik.")],
  ['rosa canina', tNL("Olie"), tNL("Olie uit de zaden van de rozenbottel.")],
  ['argania spinosa', tNL("Olie"), tNL("Arganolie, uit de pitten van de arganboom.")],
  ['cocos nucifera', tNL("Olie"), tNL("Kokosolie.")],
  ['prunus amygdalus', tNL("Olie"), tNL("Amandelolie.")],
  ['prunus armeniaca', tNL("Olie"), tNL("Olie uit abrikozenpitten.")],
  ['sesamum indicum', tNL("Olie"), tNL("Sesamolie.")],
  ['ricinus communis', tNL("Olie"), tNL("Ricinusolie. Geeft lippenstift en gloss hun glans.")],
  ['cetearyl alcohol', tNL("Vetalcohol"), tNL("Wasachtige stof die een crème dikker maakt. Iets anders dan de alcohol in parfum.")],
  ['cetyl alcohol', tNL("Vetalcohol"), tNL("Wasachtige stof die een crème of conditioner dikker maakt.")],
  ['alcohol denat', tNL("Alcohol"), tNL("Ethanol, de drager van een geur. Verdampt snel.")],
  ['parfum', tNL("Geurstof"), tNL("Mengsel van geurstoffen. De samenstelling staat niet los op de verpakking.")],
  ['linalool', tNL("Geurstof"), tNL("Geurstof die van nature in planten zit. Staat vanaf een kleine hoeveelheid apart op het etiket.")],
  ['limonene', tNL("Geurstof"), tNL("Geurstof uit citrusschil. Staat vanaf een kleine hoeveelheid apart op het etiket.")],
  ['citronellol', tNL("Geurstof"), tNL("Geurstof uit rozen en geraniums. Staat vanaf een kleine hoeveelheid apart op het etiket.")],
  ['geraniol', tNL("Geurstof"), tNL("Geurstof uit rozen en geraniums. Staat vanaf een kleine hoeveelheid apart op het etiket.")],
  ['coumarin', tNL("Geurstof"), tNL("Geurstof met een geur van hooi en vanille. Staat vanaf een kleine hoeveelheid apart op het etiket.")],
  ['phenoxyethanol', tNL("Conserveermiddel"), tNL("Houdt een geopend product vrij van bacteriën en schimmels.")],
  ['sodium benzoate', tNL("Conserveermiddel"), tNL("Houdt een geopend product vrij van bacteriën en schimmels.")],
  ['potassium sorbate', tNL("Conserveermiddel"), tNL("Houdt een geopend product vrij van schimmels.")],
  ['chlorphenesin', tNL("Conserveermiddel"), tNL("Houdt een geopend product vrij van bacteriën en schimmels.")],
  ['ethylhexylglycerin', tNL("Hulpstof"), tNL("Werkt samen met het conserveermiddel.")],
  ['citric acid', tNL("Zuurregelaar"), tNL("Citroenzuur. Stelt de zuurgraad van het product in.")],
  ['sodium hydroxide', tNL("Zuurregelaar"), tNL("Stelt de zuurgraad in. Na het mengen is het geneutraliseerd.")],
  ['xanthan gum', tNL("Verdikker"), tNL("Gom uit gefermenteerde suiker. Maakt een gel dikker.")],
  ['carbomer', tNL("Verdikker"), tNL("Maakt van water een heldere gel.")],
  ['dimethicone', tNL("Siliconen"), tNL("Geeft een gladde, zijdeachtige laag.")],
  ['cyclopentasiloxane', tNL("Siliconen"), tNL("Vluchtige siliconen: verdampen na het aanbrengen.")],
  ['isododecane', tNL("Oplosmiddel"), tNL("Vluchtige olie die snel verdampt. Daardoor droogt een vloeibare lippenstift mat op.")],
  ['propanediol', tNL("Oplosmiddel"), tNL("Helpt andere stoffen oplossen. Meestal uit maïs.")],
  ['butylene glycol', tNL("Oplosmiddel"), tNL("Helpt andere stoffen oplossen en trekt water aan.")],
  ['pentylene glycol', tNL("Oplosmiddel"), tNL("Helpt andere stoffen oplossen en trekt water aan.")],
  ['hexylene glycol', tNL("Oplosmiddel"), tNL("Helpt andere stoffen oplossen.")],
  ['talc', tNL("Mineraal"), tNL("Fijngemalen mineraal dat poeder zacht en smeerbaar maakt.")],
  ['mica', tNL("Mineraal"), tNL("Mineraal in dunne schilfers dat licht weerkaatst.")],
  ['silica', tNL("Mineraal"), tNL("Fijn poeder van kiezelzuur. Maakt een product minder glanzend.")],
  ['kaolin', tNL("Klei"), tNL("Witte klei. Neemt vet op.")],
  ['bentonite', tNL("Klei"), tNL("Kleisoort die water opneemt en opzwelt.")],
  ['montmorillonite', tNL("Klei"), tNL("Groene klei. Neemt vet op.")],
  ['maris sal', tNL("Mineraal"), tNL("Zeezout.")],
  ['sodium chloride', tNL("Verdikker"), tNL("Keukenzout. Maakt shampoo en douchegel dikker.")],
  ['sucrose', tNL("Suiker"), tNL("Gewone suiker. Vormt de korrels in een scrub.")],
  ['mel', tNL("Honing"), tNL("Honing.")],
  ['cera alba', tNL("Was"), tNL("Bijenwas.")],
  ['copernicia cerifera', tNL("Plantenwas"), tNL("Carnaubawas, uit de bladeren van een palm.")],
  ['euphorbia cerifera', tNL("Plantenwas"), tNL("Candelillawas, uit een woestijnplant.")],
  ['avena sativa', tNL("Plantenextract"), tNL("Haver.")],
  ['oryza sativa', tNL("Plantenextract"), tNL("Rijst, hier als fijn poeder.")],
  ['centella asiatica', tNL("Plantenextract"), tNL("Extract van centella, ook tijgergras genoemd.")],
  ['madecassoside', tNL("Plantenextract"), tNL("Stof uit de plant centella.")],
  ['bakuchiol', tNL("Plantenextract"), tNL("Stof uit de zaden van de babchi-plant.")],
  ['caffeine', tNL("Plantenextract"), tNL("Cafeïne, uit koffie of thee.")],
  ['camellia sinensis', tNL("Plantenextract"), tNL("Groene thee.")],
  ['cucumis sativus', tNL("Plantenextract"), tNL("Komkommer.")],
  ['aloe barbadensis', tNL("Plantensap"), tNL("Sap uit het blad van de aloë vera.")],
  ['allantoin', tNL("Hulpstof"), tNL("Stof die ook in smeerwortel zit, meestal gemaakt.")],
  ['sodium cocoyl glutamate', tNL("Reinigend"), tNL("Mild wasmiddel uit kokosolie en suiker.")],
  ['coco-glucoside', tNL("Reinigend"), tNL("Mild wasmiddel uit kokosolie en suiker.")],
  ['sodium cocoyl isethionate', tNL("Reinigend"), tNL("Wasmiddel uit kokosolie dat zacht schuimt.")],
  ['sodium laureth sulfate', tNL("Reinigend"), tNL("Wasmiddel dat veel schuimt en vet oplost.")],
  ['cocamidopropyl betaine', tNL("Reinigend"), tNL("Wasmiddel uit kokosolie, maakt het schuim romiger.")],
  ['behentrimonium chloride', tNL("Verzorgend"), tNL("Hecht aan het haar, zodat het makkelijker ontwart.")],
  ['cetrimonium chloride', tNL("Verzorgend"), tNL("Hecht aan het haar, zodat het makkelijker ontwart.")],
  ['polyquaternium', tNL("Verzorgend"), tNL("Hecht aan het haar en houdt de vorm van krullen vast.")],
  ['hydrolyzed wheat protein', tNL("Proteïne"), tNL("Tarwe-eiwit in kleine stukjes.")],
  ['hydrolyzed rice protein', tNL("Proteïne"), tNL("Rijst-eiwit in kleine stukjes.")],
  ['ci ', tNL("Kleurstof"), tNL("Kleurstof met een nummer uit de internationale kleurenlijst (Colour Index).")],
];
/** Uitleg bij een ingrediënt uit de INCI-lijst: { kind, text } of null als het niet in de lijst staat. */
export function inciInfo(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  const hit = INCI().find(([k]) => n.startsWith(k));
  return hit ? { kind: hit[1], text: hit[2] } : null;
}

// Foto's op maat: eigen bestanden (/api/files/...) levert de server ook verkleind via /api/beeld/<breedte>/<sleutel>
// (vaste breedtes). De browser kiest met srcset en sizes de kleinste die scherp blijft. Een foto van elders gaat
// ongewijzigd door.
const BEELD_BREEDTES = [160, 320, 480, 640, 960, 1280, 1920];
const EIGEN_BEELD = /^((?:https?:\/\/[^/\s?#]+)?)\/api\/files\/([A-Za-z0-9/_.-]+\.(?:jpe?g|png|webp|avif))$/i;
/** img-attributen { sizes, srcSet, src } voor een foto; null zonder bruikbare URL.
 *  Volgorde telt: React 18 zet attributen in deze volgorde, en WebKit begint het origineel (src) al te laden als src
 *  vóór srcset, sizes en loading staat. Zet loading daarom ook vóór deze attributen in de JSX. */
export function imgAttrs(url, sizes) {
  if (typeof url !== 'string' || !url) return null;
  const m = EIGEN_BEELD.exec(url);
  if (!m) return { src: url };
  return { sizes, srcSet: BEELD_BREEDTES.map((w) => `/api/beeld/${w}/${m[2]} ${w}w`).join(', '), src: url };
}
/** sizes voor een productkaart: twee naast elkaar op de telefoon (in een productrij iets breder), drie of vier daarboven. */
export const CARD_SIZES = '(max-width:640px) 52vw, (max-width:1000px) 34vw, 340px';
