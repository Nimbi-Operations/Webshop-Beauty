// Deel van ShopPage.jsx (de winkel, /shop/:slug): klantaccount, wachtwoord herstellen, verlanglijst en snel bestellen.
import { shopLocale, winkelWoord } from './front/shopTexts';
import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../i18n/tNL';
import { WidgetRows, WishlistShare } from './ShopWidgets';
import { prijsBereik } from './front/geld';
import { LeegBlad } from './front/Blad'; // lege verlanglijst en pagina die niet bestaat
import { CodeLogin, AddressBook } from './checkout/AccountPlus';
import { Purchases } from './checkout/ProductTypes'; // digitaal, afspraak, virtueel passen
import SocialLogin, { LinkedLogins } from './checkout/SocialLogin';
import { PasskeyLogin, PasskeyList } from './agents/Passkeys'; // passkeys voor klantaccounts (per winkel aan/uit)
import { PushSettings } from './shopPush';
import { usePlusConfig, shopSlug } from './checkout/ui';
import { Err, Field, FormErrors } from './formFields'; // naam en foutmelding bij het veld
import { LoyaltyAccount } from './omni/OmniStorefront'; // omnichannel
import { MailPreferences } from './marketing/ShopMarketing'; // webshop-marketing
import { MySizes } from './sizing/SizeAdvice'; // maatadvies en retourpreventie
import { SUB, LIJN, btn, ghost, input, eur, store } from './shopBasis';
import { ProductGrid } from './ShopCatalog';
import { sizeStock } from './ShopCompare';
import { OrderView, bestelDag, bestelStand } from './ShopOrders';
import { useRegelFotos, RegelFoto } from './front/regelFoto';
import { BusinessBox, OrderLists } from './ShopBusiness';
import { kies, nieuw } from './front/vorm'; // vorige of nieuwe vorm van de winkel

