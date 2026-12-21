// Página de cada playa (ES/EN/PT): indexable, con su pique, Cleach y «Playa y después».
import test from 'node:test';
import assert from 'node:assert/strict';
import {beachPage, playasConPagina, slugPlaya, guiaPlaya} from '../../scripts/seo-pages.mjs';

const LANGS = ['es', 'en', 'pt'];

test('hay una página por cada playa con pique, con slugs únicos', () => {
  const l = playasConPagina();
  assert.ok(l.length >= 15);
  const slugs = l.map(([, p]) => slugPlaya(p[0]));
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test('cada página trae canonical, hreflang, datos de playa y «Playa y después»', () => {
  for (const [zona, p] of playasConPagina()) for (const lang of LANGS) {
    const h = beachPage(zona, p, lang);
    const url = `https://enonda.app/${guiaPlaya(lang)}/${slugPlaya(p[0])}/`;
    assert.ok(h.includes(`<link rel="canonical" href="${url}">`), `${p[0]} ${lang}: canonical`);
    for (const k of LANGS) assert.ok(h.includes(`/${guiaPlaya(k)}/${slugPlaya(p[0])}/`), `${p[0]} ${lang}: falta ${k}`);
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(ld['@type'], 'Beach');
    assert.equal(ld.url, url);
    assert.ok(ld.description.length > 20);
    assert.match(h, /class="pp-despues"/);
    assert.match(h, /cleach\.app/);
    assert.doesNotMatch(h, /undefined|\[object/);
  }
});

test('la página en inglés y en portugués no queda en español', () => {
  const [zona, p] = playasConPagina().find(([, x]) => x[0] === 'La Mansa');
  assert.match(beachPage(zona, p, 'en'), /<html lang="en"[\s\S]*Beach and after/);
  assert.match(beachPage(zona, p, 'pt'), /<html lang="pt-BR"|<html lang="pt"/);
  assert.match(beachPage(zona, p, 'pt'), /Praia e depois/);
});

test('cada foto es libre, existe en los dos tamaños y lleva su crédito', async () => {
  const fs = await import('node:fs');
  const {FOTOS, FOTO_ZONA, FOTO_PLAYA, FOTO_PLAN, PLAYAS} = await import('../../scripts/playas.mjs');
  const {foto} = await import('../../scripts/seo-pages.mjs');
  for (const [k, F] of Object.entries(FOTOS)) {
    assert.match(F.lic, /^(CC BY(-SA)? [0-9.]+|CC0)$/, `${k}: licencia`);
    assert.match(F.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, `${k}: página del archivo`);
    assert.ok(F.autor && F.alt.es && F.alt.en && F.alt.pt, `${k}: autor y textos`);
    for (const f of [`${k}.webp`, `${k}-480.webp`]) {
      const st = fs.statSync(new URL(`../../site/assets/playa/${f}`, import.meta.url));
      assert.ok(st.size < 140 * 1024, `${f}: pesa demasiado`);
    }
    const h = foto(k, 'en');
    assert.match(h, /<figcaption><a href="https:\/\/commons/);
    assert.ok(h.includes(F.lic));
  }
  for (const k of [...Object.values(FOTO_ZONA), ...Object.values(FOTO_PLAYA), ...FOTO_PLAN.filter(Boolean)]) assert.ok(FOTOS[k], k);
  for (const [zona] of PLAYAS) assert.ok(FOTO_ZONA[zona], `zona sin foto: ${zona}`);
});

test('los planes de playa salen como tarjetas con fecha, zona, precio e imagen propia', async () => {
  const fs = await import('node:fs');
  const {runInNewContext} = await import('node:vm');
  const {visualesPlaya} = await import('../../scripts/seo-pages.mjs');
  const ctx = {}; ctx.globalThis = ctx;
  runInNewContext(fs.readFileSync(new URL('../../site/guias.js', import.meta.url), 'utf8'), ctx);
  const G = ctx.ONDAGuias;
  const e = {id: 'nado-x-2026-12-23', title: 'Nado de prueba', date: '2026-12-23', time: '21:00', city: 'Punta del Este', place: 'Muelle de Mailhos, Playa Mansa', category: 'Deporte', priceTier: 'gratis', status: 'verificado', sourceName: 'Fuente X'};
  const vis = visualesPlaya([e]);
  assert.match(vis[e.id].src, /^\/assets\/editorial\//);
  G.setVisuals(vis);
  const h = G.render('playa', [e], '2026-12-21');
  assert.match(h, /class="pv-card" data-zona="este"/);
  assert.match(h, /<b>23<\/b>dic/);
  assert.match(h, /pv-precio gratis">Gratis/);
  assert.match(h, /href="\/e\/nado-x-2026-12-23\/"/);
  assert.ok(h.includes(vis[e.id].src));
});
