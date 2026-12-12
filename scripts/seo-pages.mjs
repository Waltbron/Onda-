// ONDA · páginas para buscadores: hoy, este finde, planes gratis, agenda completa y Año Nuevo, más el sitemap.
// Sin dependencias ni llamadas a servidores: HTML estático armado desde site/data/events.json.
// El filtro vive en site/guias.js: el mismo código arma este HTML y, en el teléfono, rehace la lista del día.
//   node scripts/seo-pages.mjs [--today=AAAA-MM-DD]
import fs from 'node:fs';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {INDEXAR_EN_GOOGLE} from './indexacion.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://enonda.app';
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/;

const arg = process.argv.find(a => a.startsWith('--today='));
const TODAY = arg ? arg.slice(8) : new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Montevideo'}).format(new Date());

const events = JSON.parse(fs.readFileSync(path.join(SITE, 'data/events.json'), 'utf8'));
const ctx = {}; ctx.globalThis = ctx;
runInNewContext(fs.readFileSync(path.join(SITE, 'guias.js'), 'utf8'), ctx);
const G = ctx.ONDAGuias;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const GUIDES = [
  {slug: 'que-hacer-hoy-punta-del-este', kind: 'hoy', nav: 'Hoy', h1: 'Qué hacer hoy en Punta del Este',
    title: 'Qué hacer hoy en Punta del Este y alrededores · ONDA',
    lead: 'Recitales, ferias, deporte, cultura y fiestas de hoy y de los próximos días en Punta del Este, Maldonado, La Barra, Punta Ballena, Piriápolis y José Ignacio.',
    empty: 'Por ahora no tenemos planes cargados para hoy. Mirá la agenda completa para los próximos días.'},
  {slug: 'que-hacer-este-finde-maldonado-punta-del-este', kind: 'finde', nav: 'Este finde', h1: 'Qué hacer este finde en Maldonado y Punta del Este',
    title: 'Qué hacer este finde en Maldonado y Punta del Este · ONDA',
    lead: 'Planes de viernes a domingo en Maldonado, Punta del Este y alrededores: música, fiestas, cultura, deporte y propuestas gratis, con fecha, lugar y fuente.',
    empty: 'Todavía no hay planes cargados para el finde. Mirá la agenda completa.'},
  {slug: 'planes-gratis-maldonado', kind: 'gratis', nav: 'Gratis', h1: 'Planes gratis en Maldonado',
    title: 'Planes gratis en Maldonado y Punta del Este · ONDA',
    lead: 'Eventos y actividades gratis en el departamento de Maldonado: Punta del Este, Maldonado, San Carlos, Piriápolis y más. Algunos piden reserva; está indicado en la fuente.',
    empty: 'Ahora no tenemos planes gratis cargados. Mirá la agenda completa.'},
  {slug: 'agenda-punta-del-este-maldonado', kind: 'agenda', nav: 'Agenda', h1: 'Agenda de eventos en Punta del Este y Maldonado',
    title: 'Agenda de eventos en Punta del Este y Maldonado · ONDA',
    lead: 'Todos los planes vigentes de la temporada en Punta del Este, Maldonado, La Barra, José Ignacio, Punta Ballena, Piriápolis y San Carlos, día por día, con lugar, precio y fuente.',
    empty: 'Por ahora no hay planes cargados. Volvé pronto.'},
  newYearGuide(G.newYear(TODAY).year),
];

// Fin de Año y Año Nuevo: del 30/12 al 2/1. El año del título cambia solo el 3 de enero.
function newYearGuide(y) {
  return {slug: 'ano-nuevo-punta-del-este', kind: 'fin-de-ano', nav: 'Año Nuevo', h1: `Fin de Año y Año Nuevo ${y} en Punta del Este`,
    title: `Año Nuevo ${y} en Punta del Este: fiestas del 31 y planes · ONDA`,
    lead: `Fiestas, réveillons y planes para despedir el año y recibir el ${y} en Punta del Este, La Barra, Manantiales, José Ignacio, Punta Ballena y Piriápolis, del 30 de diciembre al 2 de enero, con precio, edad y fuente.`,
    empty: 'Todavía no hay planes cargados para Año Nuevo. Mirá la agenda completa.',
    faq: items => {
      const usd = items.map(e => [...String(e.cost || '').matchAll(/USD\s?([\d.]+)/g)].map(m => +m[1].replace(/\./g, ''))).flat().filter(n => n > 0);
      return [
        [`¿Dónde recibir el ${y} en Punta del Este sin pagar entrada?`,
          'La rambla de Playa Mansa es el lugar más concurrido para el brindis de las 12; la Brava y la zona del Puerto también se llenan. En el último Año Nuevo la Intendencia de Maldonado cambió los fuegos artificiales por un show de drones sobre la rambla. Si hay un festejo público este año, lo sumamos a la lista.'],
        ...(usd.length ? [[`¿Cuánto sale una fiesta de Año Nuevo en Punta del Este?`,
          `En las fiestas de esta lista con precio publicado, las entradas van de USD ${Math.min(...usd)} a USD ${Math.max(...usd)}. Muchas venden por lotes y suben de precio a medida que se agotan; varias incluyen barra libre.`]] : []),
        ['¿Hay ómnibus el 31 y el 1 de enero?',
          'El 31 los ómnibus dejan de salir temprano, a la tarde. El 1 de enero, por el feriado de los trabajadores del transporte, normalmente no hay ómnibus en todo Uruguay y el servicio vuelve el 2. Después de las 12 cuesta conseguir taxi: conviene reservar el traslado con tiempo.'],
        ['¿Qué edad piden?',
          'Varias fiestas del 31 son solo para mayores de 19, 21, 24 o 30 años. La edad está en la ficha de cada plan y en la ticketera.'],
      ];
    }};
}

