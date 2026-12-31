// Huidtest en routines van de stijl Beauty en verzorging. Gedeeld door de homepage (secties beauty_test en
// beauty_routine), de knop "Doe de huidtest" in de kop (als venster) en "Past in je routine" op de productpagina.
// Een routine = per stap (reinigen, verzorgen, beschermen) het eerste leverbare product uit de bron van die stap,
// bij voorkeur met de gekozen behoefte, anders het huidtype, anders gewoon het eerste. De hele routine gaat met één
// knop in de winkelwagen (per product de kleinste inhoud die te bestellen is).
// Kenmerken: BTY_KEYS in beautyKit.js. Alles via de winkel-API (api uit ShopLook); tekst als tekst. Opmaak: beautyCss.js.

import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ShopLook, productImg } from './proKit';
import { productPath } from '../productPath';
import { productAlt, useDialog } from '../legal/a11y';
import { fotoSoort } from './fotoSoort';
import { BTY_KEYS, attrHref, imgAttrs, skinTestPlan, smallestOrderable, salePct } from './beautyKit';
import { kies, nieuw } from './vorm'; // vorige of nieuwe vorm van de winkel
import { Vanaf } from './geld';

const enc = encodeURIComponent;

// Querystring voor een productbron (zelfde bronnen als de productrij: categorie, collectie, lijst, zoeken, merk).
export function sourceQuery(src, limit = 1) {
  const q = new URLSearchParams({ limit: String(limit) });
  if (!src) return `/products?${q}`;
  if (src.type === 'category') q.set('categories', src.value);
  else if (src.type === 'search') q.set('search', src.value);
  else if (src.type === 'brand') q.set('brands', src.value);
  else if (src.type === 'list' && src.value === 'sale') q.set('sale', 'true');
  else if (src.type === 'list' && src.value === 'new') q.set('sort', 'newest');
  if (src.type === 'collection') return `/collections/${enc(src.value)}?${q}`;
  return `/products?${q}`;
}

// ── Kenmerken per product (een keer per winkel ophalen) ────────────────────────
const caches = new WeakMap();
function cacheOf(api) {
  if (!caches.has(api)) caches.set(api, new Map());
  return caches.get(api);
}
function once(api, key, make) {
  const c = cacheOf(api);
  if (!c.has(key)) c.set(key, make().catch(() => { c.delete(key); return null; }));
  return c.get(key);
}
/** Waarden van een filterbaar kenmerk met aantallen: [{ value, products }]. */
export function attrValues(api, key) {
  return once(api, 'attributes', () => api('/attributes')).then((list) => (Array.isArray(list) ? list : []).find((a) => String(a?.key).toLowerCase() === key)?.values || []);
}
/** Refs van de producten met kenmerk key = value (de filter geeft er hoogstens 60). */
export function refsWith(api, key, value) {
  return once(api, `refs:${key}=${value}`, () => api(`/products?limit=60&attr_key=${enc(key)}&attr_value=${enc(value)}`))
    .then((d) => new Set((d?.products || []).map((p) => p.ref)));
}
/** Hook: Map ref → waarde van het kenmerk (voor chips op de kaart). */
export function useAttrMap(key) {
  const { api } = useContext(ShopLook);
  const [map, setMap] = useState(null);
  useEffect(() => {
    if (!api) return undefined;
    let live = true;
    once(api, `map:${key}`, async () => {
      const vals = await attrValues(api, key);
      const out = new Map();
      for (const v of vals.slice(0, 12)) {
        const refs = await refsWith(api, key, v.value);
        for (const r of refs || []) if (!out.has(r)) out.set(r, v.value);
      }
      return out;
    }).then((m) => { if (live) setMap(m); });
    return () => { live = false; };
  }, [api, key]);
  return map;
}

