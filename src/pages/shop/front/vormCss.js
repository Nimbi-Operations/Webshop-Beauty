// De vorm van binnenpagina's en gedeelde blokken: winkelwagen, afrekenen, account, retour, service, lege pagina's en
// productrijen. De regels staan hier één keer; een stijl geeft alleen zijn eigen waarden (--v-…) en een paar regels die
// bij hem horen. Warenhuis en High-end staan hieronder, de stijlen per branche in hun eigen bestand (front/<stijl>Css.js).
// front/vorm.js is de andere helft: dezelfde waarden voor onderdelen die hun stijl in de code zetten.

/** Waarden van de standaardstijl. Elke stijl mag er een deel van vervangen. */
import { BASE_PATH } from '../../../config.js';

const BASIS = {
  // ruimte naast de pagina: gelijk aan die van de kop en de voet van de stijl, zodat alles op één lijn begint
  rand: '16px', 'rand-buiten': '0px',
  // paginakop en tussenkoppen
  kop: 'clamp(30px,3.6vw,44px)', 'kop-dik': 700, 'kop-spatie': '-.02em', 'kop-vorm': 'none', 'kop-rek': 'normal', 'kop-regel': 1.08, 'kop-letter': 0.6, 'kop-onder': 'clamp(20px,2.6vw,32px)',
  kop2: '21px', 'kop2-dik': 700, 'kop2-spatie': '-.01em', 'kop2-vorm': 'none', kop3: '17px',
  // vlakken (formulier, blok) en het overzicht van de bestelling
  vlak: 'transparent', 'vlak-rand': '1px solid var(--shop-border)', 'vlak-hoek': 'min(var(--shop-radius),12px)', 'vlak-pad': 'clamp(18px,2.4vw,28px)',
  bon: 'var(--shop-surface)', 'bon-rand': '0', 'bon-hoek': 'min(var(--shop-radius),12px)', 'bon-pad': 'clamp(20px,2.4vw,30px)',
  // velden en knoppen
  veld: 'var(--shop-bg)', 'veld-dikte': '1px', 'veld-hoek': 'min(var(--shop-radius),12px)', 'veld-hoog': '48px', 'veld-pad': '10px 14px',
  'knop-hoog': '50px', 'knop-dik': 600, 'knop-pad': '24px', 'knop-maat': '15px',
  // productfoto's en labels in rijen
  foto: 'var(--shop-surface)', 'foto-verh': '4/5', 'foto-hoek': 'min(var(--shop-radius),16px)', 'foto-lucht': '8%', 'foto-pas': 'contain', 'foto-meng': 'multiply', kaart: '210px', 'kaart-naam': '15px', 'kaart-dik': 500,
  'merk-bg': 'var(--shop-bg)', 'merk-tekst': 'var(--shop-text)', 'merk-hoek': 'min(var(--shop-radius),999px)', 'merk-rand': '1px solid var(--shop-border)',
  mand: '92px', 'mand-verh': 1,
};
const zet = (waarden) => Object.entries(waarden).map(([k, v]) => `--v-${k}:${v}`).join(';');
/** Eigen waarden van een stijl. */
export const vormWaarden = (s, waarden) => `${s}{${zet(waarden)}}`;

/**
 * Bon in de hoofdkleur van de winkel: tekst en achtergrond wisselen om. Alles erin (velden, knoppen, lijnen) volgt vanzelf,
 * want het gebruikt dezelfde variabelen; het contrast klopt omdat knoptekst op hoofdkleur al gecontroleerd is.
 */
export const bonOmgekeerd = (s) => `${s} .shop-bon{--shop-text:var(--v-r-licht);--shop-muted:var(--v-r-licht);--shop-bg:var(--v-r-hoofd);--shop-surface:var(--v-r-hoofd);--shop-primary:var(--v-r-licht);--shop-button-text:var(--v-r-hoofd);`
  + '--shop-accent:var(--v-r-licht);--shop-border:color-mix(in srgb,var(--v-r-licht) 38%,var(--v-r-hoofd));--v-goed:var(--v-r-licht);--v-fout:var(--v-r-licht);--v-bon:var(--v-r-hoofd);--v-veld:var(--v-r-hoofd)}';

/** Standaard: de opening. Een grote kop los op het wit, met drie producten uit de winkel ernaast: één groot, twee klein. */
function standaard(s) {
  const naast = `${s} .shop-etalage>.shop-uitstal`;
  return `${s} .shop-promo[data-los]{grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(24px,4vw,56px);min-height:0;margin-top:clamp(24px,3vw,40px)}${s} .shop-promo[data-los] .shop-promo-in{padding:0 0 4px}`
    + `${s} .shop-promo[data-los] .shop-kop{font-size:clamp(38px,5.2vw,66px);line-height:1;letter-spacing:-.035em}${s} .shop-promo[data-los]>img{max-height:clamp(380px,38vw,500px)}`
    + `${s} .shop-etalage{display:grid;grid-template:minmax(0,1fr) minmax(0,1fr)/minmax(0,1.6fr) minmax(0,1fr);gap:12px;height:clamp(380px,38vw,500px);box-sizing:border-box}${s} .shop-promo:not([data-los]) .shop-etalage{padding:clamp(16px,2vw,28px)}`
    + `${naast}{min-height:0;background:var(--v-foto);color:var(--shop-text)}${naast}:first-child{grid-row:1/-1}${naast} img{padding:22px 22px 92px;mix-blend-mode:var(--v-foto-meng)}`
    + `${naast} .shop-uitstal-naam{left:16px;right:16px;bottom:38px;font-size:14px}${naast} .shop-wcard-prijs{left:16px;right:auto;bottom:14px;font-weight:700}`
    + `${naast}:not(:first-child) img{padding:14px 14px 86px}${naast}:not(:first-child) .shop-uitstal-naam b{display:none}${naast}:not(:first-child) .shop-uitstal-naam>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal}`
    + `@media (max-width:760px){${s} .shop-promo[data-los]{grid-template-columns:minmax(0,1fr)}${s} .shop-etalage{height:auto;grid-template:300px 212px/minmax(0,1fr) minmax(0,1fr)}${naast}:first-child{grid-area:1/1/2/-1}}`;
}

