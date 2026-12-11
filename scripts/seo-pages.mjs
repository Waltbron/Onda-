// ONDA · páginas para buscadores: hoy, este finde y planes gratis, más el sitemap.
// Sin dependencias ni llamadas a servidores: HTML estático armado desde site/data/events.json.
// Un script chico en cada página oculta lo que ya pasó según la fecha del teléfono, sin pedir datos.
//   node scripts/seo-pages.mjs [--today=AAAA-MM-DD]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://enonda.app';
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/;
// Departamento de Maldonado: lo que muestran estas páginas. La Paloma (Rocha) queda solo en la agenda.
const MALDONADO = new Set(['Punta del Este', 'Maldonado', 'Punta Ballena', 'Piriápolis', 'La Barra', 'José Ignacio',
  'Manantiales', 'San Carlos', 'Pan de Azúcar', 'Garzón', 'Pueblo Garzón', 'Aiguá', 'Solís', 'Portezuelo', 'Punta Negra', 'Las Flores']);

const arg = process.argv.find(a => a.startsWith('--today='));
const TODAY = arg ? arg.slice(8) : new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Montevideo'}).format(new Date());

const events = JSON.parse(fs.readFileSync(path.join(SITE, 'data/events.json'), 'utf8'))
  .filter(e => ID.test(String(e.id || '')) && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
  .filter(e => !['cancelado', 'finalizado', 'retirado'].includes(e.status));
const end = e => e.endDate && e.endDate > e.date ? e.endDate : e.date;
const upcoming = events.filter(e => end(e) >= TODAY && MALDONADO.has(e.city))
  .sort((a, b) => a.date.localeCompare(b.date) || String(a.time || '').localeCompare(String(b.time || '')) || a.title.localeCompare(b.title));

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const d = ymd => new Date(ymd + 'T12:00:00Z');
const addDays = (ymd, n) => { const x = d(ymd); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const longDate = ymd => { const x = d(ymd); return `${DAYS[x.getUTCDay()]} ${x.getUTCDate()} de ${MONTHS[x.getUTCMonth()]}`; };
const shortDate = ymd => { const x = d(ymd); return `${DAYS[x.getUTCDay()].slice(0, 3)} ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()].slice(0, 3)}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const httpsUrl = u => typeof u === 'string' && /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : null;

function price(e) {
  if (e.priceTier === 'gratis') return 'Gratis';
  if (e.priceTier === 'pago' || e.priceTier === 'mixto') return e.cost && !/a confirmar|consultar/i.test(e.cost) ? e.cost : 'Con entrada';
  return 'Precio a confirmar';
}
function when(e) {
  const t = /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time || '') ? ` · ${e.time} h` : '';
  return end(e) > e.date ? `Del ${shortDate(e.date)} al ${shortDate(end(e))}` : shortDate(e.date) + t;
}
const zone = e => [e.place, e.city && !String(e.place || '').includes(e.city) ? e.city : ''].filter(Boolean).join(', ');

function item(e) {
  const src = httpsUrl(e.sourceUrl);
  const source = e.sourceName ? (src ? `<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>` : esc(e.sourceName)) : '';
  return `<li class="plan" data-start="${e.date}" data-end="${end(e)}">
<a class="plan-title" href="/e/${esc(e.id)}/">${esc(e.title)}</a>
<p class="plan-meta"><span>${esc(when(e))}</span><span>${esc(zone(e))}</span><span>${esc(e.category || '')}</span><span>${esc(price(e))}</span></p>
${source ? `<p class="plan-source">Fuente: ${source}${e.checkedAt ? ` · revisado el ${esc(shortDate(e.checkedAt))}` : ''}</p>` : ''}
</li>`;
}
const section = (title, list, attrs = '') => list.length
  ? `<section class="day"${attrs}><h2>${title}</h2><ul class="plans">${list.map(item).join('\n')}</ul></section>` : '';

const GUIDES = [
  {slug: 'que-hacer-hoy-punta-del-este', nav: 'Hoy'},
  {slug: 'que-hacer-este-finde-maldonado-punta-del-este', nav: 'Este finde'},
  {slug: 'planes-gratis-maldonado', nav: 'Gratis'},
];

function shell({slug, title, h1, lead, body, empty}) {
  const url = `${ORIGIN}/${slug}/`;
  const nav = GUIDES.map(g => g.slug === slug ? `<a aria-current="page" href="/${g.slug}/">${g.nav}</a>` : `<a href="/${g.slug}/">${g.nav}</a>`).join('');
  const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: title, url, inLanguage: 'es-UY', dateModified: TODAY,
    isPartOf: {'@type': 'WebSite', name: 'ONDA', url: ORIGIN + '/'},
    breadcrumb: {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'ONDA', item: ORIGIN + '/'},
      {'@type': 'ListItem', position: 2, name: h1, item: url}]}};
  return `<!doctype html>
<html lang="es-UY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FAF7EF">
<title>${esc(title)}</title>
<meta name="description" content="${esc(lead)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="es_UY">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(h1)}">
<meta property="og:description" content="${esc(lead)}">
<meta property="og:image" content="${ORIGIN}/assets/og-onda.jpg">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="g-header">
<a class="wordmark" href="/" aria-label="ONDA, inicio"><img src="/favicon.svg" alt="" width="34" height="34"><span aria-hidden="true">NDA</span></a>
<nav aria-label="Guías">${nav}</nav>
</header>
<main class="g-main">
<p class="crumbs"><a href="/">ONDA</a> › ${esc(h1)}</p>
<h1>${esc(h1)}</h1>
<p class="lead">${esc(lead)}</p>
<p class="updated">Lista actualizada el ${esc(longDate(TODAY))}. Cada plan tiene su ficha y la fuente original; confirmá horario y precio ahí antes de salir.</p>
${body}
<p class="empty" ${body.trim() ? 'hidden' : ''}>${esc(empty)}</p>
<p class="cta"><a href="/#agenda">Ver toda la agenda de ONDA</a></p>
</main>
<footer class="g-footer">
<p>Más guías: ${GUIDES.filter(g => g.slug !== slug).map(g => `<a href="/${g.slug}/">${esc(TITLES[g.slug])}</a>`).join(' · ')}</p>
<p><a href="/">ONDA</a>, la agenda de Punta del Este, Maldonado y alrededores. Una idea de Hormiga.</p>
</footer>
<script>
(function(){
 var t=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo'}).format(new Date()),m=new Date(t+'T12:00:00Z');m.setUTCDate(m.getUTCDate()+1);var tm=m.toISOString().slice(0,10);
 document.querySelectorAll('.plan').forEach(function(li){if(li.dataset.end<t)li.hidden=true});
 document.querySelectorAll('.day').forEach(function(s){
  if(!s.querySelector('.plan:not([hidden])')){s.hidden=true;return}
  var h=s.querySelector('h2'),k=s.dataset.date;
  if(k===t)h.textContent='Hoy, '+h.dataset.label;else if(k===tm)h.textContent='Mañana, '+h.dataset.label;
 });
 document.querySelectorAll('.weekend').forEach(function(w){if(w.dataset.end<t||!w.querySelector('.plan:not([hidden])'))w.hidden=true});
 if(!document.querySelector('.plan:not([hidden])'))document.querySelector('.empty').hidden=false;
})();
</script>
</body>
</html>
`;
}

const TITLES = {
  'que-hacer-hoy-punta-del-este': 'Qué hacer hoy en Punta del Este',
  'que-hacer-este-finde-maldonado-punta-del-este': 'Qué hacer este finde en Maldonado y Punta del Este',
  'planes-gratis-maldonado': 'Planes gratis en Maldonado',
};

// Planes de un día, agrupados por fecha; los de varios días (muestras, festivales) van aparte una sola vez.
function byDay(list, from, to) {
  const single = list.filter(e => end(e) === e.date && e.date >= from && e.date <= to);
  const out = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const items = single.filter(e => e.date === day);
    if (!items.length) continue;
    const label = longDate(day);
    out.push(`<section class="day" data-date="${day}"><h2 data-label="${esc(label)}">${esc(label[0].toUpperCase() + label.slice(1))}</h2><ul class="plans">${items.map(item).join('\n')}</ul></section>`);
  }
  return out.join('\n');
}
const ongoing = (list, from, to) => list.filter(e => end(e) > e.date && e.date <= to && end(e) >= from);

// 1) Hoy: hoy y los próximos 6 días (la página sigue siendo útil aunque se arme el día anterior).
const hoyTo = addDays(TODAY, 6);
const hoy = byDay(upcoming, TODAY, hoyTo) + section('Muestras y planes de varios días', ongoing(upcoming, TODAY, hoyTo));

// 2) Este finde: viernes a domingo de este fin de semana y del siguiente.
const dow = d(TODAY).getUTCDay(); // 0 dom … 6 sáb
const friday = dow === 0 ? addDays(TODAY, -2) : dow === 6 ? addDays(TODAY, -1) : addDays(TODAY, 5 - dow);
const finde = [friday, addDays(friday, 7)].map((f, i) => {
  const sun = addDays(f, 2);
  const days = byDay(upcoming, f, sun), many = ongoing(upcoming, f, sun);
  const head = i === 0 ? 'Este finde' : 'El finde siguiente';
  if (!days.trim() && !many.length) return '';
  return `<div class="weekend" data-end="${sun}"><h2 class="weekend-title">${head}: ${esc(shortDate(f))} al ${esc(shortDate(sun))}</h2>${days}${section('Durante todo el finde', many)}</div>`;
}).join('\n');

// 3) Gratis: todo lo gratis y vigente en Maldonado, por mes.
const gratisList = upcoming.filter(e => e.priceTier === 'gratis');
const months = [...new Set(gratisList.map(e => e.date.slice(0, 7)))];
const gratis = months.map(m => {
  const [y, mo] = m.split('-').map(Number);
  return section(`${MONTHS[mo - 1][0].toUpperCase() + MONTHS[mo - 1].slice(1)} ${y}`, gratisList.filter(e => e.date.slice(0, 7) === m));
}).join('\n');

const pages = [
  {slug: 'que-hacer-hoy-punta-del-este', title: 'Qué hacer hoy en Punta del Este y alrededores · ONDA', h1: TITLES['que-hacer-hoy-punta-del-este'],
    lead: 'Recitales, ferias, deporte, cultura y fiestas de hoy y de los próximos días en Punta del Este, Maldonado, La Barra, Punta Ballena, Piriápolis y José Ignacio.',
    body: hoy, empty: 'Por ahora no tenemos planes cargados para hoy. Mirá la agenda completa para los próximos días.'},
  {slug: 'que-hacer-este-finde-maldonado-punta-del-este', title: 'Qué hacer este finde en Maldonado y Punta del Este · ONDA', h1: TITLES['que-hacer-este-finde-maldonado-punta-del-este'],
    lead: 'Planes de viernes a domingo en Maldonado, Punta del Este y alrededores: música, fiestas, cultura, deporte y propuestas gratis, con fecha, lugar y fuente.',
    body: finde, empty: 'Todavía no hay planes cargados para el finde. Mirá la agenda completa.'},
  {slug: 'planes-gratis-maldonado', title: 'Planes gratis en Maldonado y Punta del Este · ONDA', h1: TITLES['planes-gratis-maldonado'],
    lead: 'Eventos y actividades gratis en el departamento de Maldonado: Punta del Este, Maldonado, San Carlos, Piriápolis y más. Algunos piden reserva; está indicado en la fuente.',
    body: gratis, empty: 'Ahora no tenemos planes gratis cargados. Mirá la agenda completa.'},
];

for (const p of pages) {
  const dir = path.join(SITE, p.slug);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'index.html'), shell(p));
}

// Sitemap: portada, guías y fichas de planes vigentes.
const urls = [{loc: ORIGIN + '/', lastmod: TODAY, freq: 'daily'},
  ...pages.map(p => ({loc: `${ORIGIN}/${p.slug}/`, lastmod: TODAY, freq: 'daily'})),
  ...upcoming.filter(e => fs.existsSync(path.join(SITE, 'e', e.id, 'index.html')))
    .map(e => ({loc: `${ORIGIN}/e/${e.id}/`, lastmod: /^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt || '') ? e.checkedAt : TODAY, freq: 'weekly'}))];
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq></url>`).join('\n')}
</urlset>
`);
const count = s => (s.match(/class="plan"/g) || []).length;
console.log(`ONDA guías (${TODAY}): hoy ${count(hoy)}, finde ${count(finde)}, gratis ${count(gratis)}; sitemap con ${urls.length} direcciones`);
