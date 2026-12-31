// Categoriekop in de stijl High-end (layout.category_header = 'hero'). Vorige vorm: donker vlak met kruimelpad, bovenregel,
// grote titel, aantallen en topmerken, onderaan een rij voordelen. Nieuwe vorm: laag licht vlak met kruimelpad, titel, aantal en
// de topmerken op een regel (klik = filter op dat merk), zodat de producten meteen volgen. SortPills: sorteren als
// knoppen met het aantal resultaten. Gegevens komen uit de catalogus (ShopPage Catalog). Opmaak: front/proCss.js.

import React, { useId } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { brandStats, fmtCount, aantalProducten } from './proKit';
import { ProIcon } from './ProIcons';
import { nieuw } from './vorm'; // vorige of nieuwe vorm van de winkel

function Crumb({ c, root, go, current }) {
  if (current || !c.to) return <span aria-current={current ? 'page' : undefined}>{c.label}</span>;
  return <a href={`${root}${c.to === '/' ? '' : c.to}` || '/'} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(c.to); }}>{c.label}</a>;
}

/**
 * crumbs: [{ label, to }] (de laatste is de huidige pagina); total: aantal producten (null = nog laden);
 * facets: facetten van de catalogus (voor de merken); onBrand(naam): filter op merk; usps: korte teksten; resultsId: anker.
 */
export function CategoryHero({ crumbs = [], eyebrow, title, description, total, facets, onBrand, usps = [], resultsId, root = '', go, laden = false }) {
  const id = useId();
  const brands = brandStats(facets, 4);
  const scroll = () => { try { document.getElementById(resultsId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* geen DOM */ } };
  const desc = description || (total != null && total > 0
    ? (brands.count > 1 ? tNLt`${fmtCount(total)} producten van ${brands.count} merken.`
      : tNLt`${fmtCount(total)} producten.`)
    : null);
  return (
    <section className="shop-cat-hero" aria-labelledby={`${id}-h`} data-laden={nieuw() ? undefined : laden ? '1' : undefined}>
      <div className="shop-cat-hero-inner">
        {crumbs.length > 0 && (
          <nav aria-label={tNL("Kruimelpad")} className="shop-cat-crumbs">
            {crumbs.map((c, i) => (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <span aria-hidden="true">›</span>}
                <Crumb c={c} root={root} go={go} current={i === crumbs.length - 1} />
              </React.Fragment>
            ))}
          </nav>
        )}
        <div style={{ minWidth: 0 }}>
          {eyebrow && !nieuw() && <p className="shop-cat-eyebrow" style={{ margin: 0 }}>{eyebrow}</p>}
          <h1 id={`${id}-h`} className="shop-pro-display shop-cat-title">{title}</h1>
          {(desc || nieuw()) && <p className="shop-cat-desc">{desc}</p>}{!nieuw() && total > 0 && (
            <div className="shop-cat-cta">
              <button type="button" className="shop-pro-btn shop-pro-btn--light" onClick={scroll}>{tNLt`Bekijk ${fmtCount(total)} producten`} <ProIcon name="down" size={16} /></button>
            </div>
          )}
        </div>
        {nieuw() ? brands.top.length > 1 && onBrand && (
          <section className="shop-cat-aside" aria-label={tNL("Topmerken")}>
            <p className="shop-cat-eyebrow" style={{ margin: 0 }}>{tNL("Topmerken")}</p>
            <ul className="shop-cat-brands">
              {brands.top.map((b) => (
                <li key={b.value}><button type="button" onClick={() => onBrand(b.value)} aria-label={tNLt`Alleen ${b.label}, ${b.count} producten`}><span>{b.label}</span><span>{fmtCount(b.count)}</span></button></li>
              ))}
            </ul>
          </section>
        ) : <section className="shop-cat-aside" aria-label={tNL("In deze selectie")}>
          <dl style={{ margin: 0 }}>
            <div className="shop-cat-stat"><dt>{tNL("Producten")}<small>{tNL("In deze selectie")}</small></dt><dd>{total == null ? '…' : fmtCount(total)}</dd></div>
            {brands.count > 0 && <div className="shop-cat-stat"><dt>{tNL("Merken")}<small>{tNL("Om uit te kiezen")}</small></dt><dd>{fmtCount(brands.count)}</dd></div>}
          </dl>
          {brands.top.length > 1 && onBrand && (
            <>
              <p className="shop-cat-eyebrow" style={{ margin: '18px 0 0' }}>{tNL("Topmerken")}</p>
              <ul className="shop-cat-brands">
                {brands.top.map((b) => (
                  <li key={b.value}><button type="button" onClick={() => onBrand(b.value)} aria-label={tNLt`Alleen ${b.label}, ${b.count} producten`}><span>{b.label}</span><span>{fmtCount(b.count)}</span></button></li>
                ))}
              </ul>
            </>
          )}
        </section>}
        {!nieuw() && (usps.length > 0 || total > 0) && (
          <div className="shop-cat-usps">
            {usps.slice(0, 5).map((u) => <span key={u}><ProIcon name="check" size={14} />{u}</span>)}
            {total > 0 && <button type="button" onClick={scroll}>{tNL("Naar de producten")} <ProIcon name="chevron" size={13} /></button>}
          </div>
        )}
      </div>
    </section>
  );
}

const SORTS = () => [['', tNL("Aanbevolen")], ['popular', tNL("Populair")], ['newest', tNL("Nieuwste")], ['price_asc', tNL("Prijs laag-hoog")], ['price_desc', tNL("Prijs hoog-laag")]];
/** Sorteren als knoppen (aria-pressed) met rechts het aantal resultaten. */
export function SortPills({ value = '', onChange, total }) {
  return (
    <div className="shop-pro-sortbar" role="group" aria-label={tNL("Sorteren")}>
      <span className="shop-pro-sortlabel" aria-hidden="true">{tNL("Sorteer")}</span>
      {SORTS().map(([k, label]) => <button key={k || 'aanbevolen'} type="button" className="shop-pro-sort" aria-pressed={value === k} onClick={() => onChange(k)}>{label}</button>)}
      {total != null && <span className="shop-pro-total" role="status">{aantalProducten(total, fmtCount(total))}</span>}
    </div>
  );
}