function warenhuis(s) {
  return vormWaarden(s, {
    'kop-letter': 0.5, kop: 'clamp(38px,6vw,88px)', 'kop-dik': 850, 'kop-spatie': '-.055em', 'kop-regel': 0.9, 'kop-onder': 'clamp(24px,3vw,44px)', kop2: 'clamp(23px,2.1vw,30px)', 'kop2-dik': 850, 'kop2-spatie': '-.04em', tegel: 'clamp(19px,2.1vw,30px)', 'tegel-dik': 850,
    'vlak-rand': '0', 'vlak-boven': '3px solid var(--shop-text)', 'vlak-hoek': 0, 'vlak-pad': '20px 0 8px', 'bon-hoek': 0, 'bon-pad': 'clamp(22px,2.6vw,36px)',
    'veld-hoek': 0, 'veld-hoog': '52px', 'knop-hoog': '56px', 'knop-dik': 700, 'knop-maat': '16px', 'stil-rand': '1px solid var(--shop-text)',
    foto: '#fff', 'foto-verh': '3/4', 'foto-hoek': 0, 'foto-lucht': '6%', kaart: '232px', 'kaart-dik': 400, 'merk-bg': 'var(--shop-text)', 'merk-tekst': 'var(--shop-bg)', 'merk-hoek': 0, 'merk-rand': 0, mand: '116px', 'mand-verh': '3/4', koplijn: '3px solid var(--shop-text)',
  }) + bonOmgekeerd(s)
    // Zware lijn boven elk deel van de pagina, zoals de schappen in een warenhuis.
    + `${s} .shop-kop2{border-top:3px solid var(--shop-text);padding-top:14px}${s} .shop-dienstmenu ul{border-top:3px solid var(--shop-text)}`
    + `${s} .shop-rij{border-top:3px solid var(--shop-text);padding-top:18px}${s} .shop-rubrieken{border-top:3px solid var(--shop-text)}${s} :is(.shop-sectiekop,.shop-carousel-kop){border-top:3px solid var(--shop-text);padding-top:16px}`;
}

function highend(s) {
  return vormWaarden(s, {
    rand: 'var(--pro-pad)',
    'kop-letter': 0.44, kop: 'clamp(42px,5.6vw,80px)', 'kop-dik': 400, 'kop-spatie': '-.025em', 'kop-regel': 0.98, 'kop-onder': 'clamp(28px,4vw,56px)', kop2: 'clamp(27px,2.4vw,34px)', 'kop2-dik': 400, 'kop2-spatie': '-.012em', kop3: '20px',
    'vlak-rand': '0', 'vlak-boven': '1px solid var(--shop-text)', 'vlak-hoek': 0, 'vlak-pad': '24px 0 8px', bon: 'transparent', 'bon-hoek': 0, 'bon-pad': '0',
    veld: 'transparent', 'veld-dikte': '0 0 1px', 'veld-hoek': 0, 'veld-pad': '10px 0', 'tekst-dikte': '1px', 'tekst-pad': '12px 14px', 'label-dik': 500, 'label-maat': '13px', 'knop-hoog': '54px', 'knop-dik': 500, 'stil-rand': '1px solid var(--shop-text)',
    'rubriek-hoek': 'var(--pro-rk)', 'foto-verh': '4/5', 'foto-hoek': 0, 'foto-lucht': '11%', kaart: '250px', 'kaart-dik': 400, 'merk-bg': 'transparent', 'merk-tekst': 'var(--shop-accent)', 'merk-hoek': 0, 'merk-rand': 0, mand: '120px', 'mand-verh': '4/5',
  })
    // Geen vakken: haarlijnen, en het overzicht staat los in het wit met een lijn ernaast.
    + `${s}{font-variant-numeric:lining-nums}${s} .shop-kop2{border-top:1px solid var(--shop-text);padding-top:18px}@media (min-width:961px){${s} .shop-twee-zij .shop-bon{border-left:1px solid var(--shop-border);padding-left:clamp(28px,3vw,48px)}}`
    + `${s} .shop-bonregel.shop-bontotaal{font-family:var(--shop-font-heading);font-size:32px;font-weight:500}${s} .shop-bonregel.shop-bontotaal>span:last-child{font-variant-numeric:lining-nums tabular-nums}${s} .shop-rubrieken a{font-family:var(--shop-font-heading);font-size:24px}`
    + `${s} .shop-rij-kop h2{font-size:clamp(32px,3.2vw,46px)}${s} .shop-badge{padding:0!important}`;
}

/**
 * Eigen gezicht van Warenhuis: de prijskaart. Elke prijs hangt als een zwart kaartje met een gaatje aan het product, in de
 * kleur van de aanbieding als er een oude prijs bij staat; het overzicht van de bestelling is dezelfde kaart in het groot.
 * Rubrieken staan als grote woorden op de lijn van het schap. Na de gewone regels, want dit vervangt er een paar.
 */
function prijskaart(s) {
  const kaart = `${s} :is(.shop-wcard-prijs,.shop-pdp-prijs,.shop-relatedprijs)`;
  return `@font-face{font-family:'Archivo';src:url(${BASE_PATH}/fonts/archivo/archivo-var-latin.woff2) format('woff2');font-weight:800 900;font-stretch:100%;font-display:swap}`
    + `${s}{--v-gat:var(--shop-bg)}@media (min-width:801px){${s}{--v-menu:18px;--v-menu-dik:700;--v-menu-spatie:-.02em}}`
    + `${kaart}{box-sizing:border-box;width:fit-content;max-width:100%;margin:0;padding:7px 14px 7px 27px;font-size:16px;font-weight:800;letter-spacing:-.02em;line-height:1.25;color:var(--shop-button-text);background:radial-gradient(circle at 13px 50%,var(--v-gat) 0 3.2px,transparent 3.8px) var(--shop-primary);clip-path:polygon(9px 0,100% 0,100% 100%,9px 100%,0 calc(100% - 9px),0 9px)}`
    + `${kaart}:has(s){background-color:var(--shop-sale);color:var(--shop-bg)}${kaart} s{color:inherit;font-weight:500;margin-right:8px}${kaart} span{color:inherit!important}${s} .shop-pdp-prijs s{margin:0 0 0 12px}`
    + `${s} .shop-wcard>*{order:2}${s} .shop-wcard>.shop-wcard-media{order:0;margin-bottom:0}${s} .shop-wcard>.shop-wcard-prijs{order:1;position:relative;align-self:flex-start;margin:-17px 0 12px}${s} .shop-wcard:hover>.shop-wcard-prijs{translate:0 -3px}${s} .shop-wcard>.shop-wcard-prijs{transition:translate .2s}`
    + `${s} .shop-pdp-prijs{font-size:clamp(26px,2.4vw,36px);padding:10px 22px 10px 40px;margin:0 0 18px;background:radial-gradient(circle at 20px 50%,var(--v-gat) 0 4.6px,transparent 5.2px) var(--shop-primary);clip-path:polygon(13px 0,100% 0,100% 100%,13px 100%,0 calc(100% - 13px),0 13px)}${s} .shop-pdp-prijs:has(s){background-color:var(--shop-sale)}${s} .shop-uitstal .shop-wcard-prijs{font-size:clamp(20px,2vw,28px);padding:9px 18px 9px 33px;background-position:0 0;background:radial-gradient(circle at 16px 50%,#fff 0 4px,transparent 4.6px) var(--shop-primary)}${s} .shop-uitstal .shop-wcard-prijs:has(s){background-color:var(--shop-sale)}`
    // categorietegels: het product altijd heel in beeld, ook als niet te zien is wat voor foto het is
    + `${s} .shop-tile [data-foto=onbekend]>.shop-tile-img{object-fit:contain;padding:9%;box-sizing:border-box;mix-blend-mode:multiply}`
    // labels zonder vlak: het prijskaartje is het enige blok bij een product
    + `${s} .shop-badge{background:none;color:var(--shop-text);padding:0;font-weight:700}${s} .shop-badge[data-soort=sale]{background:none;color:var(--shop-sale);padding:0!important}`
    // de bestelling als kaart
    + `${s} .shop-bon{padding-top:54px;background:radial-gradient(circle at 50% 24px,var(--v-gat) 0 6.5px,transparent 7.2px) var(--v-bon);clip-path:polygon(26px 0,calc(100% - 26px) 0,100% 26px,100% 100%,0 100%,0 26px)}`
    // rubriek: groot woord met het aantal ernaast, en de rubrieken eronder als woorden op een lijn
    + `${s} .shop-kop--rubriek{font-size:clamp(38px,8.2vw,124px);line-height:.86;margin-bottom:clamp(18px,2vw,30px)}${s} .shop-kop-aantal{display:inline;font-size:clamp(14px,.2em,22px);font-weight:700;letter-spacing:-.01em;vertical-align:top;position:relative;top:.35em;margin-left:.5em}`
    + `${s} .shop-rubriekrij{gap:0 clamp(20px,2.4vw,36px);border-block:3px solid var(--shop-text);padding-block:4px}${s} .shop-rubriekrij a{border:0;padding:0;font-size:clamp(17px,1.5vw,21px);font-weight:700;letter-spacing:-.02em}${s} .shop-rubriekrij span{align-self:flex-start;margin:11px 0 0 -2px}`;
}

