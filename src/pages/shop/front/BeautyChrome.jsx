// Kop en footer in de stijl Beauty en verzorging (layout.header / layout.footer = 'beauty').
// Kop: menu en zoeken links, het logo in het midden, rechts de knop "Doe de huidtest" (als de homepage een huidtest
// heeft; opent hem als venster), account, favorieten en de winkelwagen. Daaronder een rij met huidbehoeften (de
// waarden van het kenmerk behoefte, elk een link naar de producten daarvoor). De producttypes (het hoofdmenu van de
// winkel) zitten achter Menu: een paneel met per hoofdcategorie de subcategorieën. Zonder kenmerk behoefte staat het
// hoofdmenu zelf in de rij. Links via linkHref (geen javascript:). Opmaak: front/beautyCss.js.

import React, { useContext, useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { linkHref, isExternal, safeImg } from './themeKit';
import { ProIcon } from './ProIcons';
import { ShopLook } from './proKit';
import { returnCheckText } from '../levering';
import { BTY_KEYS, attrHref } from './beautyKit';
import { SkinTestDialog, attrValues } from './BeautyRoutine';

/** Link uit het menu: intern via go (SPA), extern gewoon. */
function MenuLink({ link, root, go, onGo, className, children, style }) {
  const href = linkHref(link);
  if (!href) return <span className={className} style={style}>{children}</span>;
  if (isExternal(href)) return <a href={href} className={className} style={style} {...(/^https:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return (
    <a href={`${root}${href === '/' ? '' : href}` || '/'} className={className} style={style}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onGo?.(); go(href); }}>{children}</a>
  );
}

/** Menu met de producttypes: per hoofdcategorie een kolom (telefoon: onder elkaar) met de subcategorieën. */
function MenuPanel({ menu, root, go, close, accountLabel }) {
  return (
    <nav id="shop-bty-menu" className="shop-bty-menu" aria-label={tNL("Menu")}>
      <div className="shop-bty-menu-in">
        {menu.map((it) => (
          <div key={it.id || it.label} className="shop-bty-menu-col">
            <MenuLink link={it.link} root={root} go={go} onGo={close} className={`shop-bty-menu-head${it.highlight ? ' shop-bty-navlink--sale' : ''}`}>{it.label}</MenuLink>
            {(it.children || []).length > 0 && (
              <ul>{it.children.map((k) => <li key={k.id || k.label}><MenuLink link={k.link} root={root} go={go} onGo={close}>{k.label}</MenuLink></li>)}</ul>
            )}
          </div>
        ))}
        <div className="shop-bty-menu-extra">
          <MenuLink link={{ type: 'url', value: '/account' }} root={root} go={go} onGo={close}>{accountLabel || tNL("Inloggen")}</MenuLink>
          <MenuLink link={{ type: 'url', value: '/verlanglijst' }} root={root} go={go} onGo={close}>{tNL("Favorieten")}</MenuLink>
        </div>
      </div>
    </nav>
  );
}

/** Huidbehoeften uit het kenmerk behoefte (leeg als de winkel dat kenmerk niet heeft). */
function useNeeds() {
  const { api } = useContext(ShopLook);
  const [needs, setNeeds] = useState(null);
  useEffect(() => {
    if (!api) { setNeeds([]); return undefined; }
    let live = true;
    attrValues(api, BTY_KEYS.need).then((v) => { if (live) setNeeds((v || []).map((x) => x.value).slice(0, 8)); });
    return () => { live = false; };
  }, [api]);
  return needs;
}

/**
 * Kop van de stijl Beauty. search: het zoekveld (SearchBox uit ShopPage, met suggesties). menu: het hoofdmenu (useMenuItems).
 */
export function BeautyHeader({ theme, shop, root = '', go, menu = [], search = null, wishCount = 0, cartCount = 0, accountLabel = null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [finding, setFinding] = useState(false);
  const [testing, setTesting] = useState(false);
  const ref = useRef(null);
  const needs = useNeeds();
  const close = () => { setFinding(false); setMenuOpen(false); };
  const nav = (to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); close(); go(to); };
  useEffect(() => {
    if (!finding && !menuOpen) return undefined;
    const esc = (e) => { if (e.key === 'Escape') { setFinding(false); setMenuOpen(false); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [finding, menuOpen]);
  // Zoekrij open: meteen in het zoekveld typen.
  useEffect(() => { if (finding) ref.current?.querySelector('.shop-bty-searchrow input')?.focus(); }, [finding]);
  const logo = safeImg(theme.brand?.logo);
  const test = (theme.home?.sections || []).find((x) => x?.type === 'beauty_test' && x.enabled !== false);
  const cartLabel = cartCount ? tNLt`Winkelwagen (${cartCount})` : tNL("Winkelwagen");
  let current = '';
  try { current = new URLSearchParams(window.location.search).get('kenmerk') || ''; } catch { /* geen adres */ }
  const row = needs?.length ? needs.map((n) => ({ key: n, href: attrHref(BTY_KEYS.need, n), label: n, on: current === `${BTY_KEYS.need}=${n}` })) : null;
  // De rij met huidbehoeften staat onder de kop en scrolt mee: vast blijft alleen de balk met menu, zoeken en
  // winkelwagen (op een telefoon, zeker liggend, kost een vaste kop van twee rijen anders een derde van het scherm).
  // Behoeften nog onderweg (null): de rij staat er al (met de testknop), zodat de pagina niet omlaag springt.
  const needsRow = (row || menu.length > 0 || test || needs === null) && (
    <nav className="shop-bty-nav" aria-label={row ? tNL("Huidbehoeften") : tNL("Hoofdmenu")}>
      <ul>
        {test && <li className="shop-bty-show-s"><button type="button" className="shop-bty-testbtn" aria-haspopup="dialog" onClick={() => { close(); setTesting(true); }}>{tNL("Doe de huidtest")}</button></li>}
        {row ? row.map((n) => (
          <li key={n.key}><a href={`${root}${n.href}`} onClick={nav(n.href)} className="shop-bty-navlink" aria-current={n.on ? 'page' : undefined}>{n.label}</a></li>
        )) : menu.map((it) => (
          <li key={it.id || it.label}><MenuLink link={it.link} root={root} go={go} onGo={close} className={`shop-bty-navlink${it.highlight ? ' shop-bty-navlink--sale' : ''}`}>{it.label}</MenuLink></li>
        ))}
      </ul>
    </nav>
  );
  return (
    <>
    <header ref={ref} className="shop-bty-header" style={{ position: theme.layout?.sticky_header ? 'sticky' : 'relative' }}>
      <div className="shop-bty-bar">
        <div className="shop-bty-lead">
          {menu.length > 0 && (
            <button type="button" className="shop-bty-icon shop-bty-menubtn" aria-expanded={menuOpen} aria-controls="shop-bty-menu" aria-label={menuOpen ? tNL("Menu sluiten") : tNL("Menu openen")}
              onClick={() => { setMenuOpen((x) => !x); setFinding(false); }}><ProIcon name={menuOpen ? 'close' : 'menu'} /><span className="shop-bty-word" aria-hidden="true">{tNL("Menu")}</span></button>
          )}
          {search && <button type="button" className="shop-bty-icon" aria-expanded={finding} aria-label={tNL("Zoeken")} onClick={() => { setFinding((x) => !x); setMenuOpen(false); }}>
            <ProIcon name={finding ? 'close' : 'search'} /><span className="shop-bty-word" aria-hidden="true">{tNL("Zoeken")}</span></button>}
        </div>
        <a href={root || '/'} onClick={nav('/')} className="shop-bty-brand">
          {logo && <img data-shop-logo src={logo} alt={theme.brand.logo_alt || shop.name} height={Number(theme.brand.logo_height) || 36} style={{ height: Number(theme.brand.logo_height) || 36, width: 'auto', display: 'block' }} />}
          {(!logo || theme.brand.show_name) && <span>{shop.name}</span>}
        </a>
        <nav className="shop-bty-tools" aria-label={tNL("Winkel")}>
          {test && <button type="button" className="shop-bty-testbtn shop-bty-hide-s" aria-haspopup="dialog" onClick={() => { close(); setTesting(true); }}>{tNL("Doe de huidtest")}</button>}
          <a href={`${root}/account`} onClick={nav('/account')} className="shop-bty-icon shop-bty-hide-m" aria-label={accountLabel || tNL("Inloggen")}><ProIcon name="user" /></a>
          <a href={`${root}/verlanglijst`} onClick={nav('/verlanglijst')} className="shop-bty-icon shop-bty-hide-m" aria-label={wishCount ? tNLt`Favorieten (${wishCount})` : tNL("Favorieten")}>
            <ProIcon name="heart" />{wishCount > 0 && <span className="shop-bty-count" aria-hidden="true">{wishCount}</span>}</a>
          <a href={`${root}/winkelwagen`} onClick={nav('/winkelwagen')} className="shop-bty-icon" aria-label={cartLabel}>
            <ProIcon name="bag" />{cartCount > 0 && <span className="shop-bty-count" aria-hidden="true">{cartCount > 99 ? '99+' : cartCount}</span>}</a>
        </nav>
      </div>
      {menuOpen && <MenuPanel menu={menu} root={root} go={go} close={close} accountLabel={accountLabel} />}
      {finding && search && <div className="shop-bty-searchrow" role="search"><div>{search}</div></div>}
      {testing && test && <SkinTestDialog s={test.settings || {}} go={go} onClose={() => setTesting(false)} />}
    </header>
    {needsRow}
    </>
  );
}

/**
 * Footer van de stijl Beauty: links de winkel (naam, over, contact), rechts de kolommen; onderaan juridisch, instellingen
 * en betaalmethoden als tekst. Zelfde gegevens als de gewone footer (ShopFooter geeft ze mee).
 */
export function BeautyFooter({ f, shop, info, cols, legal, ct, socialCol, root, go, before, settings, Link, payLabel = {}, socialLabel = {} }) {
  const returns = f.legal?.returns ? returnCheckText(info) : null;
  return (
    <footer className="shop-bty-footer">
      {before}
      <div className="shop-bty-foot">
        <div>
          <p className="shop-bty-foot-name">{shop.name}</p>
          {f.about && <p style={{ whiteSpace: 'pre-line' }}>{f.about}</p>}
          {(ct.address || ct.email || ct.phone || ct.hours) && (
            <address>
              {ct.address && <div style={{ whiteSpace: 'pre-line' }}>{ct.address}</div>}
              {ct.email && <div><a href={`mailto:${ct.email}`}>{ct.email}</a></div>}
              {ct.phone && <div><a href={`tel:${String(ct.phone).replace(/[^0-9+]/g, '')}`}>{ct.phone}</a></div>}
              {ct.hours && <div>{ct.hours}</div>}
              {(ct.kvk || ct.vat) && <div>{[ct.kvk && `${tNL("KvK")} ${ct.kvk}`, ct.vat && `${tNL("Btw")} ${ct.vat}`].filter(Boolean).join(', ')}</div>}
            </address>
          )}
        </div>
        <div className="shop-bty-foot-cols">
          {cols.map((c, i) => (
            <nav key={`${c.title}-${i}`} aria-label={c.title || tNL("Links")}>
              {c.title && <h2>{c.title}</h2>}
              <ul>{(c.links || []).map((l) => <li key={l.id || l.label}>{l.href ? <a href={l.href}>{l.label}</a> : <Link link={l.link} root={root} go={go}>{l.label}</Link>}</li>)}</ul>
            </nav>
          ))}
          {(socialCol || f.social?.length > 0) && (
            <nav aria-label={tNL("Volg ons")}>
              <h2>{tNL("Volg ons")}</h2>
              <ul>{(f.social || []).map((x) => <li key={x.network}><a href={x.url} target="_blank" rel="noopener noreferrer">{socialLabel[x.network] || x.network}</a></li>)}</ul>
            </nav>
          )}
        </div>
      </div>
      <div className="shop-bty-foot-bar">
        <ul className="shop-bty-foot-legal">
          <li>{f.copyright || `© ${new Date().getFullYear()} ${shop.name}`}</li>
          {legal.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}
          {(f.legal?.extra || []).map((l) => <li key={l.id || l.label}><Link link={l.link} root={root} go={go}>{l.label}</Link></li>)}
          {returns && <li>{returns}</li>}
          <li><button type="button" onClick={() => window.dispatchEvent(new Event('nimbi:cookie-settings'))}>{tNL("Cookie-instellingen")}</button></li>
        </ul>
        {settings && <div role="group" aria-label={tNL("Land, taal en valuta")} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{settings}</div>}
        {f.payment_icons?.length > 0 && <ul className="shop-bty-pay" aria-label={tNL("Betaalmethoden")}>{f.payment_icons.map((p) => <li key={p}>{payLabel[p] || p}</li>)}</ul>}
      </div>
    </footer>
  );
}
