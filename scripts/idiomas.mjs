// ONDA · portada en inglés (/en/) y portugués (/pt/), armadas desde site/index.html en cada deploy.
// Sin dependencias ni servicios de traducción: textos fijos de scripts/idiomas-textos.mjs y, para lo que arma
// el teléfono (tarjetas, ficha emergente), el paquete site/i18n/<idioma>.js copiado dentro de la página.
// Los datos de cada plan (título, descripción, lugar, precio) y las fichas /e/... quedan en español.
//   node scripts/idiomas.mjs
import fs from 'node:fs';
import path from 'node:path';
import {LANGS, ORIGIN} from './idiomas-textos.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');

// Reemplaza un texto exacto; devuelve cuántas veces apareció.
function swap(state, from, to) {
  const n = state.html.split(from).length - 1;
  if (n) state.html = state.html.split(from).join(to);
  return n;
}

export function translateHome(source, lang) {
  const L = LANGS[lang];
  const state = {html: source};
  const missing = [];
  // Los textos largos primero: así una frase que contiene a otra se traduce entera.
  for (const [es, tr] of [...L.homeTexts].sort((a, b) => b[0].length - a[0].length)) {
    if (!swap(state, es, tr)) missing.push(es);
  }
  const fixed = [
    ['<html lang="es-UY">', `<html lang="${L.htmlLang}">`],
    // Rutas: la página vive en /en/ pero usa los mismos archivos y datos que la portada.
    // <base href="/"> hace que ./app.js, ./data/events.json y las imágenes que arma app.js apunten a la raíz.
    ['<meta charset="utf-8" />', '<meta charset="utf-8" />\n  <base href="/" />'],
    ['<link rel="canonical" href="https://enonda.app/" />', `<link rel="canonical" href="${ORIGIN}${L.home}" />`],
    ['<meta property="og:url" content="https://enonda.app/" />', `<meta property="og:url" content="${ORIGIN}${L.home}" />`],
    ['<meta property="og:locale" content="es_UY" />', `<meta property="og:locale" content="${L.ogLocale}" />`],
    ['"inLanguage":"es-UY"', `"inLanguage":"${L.htmlLang}"`],
    ['<nav class="lang-switch" aria-label="Idioma">', `<nav class="lang-switch" aria-label="${L.switchLabel}">`],
    [' hreflang="es" lang="es" aria-current="page">', ' hreflang="es" lang="es">'],
    [`<a href="${L.home}" hreflang="${L.hreflang}"`, `<a href="${L.home}" hreflang="${L.hreflang}" aria-current="page"`],
  ];
  for (const [a, b] of fixed) if (!swap(state, a, b)) missing.push(a);
  // Con <base href="/">, un ancla "#agenda" llevaría a la portada en español: se fija a esta página.
  state.html = state.html.replace(/href="#/g, `href="${L.home}#`);
  // Paquete de textos para lo que arma el teléfono: antes de los scripts del sitio (que van con defer).
  const pack = fs.readFileSync(path.join(SITE, 'i18n', lang + '.js'), 'utf8').split('\n').filter(l => !l.startsWith('//')).join('\n').trim();
  if (!swap(state, '</head>', `  <script>${pack}</script>\n</head>`)) missing.push('</head>');
  return {html: state.html, missing};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const source = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  for (const lang of Object.keys(LANGS).filter(l => l !== 'es')) {
    const {html, missing} = translateHome(source, lang);
    fs.mkdirSync(path.join(SITE, lang), {recursive: true});
    fs.writeFileSync(path.join(SITE, lang, 'index.html'), html);
    console.log(`ONDA ${lang}: portada lista${missing.length ? `; sin traducir (queda en español): ${missing.map(m => JSON.stringify(m.slice(0, 60))).join(', ')}` : ''}`);
  }
}