export function shell(g, list, hasPlans, resumen = '', items = []) {
  const url = `${ORIGIN}/${g.slug}/`;
  const nav = GUIDES.map(x => `<a${x.slug === g.slug ? ' aria-current="page"' : ''} href="/${x.slug}/">${x.nav}</a>`).join('');
  const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: g.title, url, inLanguage: 'es-UY', dateModified: TODAY,
    isPartOf: {'@type': 'WebSite', name: 'ONDA', url: ORIGIN + '/'},
    breadcrumb: {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'ONDA', item: ORIGIN + '/'},
      {'@type': 'ListItem', position: 2, name: g.h1, item: url}]}};
  // Lista de los planes de la guía, cada uno con su ficha (que lleva los datos completos del evento).
  const faq = g.faq ? g.faq(items) : [];
  const faqLd = faq.length ? {'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'es-UY',
    mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))} : null;
  if (items.length) ld.mainEntity = {'@type': 'ItemList', numberOfItems: items.length,
    itemListElement: items.map((e, i) => ({'@type': 'ListItem', position: i + 1, url: `${ORIGIN}/e/${e.id}/`, name: e.title}))};
  return `<!doctype html>
<html lang="es-UY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FAF7EF">
<title>${esc(g.title)}</title>
<meta name="description" content="${esc(g.lead)}">
<meta name="robots" content="${INDEXAR_EN_GOOGLE ? 'index, follow' : 'noindex, follow'}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="es_UY">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(g.h1)}">
<meta property="og:description" content="${esc(g.lead)}">
<meta property="og:image" content="${ORIGIN}/assets/og-onda.jpg">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
${faqLd ? `<script type="application/ld+json">${JSON.stringify(faqLd).replace(/</g, '\\u003c')}</script>\n` : ''}
<script src="/guias.js" defer></script>
<script src="/sw-register.js" defer></script>
</head>
<body>
<header class="g-header">
<a class="wordmark" href="/" aria-label="ONDA, inicio"><img src="/favicon.svg" alt="" width="34" height="34"><span aria-hidden="true">NDA</span></a>
<nav aria-label="Guías">${nav}</nav>
</header>
<main class="g-main">
<p class="crumbs"><a href="/">ONDA</a> › ${esc(g.h1)}</p>
<h1>${esc(g.h1)}</h1>
<p class="lead">${esc(g.lead)}</p>
${resumen ? `<p class="resumen" id="guia-resumen">${esc(resumen)}</p>\n` : ''}
<p class="updated">Lista al <span id="guia-fecha">${esc(G.longDate(TODAY))}</span>. Cada plan tiene su ficha y la fuente original; confirmá horario y precio ahí antes de salir.</p>
<div id="guia-lista" data-kind="${g.kind}">
${list}</div>
<p class="empty" id="guia-vacia"${hasPlans ? ' hidden' : ''}>${esc(g.empty)}</p>
${faq.length ? `<section class="faq"><h2>Antes de salir</h2>\n${faq.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}\n</section>\n` : ''}
<p class="cta"><a href="/#agenda">Ver toda la agenda de ONDA</a></p>
</main>
<footer class="g-footer">
<p>Más guías: ${GUIDES.filter(x => x.slug !== g.slug).map(x => `<a href="/${x.slug}/">${esc(x.h1)}</a>`).join(' · ')}</p>
<p><a href="/">ONDA</a>, la agenda de Punta del Este, Maldonado y alrededores. Una idea de Hormiga.</p>
</footer>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const counts = [];
  for (const g of GUIDES) {
    const n = G.count(g.kind, events, TODAY);
    const items = [...new Map(G.sections(g.kind, events, TODAY).flatMap(s => s.items).map(e => [e.id, e])).values()];
    fs.mkdirSync(path.join(SITE, g.slug), {recursive: true});
    fs.writeFileSync(path.join(SITE, g.slug, 'index.html'), shell(g, G.render(g.kind, events, TODAY), n > 0, G.summary(g.kind, events, TODAY), items));
    counts.push(`${g.kind} ${n}`);
  }
  // Sitemap: portada, guías y todas las fichas que Google puede indexar (las de planes vigentes,
  // con el mismo criterio que scripts/share-pages.mjs; también las de fuera de Maldonado, como La Paloma).
  const vigente = e => ID.test(String(e.id || '')) && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') &&
    (e.endDate || e.date) >= TODAY && !['cancelado', 'finalizado', 'retirado'].includes(e.status);
  const fichas = events.filter(vigente).filter(e => fs.existsSync(path.join(SITE, 'e', e.id, 'index.html')))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const urls = [{loc: ORIGIN + '/', lastmod: TODAY, freq: 'daily'},
    ...GUIDES.map(g => ({loc: `${ORIGIN}/${g.slug}/`, lastmod: TODAY, freq: 'daily'})),
    ...fichas.map(e => ({loc: `${ORIGIN}/e/${e.id}/`, lastmod: /^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt || '') ? e.checkedAt : TODAY, freq: 'weekly'}))];
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq></url>`).join('\n')}
</urlset>
`);
  console.log(`ONDA guías (${TODAY}): ${counts.join(', ')}; sitemap con ${urls.length} direcciones`);
}