// ── Account ──────────────────────────────────────────────────────────────────
// Links onder het inlogformulier: op één regel per link (niet in smalle kolommen afbreken), naast elkaar waar het past.
const accLink = { background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', whiteSpace: 'nowrap', color: 'inherit', font: 'inherit' };
function Account({ api, token, setToken, root, cartKey, cart, addLines, go }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ email: '', password: '', first_name: '', last_name: '' });
  const [me, setMe] = useState(null); const [orders, setOrders] = useState([]); const [open, setOpen] = useState(null);
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => {
    if (!token) { setMe(null); return; }
    api('/account', { token }).then(setMe).catch(() => setToken(null));
    api('/account/orders', { token }).then(setOrders).catch(() => {});
  }, [api, token, setToken]);
  const foto = useRegelFotos(api, orders.map((o) => ({ ref: o.first_ref })), !!token && nieuw());
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setMsg(null);
    try {
      if (mode === 'reset') { const d = await api('/account/password-reset', { method: 'POST', body: { email: f.email, reset_url: `${window.location.origin}${root}/wachtwoord` } }); setMsg(d.message); return; }
      const d = await api(mode === 'login' ? '/account/login' : '/account/register', { method: 'POST', body: f });
      setToken(d.token);
    } catch (x) { setErr(x); }
  };
  const plusCfg = usePlusConfig(api, shopSlug()) || {};
  if (token && me) return (
    <div style={nieuw() ? undefined : { maxWidth: 640 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNLt`Hallo ${me.first_name || me.email}`}</h1>{!nieuw() && (<button type="button" style={ghost} onClick={() => setToken(null)}>{tNL("Uitloggen")}</button>)}
      <h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18, marginTop: 24 }}>{tNL("Je bestellingen")}</h2>
      {orders.length === 0 && <p style={{ color: SUB }}>{tNL("Nog geen bestellingen.")}</p>}
      {orders.map((o) => { const stand = bestelStand(o); return nieuw() ? (
        <div key={o.number} className="shop-regel shop-bestelregel" data-stand={stand.soort}>
          {orders.some((x) => x.first_ref) && <RegelFoto src={foto({ ref: o.first_ref })} px={56} />}
          <span className="shop-besteltekst"><b className="shop-stand">{stand.tekst}</b><span className="shop-klein">{tNLt`Bestelling ${o.number}`}, {bestelDag(o.placed_at)}</span></span><span className="shop-mandprijs">{eur(o.total)}</span>
          <span className="shop-regel-knoppen">
            {o.status !== 'canceled' && <button type="button" style={ghost} onClick={() => go(`/retourneren?order=${encodeURIComponent(o.number)}`)}>{tNL("Retourneren")}</button>}
            <button type="button" style={ghost} onClick={async () => setOpen(await api(`/account/orders/${o.number}`, { token }))}>{tNL("Bekijken")}</button>
          </span>
        </div>
      ) : (
        <div key={o.number} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: LIJN, fontSize: 14 }}>
          <span>{o.number} · {new Date(o.placed_at).toLocaleDateString(shopLocale())}</span><span>{eur(o.total)}</span>
          <span style={{ display: 'flex', gap: 8 }}>
            {o.status !== 'canceled' && <button type="button" style={ghost} onClick={() => go(`/retourneren?order=${encodeURIComponent(o.number)}`)}>{tNL("Retourneren")}</button>}
            <button type="button" style={ghost} onClick={async () => setOpen(await api(`/account/orders/${o.number}`, { token }))}>{tNL("Bekijken")}</button>
          </span>
        </div>); })}
      {open && <OrderView o={open} actions={{ api, token, cartKey, root, go, creds: { order_number: open.number, email: me.email } }} />}
      <Purchases api={api} token={token} go={go} />
      <AddressBook api={api} token={token} lookup={!!plusCfg.address_lookup} />
      <MySizes api={api} token={token} />
      <LinkedLogins api={api} token={token} setToken={setToken} />
      <PasskeyList api={api} token={token} />
      <PushSettings api={api} token={token} />
      <LoyaltyAccount api={api} token={token} />
      <div className={nieuw() ? "shop-deel" : undefined} style={nieuw() ? undefined : { marginTop: 24 }}><h2 className={nieuw() ? "shop-kop2" : undefined} style={nieuw() ? undefined : { fontSize: 18 }}>{tNL("Mailvoorkeuren")}</h2><MailPreferences api={api} token={token} title={false} /></div>
      <BusinessBox api={api} token={token} />
      <OrderLists api={api} token={token} cart={cart} addLines={addLines} go={go} />
      {nieuw() && (<div className="shop-deel"><button type="button" style={ghost} onClick={() => setToken(null)}>{tNL("Uitloggen")}</button></div>)}
    </div>
  );
  return (
    <div className={nieuw() ? "shop-blad--smal" : undefined} style={nieuw() ? undefined : { maxWidth: 420 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{mode === 'register' ? tNL("Account aanmaken") : mode === 'reset' ? tNL("Wachtwoord vergeten") : tNL("Inloggen")}</h1>
      {mode === 'code' ? <CodeLogin api={api} setToken={setToken} onCancel={() => setMode('login')} /> : <>
      {mode === 'login' && <PasskeyLogin api={api} setToken={setToken} />}
      <SocialLogin api={api} token={token} setToken={setToken} mode={mode} />
      <FormErrors error={err}><form onSubmit={submit}>
        {mode === 'register' && <><Field name={tNL("Voornaam")}><input style={input} value={f.first_name} onChange={set('first_name')} /></Field><Field name={tNL("Achternaam")}><input style={input} value={f.last_name} onChange={set('last_name')} /></Field></>}
        <Field name={tNL("E-mailadres")} field="email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></Field>
        {mode !== 'reset' && <Field name={tNL("Wachtwoord")} field="password" hint={mode === 'register' ? tNL("Minimaal 10 tekens.") : null}><input style={input} type="password" required value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>}
        <button type="submit" style={btn}>{mode === 'register' ? tNL("Account aanmaken") : mode === 'reset' ? tNL("Stuur een link") : tNL("Inloggen")}</button>
      </form>
      <Err text={err} /></FormErrors>
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: kies('8px 16px', '8px 22px'), marginTop: kies(16, 22), fontSize: kies(14, 15) }}>
        {mode !== 'login' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('login')}>{tNL("Inloggen")}</button>}
        {mode !== 'register' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('register')}>{tNL("Account aanmaken")}</button>}
        {mode !== 'reset' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('reset')}>{tNL("Wachtwoord vergeten")}</button>}
        {mode === 'login' && plusCfg.code_login && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('code')}>{tNL("Inloggen met een code")}</button>}
      </div></>}
    </div>
  );
}
function NewPassword({ api, query, setToken, go }) {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(null);
  const save = async (e) => { e.preventDefault(); setErr(null); try { const d = await api('/account/password-reset/confirm', { method: 'POST', body: { token: query.get('token'), password: pw } }); setToken(d.token); go('/account'); } catch (x) { setErr(x); } };
  return (
    <FormErrors error={err}><form onSubmit={save} className={nieuw() ? "shop-blad--smal" : undefined} style={nieuw() ? undefined : { maxWidth: 420 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Nieuw wachtwoord")}</h1>
      <Field name={tNL("Nieuw wachtwoord, minimaal 10 tekens")} field="password"><input style={input} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required /></Field>
      <button type="submit" style={btn}>{tNL("Opslaan")}</button>
      <Err text={err} />
    </form></FormErrors>
  );
}

function Redirecting({ api, path, go }) {
  const [none, setNone] = useState(false);
  useEffect(() => { api(`/redirect?path=${encodeURIComponent(path)}`).then((d) => { if (d.to) { if (/^https:/.test(d.to)) window.location.assign(d.to); else go(d.to); } else setNone(true); }).catch(() => setNone(true)); }, [api, path, go]);
  return none ? (nieuw() ? <><LeegBlad titel={tNL("Pagina niet gevonden")} knop={tNL("Naar de winkel")} go={go} /><WidgetRows api={api} page="search_empty" go={go} /></> : <div><h1 style={{ fontSize: 22 }}>{tNL("Pagina niet gevonden")}</h1><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Naar de winkel")}</button></div>) : null;
}


// ── Pagina's, blog, reviews, verlanglijst, snel bestellen ───────────────────
// Pagina's (ook landingspagina's, deals en merkpagina's): front/CmsViews.jsx (veilige HTML van de server); blog: front/BlogViews.jsx.
function useWishlist(api, token, slug) {
  const key = `nimbi-shop-wish:${slug}`;
  const [refs, setRefs] = useState(() => { try { return JSON.parse(store.get(key) || '[]'); } catch { return []; } });
  useEffect(() => { if (token) api('/account/wishlist', { token }).then((d) => setRefs(d.refs)).catch(() => {}); }, [api, token]);
  const toggle = async (ref) => {
    const next = refs.includes(ref) ? refs.filter((x) => x !== ref) : [...refs, ref];
    setRefs(next);
    if (token) await api('/account/wishlist', { method: 'PUT', token, body: { refs: next } }).catch(() => {}); else store.set(key, JSON.stringify(next));
  };
  return { refs, toggle };
}
// Een bewaard product als productkaart. Met maten, kleuren en voorraad erbij: een kaart met een knop Toevoegen laat dan
// eerst kiezen, in plaats van stil de eerste uitvoering in de winkelwagen te leggen.
const wensKaart = (d) => ({ ref: d.ref, title: d.title, brand: d.brand, image: d.images?.[0], ...prijsBereik(d.variants),
  sizes: sizeStock(d.variants).map((x) => x.size), colors: [...new Set((d.variants || []).map((v) => String(v.color || '').trim()).filter(Boolean))],
  in_stock: (d.variants || []).some((v) => v.in_stock !== false) });
function Wishlist({ api, wish, go, token, wcfg }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    Promise.all(wish.refs.map((r) => api(`/products/${encodeURIComponent(r)}`).then(wensKaart).catch(() => null)))
      .then((x) => setItems(x.filter(Boolean)));
  }, [api, wish.refs]);
  if (nieuw() && items && !items.length) return <LeegBlad titel={tNL("Verlanglijst")} tekst={tNL("Nog niets bewaard. Klik op het hartje bij een product.")} go={go} />;
  return (
    <div>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Verlanglijst")}</h1>
      {items?.length > 0 && <WishlistShare api={api} token={token} cfg={wcfg} />}
      {items && !items.length && <p style={{ color: SUB }}>{tNL("Nog niets bewaard. Klik op het hartje bij een product.")}</p>}
      {items && <ProductGrid items={items} go={go} />}
    </div>
  );
}
function QuickOrder({ api, addLines, go }) {
  const [text, setText] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(null);
  const find = async () => {
    setErr(null);
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [code, q] = l.split(/[\s,;]+/); return { code, quantity: Number(q) || 1 }; });
    try { setRes(await api('/quick-order', { method: 'POST', body: { lines } })); } catch (x) { setErr(x.message); }
  };
  return (
    <div className={nieuw() ? "shop-blad shop-snel" : undefined} style={nieuw() ? undefined : { maxWidth: 640 }}>
      <h1 className={nieuw() ? "shop-kop" : undefined} style={nieuw() ? undefined : { fontSize: 22, marginTop: 0 }}>{tNL("Snel bestellen")}</h1>
      <p className={nieuw() ? "shop-intro" : undefined} style={nieuw() ? undefined : { color: SUB, fontSize: 14 }}>{tNL("Eén artikel per regel: artikelnummer, SKU of EAN, en eventueel het aantal. Bijvoorbeeld: 8712345678901 2")}</p>
      <Field name={tNL("Artikelen")}><textarea style={{ ...input, minHeight: 160, fontFamily: 'monospace' }} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <button type="button" style={btn} onClick={find}>{tNL("Zoeken")}</button>
      <Err text={err} />
      {res && (
        <div style={{ marginTop: 14 }}>
          {res.lines.map((l, i) => <div key={i} style={{ fontSize: 14, padding: '4px 0' }}>{l.title} × {l.quantity}</div>)}
          {res.not_found.length > 0 && <Err text={`${tNL("Niet gevonden")}: ${res.not_found.join(', ')}`} />}
          {res.lines.length > 0 && <button type="button" style={{ ...btn, marginTop: 10 }} onClick={async () => { try { await addLines(res.lines); go('/winkelwagen'); } catch (x) { setErr(x.message); } }}>{winkelWoord("In winkelwagen")}</button>}
        </div>
      )}
    </div>
  );
}

export { Account, NewPassword, Redirecting, useWishlist, Wishlist, QuickOrder };
