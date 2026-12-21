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