/** Product voor een stap: met de behoefte, anders het huidtype, anders het eerste; niet een product dat al gekozen is. */
async function pickForStep(api, step, { need, skin, gentle, taken }) {
  const base = sourceQuery(step?.source, 12);
  const tries = [];
  if (base.startsWith('/products')) {
    if (need) tries.push(`${base}&attr_key=${enc(BTY_KEYS.need)}&attr_value=${enc(need)}`);
    if (skin) tries.push(`${base}&attr_key=${enc(BTY_KEYS.skin)}&attr_value=${enc(skin)}`);
  }
  tries.push(base);
  const soft = gentle ? await refsWith(api, BTY_KEYS.free, 'Parfum') : null;
  for (const q of tries) {
    const d = await api(q).catch(() => null);
    const list = (d?.products || []).filter((p) => p.in_stock !== false && !taken.has(p.ref));
    if (!list.length) continue;
    return (soft && list.find((p) => soft.has(p.ref))) || list[0];
  }
  return null;
}

/**
 * Hook: de producten van een routine, per stap (null = niets gevonden). opts: { need, skin, gentle, only: [stapnummers],
 * fixed: { [stap]: product } }. Bij elke wijziging opnieuw.
 */
export function useRoutine(steps, opts = {}) {
  const { api } = useContext(ShopLook);
  const [state, setState] = useState({ key: '', list: null });
  const key = JSON.stringify([steps.map((x) => x.source || null), opts.need || '', opts.skin || '', !!opts.gentle, opts.only || null, Object.keys(opts.fixed || {})]);
  useEffect(() => {
    if (!api || !steps.length) return undefined;
    let live = true;
    (async () => {
      const taken = new Set(Object.values(opts.fixed || {}).map((p) => p?.ref).filter(Boolean));
      const out = [];
      for (let i = 0; i < steps.length; i += 1) {
        if (opts.only && !opts.only.includes(i)) { out.push(undefined); continue; }
        const fixed = opts.fixed?.[i];
        const p = fixed || await pickForStep(api, steps[i], { ...opts, taken });
        if (p) taken.add(p.ref);
        out.push(p || null);
      }
      if (live) setState({ key, list: out });
    })();
    return () => { live = false; };
  }, [api, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state.list : null;
}

/** Knop: alle producten van de routine in de winkelwagen (kleinste inhoud die te bestellen is). */
export function RoutineAdd({ products, go, root = '' }) {
  const { api, addLines, money } = useContext(ShopLook);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const said = useRef(null);
  const list = (products || []).filter(Boolean);
  useEffect(() => { setMsg(null); setErr(null); }, [list.map((p) => p.ref).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  // Na het toevoegen de melding in beeld halen (op een telefoon staat hij anders onder de rand).
  useEffect(() => { if (msg || err) said.current?.scrollIntoView?.({ block: 'nearest' }); }, [msg, err]);
  // products null = de routine wordt nog gezocht: de knop staat er al (uit), zodat hij niet later verschijnt en verschuift.
  const waiting = products == null;
  if (!addLines || (!waiting && list.length < 2)) return null;
  const total = list.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
  const add = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      const lines = [];
      for (const p of list) {
        const d = await api(`/products/${enc(p.ref)}`);
        const v = smallestOrderable(d?.variants);
        if (v) lines.push({ ref: d.ref || p.ref, sku_ref: v.sku_ref, quantity: 1 });
      }
      if (!lines.length) throw new Error(tNL("Deze producten zijn nu niet leverbaar."));
      await addLines(lines);
      setMsg(lines.length === list.length ? tNL("De routine ligt in je winkelwagen.") : tNLt`${lines.length} van de ${list.length} producten liggen in je winkelwagen.`);
    } catch (e) { setErr(e.message || tNL("Dat lukte niet. Probeer het nog eens.")); } finally { setBusy(false); }
  };
  return (
    <div className="shop-bty-routine-add">
      <button type="button" className="shop-bty-add" onClick={add} disabled={busy || waiting}>
        {busy ? tNL("Bezig…") : tNL("Hele routine in winkelwagen")}{!waiting && <span className="shop-bty-add-price">{money(total)}</span>}
      </button>
      <p className="shop-bty-small">{waiting ? tNL("De routine wordt samengesteld.") : tNLt`${list.length} producten, steeds de kleinste inhoud. Je kunt dit in de winkelwagen nog aanpassen.`}</p>
      {err && <p ref={said} role="alert" className="shop-bty-small" style={{ color: 'var(--shop-sale)' }}>{err}</p>}
      {msg && <p ref={said} role="status" className="shop-bty-small" style={{ color: 'var(--shop-text)' }}>{msg} <a href={`${root}/winkelwagen`} className="shop-bty-link"
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go('/winkelwagen'); }}>{tNL("Naar winkelwagen")}</a></p>}
    </div>
  );
}

