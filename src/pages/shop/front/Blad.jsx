// Gedeelde opbouw van de binnenpagina's: een regel in het overzicht van de bestelling, een pagina met het servicemenu
// ernaast (account, bestelling volgen, retour, contact) en een lege pagina die de klant verder helpt. Opmaak: vormCss.js.

import React, { useContext, useEffect, useRef } from 'react';
import { tNL } from '../../../i18n/tNL';
import { nodeSlug } from './themeKit';
import { ShopLook } from './proKit';
import { ProIcon } from './ProIcons';
import { btn, ghost, nieuw } from './vorm';

/** Klik op een link binnen de winkel: zelf openen, behalve als de klant een nieuw tabblad wil. */
export const openIn = (go, to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };

/** Naam links, bedrag rechts. totaal: de laatste regel, groter en met een lijn erboven. */
export function BonRegel({ naam, bedrag, totaal = false }) {
  return <div className={`shop-bonregel${totaal ? ' shop-bontotaal' : ''}`}><span>{naam}</span><span>{bedrag}</span></div>;
}

const MENU = [['/account', (naam) => (naam ? tNL("Mijn account") : tNL("Inloggen"))], ['/bestelling', () => tNL("Bestelling volgen")], ['/retourneren', () => tNL("Retourneren")],
  ['/verlanglijst', () => tNL("Verlanglijst")], ['/contact', () => tNL("Contact")]];
/** Pagina met het servicemenu: links de vaste ingangen, rechts de inhoud. Op een telefoon staat het menu als schuifrij boven de inhoud. */
export function DienstBlad({ path, root = '', go, ingelogd = false, children }) {
  const menu = useRef(null);
  // De schuifrij op een telefoon begint bij de ingang waar je bent, anders valt die er in een lange taal rechts af.
  useEffect(() => { const m = menu.current; const nu = m?.querySelector('[aria-current]'); if (nu && m.scrollWidth > m.clientWidth) m.scrollLeft = nu.offsetLeft - (m.clientWidth - nu.offsetWidth) / 2; }, [path, ingelogd]);
  if (!nieuw()) return children;
  return (
    <div className="shop-dienst">
      <nav ref={menu} className="shop-dienstmenu" aria-label={tNL("Klantenservice")}>
        <ul>{MENU.map(([to, naam]) => <li key={to}><a href={`${root}${to}`} aria-current={path === to ? 'page' : undefined} onClick={openIn(go, to)}>{naam(ingelogd)}</a></li>)}</ul>
      </nav>
      <div>{children}</div>
    </div>
  );
}

/** Lege winkelwagen, lege verlanglijst, pagina bestaat niet: groot en duidelijk, met de rubrieken van de winkel ernaast. */
export function LeegBlad({ titel, tekst = null, knop = null, go, children = null }) {
  const look = useContext(ShopLook);
  const rubrieken = (look?.tree || []).filter((n) => n?.name).slice(0, 6);
  return (
    <div className="shop-leeg shop-leegblad">
      <div>
        <h1 className="shop-kop">{titel}</h1>
        {children}
        {tekst && <p className="shop-intro">{tekst}</p>}
        <div className="shop-leeg-knoppen">
          <button type="button" style={btn} onClick={() => go('/')}>{knop || tNL("Verder winkelen")}</button>
          <button type="button" style={{ ...ghost, minHeight: 'var(--v-knop-hoog, 48px)' }} onClick={() => go('/producten')}>{tNL("Alle producten")}</button>
        </div>
      </div>
      {rubrieken.length > 1 && (
        <nav aria-label={tNL("Categorieën")}>
          <ul className="shop-rubrieken">{rubrieken.map((n) => <li key={n.path}><a href={`${look.root || ''}/categorie/${nodeSlug(n)}`} onClick={openIn(go, `/categorie/${nodeSlug(n)}`)}>{n.name}<ProIcon name="arrow" size={18} /></a></li>)}</ul>
        </nav>
      )}
    </div>
  );
}
