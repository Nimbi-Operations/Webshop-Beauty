// De rand van het afrekenen: een kop met alleen de naam van de winkel, terug naar de winkelwagen en contact, en een voet met
// voorwaarden, privacy, retour en contact. Menu, zoekveld en aanbiedingen horen daar niet. En de betaalwijzen boven de knop, uit
// dezelfde instelling als de voettekst. Opmaak: vormCss.js.
import React, { useContext } from 'react';
import { tNL } from '../../../i18n/tNL';
import { safeImg } from './themeKit';
import { ShopLook } from './proKit';
import { ProIcon } from './ProIcons';
import { openIn } from './Blad';
import { nieuw } from './vorm';

export const PAY_LABEL = { ideal: 'iDEAL', bancontact: 'Bancontact', visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', paypal: 'PayPal', klarna: 'Klarna', applepay: 'Apple Pay',
  googlepay: 'Google Pay', sepa: 'SEPA', in3: 'in3', riverty: 'Riverty', giftcard: tNL("Cadeaubon") };

/** Contact zoals de winkel het heeft: de contactpagina als die aan staat, anders het mailadres. Geen van beide: geen link. */
function Contact({ formulier, mail, root, go, children }) {
  if (formulier) return <a href={`${root}/contact`} onClick={openIn(go, '/contact')}>{children}</a>;
  return mail ? <a href={`mailto:${mail}`}>{children}</a> : null;
}

export function KassaKop({ theme, shop, root = '', go, contact }) {
  const logo = safeImg(theme.brand.logo);
  return (
    <header className="shop-kassakop">
      <div>
        <a className="shop-kassanaam" href={root || '/'} onClick={openIn(go, '/')}>
          {logo && <img data-shop-logo src={logo} alt={theme.brand.logo_alt || shop.name} />}{(!logo || theme.brand.show_name) && <span>{shop.name}</span>}</a>
        <a className="shop-kassaterug" href={`${root}/winkelwagen`} onClick={openIn(go, '/winkelwagen')}><ProIcon name="arrow" size={18} /><span>{tNL("Terug naar winkelwagen")}</span></a>
        <span className="shop-kassacontact"><Contact {...contact} root={root} go={go}>{tNL("Contact")}</Contact></span>
      </div>
    </header>
  );
}

export function KassaVoet({ shop, info, root = '', go, contact }) {
  const t = info?.terms || {};
  return (
    <footer className="shop-kassavoet">
      <div>
        <span>{shop.name}</span>
        <nav aria-label={tNL("Voorwaarden en contact")}>
          {t.termsUrl && <a href={t.termsUrl} target="_blank" rel="noreferrer">{tNL("Algemene voorwaarden")}</a>}
          {t.privacyUrl && <a href={t.privacyUrl} target="_blank" rel="noreferrer">{tNL("Privacy")}</a>}
          <a href={`${root}/retourneren`} onClick={openIn(go, '/retourneren')}>{tNL("Retourneren")}</a>
          <Contact {...contact} root={root} go={go}>{tNL("Contact")}</Contact>
        </nav>
      </div>
    </footer>
  );
}

/** Hoe je kunt betalen, vlak boven de knop. volgende: de keuze zelf komt op de pagina hierna. */
export function Betaalwijzen({ volgende = false }) {
  const { theme, info } = useContext(ShopLook);
  const lijst = theme?.footer?.payment_icons || [];
  if (!lijst.length || info?.payments?.available === false) return null;
  return (
    <div className="shop-betaal">
      <ul aria-label={tNL("Betaalmethoden")}>{lijst.map((p) => <li key={p}>{PAY_LABEL[p] || p}</li>)}</ul>
      {volgende && <p>{tNL("Je kiest je betaalwijze op de volgende pagina.")}</p>}
    </div>
  );
}

/** Weinig gebruikte invoer in winkelwagen en afrekenen: één rustige regel die openklapt. In de vorige vorm staat het gewoon open. */
export function Uitklap({ titel, open = false, children }) {
  if (!nieuw()) return children;
  return <details className="shop-uitklap" open={open || undefined}><summary>{titel}<ProIcon name="down" size={16} /></summary><div>{children}</div></details>;
}