/** Regels van de binnenpagina's en rijen. layout bepaalt welke stijl de waarden geeft. */
export function vormCss(s, layout = {}) {
  const smal = '@media (max-width:960px)'; const tel = '@media (max-width:640px)';
  const w = (r) => `:where(${s}) ${r}`; // laag gewicht: een stijl hoeft nooit te schreeuwen om iets te vervangen
  return `${vormWaarden(s, BASIS)}${s}{--v-r-licht:var(--shop-button-text);--v-r-hoofd:var(--shop-primary)}`
    // Afgeleide waarden: opnieuw uitrekenen in de bon, want daar kunnen de kleuren omgekeerd zijn.
    + `${s},${s} .shop-bon{--v-lijn:1px solid var(--shop-border);--v-veld-kleur:color-mix(in srgb,var(--shop-text) 52%,var(--shop-bg));--v-stil-rand:1px solid var(--v-veld-kleur)}`
    + (layout.header === 'classic' || !layout.header ? standaard(s) : '')
    + (layout.header === 'store' ? warenhuis(s) : '')
    + (layout.header === 'pro' || layout.card_style === 'pro' || layout.category_header === 'hero' ? highend(s) : '')
    // De voettekst begint onder de vouw, zodat hij niet opschuift als de inhoud binnenkomt; korte links zijn hoog en breed genoeg om te tikken.
    + `${s} main#shop-main{min-height:100svh!important}${s} .shop-dier-animal-kids{gap:0}${s} .shop-dier-animal-kids a{display:inline-flex;align-items:center;min-height:34px;min-width:44px}`
    + `${s} :is(.shop-dier-footer li,.shop-dier-brand,.shop-dier-chips) a{min-width:44px;box-sizing:border-box}${s} :is(.shop-elek-podium-naam,.shop-elek-top-text)>a{display:inline-flex;align-items:center;min-height:26px}`
    // Koppen
    + `${s} .shop-kop{font-family:var(--shop-font-heading);font-size:var(--v-kop);font-weight:var(--v-kop-dik);letter-spacing:var(--v-kop-spatie);text-transform:var(--v-kop-vorm);font-stretch:var(--v-kop-rek);line-height:var(--v-kop-regel);margin:0 0 var(--v-kop-onder);text-wrap:balance;overflow-wrap:break-word;outline-offset:4px}`
    + `${s} .shop-kop2,${s} .shop-bonkop{font-family:var(--shop-font-heading);font-size:var(--v-kop2);font-weight:var(--v-kop2-dik);letter-spacing:var(--v-kop2-spatie);text-transform:var(--v-kop2-vorm);font-stretch:var(--v-kop-rek);line-height:1.15;margin:0 0 16px;text-wrap:balance}`
    + `${s} .shop-kop3{font-size:var(--v-kop3);font-weight:var(--v-kop2-dik);line-height:1.25;margin:0 0 8px}`
    // Kop met een knop ernaast: de lijn van de stijl loopt over de hele rij, de knop staat eronder.
    + `${s} .shop-kopregel{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;margin:0 0 16px}${s} .shop-kopregel>.shop-kop2{grid-area:1/1/2/3;align-self:stretch;margin:0;padding-right:140px}${s} .shop-kopregel>button{grid-area:1/2;margin-top:15px}`
    // Voortgang van een retour: op een telefoon alleen de naam van de stap waar je bent, de rest is voor een schermlezer
    + `${tel}{${s} .shop-stappen li:not([aria-current])>:last-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}${s} .shop-stappen li:last-child>:last-child{display:flex;justify-content:flex-end}}`
    // Een kop boven in een vlak (vorm.js card) krijgt geen eigen lijn: het vlak heeft er al een.
    + `${s} [style*="--v-vlak-boven"]>.shop-kop2:first-child{border-top:0;padding-top:0}`
    + `${s} .shop-intro{font-size:17px;line-height:1.55;color:var(--shop-muted);max-width:58ch;margin:0 0 24px;text-wrap:pretty}${s} .shop-klein{font-size:14px;line-height:1.55;color:var(--shop-muted)}${s} .shop-twee-zij>.shop-klein{margin:14px 0 0}${s} .shop-foto-stuk{visibility:hidden}`
    + `${s} .shop-deel{margin-top:clamp(36px,4.4vw,60px)}${s} form>button+.shop-klein{margin-top:14px}${s} textarea{border-width:var(--v-tekst-dikte,var(--v-veld-dikte))!important;padding:var(--v-tekst-pad,var(--v-veld-pad))!important}`
    // Velden: eigen pijl bij keuzelijsten, vinkjes in de winkelkleur
    + w('main select:not([multiple])') + '{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'8\' fill=\'none\' stroke=\'%23777\' stroke-width=\'1.8\'%3E%3Cpath d=\'m1 1.5 5 5 5-5\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}'
    + `${s} main select[style]{padding-right:34px!important}`
    + w(':is(main,.shop-toestemming) input:is([type=checkbox],[type=radio])') + '{width:20px;height:20px;flex:none;margin:1px 0 0;accent-color:var(--shop-primary)}'
    + `${s} :is(.shop-blad,.shop-twee,.shop-dienst) :is(input,select,textarea):focus-visible{outline:2px solid var(--shop-text);outline-offset:1px}`
    + `${s} .shop-veldrij{display:grid;grid-template-columns:repeat(var(--veldrij,2),minmax(0,1fr));gap:0 14px;align-items:end}${s} .shop-veldrij:has([aria-invalid=true]){align-items:start}${tel}{${s} .shop-veldrij--smal1{grid-template-columns:1fr}}`
    // Pagina met tekst of een formulier; en met het servicemenu ernaast
    + `${s} .shop-blad{max-width:760px}${s} .shop-blad--smal{max-width:460px}`
    + `${s} :is(.shop-snel,.shop-kop--los){padding-top:clamp(16px,2vw,28px)}${s} .shop-dienst{display:grid;grid-template-columns:minmax(180px,236px) minmax(0,820px);gap:32px clamp(36px,7vw,112px);align-items:start;padding-top:clamp(8px,2vw,28px)}`
    + `${s} .shop-dienstmenu ul{list-style:none;margin:0;padding:0}${s} .shop-dienstmenu a{display:flex;align-items:center;min-height:48px;border-bottom:var(--v-lijn);color:var(--shop-text);text-decoration:none;font-size:15px}`
    + `${s} .shop-dienstmenu a:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-dienstmenu a[aria-current=page]{font-weight:700}${s} .shop-dienstmenu a[aria-current=page]::after{content:"";width:8px;height:8px;margin-left:auto;background:var(--shop-primary);border-radius:var(--v-merk-hoek)}`
    + `@media (min-width:961px){${s} .shop-dienstmenu,${s} .shop-twee-zij{position:sticky;top:116px}}`
    + `${smal}{${s} .shop-dienst{grid-template-columns:minmax(0,1fr);gap:24px;padding-top:0}${s} .shop-dienstmenu{margin:0 -16px;overflow-x:auto;scrollbar-width:none;border-bottom:var(--v-lijn)}${s} .shop-dienstmenu::-webkit-scrollbar{display:none}`
      + `${s} .shop-dienstmenu ul{display:flex;gap:22px;padding:0 16px;border:0;width:max-content}${s} .shop-dienstmenu a{border:0;white-space:nowrap}${s} .shop-dienstmenu a[aria-current=page]{box-shadow:inset 0 -3px 0 var(--shop-primary)}${s} .shop-dienstmenu a[aria-current=page]::after{content:none}}`
    // Inhoud links, overzicht rechts (winkelwagen, afrekenen)
    + `${s} .shop-twee{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,410px);gap:36px clamp(36px,6vw,96px);align-items:start;padding-top:clamp(4px,1.6vw,20px)}${smal}{${s} .shop-twee{grid-template-columns:minmax(0,1fr)}}`
    + w('.shop-bon{position:relative}') + `${s} .shop-bon{box-sizing:border-box;background:var(--v-bon);color:var(--shop-text);border:var(--v-bon-rand);border-radius:var(--v-bon-hoek);padding:var(--v-bon-pad)}`
    + `${s} .shop-bonregel{display:flex;justify-content:space-between;gap:18px;padding:7px 0;font-size:15px;line-height:1.4}${s} .shop-bonregel>span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}`
    + `${s} .shop-bontotaal{align-items:baseline;font-size:21px;font-weight:700;border-top:var(--v-lijn);margin-top:10px;padding-top:16px}${s} .shop-bonitem{display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:var(--v-lijn);font-size:14px;line-height:1.4}`
    + `${s} .shop-bon .shop-delivery-estimate{display:flex;gap:8px;align-items:center;font-size:14px;color:var(--v-goed,#166534);margin:2px 0 6px}`
    // Afrekenen: genummerde delen. De nummers komen uit de telling, de volgorde uit het formulier.
    + `${s} .shop-stappen{counter-reset:stap}${s} .shop-stap{counter-increment:stap;border:0;margin:0 0 clamp(28px,3.4vw,44px);padding:0;min-width:0}${s} .shop-stap>.shop-kop2{display:flex;align-items:baseline;gap:.55em}${s} .shop-stap>.shop-kop2::before{content:counter(stap);font-variant-numeric:tabular-nums}`
    + `${s} .shop-boninhoud{border-block:var(--v-lijn);margin:0 0 28px}${s} .shop-boninhoud summary{display:flex;align-items:center;gap:10px;min-height:56px;cursor:pointer;font-weight:600;list-style:none}${s} .shop-boninhoud summary::-webkit-details-marker{display:none}${s} .shop-boninhoud summary>b{margin-left:auto;font-variant-numeric:tabular-nums}`
    + `${s} .shop-boninhoud summary>svg{transition:transform .2s}${s} .shop-boninhoud[open] summary>svg{transform:rotate(180deg)}${s} .shop-boninhoud .shop-bon{margin-bottom:20px}`
    // Regels in een lijst (bestellingen, adressen)
    + `${s} .shop-regel{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 20px;align-items:center;padding:14px 0;border-bottom:var(--v-lijn);font-size:15px;line-height:1.5}${s} .shop-regel-knoppen{display:flex;gap:8px;flex-wrap:wrap}`
    + `${tel}{${s} .shop-regel{grid-template-columns:minmax(0,1fr) auto}${s} .shop-regel-knoppen{grid-column:1/-1}}`
    // Lege pagina: links wat er is en wat je kunt doen, rechts de rubrieken van de winkel
    + `${s} .shop-leegblad{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:40px clamp(36px,7vw,112px);align-items:start;padding:clamp(12px,3vw,44px) 0 clamp(16px,3vw,40px)}${smal}{${s} .shop-leegblad{grid-template-columns:minmax(0,1fr)}}`
    + `${s} .shop-leeg-knoppen{display:flex;gap:12px;flex-wrap:wrap}${s} .shop-rubrieken{list-style:none;margin:0;padding:0;border-top:var(--v-lijn)}${s} .shop-rubrieken a{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:56px;border-bottom:var(--v-lijn);color:var(--shop-text);text-decoration:none;font-size:18px;font-weight:var(--v-kaart-dik)}`
    + `${s} .shop-rubrieken a:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-rubrieken svg{flex:none;color:var(--shop-muted)}`
    // Productrijen onder product, winkelwagen en overzicht. Weinig producten: titel links, producten rechts, geen gat.
    + `${s} .shop-rij{margin-top:clamp(48px,6vw,88px)}${s} .shop-rij-kop h2{font-family:var(--shop-font-heading);font-size:clamp(24px,2.5vw,34px);font-weight:var(--v-kop2-dik);letter-spacing:var(--v-kop2-spatie);font-stretch:var(--v-kop-rek);line-height:1.08;margin:0;text-wrap:balance}${s} .shop-rij-kop p{margin:8px 0 0;font-size:14px;color:var(--shop-muted)}`
    + `${s} .shop-rij-baan{display:grid;grid-auto-flow:column;grid-auto-columns:var(--v-kaart);justify-content:start;gap:clamp(12px,1.6vw,24px);overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin;overscroll-behavior-x:contain;padding:0 0 10px;margin-top:22px}`
    + `@media (min-width:801px){${s} .shop-rij--weinig{display:grid;grid-template-columns:minmax(200px,3fr) minmax(0,9fr);gap:0 clamp(24px,4vw,64px)}${s} .shop-rij--weinig .shop-rij-baan{margin-top:0;grid-auto-columns:minmax(0,calc((100% - 2 * clamp(12px,1.6vw,24px)) / 3))}}`
    + `${tel}{${s} .shop-rij-baan{grid-auto-columns:min(44vw,var(--v-kaart));margin-inline:-16px;padding-inline:16px;scroll-padding-inline:16px;scrollbar-width:none}}`
    // Twee producten: allebei even breed. Eén product: foto links, tekst en knop rechts.
    + `${s} .shop-rij--2 .shop-rij-baan{grid-auto-columns:minmax(0,1fr)!important}${s} .shop-rij--1 .shop-rij-baan{display:block;overflow:visible}`
    + `${s} .shop-carousel--1 .shop-carousel-track{overflow:visible;contain:none}${s} .shop-carousel--2 .shop-carousel-track>div{grid-auto-columns:minmax(0,1fr)!important}`
    + `${s} .shop-wcard{display:flex;flex-direction:column;min-width:0;scroll-snap-align:start;color:var(--shop-text);text-decoration:none}${s} .shop-wcard-media{position:relative;display:block;aspect-ratio:var(--v-foto-verh);background:var(--v-foto);border-radius:var(--v-foto-hoek);overflow:hidden;margin-bottom:12px}`
    + `${s} .shop-wcard-media img{position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:var(--v-foto-lucht);object-fit:var(--v-foto-pas);mix-blend-mode:var(--v-foto-meng);transition:transform .5s cubic-bezier(.2,.7,.2,1)}${s} .shop-wcard:hover .shop-wcard-media img{transform:scale(1.03)}`
    + `${s} .shop-wcard-merk{font-size:13px;color:var(--shop-muted)}${s} .shop-wcard-naam{font-size:var(--v-kaart-naam);font-weight:var(--v-kaart-dik);line-height:1.35;margin:2px 0 6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:break-word;hyphens:auto}`
    + `${s} .shop-wcard:hover .shop-wcard-naam{text-decoration:underline;text-underline-offset:3px}${s} .shop-wcard-prijs{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}${s} .shop-wcard-prijs s{color:var(--shop-muted);font-weight:400;margin-right:6px}`
    + `${s} .shop-wcard.shop-eenproduct{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:0 clamp(16px,3.4vw,56px);align-items:center;max-width:880px}${s} .shop-eenproduct .shop-wcard-media{margin:0;aspect-ratio:1}`
    + `${s} .shop-eenproduct-tekst{display:flex;flex-direction:column;align-items:flex-start;min-width:0}${s} .shop-eenproduct .shop-wcard-naam{font-size:clamp(17px,1.9vw,27px);line-height:1.25;-webkit-line-clamp:3;margin:4px 0 10px}${s} .shop-eenproduct .shop-wcard-prijs{font-size:clamp(16px,1.4vw,20px)}${s} .shop-eenproduct-knop{margin-top:clamp(14px,1.6vw,24px)}`
    // Labels: een vorm per stijl; alleen de aanbieding heeft een eigen kleur
    + `${s} .shop-badges{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}${s} .shop-badge{font-size:12px;font-weight:600;line-height:1.3;padding:3px 8px;background:var(--v-merk-bg);color:var(--v-merk-tekst);border:var(--v-merk-rand);border-radius:var(--v-merk-hoek)}`
    + `${s} .shop-badge[data-soort=sale]{background:var(--shop-sale);color:var(--shop-bg);border-color:var(--shop-sale);padding:3px 8px!important}`
    + `${s} .shop-sterren{display:inline-flex;gap:1px;vertical-align:-.12em;color:var(--v-ster,#b45309)}`
    // Bedankt, uitleg, contactgegevens
    + `${s} .shop-vinkje{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;margin-bottom:22px;background:var(--shop-primary);color:var(--shop-button-text);border-radius:min(var(--v-knop-hoek,var(--shop-radius)),28px)}`
    + `${s} .shop-uitleg{list-style:none;counter-reset:uitleg;margin:0;padding:0}${s} .shop-uitleg li{counter-increment:uitleg;display:grid;grid-template-columns:2.2em minmax(0,1fr);padding:16px 0;border-bottom:var(--v-lijn);font-size:16px;line-height:1.5}${s} .shop-uitleg li::before{content:counter(uitleg);font-family:var(--shop-font-heading);font-weight:var(--v-kop2-dik);font-size:1.25em;line-height:1.2;color:var(--shop-accent)}`
    + `${s} .shop-gegevens{margin:0}${s} .shop-gegevens>div{display:grid;grid-template-columns:minmax(96px,1fr) 3fr;gap:16px;padding:14px 0;border-bottom:var(--v-lijn);font-size:16px;line-height:1.5}${s} .shop-gegevens dt{color:var(--shop-muted)}${s} .shop-gegevens dd{margin:0}`
    + `${s} .shop-gegevens a{min-height:0;padding-block:10px;margin-block:-10px}${s} main legend{padding:0}`
    // Hoe ver nog tot gratis verzending
    + `${s} .shop-gratis{display:grid;gap:14px;margin:0 0 26px}${s} .shop-gratis>div{display:grid;gap:8px;font-size:15px;font-weight:600}${s} .shop-gratis [role=progressbar]{height:6px;overflow:hidden;background:color-mix(in srgb,var(--shop-text) 12%,var(--shop-bg));border-radius:min(var(--v-veld-hoek),6px)}${s} .shop-gratis [role=progressbar]>div{height:100%;background:currentColor}`
    // Shopassistent: op een breed scherm een knop met alleen het pictogram, op een productpagina links, want rechts staat de koopknop. Op een
    // telefoon en in winkelwagen en afrekenen staat hij met zijn naam boven de voettekst: zo ligt hij nooit over een bedrag of een knop.
    + `${s} .shop-hulp{max-width:calc(var(--shop-max) + var(--v-rand-buiten));box-sizing:border-box;margin:0 auto;padding:0 var(--v-rand) 28px}`
    + `@media (min-width:801px){${s} .shop-hulp:not([data-plek=kassa]){display:contents}${s} .shop-hulp:not([data-plek=kassa]) .shop-hulpknop{position:fixed;right:16px;bottom:16px;z-index:39;width:52px;height:52px;padding:0!important;background:var(--shop-primary)!important;color:var(--shop-button-text)!important;border-color:var(--shop-primary)!important;box-shadow:0 6px 20px rgba(0,0,0,.18)}`
    + `${s} .shop-hulp:not([data-plek=kassa]) .shop-hulpknop span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}${s} .shop-hulp[data-plek=product] .shop-hulpknop{right:auto;left:16px}}`
    + `${s} .shop-venster{position:fixed;right:16px;bottom:16px;z-index:40;display:flex;flex-direction:column;width:min(400px,calc(100vw - 32px));height:min(600px,calc(100vh - 100px));box-sizing:border-box;overflow:hidden;background:var(--shop-bg);border:1px solid var(--shop-text);border-radius:var(--v-vlak-hoek);box-shadow:0 14px 40px rgba(0,0,0,.18)}`
    + `${s} .shop-vensterkop{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 6px 6px 18px;border-bottom:var(--v-lijn);font-family:var(--shop-font-heading);font-size:18px;font-weight:var(--v-kop2-dik)}`
    + `${s} .shop-kruis{display:inline-flex;align-items:center;justify-content:center;flex:none;width:44px;height:44px;padding:0;background:none;border:0;color:inherit;cursor:pointer}`
    // Productpagina in de basisopmaak: de foto blijft in beeld terwijl de tekst rechts langer is
    + `${s} .shop-pdp{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(28px,5vw,80px);align-items:start}${s} .shop-pdp>*{min-width:0}${s} .shop-pdp-foto{aspect-ratio:var(--v-foto-verh);max-height:min(82vh,860px);width:100%;background:var(--v-foto);border-radius:var(--v-foto-hoek);overflow:hidden}${s} .shop-pdp-foto img{display:block;width:100%;height:100%;box-sizing:border-box;padding:2%;object-fit:contain;mix-blend-mode:var(--v-foto-meng)}`
    + `${s} .shop-pdp-naam{font-family:var(--shop-font-heading);font-size:clamp(28px,3vw,46px);font-weight:var(--v-kop2-dik);letter-spacing:var(--v-kop2-spatie);font-stretch:var(--v-kop-rek);line-height:1.06;margin:6px 0 16px;text-wrap:balance;overflow-wrap:break-word}${s} .shop-pdp-prijs{font-size:clamp(26px,2.2vw,34px);font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.1;margin:0 0 12px}`
    + `${s} .shop-pdp-prijs s{color:var(--shop-muted);font-weight:400;font-size:.62em;margin-left:12px}${s} .shop-pdp-koop{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}@media (min-width:801px){${s} .shop-pdp-beeld{position:sticky;top:116px}}@media (max-width:800px){${s} .shop-pdp{grid-template-columns:minmax(0,1fr);gap:22px}${s} .shop-pdp-foto{max-height:64vh}}`
    // Reviews en vragen: titel links, inhoud rechts
    + `${s} .shop-mening{margin-top:clamp(44px,5vw,76px);scroll-margin-top:120px}${s} .shop-mening>.shop-kop2{font-size:clamp(24px,2.5vw,34px)}${s} .shop-mening-cijfer{display:block;font:400 16px/1.4 var(--shop-font-body);letter-spacing:0;margin-top:8px}`
    + `@media (min-width:801px){${s} .shop-mening{display:grid;grid-template-columns:minmax(200px,3fr) minmax(0,9fr);gap:0 clamp(24px,4vw,64px);align-items:start}${s} .shop-mening>:last-child{max-width:820px}}`
    // kop Standaard op een telefoon: menu, logo en pictogrammen op een regel, het zoekveld eronder over de hele breedte
    + `@media (max-width:800px){${s} .shop-klassiek{gap:8px 10px!important}${s} .shop-klassiek>nav{margin-left:auto;gap:0!important}${s} .shop-klassiek>:not(nav,button,a,.shop-klassiek-merk){order:3;flex:1 0 100%!important;max-width:none!important}${s} .shop-klassiek-merk{flex:1 1 0!important;min-width:0}${s} .shop-klassiek>a{flex:1 1 0;min-width:0}${s} .shop-klassiek img{max-width:100%;object-fit:contain;object-position:left center}}`
    // rijen boven de hele catalogus op de voorpagina
    + `${s} .shop-thuisrijen{margin-bottom:clamp(32px,4vw,56px)}${s} .shop-thuisrijen:empty{display:none}${s} .shop-thuisrijen .shop-rij:first-child{margin-top:clamp(8px,1.6vw,24px)}`
    // winkelcijfer boven de voettekst; nog geen reviews is ook geen lege strook
    + `${s} .shop-voetscore{padding-top:20px;text-align:center}${s} .shop-voetscore:empty{display:none}`
    // veld met een fout: rode rand, ook als de browser zelf de melding geeft
    + `${s} :is(input,select,textarea):is([aria-invalid=true],:user-invalid){border-color:#b3261e!important}`
    + `${s} .shop-veldlabel{display:block;margin:0 0 16px;font-size:var(--v-label-maat,14px);font-weight:var(--v-label-dik,600)}${s} .shop-veldlabel :is(input,select,textarea){margin-top:6px;font-weight:400}`
    // Secties op de voorpagina
    + `${s} h2.shop-title{font-size:clamp(25px,2.8vw,40px);font-weight:var(--v-kop2-dik);letter-spacing:var(--v-kop2-spatie);font-stretch:var(--v-kop-rek);line-height:1.08;text-wrap:balance}`
    + `${s} .shop-sectiekop,${s} .shop-carousel-kop{display:flex;justify-content:space-between;align-items:baseline;gap:12px 20px;margin:0 0 20px}${s} .shop-carousel-kop{align-items:center}${s} .shop-carousel-kop .shop-sectiekop{margin:0;padding:0;border:0}`
    + `@media (min-width:801px){${s} .shop-carousel--weinig{display:grid;grid-template-columns:minmax(200px,3fr) minmax(0,9fr);gap:0 clamp(24px,4vw,64px);align-items:start}${s} .shop-carousel--weinig .shop-carousel-kop>div:first-child .shop-sectiekop{display:grid;justify-items:start}${s} .shop-carousel--weinig .shop-desktop-only{display:none!important}}`
    + `${s} [data-foto=sfeer]>img{object-fit:cover!important;padding:0!important;mix-blend-mode:normal!important}${s} .shop-tile [data-foto=los]>.shop-tile-img{object-fit:contain;padding:9%;box-sizing:border-box}`
    + `${s} .shop-tile .shop-tile-img.shop-tile-pack{object-fit:contain!important;background:none;padding:9%;box-sizing:border-box;mix-blend-mode:multiply}${s} .shop-tile [data-foto=sfeer]>.shop-tile-img.shop-tile-pack{object-fit:cover!important;padding:0;mix-blend-mode:normal}${s} .shop-promo-tekst{max-width:min(100%,24em)}`
    // Telefoon: foto boven, tekst eronder op de pagina zelf. Over de foto heen zou de tekst over een gezicht of product vallen.
    + `@media (max-width:760px){${s} .shop-promo-full.shop-promo-full{display:block;min-height:0;border-radius:0;overflow:visible;background:none!important}${s} .shop-promo-beeld{position:static!important;display:block;height:auto!important;aspect-ratio:5/4;border-radius:var(--shop-radius)}`
    + `${s} .shop-promo-waas{display:none}${s} .shop-promo-over{padding:20px 0 0!important}${s} .shop-promo-over .shop-promo-tekst{color:var(--shop-text)!important;max-width:none}}`
    + `${s} .shop-promo-tekst .shop-kop{font-size:min(var(--v-kop),13vw)}`
    // Alle producten: een regel over de hele breedte met een pijl, zodat hij bij de rij erboven hoort en niet los in het wit staat
    // Onderaan de homepage: alle producten, met de afdelingen erachter.
    + `${s} .shop-afdelingen{max-width:var(--shop-max);box-sizing:border-box;margin:0 auto clamp(48px,5vw,72px);padding:0 var(--v-rand)}${s} .shop-afdelingen ul{display:flex;flex-wrap:wrap;gap:0 clamp(18px,2.6vw,36px);list-style:none;margin:0;padding:14px 0;border-block:var(--v-lijn)}`
    + `${s} .shop-afdelingen a{display:inline-flex;align-items:center;min-height:44px;font-size:16px;color:var(--shop-text);text-decoration:none}${s} .shop-afdelingen a:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-afdelingen li:first-child a{font-weight:700;text-decoration:underline;text-underline-offset:4px}`
    // Voettekst van de standaardkop op een telefoon: twee kolommen links
    + `${tel}{${s} .shop-voetkolommen{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:24px 16px!important}${s} .shop-voetkolommen>div:first-child{grid-column:1/-1}}`
    + `${s} .shop-nieuwsbrief-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px clamp(32px,6vw,96px);align-items:start;padding:var(--v-vlak-pad);background:var(--v-vlak);border:var(--v-vlak-rand);border-top:var(--v-vlak-boven,var(--v-vlak-rand));border-radius:var(--v-vlak-hoek)}${tel}{${s} .shop-nieuwsbrief-in{grid-template-columns:minmax(0,1fr)}}`
    // Merken op letter
    + `${s} .shop-letters{display:flex;flex-wrap:wrap;gap:4px 3px;margin:0 0 32px}${s} .shop-letters button{min-width:44px;height:44px;border:1px solid var(--shop-border);border-radius:var(--v-merk-hoek);background:transparent;color:var(--shop-text);font-size:16px;font-weight:600;cursor:pointer}${s} .shop-letters button:disabled{border-color:transparent;color:var(--shop-muted);opacity:.55;cursor:default}`
    + `${s} .shop-merkrij{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));gap:0 28px}${s} .shop-merkrij a{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;border-bottom:var(--v-lijn);font-size:18px;font-weight:600;text-decoration:none}${s} .shop-merkrij a:hover{text-decoration:underline;text-underline-offset:4px}`
    + `${s} .shop-lettervak{display:grid;grid-template-columns:minmax(64px,140px) minmax(0,1fr);gap:16px clamp(16px,3vw,48px);padding:24px 0 28px;border-top:var(--v-lijn);scroll-margin-top:110px}${s} .shop-lettervak h2{font-family:var(--shop-font-heading);font-size:clamp(34px,4vw,60px);font-weight:var(--v-kop-dik);font-stretch:var(--v-kop-rek);line-height:.9;margin:0}${s} .shop-lettervak ul{list-style:none;margin:0;padding:0;columns:200px;column-gap:28px}${s} .shop-lettervak li{break-inside:avoid;display:flex;align-items:center;gap:8px;min-height:44px;font-size:16px}${s} .shop-lettervak a{text-decoration:none}${s} .shop-lettervak a:hover{text-decoration:underline;text-underline-offset:4px}`
    // Filterregel met vinkje
    + `${s} .shop-filterregel{display:flex;align-items:center;gap:10px;min-height:36px;font-size:15px;cursor:pointer}@media (pointer:coarse){${s} .shop-filterregel{min-height:44px}}`
    // Cookiemelding: breed op een rij, op een telefoon laag en compact
    + `${s} .shop-toestemming{position:fixed;inset:auto 0 0;z-index:70;max-height:85vh;overflow-y:auto;background:var(--shop-bg);color:var(--shop-text);border-top:var(--v-vlak-boven,1px solid var(--shop-text));box-shadow:0 -10px 34px rgba(0,0,0,.1)}`
    + `${s} .shop-toestemming-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(380px,auto);gap:14px clamp(24px,5vw,80px);align-items:center;max-width:var(--shop-max);box-sizing:border-box;margin:0 auto;padding:18px var(--v-rand)}${s} .shop-toestemming h2{font-family:var(--shop-font-heading);font-size:19px;font-weight:var(--v-kop2-dik);font-stretch:var(--v-kop-rek);line-height:1.2;margin:0 0 4px}${s} .shop-toestemming p{font-size:14px;line-height:1.45;margin:0;max-width:78ch}`
    + `${s} .shop-toestemming-knoppen{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px}${s} .shop-toestemming-knoppen>.shop-tap{flex:1 1 100%;min-height:44px;font-size:14px}${s} .shop-toestemming-knoppen>.shop-tap+.shop-tap{flex:1 1 40%}${s} .shop-toestemming-keuze{grid-column:1/-1;grid-row:2}${s} .shop-toestemming-in:has(.shop-toestemming-keuze) .shop-toestemming-knoppen{grid-row:3;grid-column:1/-1}`
    + `${tel}{${s} .shop-toestemming-in{grid-template-columns:minmax(0,1fr);gap:10px;padding:14px 16px 4px}${s} .shop-toestemming h2{font-size:17px}${s} .shop-toestemming p{font-size:13.5px;line-height:1.4}}`
    // Rubrieken als een rij; op een telefoon schuift de rij opzij, zodat de producten meteen volgen
    + `${s} .shop-kop-aantal{display:none}${s} .shop-rubriekrij{display:flex;flex-wrap:wrap;gap:10px}${s} .shop-rubriekrij a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 18px;border:1px solid var(--v-veld-kleur);border-radius:var(--v-rubriek-hoek,var(--v-merk-hoek));font-size:15px;color:var(--shop-text);text-decoration:none}${s} .shop-rubriekrij a:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-rubriekrij span{font-size:12px;font-weight:400;letter-spacing:0;color:var(--shop-muted)}`
    + `${tel}{${s} .shop-rubriekrij{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-16px;padding-inline:16px}${s} .shop-rubriekrij::-webkit-scrollbar{display:none}${s} .shop-rubriekrij a{flex:none}}`
    + `${s} .shop-vanaf{font:500 14px/1 var(--shop-font-body);letter-spacing:0;text-transform:none;margin-right:.3em}`
    // Niets gevonden: tekst, dan ruimte, dan één rij producten
    + `${s} .shop-nietsgevonden{padding:24px 0}${s} .shop-nietsgevonden :is(.shop-rij,.shop-kop2){margin-top:48px}${s}:has(.shop-nietsgevonden) .shop-uitgelicht{display:none}`
    + `${s} .shop-uitgelicht{max-width:calc(var(--shop-max) + var(--v-rand-buiten));box-sizing:border-box;margin:0 auto;padding:0 var(--v-rand) clamp(32px,4vw,56px)}`
    // Kop en voet van het afrekenen
    + `${s} .shop-kassakop{background:var(--shop-bg);border-bottom:var(--v-koplijn,1px solid var(--shop-border))}${s} :is(.shop-kassakop,.shop-kassavoet)>div{box-sizing:border-box;max-width:calc(var(--shop-max) + var(--v-rand-buiten));margin:0 auto;padding:0 var(--v-rand)}`
    + `${s} .shop-kassakop>div{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:0 20px;min-height:76px}${s} .shop-kassakop a{display:inline-flex;align-items:center;gap:8px;min-height:44px;color:var(--shop-text);text-decoration:none;font-size:15px}${s} .shop-kassakop a:hover{text-decoration:underline;text-underline-offset:4px}`
    + `${s} .shop-kassakop .shop-kassanaam{order:1;justify-self:center;font-family:var(--shop-font-heading);font-size:24px;font-weight:var(--v-kop2-dik);letter-spacing:var(--v-kop2-spatie);font-stretch:var(--v-kop-rek);line-height:1.1}${s} .shop-kassanaam img{height:32px;width:auto;max-width:180px;object-fit:contain}${s} .shop-kassaterug{justify-self:start}${s} .shop-kassaterug svg{rotate:180deg;flex:none}${s} .shop-kassacontact{order:2;justify-self:end}`
    + `${tel}{${s} .shop-kassakop>div{grid-template-columns:minmax(0,1fr) auto;min-height:0;padding-top:8px}${s} .shop-kassakop .shop-kassanaam{order:0;justify-self:start;font-size:21px}${s} .shop-kassacontact{order:0}${s} .shop-kassakop .shop-kassaterug{order:1;grid-column:1/-1}}`
    + `${s} .shop-kassavoet{margin-top:clamp(24px,4vw,56px);border-top:1px solid var(--shop-border);font-size:14px;color:var(--shop-muted)}${s} .shop-kassavoet>div,${s} .shop-kassavoet nav{display:flex;flex-wrap:wrap;align-items:center;gap:0 24px}${s} .shop-kassavoet>div{justify-content:space-between;padding-block:14px}${s} .shop-kassavoet a{display:inline-flex;align-items:center;min-height:44px;color:inherit}`
    // Betaalwijzen, en invoer die bijna niemand nodig heeft als een regel die openklapt
    + `${s} .shop-betaal{margin:16px 0 14px}${s} .shop-betaal ul{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:0;padding:0}${s} .shop-betaal li{padding:4px 9px;border:1px solid var(--shop-border);border-radius:min(var(--v-veld-hoek),6px);font-size:13px;font-weight:600;line-height:1.4}${s} .shop-betaal p{margin:8px 0 0;font-size:14px;line-height:1.5;color:var(--shop-muted)}`
    + `${s} #shop-drawer summary{display:flex!important;align-items:center;justify-content:space-between;gap:12px;list-style:none}${s} #shop-drawer summary::-webkit-details-marker{display:none}`
    + `${s} #shop-drawer summary::after{content:"";flex:none;width:8px;height:8px;margin:-4px 6px 0 0;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}${s} #shop-drawer [open]>summary::after{margin-top:4px;transform:rotate(225deg)}`
    + `@media (min-width:641px) and (max-width:900px){${s} .shop-filters+div{--shop-grid:repeat(2,minmax(0,1fr))}}`
    + `${s} .shop-uitklap{margin-top:16px;border-top:var(--v-lijn)}${s} .shop-uitklap summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;font-size:15px;cursor:pointer;list-style:none}${s} .shop-uitklap summary::-webkit-details-marker{display:none}${s} .shop-uitklap summary svg{flex:none;transition:transform .2s}${s} .shop-uitklap[open] summary svg{transform:rotate(180deg)}${s} .shop-uitklap>div{padding:4px 0 12px}`
    + `${s} .shop-offerte{min-height:44px;padding:0;background:none;border:0;color:var(--shop-muted);font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}${s} .shop-offerte:hover{color:var(--shop-text)}`
    // Bedankt: de bestelling ernaast
    + `${s} .shop-bedankt>.shop-deel{grid-column:1/-1}${s} .shop-bonadres{display:grid;gap:2px;margin-top:14px;padding-top:14px;border-top:var(--v-lijn);font-size:14px;line-height:1.5}`
    // Bestellingen in het account: stand, foto en bedrag. Geannuleerd is doorgestreept en grijs, met een rood merkteken.
    + `${s} .shop-bestelregel{grid-template-columns:56px minmax(0,1fr) auto auto}${s} .shop-bestelregel:not(:has(.shop-mandfoto)){grid-template-columns:minmax(0,1fr) auto auto}${s} .shop-besteltekst{display:grid;gap:2px}${s} .shop-stand{display:flex;align-items:center;gap:8px;font-size:16px}${s} .shop-stand::before{content:"";flex:none;width:9px;height:9px;border-radius:50%;background:var(--shop-text)}`
    + `${s} [data-stand=klaar] .shop-stand::before{background:var(--v-goed,#166534)}${s} [data-stand=weg] .shop-stand{color:var(--v-fout,#b42318)}${s} [data-stand=weg] .shop-stand::before{height:2px;border-radius:0;background:currentColor}${s} [data-stand=weg] .shop-mandprijs{color:var(--shop-muted);font-weight:400;text-decoration:line-through}${s} [data-stand=weg] .shop-mandfoto{filter:grayscale(1);opacity:.55}`
    + `${tel}{${s} .shop-bestelregel{grid-template-columns:56px minmax(0,1fr) auto}${s} .shop-bestelregel:not(:has(.shop-mandfoto)){grid-template-columns:minmax(0,1fr) auto}}`
    // Tegels: op een telefoon nooit een half lege rij
    + `@media (max-width:700px){${s} .shop-merkstrook>li:nth-child(odd):last-child:not(:first-child){grid-column:1/-1}${s} .shop-tiles:not(.shop-merkstrook)>:nth-child(odd):last-child:not(:first-child){grid-column:1/-1}${s} .shop-tiles:not(.shop-merkstrook)>:nth-child(odd):last-child:not(:first-child)>div:first-child{aspect-ratio:16/9!important}}`
    + (layout.header === 'store' ? prijskaart(s) : '');
}

