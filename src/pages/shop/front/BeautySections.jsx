// Homepage-secties en categoriekop van de stijl Beauty en verzorging. Secties:
// beauty_test (huidtest bovenaan: vier vragen, de uitkomst is een routine), beauty_routine (routines in stappen per
// behoefte, als set in de winkelwagen) en beauty_inci (ingrediëntenregister A tot Z uit het kenmerk werkstof).
// Huidtest en routines staan in BeautyRoutine.jsx (ook gebruikt door de kop en de productpagina).
// BeautyCategoryNav: kruimelpad, titel, aantal, subcategorieën en filters op huidtype, behoefte, bevat en zonder
// (vervangt CategoryNav bij category_header 'beauty').
// Alle tekst als tekst (React escapet); links via go. Opmaak: beautyCss.js.

import React, { useContext, useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { nodeSlug, safeImg } from './themeKit';
import { nieuw } from './vorm';
import { ShopLook, aantalProducten } from './proKit';
import { BTY_KEYS, imgAttrs, attrHref, azGroups, findTrail, lastPart } from './beautyKit';
import { Routines, SkinTest, attrValues } from './BeautyRoutine';

export { sourceQuery } from './BeautyRoutine';

const open = (go, to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };

function Test({ s, go }) {
  const img = nieuw() ? safeImg(s.image) : null; // met een foto opent de homepage: foto links, de test ernaast
  return (
    <section id="huidtest" className="shop-bty-testsec" data-foto={img ? '1' : undefined} aria-label={tNL("Huidtest")}>
      {img && <img className="shop-bty-testfoto" {...imgAttrs(img, '(max-width: 860px) 100vw, 42vw')} alt={s.image_alt || ''} width="1200" height="1500" fetchpriority="high" />}
      <SkinTest s={s} go={go} />
    </section>
  );
}

/** Ingrediëntenregister: de waarden van het kenmerk (standaard werkstof) per letter, met springletters erboven. */
function Inci({ s, go }) {
  const { api, root = '' } = useContext(ShopLook);
  const key = s.key || BTY_KEYS.active;
  const [vals, setVals] = useState(null);
  useEffect(() => {
    if (!api) return undefined;
    let live = true;
    attrValues(api, key).then((v) => { if (live) setVals(v || []); });
    return () => { live = false; };
  }, [api, key]);
  if (!vals || vals.length < 3) return null;
  const groups = azGroups(vals, (v) => v.value);
  const jump = (letter) => (e) => { e.preventDefault(); document.getElementById(`bty-az-${letter}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <section className="shop-bty-sec shop-bty-inci-sec" aria-labelledby="bty-inci-h">
      <div className="shop-bty-sec-head">
        <div><h2 id="bty-inci-h" className="shop-bty-h2">{s.title || tNL("Ingrediënten van A tot Z")}</h2>{s.text && <p>{s.text}</p>}</div>
      </div>
      <nav className="shop-bty-az-jump" aria-label={tNL("Spring naar letter")}>
        {groups.map((g) => <a key={g.letter} href={`#bty-az-${g.letter}`} onClick={jump(g.letter)}>{g.letter}</a>)}
      </nav>
      <div className="shop-bty-az">
        {groups.map((g) => (
          <div key={g.letter} id={`bty-az-${g.letter}`} className="shop-bty-az-group">
            <h3 aria-hidden="true">{g.letter}</h3>
            <ul aria-label={tNLt`Letter ${g.letter}`}>
              {g.items.map((v) => (
                <li key={v.value}><a href={`${root}${attrHref(key, v.value)}`} onClick={open(go, attrHref(key, v.value))}><span>{v.value}</span><small aria-hidden="true">{v.products}</small><span className="shop-sr-only">, {tNLt`${v.products} producten`}</span></a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Een beauty-sectie (HomeSections roept dit aan voor de soorten beauty_*). */
export function renderBeautySection(sec, i, { go }) {
  const s = sec.settings || {};
  const k = sec.id || `${sec.type}-${i}`;
  switch (sec.type) {
    case 'beauty_test': return <Test key={k} s={s} go={go} />;
    case 'beauty_routine': return <Routines key={k} s={s} go={go} />;
    case 'beauty_inci': return <Inci key={k} s={s} go={go} />;
    default: return null;
  }
}

// Filters in de categoriekop: een kenmerk tegelijk (de winkel filtert op één kenmerk), als keuzelijst per groep.
// Eerst huidtype, behoefte, bevat en zonder; de keuzelijsten met kenmerken in de filterkolom vallen dan weg (beautyCss).
const FILTER_GROUPS = () => [
  [BTY_KEYS.skin, tNL("Huidtype")], [BTY_KEYS.need, tNL("Behoefte")], [BTY_KEYS.active, tNL("Bevat")], [BTY_KEYS.free, tNL("Zonder")],
];
function Filters({ attrs, attr, setAttr }) {
  // Kenmerken nog onderweg (null): de plek van de filterrij alvast vrijhouden, anders schuiven de producten omlaag.
  if (attrs === null && setAttr) return <div className="shop-bty-filters" data-wait="1" aria-hidden="true"><div className="shop-bty-filter-ph" /></div>;
  const list = Array.isArray(attrs) ? attrs : [];
  const main = FILTER_GROUPS().map(([key, label]) => ({ key, label, values: list.find((a) => String(a?.key).toLowerCase() === key)?.values || [] }));
  // Daarna de overige filterbare kenmerken van de winkel (haartype, geurfamilie...), zodat alles op één plek staat.
  const rest = list.filter((a) => a?.key && !main.some((g) => g.key === String(a.key).toLowerCase())).map((a) => ({ key: a.key, label: a.label || a.key, values: a.values || [] }));
  const groups = [...main, ...rest].filter((g) => g.values.length);
  if (!groups.length || !setAttr) return null;
  const [ak, av] = attr ? [attr.slice(0, attr.indexOf('=')), attr.slice(attr.indexOf('=') + 1)] : ['', ''];
  const active = groups.find((g) => g.key === ak);
  return (
    <div className="shop-bty-filters">
      {/* veldrij-ok: schuifbare filterknoppen */}
      <div className="shop-bty-filter-row">
        {groups.map((g) => (
          <label key={g.key} className="shop-bty-filter" data-on={g.key === ak ? '1' : '0'}>
            <span>{g.label}</span>
            <select value={g.key === ak ? attr : ''} onChange={(e) => setAttr(e.target.value)}>
              <option value="">{tNL("Alles")}</option>
              {g.values.map((v) => <option key={v.value} value={`${g.key}=${v.value}`}>{g.key === BTY_KEYS.free ? tNLt`Zonder ${v.value.toLowerCase()}` : v.value} ({v.products})</option>)}
            </select>
          </label>
        ))}
      </div>
      {active && (
        <p className="shop-bty-filter-on">
          <span>{active.label}: <b>{active.key === BTY_KEYS.free ? tNLt`zonder ${av.toLowerCase()}` : av}</b></span>
          <button type="button" onClick={() => setAttr('')}>{tNL("Filter wissen")}</button>
        </p>
      )}
    </div>
  );
}

/**
 * Categoriekop van de stijl Beauty: kruimelpad, grote titel, aantal producten, de subcategorieën als rij (bij een
 * categorie zonder subcategorieën de categorieën ernaast) en de filters op huid en ingrediënt. Zonder categorie maar
 * met een behoefte of ingrediënt als filter: die als titel (de links in de kop en het register komen hier uit).
 */
/**
 * Plek voor de categoriekop zolang de categorieboom laadt: dezelfde regels (kruimelpad, titel, aantal, subcategorieën,
 * filterrij) met dezelfde maten, zodat de producten niet omlaag springen als de echte kop verschijnt.
 */
export function BeautyCategoryWait() {
  return (
    <div className="shop-bty-cathead" data-wait="1" aria-hidden="true">
      <div className="shop-bty-crumbs"><span style={{ minHeight: 44 }}>&nbsp;</span></div>
      <div className="shop-bty-wait-h1">&nbsp;</div>
      <p className="shop-bty-catcount">&nbsp;</p>
      <div className="shop-bty-wait-sub" />
      <div className="shop-bty-filters"><div className="shop-bty-filter-ph" /></div>
    </div>
  );
}

export function BeautyCategoryNav({ tree, path, go, root = '', attrs = null, attr = '', setAttr = null }) {
  const trail = findTrail(tree, path);
  const node = trail ? trail[trail.length - 1] : null;
  const parent = trail && trail.length > 1 ? trail[trail.length - 2] : null;
  // Een pad dat niet in de boom staat (eigen feedpad): geen rij, alleen de titel.
  const row = node ? (node.children?.length ? node.children : (parent ? parent.children : [])) : (path ? [] : (tree || []));
  const attrTitle = !path && attr ? attr.slice(attr.indexOf('=') + 1) : null;
  const title = node ? node.name : (path ? lastPart(path) : (attrTitle || tNL("Alle producten")));
  return (
    <header className="shop-bty-cathead">
      {(trail || path) && <nav aria-label={tNL("Kruimelpad")} className="shop-bty-crumbs">
        <a href={`${root}/producten`} onClick={open(go, '/producten')}>{tNL("Alle producten")}</a>
        {(trail || []).slice(0, -1).map((n) => (
          <React.Fragment key={n.path}><span aria-hidden="true">/</span><a href={`${root}/categorie/${nodeSlug(n)}`} onClick={open(go, `/categorie/${nodeSlug(n)}`)}>{n.name}</a></React.Fragment>
        ))}
      </nav>}
      <h1>{title}</h1>
      {node?.count != null ? <p className="shop-bty-catcount">{aantalProducten(node.count)}</p> : <p className="shop-bty-catcount" />}
      {row.length > 0 && (
        <nav className="shop-bty-subnav" aria-label={tNL("Categorieën")}>
          {parent && !node?.children?.length && <a href={`${root}/categorie/${nodeSlug(parent)}`} onClick={open(go, `/categorie/${nodeSlug(parent)}`)}>{tNLt`Alles in ${parent.name}`}</a>}
          {row.map((n) => (
            <a key={n.path} href={`${root}/categorie/${nodeSlug(n)}`} onClick={open(go, `/categorie/${nodeSlug(n)}`)} aria-current={node && n.path === node.path ? 'page' : undefined}>
              <span>{n.name}</span>{n.count != null && <><sup aria-hidden="true">{n.count}</sup><span className="shop-sr-only">, {aantalProducten(n.count)}</span></>}
            </a>
          ))}
        </nav>
      )}
      <Filters attrs={attrs} attr={attr} setAttr={setAttr} />
    </header>
  );
}
