// Cookiebanner en voorkeuren van de storefront. Knoppen "Alles weigeren" en "Alles accepteren"
// even zwaar (zelfde stijl, naast elkaar), daarnaast "Instellingen" per categorie. Alleen zichtbaar als
// de winkel iets gebruikt waarvoor toestemming nodig is (of de banner altijd wil tonen), of als de
// klant de voorkeuren opent via de footer: <CookieSettingsLink /> of openCookieSettings().
// In ShopPage.jsx één keer gemount: <ConsentBanner api={api} slug={slug} path={path} />.

import React, { useEffect, useState, useRef } from 'react';
import { tNL } from '../../../i18n/tNL';
import { initConsent, getConsent, saveConsent, openCookieSettings, trackPage } from './consent';
import { INK, SUB, LINE, LIJN, btn, linkBtn, keuzeRegel, usePlusConfig } from './ui';
import PixelDebug from './PixelDebug';
import { kies, nieuw, Vak } from '../front/vorm'; // vorige of nieuwe vorm van de winkel

const PIXEL_NAMES = { ga4: 'Google Analytics 4', google_ads: 'Google Ads', meta: 'Meta (Facebook, Instagram)', tiktok: 'TikTok', pinterest: 'Pinterest', microsoft_uet: 'Microsoft Advertising' };
// Weigeren en accepteren zijn dezelfde knop, even groot en naast elkaar, ook op een smalle telefoon.
const T_LINE = LINE;
const choiceBtn = () => (nieuw() ? { ...btn, flex: '1 1 0', minWidth: 0, padding: '10px 12px' } : { flex: '1 1 130px', minHeight: 44, // 130: ook op een smalle telefoon weigeren en accepteren naast elkaar
  background: `var(--shop-primary, ${INK})`, color: 'var(--shop-button-text, #fff)', border: `1px solid var(--shop-primary, ${INK})`,
  borderRadius: 'var(--shop-radius, 0px)', padding: '11px 8px', fontSize: 14.5, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' });
const plainBtn = () => ({ ...choiceBtn(), background: 'var(--shop-bg, #fff)', color: INK, border: LIJN });
const T_INK = INK;

/** Link voor de footer ("Cookie-instellingen"): opent de voorkeuren. */
export function CookieSettingsLink({ style = null }) {
  return <button type="button" onClick={openCookieSettings} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit', ...(style || {}) }}>{tNL("Cookie-instellingen")}</button>;
}
export { openCookieSettings };

export default function ConsentBanner({ api, slug, path = null }) {
  const cfg = usePlusConfig(api, slug);
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [sel, setSel] = useState({ analytics: false, marketing: false });
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null); const backTo = useRef(null); // geopend via de footerlink: focus naar het venster en daarna terug
  useEffect(() => {
    if (!cfg?.consent) return;
    initConsent(slug, cfg);
    if (cfg.consent.show && !getConsent().decided) setOpen(true);
  }, [cfg, slug]);
  useEffect(() => {
    const on = () => { backTo.current = document.activeElement; const c = getConsent(); setSel({ analytics: c.analytics, marketing: c.marketing }); setPrefs(true); setOpen(true); };
    window.addEventListener('nimbi:cookie-settings', on);
    return () => window.removeEventListener('nimbi:cookie-settings', on);
  }, []);
  useEffect(() => {
    if (open && backTo.current) boxRef.current?.focus();
    if (!open && backTo.current) { if (document.contains(backTo.current)) backTo.current.focus?.(); backTo.current = null; }
  }, [open]);
  useEffect(() => { if (path != null) trackPage(path); }, [path]);
  if (!open || !cfg?.consent) return <><PixelDebug /></>; // zelfde plek als hieronder: paneel blijft staan
  const c = cfg.consent;
  const cats = c.categories || {};
  const names = (cat) => Object.entries(cfg.pixels || {}).filter(([, p]) => p.category === cat).map(([k]) => PIXEL_NAMES[k] || k).join(', ');
  const choose = async (action, extra) => { setBusy(true); try { await saveConsent(api, action, extra); setOpen(false); setPrefs(false); } finally { setBusy(false); } };
  const box = (nieuw() ? { ...keuzeRegel, padding: '12px 0', borderTop: LIJN } : { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: `1px solid ${T_LINE}`, fontSize: 14 });
  return (
    <>
    <PixelDebug />
    <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="false" aria-labelledby="nimbi-consent-title" className={nieuw() ? "shop-toestemming" : undefined} style={nieuw() ? undefined : { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 70, maxHeight: '85vh', overflowY: 'auto', background: 'var(--shop-bg, #fff)', borderTop: `1px solid ${T_LINE}`, boxShadow: '0 -6px 24px rgba(0,0,0,.08)' }}>
      <div className={nieuw() ? "shop-toestemming-in" : undefined} style={nieuw() ? undefined : { maxWidth: 920, margin: '0 auto', padding: '14px 16px', fontFamily: 'var(--shop-font-body, system-ui, -apple-system, Segoe UI, sans-serif)', color: T_INK }}>{!nieuw() && (<h2 id="nimbi-consent-title" style={{ fontSize: 17, margin: '0 0 6px', fontFamily: 'var(--shop-font-heading, inherit)' }}>{c.title}</h2>)}
        <Vak als={kies('p', 'div')} className={nieuw() ? "shop-toestemming-tekst" : undefined} style={nieuw() ? undefined : { fontSize: 14, margin: '0 0 10px', lineHeight: 1.5 }}>
        {nieuw() ? <><h2 id="nimbi-consent-title">{c.title}</h2><p>{c.text}{c.privacy_url ? <> <a href={c.privacy_url} target="_blank" rel="noreferrer" style={{ color: T_INK }}>{tNL("Lees de privacyverklaring")}</a>.</> : null}</p></> : <>{c.text}{c.privacy_url ? <> <a href={c.privacy_url} target="_blank" rel="noreferrer" style={{ color: T_INK }}>{tNL("Lees de privacyverklaring")}</a>.</> : null}</>}
        </Vak>
        {prefs && (
          <div className={nieuw() ? "shop-toestemming-keuze" : undefined} style={nieuw() ? undefined : { marginBottom: 10 }}>
            <div style={box}><input type="checkbox" checked disabled aria-label={tNL("Noodzakelijk")} style={nieuw() ? undefined : { marginTop: 3 }} />
              <div><b>{tNL("Noodzakelijk")}</b><div style={{ color: SUB }}>{tNL("Winkelwagen, afrekenen, inloggen en je cookiekeuze. Altijd aan.")}</div></div></div>
            {cats.analytics && <label style={{ ...box, cursor: 'pointer' }}><input type="checkbox" checked={sel.analytics} onChange={(e) => setSel({ ...sel, analytics: e.target.checked })} style={nieuw() ? undefined : { marginTop: 3 }} />
              <div><b>{tNL("Statistieken")}</b><div style={{ color: SUB }}>{c.analytics_text}</div><div style={{ color: SUB, fontSize: kies(12, 13) }}>{names('analytics')}</div></div></label>}
            {cats.marketing && <label style={{ ...box, cursor: 'pointer' }}><input type="checkbox" checked={sel.marketing} onChange={(e) => setSel({ ...sel, marketing: e.target.checked })} style={nieuw() ? undefined : { marginTop: 3 }} />
              <div><b>{tNL("Marketing")}</b><div style={{ color: SUB }}>{c.marketing_text}</div><div style={{ color: SUB, fontSize: kies(12, 13) }}>{names('marketing')}</div></div></label>}
            {!cats.analytics && !cats.marketing && <p style={{ ...box, color: SUB, margin: 0 }}>{tNL("Deze winkel gebruikt nu geen cookies voor statistieken of marketing.")}</p>}
          </div>
        )}
        <div className={nieuw() ? "shop-toestemming-knoppen" : undefined} style={nieuw() ? undefined : { display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" style={choiceBtn()} disabled={busy} onClick={() => { const g = getConsent(); choose(g.analytics || g.marketing ? 'withdraw' : 'reject_all'); }}>{tNL("Alles weigeren")}</button>
          <button type="button" style={choiceBtn()} disabled={busy} onClick={() => choose('accept_all')}>{tNL("Alles accepteren")}</button>
          {prefs
            ? <button type="button" className={nieuw() ? "shop-tap" : undefined} style={kies(plainBtn(), linkBtn)} disabled={busy} onClick={() => choose('custom', sel)}>{tNL("Keuze opslaan")}</button>
            : <button type="button" className={nieuw() ? "shop-tap" : undefined} style={kies(plainBtn(), linkBtn)} disabled={busy} onClick={() => { const g = getConsent(); setSel({ analytics: g.analytics, marketing: g.marketing }); setPrefs(true); }}>{tNL("Instellingen")}</button>}
          {getConsent().decided && <button type="button" className={nieuw() ? "shop-tap" : undefined} style={kies({ ...plainBtn(), flex: '0 0 auto' }, linkBtn)} onClick={() => { setOpen(false); setPrefs(false); }} >{nieuw() ? tNL("Sluiten") : "×"}</button>}
        </div>
      </div>
    </div>
    </>
  );
}