/** Stappen van een routine met per stap het product (genummerd). current: ref van het product op de pagina. */
export function RoutineSteps({ steps, products, go, current = null, onGo = null }) {
  const { root = '', money } = useContext(ShopLook);
  return (
    <ol className="shop-bty-steps" style={{ '--bty-steps': steps.length }}>
      {steps.map((st, i) => {
        if (products && products[i] === undefined) return null;
        const p = products ? products[i] : null;
        const sale = p ? salePct(p.price, p.list_price) > 0 : false;
        return (
          <li key={`${st.label}-${i}`} aria-current={p && current && p.ref === current ? 'step' : undefined}>
            <div className="shop-bty-step"><b aria-hidden="true">{i + 1}</b><span>{st.label}</span></div>
            {st.text && <p className="shop-bty-step-text">{st.text}</p>}
            {products === null && <div className="shop-bty-stepcard" data-wait="1" aria-hidden="true" />}
            {p && (
              <a href={`${root}${productPath(p)}`} className="shop-bty-stepcard"
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onGo?.(); go(productPath(p)); }}>
                <span className="shop-bty-stepcard-media">{productImg(p.image) && <img onLoad={nieuw() ? fotoSoort : undefined} loading="lazy" decoding="async" width="96" height="120" {...imgAttrs(productImg(p.image), kies('84px', '(max-width: 800px) 128px, 400px'))} alt={productAlt(p)} />}</span>
                <span className="shop-bty-stepcard-body">
                  {p.brand && <span className="shop-bty-card-brand">{p.brand}</span>}
                  <span className="shop-bty-card-title">{p.title}</span>
                  <span className="shop-bty-card-price"><b data-sale={sale ? '1' : '0'}><Vanaf p={p} />{money(p.price)}</b>{sale && <s><span className="shop-sr-only">{tNL("Oude prijs")} </span>{money(p.list_price)}</s>}</span>
                </span>
              </a>
            )}
            {products && p === null && <p className="shop-bty-small">{tNL("Hier is nu geen product voor.")}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// ── Huidtest ─────────────────────────────────────────────────────────────────
function useQuestions(needs) {
  return useMemo(() => [
    { id: 'feel', q: tNL("Hoe voelt je huid een paar uur na het wassen?"), options: [
      ['strak', tNL("Strak of schilferig")], ['glimt', tNL("Glimt overal")], ['tzone', tNL("Glimt op voorhoofd, neus en kin")], ['rustig', tNL("Rustig, niets bijzonders")]] },
    ...(needs.length ? [{ id: 'need', q: tNL("Waar wil je vooral iets mee?"), options: needs.map((v) => [v, v]) }] : []),
    { id: 'react', q: tNL("Reageert je huid snel op nieuwe producten?"), options: [['vaak', tNL("Ja, vaak")], ['soms', tNL("Soms")], ['nooit', tNL("Bijna nooit")]] },
    { id: 'time', q: tNL("Hoeveel tijd neem je ervoor?"), options: [['kort', tNL("Weinig: twee stappen")], ['alles', tNL("Genoeg: alle stappen")]] },
  ], [needs.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * De huidtest: vier vragen, één per keer (met terug en volgende), daarna de routine met de knop om alles in de
 * winkelwagen te leggen. s: instellingen van de sectie beauty_test ({ title, text, steps }). dialog: in een venster
 * (kop), anders als blok op de pagina.
 */
export function SkinTest({ s, go, dialog = false, onClose = null }) {
  const { api, root = '' } = useContext(ShopLook);
  const steps = (s?.steps || []).filter((x) => x?.label);
  const [needs, setNeeds] = useState([]);
  useEffect(() => {
    if (!api) return undefined;
    let live = true;
    attrValues(api, BTY_KEYS.need).then((v) => { if (live) setNeeds((v || []).map((x) => x.value).slice(0, 8)); });
    return () => { live = false; };
  }, [api]);
  const questions = useQuestions(needs);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState({});
  const done = at >= questions.length;
  const plan = done ? skinTestPlan(answers, steps.length) : null;
  const products = useRoutine(done ? steps : [], plan ? { need: plan.need, skin: plan.skin, gentle: plan.gentle, only: plan.steps } : {});
  const head = useRef(null);
  useEffect(() => { if (at > 0) head.current?.focus({ preventScroll: true }); }, [at]);
  if (steps.length < 2) return null;
  const q = questions[at];
  const pick = (v) => setAnswers((a) => ({ ...a, [q.id]: v }));
  const summary = plan ? [plan.need, plan.skin, plan.gentle ? tNL("zonder parfum") : null].filter(Boolean).join(', ') : '';
  const restart = () => { setAnswers({}); setAt(0); };
  return (
    <div className={`shop-bty-test${dialog ? ' shop-bty-test--dialog' : ''}`}>
      <div className="shop-bty-test-intro">
        <p className="shop-bty-eyebrow">{tNL("Huidtest")}</p>
        {dialog ? <h2 id="bty-test-h" className="shop-bty-h2">{s.title || tNL("Welke routine past bij je huid?")}</h2>
          : <h2 className="shop-bty-h2">{s.title || tNL("Welke routine past bij je huid?")}</h2>}
        {s.text && <p>{s.text}</p>}
        <ol className="shop-bty-test-progress" aria-hidden="true">
          {questions.map((x, i) => <li key={x.id} data-on={i <= at ? '1' : '0'} />)}
          <li data-on={done ? '1' : '0'} />
        </ol>
      </div>
      <div className="shop-bty-test-body">
        {!done && q && (
          <fieldset>
            <legend ref={head} tabIndex={-1}><span className="shop-bty-small">{tNLt`Vraag ${at + 1} van ${questions.length}`}</span>{q.q}</legend>
            <div className="shop-bty-test-options">
              {q.options.map(([v, label]) => (
                <button key={v} type="button" aria-pressed={answers[q.id] === v} onClick={() => { pick(v); setAt((n) => n + 1); }}>{label}</button>
              ))}
            </div>
            <div className="shop-bty-test-nav">
              {at > 0 && <button type="button" className="shop-bty-ghost" onClick={() => setAt((n) => n - 1)}>{tNL("Vorige vraag")}</button>}
              {answers[q.id] && <button type="button" className="shop-bty-ghost" onClick={() => setAt((n) => n + 1)}>{tNL("Volgende")}</button>}
            </div>
          </fieldset>
        )}
        {done && (
          <div>
            <p ref={head} tabIndex={-1} className="shop-bty-test-result"><span className="shop-bty-small">{tNL("Jouw routine")}</span>{summary || tNL("Een routine voor elke dag")}</p>
            <RoutineSteps steps={steps} products={products} go={go} onGo={onClose} />
            <RoutineAdd products={products} go={(to) => { onClose?.(); go(to); }} root={root} />
            <div className="shop-bty-test-nav">
              <button type="button" className="shop-bty-ghost" onClick={restart}>{tNL("Opnieuw beginnen")}</button>
              {plan?.need && <a className="shop-bty-ghost" href={`${root}${attrHref(BTY_KEYS.need, plan.need)}`}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onClose?.(); go(attrHref(BTY_KEYS.need, plan.need)); }}>{tNLt`Alles voor ${plan.need}`}</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** De huidtest als venster (knop in de kop): Escape en de sluitknop sluiten, de pagina eronder scrolt niet mee. */
export function SkinTestDialog({ s, go, onClose }) {
  const box = useDialog(true, onClose);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="shop-bty-dialog" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className="shop-bty-dialog-box" role="dialog" aria-modal="true" aria-labelledby="bty-test-h" tabIndex={-1}>
        <button type="button" className="shop-bty-dialog-close" onClick={onClose} aria-label={tNL("Sluiten")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <SkinTest s={s} go={go} dialog onClose={onClose} />
      </div>
    </div>
  );
}

/**
 * Routines per behoefte (sectie beauty_routine): tabs met de waarden van het kenmerk behoefte, per tab de stappen
 * met een product en de knop voor de hele routine. Zonder dat kenmerk: één routine zonder tabs.
 */
export function Routines({ s, go }) {
  const { api, root = '' } = useContext(ShopLook);
  const steps = (s?.steps || []).filter((x) => x?.label);
  const [needs, setNeeds] = useState(null);
  const [on, setOn] = useState(null);
  useEffect(() => {
    if (!api) return undefined;
    let live = true;
    attrValues(api, BTY_KEYS.need).then((v) => { if (live) { const list = (v || []).map((x) => x.value).slice(0, 8); setNeeds(list); setOn((x) => x || list[0] || null); } });
    return () => { live = false; };
  }, [api]);
  const products = useRoutine(needs ? steps : [], { need: on });
  if (steps.length < 2) return null;
  const tabs = needs || [];
  return (
    <section className="shop-bty-sec shop-bty-routines" aria-labelledby="bty-routines-h">
      <div className="shop-bty-sec-head">
        <div><h2 id="bty-routines-h" className="shop-bty-h2">{s.title || tNL("Routines")}</h2>{s.text && <p>{s.text}</p>}</div>
      </div>
      {tabs.length > 1 && (
        <div className="shop-bty-tabs" role="group" aria-label={tNL("Kies een behoefte")}>
          {tabs.map((t) => <button key={t} type="button" aria-pressed={on === t} onClick={() => setOn(t)}>{t}</button>)}
        </div>
      )}
      <RoutineSteps steps={steps} products={products} go={go} />
      {products && <RoutineAdd products={products} go={go} root={root} />}
    </section>
  );
}

/**
 * "Past in je routine" op de productpagina: staat het product in een stap van de routine (sectie beauty_routine op de
 * homepage), dan de andere stappen erbij met dezelfde behoefte of hetzelfde huidtype, en de knop voor alles.
 */
export function FitsRoutine({ p, need, skin, go }) {
  const { api, theme, root = '' } = useContext(ShopLook);
  const sec = (theme?.home?.sections || []).find((x) => (x?.type === 'beauty_routine' || x?.type === 'beauty_test') && x.enabled !== false);
  const steps = (sec?.settings?.steps || []).filter((x) => x?.label);
  const [at, setAt] = useState(null);
  useEffect(() => {
    if (!api || steps.length < 2) return undefined;
    let live = true;
    (async () => {
      for (let i = 0; i < steps.length; i += 1) {
        const d = await api(sourceQuery(steps[i].source, 60)).catch(() => null);
        if ((d?.products || []).some((x) => x.ref === p.ref)) { if (live) setAt(i); return; }
      }
      if (live) setAt(-1);
    })();
    return () => { live = false; };
  }, [api, p.ref, steps.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const self = { ref: p.ref, slug: p.slug, title: p.title, brand: p.brand, image: p.images?.[0] || null, price: p.variants?.[0]?.price, list_price: p.variants?.[0]?.list_price };
  const products = useRoutine(at != null && at >= 0 ? steps : [], { need, skin, fixed: at != null && at >= 0 ? { [at]: self } : {} });
  if (at == null || at < 0) return null;
  return (
    <section className="shop-bty-fits" aria-labelledby="bty-fits-h">
      <h2 id="bty-fits-h">{tNL("Past in je routine")}</h2>
      <p className="shop-bty-small">{need ? tNLt`Dit is stap ${at + 1}. De andere stappen voor ${need}:` : tNLt`Dit is stap ${at + 1}. De andere stappen erbij:`}</p>
      <RoutineSteps steps={steps} products={products} go={go} current={p.ref} />
      {products && <RoutineAdd products={products} go={go} root={root} />}
    </section>
  );
}
