import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { LANGS } from '../../scripts/idiomas-textos.mjs';
import { translateHome } from '../../scripts/idiomas.mjs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const pack = (lang) => {
  const ctx = { globalThis: {} };
  ctx.globalThis = ctx;
  vm.runInNewContext(read(`site/i18n/${lang}.js`), ctx);
  return ctx.ONDA_I18N;
};

test('inglés y portugués traducen los mismos textos', () => {
  const en = pack('en'), pt = pack('pt');
  assert.deepEqual(Object.keys(en.t).sort(), Object.keys(pt.t).sort());
  assert.deepEqual(Object.keys(en.guias).sort(), Object.keys(pt.guias).sort());
});

test('cada texto fijo T("...") del sitio tiene traducción', () => {
  const en = pack('en');
  const files = ['site/app.js', 'site/share.js', 'site/ticket-actions.js', 'site/tuner.js', 'site/radios.js'];
  const missing = [];
  for (const f of files) {
    for (const m of read(f).matchAll(/\bT\('((?:[^'\\]|\\.)+)'/g)) {
      const key = m[1].replace(/\\'/g, "'");
      if (!(key in en.t)) missing.push(`${f}: ${key}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('la portada en inglés y portugués queda completa y bien marcada para Google', () => {
  const es = read('site/index.html');
  for (const lang of ['en', 'pt']) {
    for (const [from] of LANGS[lang].homeTexts) assert.ok(es.includes(from), `${lang}: falta "${from}" en index.html`);
    const { html, missing } = translateHome(es, lang);
    assert.deepEqual(missing, []);
    assert.match(html, new RegExp(`<html lang="${LANGS[lang].htmlLang}"`));
    assert.match(html, /<base href="\/" \/>/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://enonda.app/${lang}/" />`));
    assert.match(html, /hreflang="x-default" href="https:\/\/enonda.app\/"/);
    assert.match(html, /globalThis\.ONDA_I18N=\{lang:"/);
    assert.doesNotMatch(html, /href="#/);
  }
});

test('la portada en español no carga textos de otros idiomas', () => {
  const es = read('site/index.html');
  assert.doesNotMatch(es, /ONDA_I18N/);
  assert.match(es, /hreflang="en" href="https:\/\/enonda.app\/en\/"/);
});
