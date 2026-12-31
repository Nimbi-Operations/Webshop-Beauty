// Opmaak van de stijl Beauty en verzorging (layout 'beauty'): kop, productkaarten, productpagina, categoriekop, footer
// en de homepage-secties beauty_*. Alleen klassen met shop-bty-, dus geen invloed op winkels zonder deze stijl.
// Kleuren en letters komen uit de themavariabelen (--shop-*), zodat de winkelier ze in Huisstijl kan aanpassen.
// Eén eigen beweging: het openingsbeeld komt scherp in beeld (focus), niet bij verminderde beweging.

import { vormWaarden } from './vormCss';

const EASE = 'cubic-bezier(.16,1,.3,1)';

/** CSS voor de stijl Beauty binnen scope (standaard .nimbi-shop). */
export function beautyCss(scope = '.nimbi-shop', nieuw = false) {
  const s = scope;
  const r = (sel, body) => `${sel.split(',').map((x) => `${s} ${x.trim()}`).join(',')}{${body}}`;
  return [
    // Basis: rustige tekst, eigen selectiekleur, cijfers even breed in prijzen.
    `${s}{--bty-pad:28px;--bty-gap:112px;position:relative;overflow-x:clip;-webkit-font-smoothing:antialiased;--pro-pad:var(--bty-pad);--pro-r:var(--shop-radius,0px);--pro-r-lg:var(--shop-radius,0px)}`,
    // Knoppen en velden in dezelfde letter als de rest (de browser kiest anders een systeemletter).
    r('button,select,input,textarea', 'font-family:inherit'),
    r('::selection', 'background:var(--shop-surface);color:var(--shop-text)'),
    r('.shop-bty-h2', 'font-family:var(--shop-font-heading);font-weight:400;font-size:clamp(28px,3vw,40px);line-height:1.1;letter-spacing:-.01em;margin:0;text-wrap:balance'),
    r('.shop-bty-num', 'font-variant-numeric:tabular-nums'),
    r('.shop-bty-link', 'color:var(--shop-text);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px'),
    r('.shop-bty-link:hover', 'color:var(--shop-accent)'),

    // ── Kop ──
    r('.shop-bty-header', 'background:var(--shop-bg);border-bottom:1px solid var(--shop-border);top:0;z-index:20'),
    r('.shop-bty-bar', `max-width:var(--shop-max);margin:0 auto;padding:0 var(--bty-pad);height:72px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:20px`),
    r('.shop-bty-lead', 'display:flex;align-items:center;gap:2px;min-width:0;margin-left:-8px'),
    r('.shop-bty-nav', 'background:var(--shop-bg);border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-nav>ul', 'min-height:46px;max-width:var(--shop-max);margin:0 auto;padding:0 var(--bty-pad);list-style:none;display:flex;align-items:center;justify-content:center;gap:0 40px;overflow-x:auto;scrollbar-width:none'),
    r('.shop-bty-nav>ul::-webkit-scrollbar', 'display:none'),
    r('.shop-bty-navlink', 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:46px;background:none;border:0;padding:0;font:inherit;font-size:14.5px;font-weight:500;color:var(--shop-text);text-decoration:none;cursor:pointer;white-space:nowrap;text-underline-offset:8px;text-decoration-thickness:1px'),
    r('.shop-bty-navlink:hover,.shop-bty-navlink[aria-current="page"]', 'text-decoration:underline'),
    r('.shop-bty-navlink--sale', 'color:var(--shop-sale)'),
    r('.shop-bty-brand', 'display:flex;align-items:center;gap:10px;min-height:44px;color:var(--shop-text);text-decoration:none;justify-self:center'),
    r('.shop-bty-brand span', 'font-family:var(--shop-font-heading);font-size:24px;letter-spacing:.01em;white-space:nowrap'),
    r('.shop-bty-tools', 'display:flex;justify-content:flex-end;align-items:center;gap:2px;margin-right:-8px;min-width:0'),
    r('.shop-bty-icon', 'position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:44px;height:44px;padding:0 8px;background:none;border:0;color:var(--shop-text);text-decoration:none;font:inherit;font-size:14.5px;font-weight:500;cursor:pointer'),
    r('.shop-bty-icon:hover', 'color:var(--shop-accent)'),
    r('.shop-bty-count', 'font-variant-numeric:tabular-nums;color:var(--shop-muted);font-weight:500'),
    r('.shop-bty-testbtn', `height:44px;margin-right:8px;padding:0 16px;border:1px solid var(--shop-text);border-radius:999px;background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .2s ${EASE},color .2s ${EASE}`),
    r('.shop-bty-testbtn:hover', 'background:var(--shop-primary);color:var(--shop-button-text)'),
    r('.shop-bty-show-s', 'display:none'),
    r('.shop-bty-menu', `position:absolute;left:0;right:0;top:100%;background:var(--shop-bg);border-bottom:1px solid var(--shop-border);box-shadow:0 18px 30px -24px rgba(42,33,30,.35);max-height:calc(100vh - 140px);overflow-y:auto;animation:bty-drop .3s ${EASE}`),
    r('.shop-bty-menu-in', 'max-width:var(--shop-max);margin:0 auto;padding:32px var(--bty-pad) 36px;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:28px 32px'),
    r('.shop-bty-menu-head', 'display:inline-block;padding:4px 0;font-family:var(--shop-font-heading);font-size:22px;line-height:1.15;color:var(--shop-text);text-decoration:none'),
    r('.shop-bty-menu ul', 'list-style:none;margin:8px 0 0;padding:0'),
    r('.shop-bty-menu li a', 'display:inline-block;padding:6px 0;font-size:15.5px;color:var(--shop-muted);text-decoration:none'),
    r('.shop-bty-menu a:hover', 'color:var(--shop-text);text-decoration:underline;text-underline-offset:4px'),
    r('.shop-bty-menu-extra', 'grid-column:1/-1;display:flex;gap:24px;padding-top:18px;border-top:1px solid var(--shop-border)'),
    r('.shop-bty-menu-extra a', 'display:inline-block;padding:6px 0;font-size:15px;color:var(--shop-text)'),
    r('.shop-bty-searchrow', `border-top:1px solid var(--shop-border);padding:14px var(--bty-pad) 18px;animation:bty-drop .28s ${EASE}`),
    r('.shop-bty-searchrow>div', 'max-width:720px;margin:0 auto'),
    r('.shop-bty-searchrow input', 'font-size:17px!important;padding:12px 14px!important;border-radius:var(--shop-radius)!important;background:var(--shop-bg)!important'),
    `@media (max-width:1179px){${s} .shop-bty-word{display:none}}`,
    // Tablet: de knop van de huidtest staat in de menuregel, zodat hij niet over het logo valt.
    ...(nieuw ? [`@media (min-width:641px) and (max-width:1023px){${s} .shop-bty-tools .shop-bty-testbtn{display:none}${s} .shop-bty-show-s{display:flex;align-items:center}}`] : []),
    `@media (max-width:640px){${s}{--bty-pad:16px;--bty-gap:72px}${s} .shop-bty-bar{height:60px;gap:6px;grid-template-columns:auto minmax(0,1fr) auto}${s} .shop-bty-brand{justify-self:start;margin-left:4px}`
      + `${s} .shop-bty-hide-m,${s} .shop-bty-hide-s{display:none}${s} .shop-bty-show-s{display:flex;align-items:center}${s} .shop-bty-icon{min-width:44px;padding:0 6px}`
      + `${s} .shop-bty-brand{min-width:0;overflow:hidden}${s} .shop-bty-nav .shop-bty-testbtn{height:44px;margin:0;padding:0 14px;font-size:14px;background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)}`
      + `${s} .shop-bty-nav>ul{justify-content:flex-start;gap:0 20px}${s} .shop-bty-navlink{height:46px;font-size:14.5px}`
      + `${s} .shop-bty-menu-in{grid-template-columns:minmax(0,1fr);gap:18px;padding-top:20px}${s} .shop-bty-menu ul{display:flex;flex-wrap:wrap;gap:0 18px;margin-top:2px}`
      // Telefoon: het logo krimpt mee, zodat het niet tegen de knoppen aan komt.
      + `${s} .shop-bty-brand img{height:auto!important;max-height:24px;max-width:100%}${s} .shop-bty-brand span{font-size:18px}}`,

    // ── Productkaarten ──
    r('.shop-bty-grid', 'display:grid;grid-template-columns:var(--shop-grid,repeat(auto-fill,minmax(220px,1fr)));gap:44px 24px;min-width:0'),
    r('.shop-bty-card', 'display:block;color:var(--shop-text);text-decoration:none;min-width:0'),
    // Vrijstaand op een getinte vlakkleur: de foto past erin met ruimte eromheen, wit valt weg tegen de tint (multiply).
    r('.shop-bty-card-media', 'position:relative;aspect-ratio:4/5;background:var(--shop-surface);overflow:hidden;touch-action:pan-y'),
    r('.shop-bty-card[data-tint="1"] .shop-bty-card-media', 'background:color-mix(in srgb,var(--shop-accent) 9%,var(--shop-surface))'),
    r('.shop-bty-card[data-tint="2"] .shop-bty-card-media', 'background:color-mix(in srgb,var(--shop-bg) 55%,var(--shop-surface))'),
    r('.shop-bty-card[data-tint="3"] .shop-bty-card-media', 'background:color-mix(in srgb,var(--shop-border) 70%,var(--shop-surface))'),
    r('.shop-bty-card-media img', `position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:6% 7%;object-fit:contain;mix-blend-mode:multiply;transition:transform .9s ${EASE},opacity .45s ${EASE}`),
    ...(nieuw ? [r('[data-foto=deels]>img:not(.shop-bty-card-alt)', 'object-fit:cover!important;padding:0!important;mix-blend-mode:normal!important')] : []),
    r('.shop-bty-card:hover .shop-bty-card-media img', 'transform:scale(1.03)'),
    r('.shop-bty-card-alt', 'opacity:0'),
    r('.shop-bty-card-media[data-alt="1"] img', 'opacity:0'),
    r('.shop-bty-card-media[data-alt="1"] img.shop-bty-card-alt', 'opacity:1;padding:0;object-fit:cover;mix-blend-mode:normal'),
    r('.shop-bty-card-pager', 'position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:5px;pointer-events:none'),
    r('.shop-bty-card-pager i', 'width:5px;height:5px;border-radius:50%;background:var(--shop-text);opacity:.25'),
    r('.shop-bty-card-pager i[data-on="1"]', 'opacity:.8'),
    r('.shop-bty-flags', 'position:absolute;top:10px;left:10px;display:flex;gap:6px;flex-wrap:wrap'),
    r('.shop-bty-flag', 'background:var(--shop-bg);color:var(--shop-text);font-size:12px;font-weight:600;line-height:1;padding:6px 8px;border-radius:var(--shop-radius)'),
    r('.shop-bty-flag[data-kind="sale"]', 'color:var(--shop-sale)'),
    // Kaarttekst met vaste regelhoogtes, titel altijd twee regels hoog en de rest op één regel: als de eigen letter
    // later binnenkomt dan de kaarten, worden de kaarten niet hoger of lager (geen verspringend raster).
    r('.shop-bty-card-body', 'padding-top:12px;display:grid;gap:4px;min-width:0'),
    // Altijd één regel van vaste hoogte (ook leeg): het huidtype komt later binnen en mag de kaart niet laten groeien.
    r('.shop-bty-card-tags', 'display:flex;flex-wrap:nowrap;align-items:center;gap:6px 10px;margin-bottom:4px;height:22px;overflow:hidden;min-width:0'),
    r('.shop-bty-card-tags>*', 'flex:none'),
    r('.shop-bty-chip', 'display:inline-block;height:22px;line-height:20px;padding:0 8px;border:1px solid var(--shop-border);border-radius:999px;font-size:12px;color:var(--shop-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;box-sizing:border-box'),
    r('.shop-bty-card-tags>.shop-bty-chip', 'flex:0 1 auto;min-width:0'),
    r('.shop-bty-card-brand', 'font-size:13px;line-height:18px;color:var(--shop-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis'),
    r('.shop-bty-card-title', 'font-size:15.5px;font-weight:500;line-height:1.35;height:2.7em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden'),
    r('.shop-bty-card:hover .shop-bty-card-title', 'text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px'),
    r('.shop-bty-card-vol', 'font-size:13.5px;line-height:18px;color:var(--shop-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis'),
    r('.shop-bty-dots', 'display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--shop-muted)'),
    r('.shop-bty-dots-row', 'display:inline-flex'),
    r('.shop-bty-dots-row i', 'width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1.5px var(--shop-bg),inset 0 0 0 1px rgba(0,0,0,.12)'),
    r('.shop-bty-dots-row i+i', 'margin-left:-3px'),
    r('.shop-bty-card-price', 'margin-top:6px;display:flex;align-items:baseline;gap:8px;flex-wrap:nowrap;overflow:hidden;white-space:nowrap;line-height:22px;font-variant-numeric:tabular-nums'),
    r('.shop-bty-card-price b', 'font-size:15.5px;font-weight:600'),
    r('.shop-bty-card-price b[data-sale="1"]', 'color:var(--shop-sale)'),
    r('.shop-bty-card-price s', 'font-size:13.5px;color:var(--shop-muted)'),
    r('.shop-bty-unit', 'font-size:12.5px;line-height:17px;color:var(--shop-muted);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'),
    ...(nieuw ? [`@media (max-width:640px){${s} .shop-bty-grid{gap:32px 12px}${s} .shop-bty-card-title{font-size:14.5px}${s} .shop-bty-flag{font-size:12px;padding:5px 6px}${s} .shop-bty-card-media img{padding:5% 5%}${s} .shop-bty-card-tags:has(>.shop-bty-dots~.shop-bty-chip){flex-wrap:wrap;height:50px}}`] : [`@media (max-width:640px){${s} .shop-bty-grid{gap:32px 12px}${s} .shop-bty-card-title{font-size:14.5px}${s} .shop-bty-flag{font-size:12px;padding:5px 6px}${s} .shop-bty-card-media img{padding:5% 5%}}`]),
    `@media (max-width:400px){${s} .shop-bty-dots-row i:nth-child(n+4){display:none}${s} .shop-bty-add-price{display:none}}`,
    // In een productrij (StoreSections) zijn de kaarten iets breder op een telefoon; de rij zelf scrolt, de pagina niet.
    // contain:inline-size: de breedte van de rij telt niet mee voor de blokken eromheen, zodat een lange rij kaarten
    // de pagina nooit breder maakt dan het scherm (de rij scrolt zelf).
    r('.shop-carousel-track', 'min-width:0;max-width:100%;contain:inline-size'),
    r('section:has(>.shop-carousel-track)', 'min-width:0'),
    // Alles wat zijwaarts schuift is ook het houvast voor absoluut geplaatste kinderen (zoals .shop-sr-only, de
    // verborgen tekst voor schermlezers): anders hangen die aan de pagina zelf en maken ze die zo breed als de rij.
    r('.shop-carousel-track>.shop-bty-grid,.shop-bty-subnav,.shop-bty-tabs,.shop-bty-nav>ul,.shop-bty-filter-row,.shop-bty-gallery,.shop-bty-card', 'position:relative'),
    r('.shop-carousel-track>.shop-bty-grid', 'overflow-x:auto;overscroll-behavior-x:contain;max-width:100%;min-width:0'),
    `@media (max-width:640px){${s} .shop-carousel-track>.shop-bty-grid{grid-auto-columns:64%}}`,

    // ── Categoriekop ──
    r('.shop-bty-cathead', 'padding:20px 0 0;margin:0 0 32px;border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-crumbs', 'display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:13px;color:var(--shop-muted)'),
    r('.shop-bty-crumbs a', 'display:inline-flex;align-items:center;min-height:44px;color:var(--shop-muted);text-decoration:none'),
    r('.shop-bty-crumbs>span', 'display:inline-flex;align-items:center'),
    r('.shop-bty-crumbs a:hover', 'color:var(--shop-text);text-decoration:underline'),
    r('.shop-bty-cathead h1,.shop-bty-wait-h1', 'font-family:var(--shop-font-heading);font-weight:400;font-size:clamp(36px,5vw,64px);line-height:1.02;letter-spacing:-.015em;margin:22px 0 6px'),
    r('.shop-bty-catcount', 'font-size:14px;color:var(--shop-muted);margin:0 0 26px'),
    r('.shop-bty-subnav', 'display:flex;gap:4px 28px;overflow-x:auto;scrollbar-width:none;margin:0 calc(var(--bty-pad) * -1);padding:0 var(--bty-pad)'),
    r('.shop-bty-subnav::-webkit-scrollbar', 'display:none'),
    r('.shop-bty-subnav a', 'flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px;margin-bottom:4px;padding:0;font-size:15px;color:var(--shop-muted);text-decoration:none;border-bottom:1.5px solid transparent'),
    r('.shop-bty-subnav a:hover', 'color:var(--shop-text)'),
    r('.shop-bty-subnav a[aria-current="page"]', 'color:var(--shop-text);border-bottom-color:var(--shop-text)'),
    r('.shop-bty-subnav sup', 'font-family:var(--shop-font-body);font-size:12px;line-height:1;margin-left:3px;font-variant-numeric:lining-nums tabular-nums;align-self:center;position:relative;top:-5px;vertical-align:baseline'),
    // Plek voor de categoriekop zolang de categorieboom laadt (BeautyCategoryWait), en op elke pagina een hoofdvak van
    // minstens een scherm: de footer begint onder de vouw en springt niet weg als de kop of de producten binnenkomen.
    r('.shop-bty-wait-sub', 'height:48px'),
    r('main', 'min-height:calc(100svh - 56px)'),
    // Filters op huid en ingrediënt: een keuzelijst per groep; een filter tegelijk.
    r('.shop-bty-filters', 'padding:18px 0 22px;border-top:1px solid var(--shop-border)'),
    ...(nieuw ? [r('.shop-bty-filter-row', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:8px')] : [r('.shop-bty-filter-row', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px')]),
    r('.shop-bty-filter-ph', 'height:67px'),
    `${s}:has(.shop-bty-filters) aside div:has(>select:only-child){display:none}`,
    r('.shop-bty-filter', 'display:grid;gap:4px;min-width:0'),
    r('.shop-bty-filter>span', 'font-size:12.5px;font-weight:600;color:var(--shop-muted)'),
    r('.shop-bty-filter select', 'width:100%;height:46px;padding:0 10px;font:inherit;font-size:15px;color:var(--shop-text);background:var(--shop-bg);border:1px solid var(--shop-border);border-radius:var(--shop-radius)'),
    r('.shop-bty-filter[data-on="1"] select', 'border-color:var(--shop-text)'),
    r('.shop-bty-filter-on', 'display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:14px 0 0;font-size:14.5px'),
    r('.shop-bty-filter-on button', 'min-height:32px;background:none;border:0;padding:0;font:inherit;font-size:14px;color:var(--shop-text);text-decoration:underline;text-underline-offset:3px;cursor:pointer'),
    // Telefoon: één rij die zijwaarts schuift, zodat de producten direct onder de filters beginnen.
    `@media (max-width:760px){${s} .shop-bty-cathead{padding-top:0;margin-bottom:14px}${s} .shop-bty-cathead h1,${s} .shop-bty-wait-h1{margin-top:6px}${s} .shop-bty-catcount{margin-bottom:12px}${s} .shop-bty-catcount:empty{display:none}${s} .shop-bty-filters{padding:10px 0 12px}}`,
    `@media (max-width:760px){${s} .shop-bty-filter-row{display:flex;overflow-x:auto;contain:inline-size;scrollbar-width:none;margin:0 calc(var(--bty-pad) * -1);padding:0 var(--bty-pad);scroll-padding:0 var(--bty-pad)}${s} .shop-bty-filter-row::-webkit-scrollbar{display:none}${s} .shop-bty-filter{flex:0 0 44%}${s} .shop-bty-filter select{font-size:16px}}`,

    // ── Productpagina ──
    r('.shop-bty-pdp-crumbs', 'margin:4px 0 22px'),
    r('.shop-bty-pdp', 'display:grid;grid-template-columns:minmax(0,1.4fr) minmax(340px,1fr);gap:64px;align-items:start'),
    r('.shop-bty-gallery', 'display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0'),
    r('.shop-bty-gallery figure', 'margin:0;position:relative;aspect-ratio:4/5;background:var(--shop-surface);overflow:hidden'),
    r('.shop-bty-gallery figure:first-child', 'grid-column:1/-1'),
    // Eén of twee foto's onder elkaar over de volle breedte; bij een even aantal vanaf vier ook de laatste breed
    // (geen losse halve foto onderaan).
    r('.shop-bty-gallery[data-n="1"],.shop-bty-gallery[data-n="2"]', 'grid-template-columns:minmax(0,1fr)'),
    r('.shop-bty-gallery[data-even="1"] figure:last-child', 'grid-column:1/-1'),
    r('.shop-bty-gallery img', 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'),
    r('.shop-bty-gallery-count', 'display:none'),
    r('.shop-bty-buy', 'position:sticky;top:136px;display:flex;flex-direction:column;gap:22px;min-width:0'),
    r('.shop-bty-brandlink', 'font-size:14px;color:var(--shop-muted);text-decoration:none;align-self:flex-start'),
    r('.shop-bty-brandlink:hover', 'color:var(--shop-text);text-decoration:underline'),
    r('.shop-bty-buy h1', 'font-family:var(--shop-font-heading);font-weight:400;font-size:clamp(30px,2.8vw,40px);line-height:1.08;letter-spacing:-.01em;margin:6px 0 0;text-wrap:balance'),
    r('.shop-bty-meta', 'font-size:15px;color:var(--shop-muted);margin:8px 0 0'),
    r('.shop-bty-price', 'display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-variant-numeric:tabular-nums'),
    r('.shop-bty-price b', 'font-size:24px;font-weight:600'),
    r('.shop-bty-price b[data-sale="1"]', 'color:var(--shop-sale)'),
    r('.shop-bty-price s', 'font-size:16px;color:var(--shop-muted)'),
    r('.shop-bty-price em', 'font-style:normal;font-size:14px;font-weight:600;color:var(--shop-sale)'),
    r('.shop-bty-price-sub', 'font-size:13px;color:var(--shop-muted);margin-top:4px;font-variant-numeric:tabular-nums'),
    r('.shop-bty-facts', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));margin:0;border-top:1px solid var(--shop-border)'),
    r('.shop-bty-facts>div', 'padding:12px 12px 12px 0;border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-facts dt', 'font-size:12.5px;color:var(--shop-muted);margin:0 0 3px'),
    r('.shop-bty-facts dd', 'margin:0;font-size:15px'),
    r('.shop-bty-facts dd a', 'color:var(--shop-text);text-underline-offset:3px;text-decoration-thickness:1px'),
    r('.shop-bty-pick-label', 'display:flex;gap:10px;align-items:baseline;font-size:13px;color:var(--shop-muted);margin:0 0 12px'),
    r('.shop-bty-pick-label b', 'font-size:15px;font-weight:600;color:var(--shop-text)'),
    r('.shop-bty-shades', 'display:flex;flex-wrap:wrap;gap:10px'),
    r('.shop-bty-shade', `position:relative;width:38px;height:38px;border-radius:50%;border:0;padding:0;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);transition:box-shadow .25s ${EASE}`),
    r('.shop-bty-shade[aria-pressed="true"]', 'box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 0 0 3px var(--shop-bg),0 0 0 4px var(--shop-text)'),
    r('.shop-bty-shade:hover', 'box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 0 0 3px var(--shop-bg),0 0 0 4px var(--shop-border)'),
    r('.shop-bty-shade[aria-pressed="true"]:hover', 'box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 0 0 3px var(--shop-bg),0 0 0 4px var(--shop-text)'),
    r('.shop-bty-shade[data-out="1"]::after', "content:'';position:absolute;left:50%;top:4px;bottom:4px;width:1.5px;background:var(--shop-bg);transform:rotate(45deg);opacity:.9"),
    r('.shop-bty-shade--text', 'width:auto;height:38px;border-radius:var(--shop-radius);padding:0 14px;background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:14px;box-shadow:inset 0 0 0 1px var(--shop-border)'),
    r('.shop-bty-sizes', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px'),
    r('.shop-bty-size', 'display:grid;gap:2px;text-align:left;padding:11px 12px;background:var(--shop-bg);color:var(--shop-text);border:0;border-radius:var(--shop-radius);box-shadow:inset 0 0 0 1px var(--shop-border);cursor:pointer;font:inherit'),
    r('.shop-bty-size span', 'font-size:15px;font-weight:500'),
    r('.shop-bty-size small', 'font-size:12.5px;color:var(--shop-muted);font-variant-numeric:tabular-nums'),
    r('.shop-bty-size[aria-pressed="true"]', 'box-shadow:inset 0 0 0 1.5px var(--shop-text)'),
    r('.shop-bty-size:disabled', 'opacity:.45;cursor:not-allowed;text-decoration:line-through'),
    r('.shop-bty-add-row', 'display:flex;gap:8px;align-items:stretch'),
    r('.shop-bty-add-row select', 'width:72px;height:54px;padding:0 10px;font:inherit;font-size:15px;background:var(--shop-bg);color:var(--shop-text);border:1px solid var(--shop-border);border-radius:var(--shop-radius)'),
    r('.shop-bty-add', `flex:1;height:54px;display:inline-flex;align-items:center;justify-content:center;gap:10px;background:var(--shop-primary);color:var(--shop-button-text);border:0;border-radius:var(--shop-radius);font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:opacity .2s ${EASE}`),
    r('.shop-bty-add:hover', 'opacity:.9'),
    r('.shop-bty-add-price', 'font-weight:500;opacity:.85;font-variant-numeric:tabular-nums'),
    r('.shop-bty-wish', 'width:54px;height:54px;display:inline-flex;align-items:center;justify-content:center;background:var(--shop-bg);color:var(--shop-text);border:1px solid var(--shop-border);border-radius:var(--shop-radius);cursor:pointer'),
    r('.shop-bty-wish[aria-pressed="true"] svg', 'fill:currentColor'),
    r('.shop-bty-ghost', 'display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;text-decoration:none;background:var(--shop-bg);color:var(--shop-text);border:1px solid var(--shop-border);border-radius:var(--shop-radius);padding:10px 14px;font:inherit;font-size:14px;cursor:pointer'),
    r('.shop-bty-service', 'list-style:none;margin:0;padding:16px 0 0;border-top:1px solid var(--shop-border);display:grid;gap:10px;font-size:14px'),
    r('.shop-bty-service li', 'display:flex;gap:10px;align-items:flex-start'),
    r('.shop-bty-service svg', 'flex:0 0 auto;margin-top:1px;color:var(--shop-muted)'),
    r('.shop-bty-small', 'font-size:13.5px;color:var(--shop-muted)'),
    r('.shop-bty-about', 'margin:96px 0 0;padding:56px 0 0;border-top:1px solid var(--shop-border);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:64px'),
    r('.shop-bty-about h2', 'font-family:var(--shop-font-heading);font-weight:400;font-size:32px;line-height:1.1;margin:0 0 20px'),
    r('.shop-bty-desc', 'font-size:16.5px;line-height:1.75;max-width:62ch;white-space:pre-line;margin:0'),
    r('.shop-bty-block', 'padding:0 0 26px;margin:0 0 26px;border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-block:last-child', 'border-bottom:0;margin-bottom:0'),
    r('.shop-bty-block h3', 'font-family:var(--shop-font-body);font-size:15px;font-weight:600;margin:0 0 10px'),
    r('.shop-bty-block p', 'margin:0;font-size:15px;line-height:1.7'),
    // Zo gebruik je het: genummerde stappen.
    r('.shop-bty-howto', 'list-style:none;margin:0;padding:0;counter-reset:bty-howto;display:grid;gap:12px'),
    r('.shop-bty-howto li', 'counter-increment:bty-howto;display:grid;grid-template-columns:30px minmax(0,1fr);gap:12px;font-size:15px;line-height:1.6'),
    r('.shop-bty-howto li::before', 'content:counter(bty-howto);width:30px;height:30px;border-radius:50%;border:1px solid var(--shop-text);display:inline-flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums'),
    // Ingrediënten: uitklapbaar, per stof de soort en een korte uitleg.
    r('.shop-bty-incibox>summary', 'display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;cursor:pointer;list-style:none;min-height:32px'),
    r('.shop-bty-incibox>summary::-webkit-details-marker,.shop-bty-incilist summary::-webkit-details-marker', 'display:none'),
    r('.shop-bty-incibox>summary h3', 'margin:0!important'),
    r('.shop-bty-incibox>summary::after', "content:'+';font-size:22px;line-height:1;margin-left:auto"),
    r('.shop-bty-incibox[open]>summary::after', "content:'−'"),
    r('.shop-bty-incibox>p', 'margin:12px 0 8px!important'),
    r('.shop-bty-incilist', 'list-style:none;margin:0;padding:0;border-top:1px solid var(--shop-border)'),
    r('.shop-bty-incilist>li', 'border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-incilist summary,.shop-bty-inci-plain', 'display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;font-size:14.5px;cursor:pointer;list-style:none'),
    r('.shop-bty-inci-plain', 'cursor:default;color:var(--shop-muted)'),
    r('.shop-bty-incilist small', 'flex:0 0 auto;font-size:12.5px;color:var(--shop-muted)'),
    r('.shop-bty-incilist details[open] small', 'color:var(--shop-text)'),
    r('.shop-bty-incilist details p', 'margin:0 0 12px!important;font-size:14px!important;color:var(--shop-muted)'),
    // Past in je routine en klanttests.
    r('.shop-bty-fits', 'margin:88px 0 0;padding:44px 0 0;border-top:1px solid var(--shop-border)'),
    r('.shop-bty-fits h2,.shop-bty-tests h2', 'font-family:var(--shop-font-heading);font-weight:400;font-size:32px;line-height:1.1;margin:0 0 8px'),
    r('.shop-bty-fits>p', 'margin:0 0 24px'),
    r('.shop-bty-tests>p', 'margin:0;max-width:60ch'),
    r('.shop-bty-tests #reviews', 'margin-top:20px!important'),
    r('.shop-bty-tests #reviews>h2', 'font-family:var(--shop-font-body)!important;font-size:16px!important;font-weight:600!important;margin:0 0 8px!important'),
    `@media (max-width:960px){${s} .shop-bty-fits{margin-top:56px;padding-top:32px}}`,
    r('.shop-bty-block dl', 'display:grid;grid-template-columns:auto 1fr;gap:8px 24px;margin:0;font-size:15px'),
    r('.shop-bty-block dt', 'color:var(--shop-muted)'),
    r('.shop-bty-block dd', 'margin:0'),
    // Onder de productinformatie: reviews, vragen en productrijen in dezelfde letters; rijkaarten als de productkaart.
    r('.shop-bty-more', 'margin-top:88px'),
    ...(nieuw ? [r('.shop-bty-more h2', 'font-family:var(--shop-font-heading);font-weight:400!important;font-size:28px!important;letter-spacing:-.01em;margin-bottom:14px!important')] : [r('.shop-bty-more h2,section:has(.shop-wcard)>h2', 'font-family:var(--shop-font-heading);font-weight:400!important;font-size:28px!important;letter-spacing:-.01em;margin-bottom:14px!important')]),
    r('.shop-bty-more>section', 'margin-top:56px!important'),
    ...(nieuw ? [] : [r('h1:not([class])', 'font-family:var(--shop-font-heading);font-weight:400!important;letter-spacing:-.01em'), r('.shop-wcard', 'flex:0 0 clamp(150px,22vw,230px)!important'), r('.shop-wcard-media', 'aspect-ratio:4/5!important;background:var(--shop-surface)!important'), r('.shop-wcard-media img', 'position:absolute;inset:0;width:100%!important;height:100%!important;padding:0!important;object-fit:cover!important'), r('.shop-wcard-media+div:has(>span)', 'display:none!important'), r('.shop-wcard>div:not(.shop-wcard-media)', 'text-transform:none!important;letter-spacing:0!important'), r('.shop-wcard>div:last-child', 'font-weight:600!important;font-variant-numeric:tabular-nums')]),
    // Secties uit de stijl High-end die ook hier gebruikt worden (vragen, nieuwsbrief): rustiger, zonder gloed of pil-vorm.
    r('.shop-pro-faq-tag', 'letter-spacing:0;text-transform:none;font-weight:500;font-size:13px'),
    r('.shop-pro-faq-q span:first-child', 'font-weight:400'),
    r('.shop-pro-news::before', 'display:none'),
    // Nieuwsbrief als laatste sectie: direct tegen de footer aan, zonder lege strook ertussen.
    r('.shop-pro-news:last-child', 'margin-bottom:calc(var(--bty-gap) * -1)'),
    r('.shop-pro-news-title', 'font-weight:400'),
    r('.shop-pro-news input[type="email"],.shop-pro-news button[type="submit"]', 'border-radius:var(--shop-radius,0px);height:52px'),
    `@media (max-width:960px){${s} .shop-bty-pdp{grid-template-columns:minmax(0,1fr);gap:28px}${s} .shop-bty-buy{position:static}`
      + `${s} .shop-bty-gallery{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:6px;margin:0 calc(var(--bty-pad) * -1);padding:0 var(--bty-pad);scrollbar-width:none}`
      + `${s} .shop-bty-gallery::-webkit-scrollbar{display:none}`
      + `${s} .shop-bty-gallery figure{flex:0 0 86%;scroll-snap-align:center}${s} .shop-bty-gallery figure:only-child{flex-basis:100%}`
      + `${s} .shop-bty-gallery-count{display:block;font-size:13px;color:var(--shop-muted);margin-top:10px;font-variant-numeric:tabular-nums}`
      + `${s} .shop-bty-about{grid-template-columns:minmax(0,1fr);gap:36px;margin-top:64px;padding-top:40px}}`,

    // ── Footer ──
    r('.shop-bty-footer', 'background:var(--shop-surface);color:var(--shop-text);margin-top:var(--bty-gap)'),
    r('.shop-bty-foot', 'max-width:var(--shop-max);margin:0 auto;padding:64px var(--bty-pad) 40px;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:56px'),
    r('.shop-bty-foot p.shop-bty-foot-name', 'font-family:var(--shop-font-heading);font-size:30px;line-height:1.1;margin:0 0 14px;color:var(--shop-text)'),
    r('.shop-bty-foot p,.shop-bty-foot address', 'font-style:normal;font-size:15px;line-height:1.7;color:var(--shop-muted);margin:0 0 12px;max-width:44ch'),
    r('.shop-bty-foot a', 'color:var(--shop-text);text-decoration:none'),
    r('.shop-bty-foot a:hover', 'text-decoration:underline;text-underline-offset:4px'),
    r('.shop-bty-foot-cols', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:32px'),
    r('.shop-bty-foot-cols h2', 'font-family:var(--shop-font-body);font-size:13px;font-weight:600;color:var(--shop-muted);margin:0 0 14px'),
    r('.shop-bty-foot-cols ul', 'list-style:none;margin:0;padding:0;display:grid;gap:0;font-size:15px'),
    r('.shop-bty-foot-cols a,.shop-bty-foot-bar a,.shop-bty-foot-bar button', 'display:inline-flex;align-items:center;min-height:44px'),
    r('.shop-bty-foot-bar select', 'min-height:44px;font-size:16px!important'),
    r('.shop-bty-foot-bar', 'max-width:var(--shop-max);margin:0 auto;padding:22px var(--bty-pad) 34px;border-top:1px solid var(--shop-border);display:flex;gap:14px 28px;flex-wrap:wrap;align-items:center;justify-content:space-between;font-size:13px;color:var(--shop-muted)'),
    r('.shop-bty-foot-bar a,.shop-bty-foot-bar button', 'color:var(--shop-muted);font:inherit;font-size:13px;background:none;border:0;padding:0;cursor:pointer;text-decoration:none'),
    r('.shop-bty-foot-bar a:hover,.shop-bty-foot-bar button:hover', 'color:var(--shop-text);text-decoration:underline'),
    r('.shop-bty-foot-legal,.shop-bty-pay', 'display:flex;gap:6px 18px;flex-wrap:wrap;align-items:center;list-style:none;margin:0;padding:0'),
    `@media (max-width:800px){${s} .shop-bty-foot{grid-template-columns:minmax(0,1fr);gap:40px;padding-top:48px}}`,

    // ── Homepage-secties ──
    r('.shop-bty-sec', 'max-width:var(--shop-max);margin:0 auto var(--bty-gap);padding:0 var(--bty-pad)'),
    r('.shop-bty-sec-head', 'display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin:0 0 28px'),
    r('.shop-bty-sec-head p', 'margin:12px 0 0;font-size:16px;line-height:1.6;color:var(--shop-muted);max-width:52ch'),
    r('.shop-bty-eyebrow', 'font-size:13px;font-weight:600;color:var(--shop-accent);margin:0 0 12px'),
    `@keyframes bty-drop{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`,
    `@keyframes bty-fade{from{opacity:0}to{opacity:1}}`,
    `@media (max-width:800px){${s} .shop-bty-sec-head{display:block}}`,
    // Huidtest: bovenaan de homepage, links de vraag van de test, rechts de antwoorden (telefoon: onder elkaar).
    r('.shop-bty-testsec', 'background:var(--shop-surface);margin:0 0 var(--bty-gap)'),
    r('.shop-bty-test', 'max-width:var(--shop-max);margin:0 auto;padding:56px var(--bty-pad) 64px;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:56px;align-items:start'),
    r('.shop-bty-test-intro h2', 'font-size:clamp(32px,4.2vw,58px);line-height:1.02'),
    r('.shop-bty-test-intro>p:not(.shop-bty-eyebrow)', 'margin:16px 0 0;font-size:16.5px;line-height:1.6;color:var(--shop-muted);max-width:40ch'),
    r('.shop-bty-test-progress', 'list-style:none;display:flex;gap:6px;margin:28px 0 0;padding:0;max-width:260px'),
    r('.shop-bty-test-progress li', `flex:1;height:3px;background:var(--shop-border);transition:background .35s ${EASE}`),
    r('.shop-bty-test-progress li[data-on="1"]', 'background:var(--shop-text)'),
    r('.shop-bty-test fieldset', 'border:0;margin:0;padding:0;min-width:0'),
    r('.shop-bty-test legend', 'display:grid;gap:8px;padding:0;margin:0 0 20px;font-family:var(--shop-font-heading);font-size:clamp(22px,2.2vw,30px);line-height:1.2;outline:none'),
    r('.shop-bty-test legend .shop-bty-small,.shop-bty-test-result .shop-bty-small', 'font-family:var(--shop-font-body)'),
    r('.shop-bty-test-options', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px'),
    r('.shop-bty-test-options button', `min-height:64px;padding:14px 18px;text-align:left;background:var(--shop-bg);color:var(--shop-text);border:1px solid var(--shop-border);border-radius:var(--shop-radius);font:inherit;font-size:16px;font-weight:500;line-height:1.3;cursor:pointer;transition:border-color .2s ${EASE},background .2s ${EASE}`),
    r('.shop-bty-test-options button:hover', 'border-color:var(--shop-text)'),
    r('.shop-bty-test-options button[aria-pressed="true"]', 'background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)'),
    r('.shop-bty-test-nav', 'display:flex;gap:10px;flex-wrap:wrap;margin-top:18px'),
    r('.shop-bty-test-result', 'display:grid;gap:6px;margin:0 0 22px;font-family:var(--shop-font-heading);font-size:clamp(22px,2.2vw,30px);line-height:1.2;outline:none'),
    `@media (max-width:860px){${s} .shop-bty-test{grid-template-columns:minmax(0,1fr);gap:24px;padding:32px var(--bty-pad) 40px}${s} .shop-bty-test-progress{margin-top:18px}}`,
    // Met foto: de foto vult de linkerkant tot de rand, vraag en antwoorden staan ernaast onder elkaar.
    r('.shop-bty-testsec[data-foto]', 'display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr)'),
    r('.shop-bty-testfoto', 'width:100%;height:100%;min-height:clamp(480px,76vh,720px);object-fit:cover;object-position:50% 30%;display:block'),
    r('[data-foto]>.shop-bty-test', 'grid-template-columns:minmax(0,1fr);gap:36px;align-content:center;max-width:820px;margin:0;padding:48px clamp(24px,5vw,80px)'),
    `@media (max-width:860px){${s} .shop-bty-testsec[data-foto]{grid-template-columns:minmax(0,1fr)}${s} .shop-bty-testfoto{height:auto;min-height:0;aspect-ratio:5/4}${s} [data-foto]>.shop-bty-test{gap:24px;padding:28px var(--bty-pad) 36px}}`,
    `@media (max-width:480px){${s} .shop-bty-test-options{grid-template-columns:minmax(0,1fr)}${s} .shop-bty-test-options button{min-height:54px}}`,
    // Routine in stappen: genummerde stappen naast elkaar (telefoon: onder elkaar), elk met een klein product.
    r('.shop-bty-steps', 'list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--bty-steps,3),minmax(0,1fr));gap:20px'),
    r('.shop-bty-steps li', 'min-width:0;display:flex;flex-direction:column;gap:10px'),
    r('.shop-bty-step', 'display:flex;gap:12px;align-items:baseline;padding-top:14px;border-top:1px solid var(--shop-text)'),
    r('.shop-bty-step b', 'font-family:var(--shop-font-heading);font-weight:400;font-size:22px'),
    r('.shop-bty-step span', 'font-size:16px;font-weight:600'),
    r('.shop-bty-step-text', 'margin:0;font-size:14.5px;line-height:1.55;color:var(--shop-muted)'),
    r('.shop-bty-stepcard', `${nieuw ? 'display:grid;gap:14px;align-content:start' : 'display:grid;grid-template-columns:84px minmax(0,1fr);gap:14px;align-items:center;padding:10px;background:var(--shop-bg);border:1px solid var(--shop-border);border-radius:var(--shop-radius);min-height:126px'};color:var(--shop-text);text-decoration:none`),
    r('.shop-bty-stepcard[data-wait="1"]', `background:var(--shop-surface);border-color:transparent${nieuw ? ';min-height:200px' : ''}`),
    r('.shop-bty-stepcard:hover .shop-bty-card-title', 'text-decoration:underline;text-underline-offset:3px'),
    r(nieuw ? '.shop-bty-steps li[aria-current="step"] .shop-bty-stepcard-media' : '.shop-bty-steps li[aria-current="step"] .shop-bty-stepcard', nieuw ? 'outline:2px solid var(--shop-text);outline-offset:3px' : 'border-color:var(--shop-text)'),
    r('.shop-bty-stepcard-media', `position:relative;display:block;aspect-ratio:${nieuw ? '1/1' : '4/5'};background:var(--shop-surface)${nieuw ? ';overflow:hidden' : ''}`),
    r('.shop-bty-stepcard-media img', 'position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:8%;object-fit:contain;mix-blend-mode:multiply'),
    r('.shop-bty-stepcard-body', 'display:grid;gap:3px;min-width:0'),
    r('.shop-bty-routine-add', 'display:grid;gap:8px;justify-items:start;margin-top:22px'),
    r('.shop-bty-routine-add .shop-bty-add', 'flex:none;padding:0 26px;height:52px'),
    r('.shop-bty-routine-add p', 'margin:0'),
    r('.shop-bty-routine-add .shop-bty-add-price', 'display:inline!important'),
    r('.shop-bty-tabs', 'display:flex;gap:8px;overflow-x:auto;contain:inline-size;scrollbar-width:none;margin:0 calc(var(--bty-pad) * -1) 24px;padding:2px var(--bty-pad)'),
    r('.shop-bty-tabs::-webkit-scrollbar', 'display:none'),
    r('.shop-bty-tabs button', 'flex:0 0 auto;height:44px;padding:0 18px;border:1px solid var(--shop-border);border-radius:999px;background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:15px;cursor:pointer'),
    r('.shop-bty-tabs button[aria-pressed="true"]', 'background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)'),
    `@media (max-width:800px){${s} .shop-bty-steps{grid-template-columns:minmax(0,1fr);gap:22px}${nieuw ? `${s} .shop-bty-stepcard{grid-template-columns:128px minmax(0,1fr);align-items:center}` : ''}${s} .shop-bty-routine-add .shop-bty-add{width:100%}}`,
    // Huidtest als venster (knop in de kop): telefoon over het hele scherm.
    r('.shop-bty-dialog', `position:fixed;inset:0;z-index:60;background:rgba(42,33,30,.42);display:flex;align-items:center;justify-content:center;padding:24px;animation:bty-fade .2s ${EASE}`),
    r('.shop-bty-dialog-box', 'position:relative;width:100%;max-width:1040px;max-height:calc(100vh - 48px);overflow-y:auto;background:var(--shop-surface);outline:none;overscroll-behavior:contain'),
    r('.shop-bty-dialog-close', 'position:absolute;top:10px;right:10px;z-index:1;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:var(--shop-text);cursor:pointer'),
    r('.shop-bty-test--dialog', 'padding-top:48px'),
    `@media (max-width:640px){${s} .shop-bty-dialog{padding:0}${s} .shop-bty-dialog-box{max-height:100%;height:100%}}`,
    // Ingrediënten A tot Z: springletters, daarna per letter een rijtje namen met het aantal producten.
    r('.shop-bty-az-jump', 'display:flex;flex-wrap:wrap;gap:4px;margin:0 0 28px'),
    r('.shop-bty-az-jump a', 'display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:44px;border:1px solid var(--shop-border);border-radius:var(--shop-radius);color:var(--shop-text);text-decoration:none;font-size:15px;font-weight:500'),
    r('.shop-bty-az-jump a:hover', 'border-color:var(--shop-text)'),
    r('.shop-bty-az', 'columns:4 220px;column-gap:40px'),
    r('.shop-bty-az-group', 'break-inside:avoid;padding:0 0 22px;scroll-margin-top:140px'),
    r('.shop-bty-az-group h3', 'font-family:var(--shop-font-heading);font-weight:400;font-size:30px;line-height:1;margin:0 0 8px;padding-bottom:8px;border-bottom:1px solid var(--shop-border)'),
    r('.shop-bty-az-group ul', 'list-style:none;margin:0;padding:0'),
    r('.shop-bty-az-group a', 'display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:0;font-size:16px;color:var(--shop-text);text-decoration:none'),
    r('.shop-bty-az-group a:hover', 'text-decoration:underline;text-underline-offset:4px'),
    r('.shop-bty-az-group small', 'font-size:12.5px;color:var(--shop-muted);font-variant-numeric:tabular-nums'),
    `@media (max-width:640px){${s} .shop-bty-az{columns:2 140px;column-gap:24px}${s} .shop-bty-az-jump a{min-width:44px;height:44px}}`,

    // Telefoon: vaste koopbalk onderaan zodra de koopknop uit beeld is (alleen op smalle schermen).
    r('.shop-bty-stickybuy', `display:none;position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--shop-bg);border-top:1px solid var(--shop-border);padding:10px var(--bty-pad) calc(10px + env(safe-area-inset-bottom));gap:12px;align-items:center;animation:bty-up .3s ${EASE}`),
    r('.shop-bty-stickybuy>div', 'flex:1;min-width:0;display:grid;gap:2px'),
    r('.shop-bty-stickybuy-name', 'font-size:13px;color:var(--shop-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis'),
    r('.shop-bty-stickybuy b', 'font-size:16px;font-variant-numeric:tabular-nums'),
    r('.shop-bty-stickybuy .shop-bty-add', 'flex:0 0 auto;height:48px;padding:0 20px'),
    `@keyframes bty-up{from{transform:translateY(100%)}to{transform:none}}`,
    ...(nieuw ? [`@media (max-width:960px){${s} .shop-bty-stickybuy{display:flex}${s}:has(.shop-bty-stickybuy) .shop-hulpknop{bottom:104px}${s}:has(.shop-bty-stickybuy) .shop-bty-footer{padding-bottom:84px}}`] : [`@media (max-width:960px){${s} .shop-bty-stickybuy{display:flex}${s}:has(.shop-bty-stickybuy) .shop-bty-footer{padding-bottom:84px}}`]),
    // Tikdoelen op een telefoon minstens 24 px hoog (kruimelpad, footer, links in de feiten), velden 16 px (geen zoom in iOS).
    `@media (max-width:960px){${s} .shop-bty-foot-cols a,${s} .shop-bty-foot-bar a,${s} .shop-bty-foot-bar button{display:inline-block;padding:5px 0}`
      + `${s} .shop-bty-facts dd a,${s} .shop-bty-brandlink{display:inline-block;padding:4px 0}${s} .shop-bty-foot-cols ul{gap:2px}`
      + `${s} input,${s} select,${s} textarea{font-size:16px!important}${s} .shop-bty-flag{font-size:12px}${s} .shop-bty-subnav sup{font-size:12px}}`,
    // Pro-secties (vragen, nieuwsbrief) en de aankondiging: tikdoelen minstens 24 px, geen tekst onder 12 px.
    // Aankondigingsbalk (gedeelde code): de link zelf 44 hoog, de balk niet hoger dan nodig.
    r('div[role="region"][aria-label]:has(>a)', 'padding-top:0!important;padding-bottom:0!important'),
    r('div[role="region"]>a', 'display:inline-flex;align-items:center;min-height:44px;padding:0 4px'),
    // Link naar de uitleg over de volgorde naast Sorteren (gedeelde code, zonder klasse).
    r('a[href$="/sortering"]:not(footer *)', 'display:inline-flex;align-items:center;min-height:44px'),
    // Catalogus (gedeelde code): Filters-knop, filterchips en Sorteren 44 hoog, keuzelijst in 16 px (iOS zoomt anders in).
    r('main aside[aria-label]>button,main div:has(>select)>button', 'min-height:44px'),
    r('main select', 'min-height:44px;font-size:16px!important'),
    // Werkbalk boven de resultaten (gedeelde code: filterchips, aantal, Sorteren, uitleg volgorde): één regel die
    // zijwaarts schuift, zodat hij niet van hoogte wisselt als de categoriechip of het aantal verandert.
    ...(nieuw ? [r('main div:has(>select):has(>a[href$="/sortering"])', 'flex-wrap:nowrap!important;height:var(--v-veld-hoog);box-sizing:border-box;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;position:relative;contain:inline-size;white-space:nowrap')] : [r('main div:has(>select):has(>a[href$="/sortering"])', 'flex-wrap:nowrap!important;height:44px;box-sizing:border-box;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;position:relative;contain:inline-size;white-space:nowrap')]),
    r('main div:has(>select):has(>a[href$="/sortering"])>*', 'flex:none'),
    r('main div:has(>select):has(>a[href$="/sortering"])>span:empty', 'flex:1 0 8px'),
    // Op een telefoon komt de Filters-knop (gedeelde code) boven de resultaten zodra de filters binnen zijn: zijn plek
    // (knop 44 + 6 marge + 24 tussenruimte) is er al tijdens het laden, de resultaten schuiven dan niet omlaag.
    r('.shop-link-arrow,.shop-pro-more', 'display:inline-flex;align-items:center;min-height:32px;font-size:13px!important'),
    r('.shop-pro-news input[type="email"]', 'min-height:48px!important'),
    r('input[type="checkbox"],input[type="radio"]', 'width:24px;height:24px;accent-color:var(--shop-primary);flex:0 0 auto'),
    `@media (prefers-reduced-motion:reduce){${s} .shop-bty-menu,${s} .shop-bty-searchrow,${s} .shop-bty-stickybuy,${s} .shop-bty-dialog{animation:none}${s} .shop-bty-card-media img,${s} .shop-bty-test-progress li,${s} .shop-bty-test-options button,${s} .shop-bty-add,${s} .shop-bty-testbtn,${s} .shop-bty-shade{transition:none}}`,
  ].join('');
}

// Binnenpagina's en rijen in de stijl Beauty (waarden voor front/vormCss.js): porselein, dunne letters en een overzicht
// met een fijne rand binnen het vlak, zoals het etiket op een potje.
export const beautyVorm = (s) => vormWaarden(s, {
  rand: 'var(--bty-pad)',
  'kop-letter': 0.52, kop: 'clamp(38px,5.2vw,72px)', 'kop-dik': 400, 'kop-spatie': '-.02em', 'kop-regel': 1.02, 'kop-onder': 'clamp(24px,3.4vw,48px)', kop2: 'clamp(24px,2.2vw,32px)', 'kop2-dik': 400,
  vlak: 'var(--shop-surface)', 'vlak-rand': 0, 'bon-pad': 'clamp(28px,3vw,42px)', veld: 'color-mix(in srgb,var(--shop-bg) 45%,#fff)', 'veld-hoog': '52px', 'knop-hoog': '54px', 'knop-dik': 500, 'label-dik': 500,
  'foto-lucht': 0, 'foto-pas': 'cover', 'foto-meng': 'normal', kaart: '230px', 'merk-bg': 'transparent', 'merk-tekst': 'var(--shop-accent)', 'merk-rand': 0, mand: '104px', 'mand-verh': '4/5',
})
  + `${s} .shop-bon{box-shadow:inset 0 0 0 9px var(--shop-surface),inset 0 0 0 10px color-mix(in srgb,var(--shop-text) 26%,var(--shop-surface))}${s} .shop-badge{padding:0}`
  + `${s} .shop-stap>.shop-kop2::before{color:var(--shop-accent)}${s} .shop-bonregel.shop-bontotaal{font-family:var(--shop-font-heading);font-weight:400;font-size:25px}`;
