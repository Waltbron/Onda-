// ONDA · páginas para compartir cada plan (/e/<id>/) y manifiesto para las tarjetas de imagen.
// Sin dependencias. Si falla, la agenda sigue funcionando: solo cambia la vista previa al compartir.
//   node scripts/share-pages.mjs --manifest   → output/share-manifest.json (lo usa scripts/share-cards.py)
//   node scripts/share-pages.mjs              → site/e/<id>/index.html para cada plan publicado
import fs from 'node:fs';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {INDEXAR_EN_GOOGLE} from './indexacion.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://enonda.app';
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/;
const events = JSON.parse(fs.readFileSync(path.join(SITE, 'data/events.json'), 'utf8'));

const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Montevideo'}).format(new Date());
const upcoming = e => (e.endDate || e.date) >= today && !['cancelado', 'finalizado', 'retirado'].includes(e.status);

const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function day(ymd) {
  const d = new Date(ymd + 'T12:00:00Z');
  return {weekday: DAYS[d.getUTCDay()], day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()]};
}
export function dateLabel(e) {
  const a = day(e.date);
  const start = `${a.weekday} ${a.day} ${a.month}`;
  if (e.endDate && e.endDate !== e.date) {
    const b = day(e.endDate);
    return a.month === b.month ? `${a.day} al ${b.day} ${b.month}` : `${a.day} ${a.month} al ${b.day} ${b.month}`;
  }
  return start;
}
const timeLabel = e => (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time || '') ? e.time + ' h' : '');
const placeLabel = e => [e.place, e.city && e.place !== e.city && !String(e.place || '').includes(e.city) ? e.city : '']
  .filter(Boolean).join(', ');

function visualFor(e) {
  const ctx = {}; ctx.globalThis = ctx;
  for (const f of ['format-registry.js', 'visual-selector.js', 'visuals.js'])
    runInNewContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx);
  visualFor = ev => ctx.ONDAVisual.select({...ev, imageUrl: null}); // tarjetas: solo ilustraciones propias de ONDA
  return visualFor(e);
}

// Agregar al calendario: mismas funciones que usa la agenda (site/share.js), sin duplicar reglas.
const share = (() => {
  const ctx = {URL, encodeURIComponent}; ctx.globalThis = ctx;
  runInNewContext(fs.readFileSync(path.join(SITE, 'share.js'), 'utf8'), ctx);
  return ctx.ONDAShare;
})();

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const isoTime = t => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t || '') ? t : '');
const httpsUrl = u => (typeof u === 'string' && /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : null);
function priceText(e) {
  if (e.priceTier === 'gratis') return /reserva/i.test(e.cost || '') ? 'Gratis · requiere reserva' : 'Gratis';
  if ((e.priceTier === 'pago' || e.priceTier === 'mixto') && e.cost && !/a confirmar|consultar/i.test(e.cost)) return e.cost;
  return e.priceTier === 'pago' ? 'Con entrada' : 'A confirmar en la fuente';
}
// Datos estructurados Event solo para planes concretos con fecha y lugar (guía de Google).
function eventLd(e, url, image) {
  if (!e.place && !e.address) return null;
  const at = (ymd, t) => (isoTime(t) ? `${ymd}T${t}:00-03:00` : ymd);
  const status = {cancelado: 'EventCancelled', postergado: 'EventPostponed', reprogramado: 'EventRescheduled'}[e.status] || 'EventScheduled';
  const ld = {
    '@context': 'https://schema.org', '@type': 'Event', name: e.title, url,
    startDate: at(e.date, e.time),
    eventStatus: 'https://schema.org/' + status,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {'@type': 'Place', name: e.place || e.city,
      address: {'@type': 'PostalAddress', streetAddress: e.address || undefined, addressLocality: e.city || undefined, addressRegion: 'Maldonado', addressCountry: 'UY'}},
    image: [image],
    description: e.description || undefined,
  };
  if (e.endDate || e.endTime) ld.endDate = at(e.endDate || e.date, e.endTime);
  if (e.city === 'La Paloma') ld.location.address.addressRegion = 'Rocha';
  if (e.priceTier === 'gratis') { ld.isAccessibleForFree = true; ld.offers = {'@type': 'Offer', price: 0, priceCurrency: 'UYU', url: httpsUrl(e.ticketUrl) || httpsUrl(e.sourceUrl) || url, availability: 'https://schema.org/InStock'}; }
  else if (httpsUrl(e.ticketUrl)) ld.offers = {'@type': 'Offer', url: e.ticketUrl};
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}

// Ficha estática: liviana, se lee sin JavaScript y lleva al plan dentro de la agenda con un toque.
function page(e) {
  const url = `${ORIGIN}/e/${e.id}/`;
  const app = `/?plan=${encodeURIComponent(e.id)}`;
  const hasCard = fs.existsSync(path.join(SITE, 'e', e.id, 'og.jpg'));
  const image = hasCard ? `${url}og.jpg` : `${ORIGIN}/assets/og-onda.jpg`;
  const when = [dateLabel(e), timeLabel(e)].filter(Boolean).join(' · ');
  const about = String(e.description || '').replace(/\s+/g, ' ').trim();
  const short = about.length > 110 ? about.slice(0, 110).replace(/\s+\S*$/, '') + '…' : about;
  const desc = [when, placeLabel(e), /a confirmar/i.test(priceText(e)) ? '' : priceText(e)].filter(Boolean).join(' · ') + '. ' + (short || 'Mirá el plan en ONDA, la agenda del Este.');
  const title = `${e.title} · ${dateLabel(e)}${e.city ? ' · ' + e.city : ''} · ONDA`;
  const ld = upcoming(e) ? eventLd(e, url, image) : null;
  const src = httpsUrl(e.sourceUrl), tickets = httpsUrl(e.ticketUrl);
  return `<!doctype html>
<html lang="es-UY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FAF7EF">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${INDEXAR_EN_GOOGLE && upcoming(e) ? 'index, follow' : 'noindex, follow'}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="es_UY">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(e.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(e.title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css">
${ld ? `<script type="application/ld+json">${ld}</script>\n` : ''}</head>
<body>
<header class="g-header">
<a class="wordmark" href="/" aria-label="ONDA, inicio"><img src="/favicon.svg" alt="" width="34" height="34"><span aria-hidden="true">NDA</span></a>
<nav aria-label="Guías"><a href="/que-hacer-hoy-punta-del-este/">Hoy</a><a href="/que-hacer-este-finde-maldonado-punta-del-este/">Este finde</a><a href="/planes-gratis-maldonado/">Gratis</a><a href="/agenda-punta-del-este-maldonado/">Agenda</a></nav>
</header>
<main class="g-main">
<p class="crumbs"><a href="/">ONDA</a> › ${esc(e.category || 'Plan')}</p>
<h1>${esc(e.title)}</h1>
${e.description ? `<p class="lead">${esc(e.description)}</p>` : ''}
<div class="ficha-facts">
<p><b>Cuándo</b> ${esc(when)}</p>
<p><b>Dónde</b> ${esc(placeLabel(e))}</p>
<p><b>Precio</b> ${esc(priceText(e))}</p>
${e.sourceName ? `<p><b>Fuente</b> ${src ? `<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>` : esc(e.sourceName)}${e.checkedAt ? ` · revisado el ${esc(e.checkedAt.split('-').reverse().join('/'))}` : ''}</p>` : ''}
</div>
${upcoming(e) ? '' : '<p class="empty">Este plan ya pasó. Mirá qué hay en la agenda.</p>'}
<div class="ficha-actions">
<a class="primary" href="${esc(app)}">Ver en la agenda de ONDA</a>
${tickets ? `<a href="${esc(tickets)}" rel="nofollow noopener">Entradas</a>` : ''}
</div>
${upcoming(e) ? `<div class="ficha-actions ficha-calendario">
<a href="calendario.ics" rel="nofollow">Agregar al calendario</a>
<a href="${esc(share.calendarGoogle(e, ORIGIN + '/'))}" rel="nofollow noopener" target="_blank">Google Calendar</a>
</div>
<p class="ficha-hint">En iPhone tocá «Agregar al calendario». En Android, «Google Calendar».</p>
` : ''}${upcoming(e) && e.category === 'Fiestas' ? `<details class="vuelta"><summary>¿Cómo volvés?</summary><p>En temporada, a la salida de una fiesta los autos pueden demorar y salir caros. Conviene dejar la vuelta resuelta antes de ir.</p><p class="vuelta-acciones"><a href="https://wa.me/?text=${encodeURIComponent(`¿Cómo volvemos de ${e.title} (${placeLabel(e)})? ¿Quién maneja, quién pide auto y a qué hora salimos?`)}" rel="noopener" target="_blank">Coordinar con el grupo</a><a href="https://repartija.app/" rel="noopener" target="_blank">Dividir el viaje en Repartija</a></p></details>` : ''}${e.note ? `<p class="plan-source">${esc(e.note)}</p>` : ''}
</main>
<footer class="g-footer"><p><a href="/">ONDA</a>, la agenda de Punta del Este, Maldonado y alrededores. Confirmá horario y precio en la fuente antes de salir.</p></footer>
</body>
</html>
`;
}

const valid = events.filter(e => ID.test(String(e.id || '')) && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''));

if (process.argv.includes('--manifest')) {
  const items = valid.filter(upcoming).map(e => {
    const v = visualFor(e);
    return {
      id: e.id, title: e.title, category: e.category || '', city: e.city || '',
      date: dateLabel(e), iso: e.date, time: timeLabel(e), place: placeLabel(e),
      free: e.priceTier === 'gratis',
      visual: v && v.src ? path.join(SITE, v.src.replace(/^\.\//, '')) : null,
      visualKind: v ? v.scope : null,
    };
  });
  fs.mkdirSync(path.join(ROOT, 'output'), {recursive: true});
  fs.writeFileSync(path.join(ROOT, 'output/share-manifest.json'), JSON.stringify({today, items}, null, 1));
  console.log(`ONDA compartir: manifiesto con ${items.length} planes vigentes`);
} else {
  const dir = path.join(SITE, 'e');
  fs.mkdirSync(dir, {recursive: true});
  const keep = new Set(valid.map(e => e.id));
  let written = 0;
  for (const e of valid) {
    const d = path.join(dir, e.id);
    fs.mkdirSync(d, {recursive: true});
    const html = page(e), f = path.join(d, 'index.html');
    if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== html) { fs.writeFileSync(f, html); written++; }
    // Archivo para agregar el plan al calendario del celular (solo planes vigentes).
    const ics = path.join(d, 'calendario.ics');
    if (upcoming(e)) { const text = share.calendarIcs(e, ORIGIN + '/'); if (!fs.existsSync(ics) || fs.readFileSync(ics, 'utf8') !== text) fs.writeFileSync(ics, text); }
    else fs.rmSync(ics, {force: true});
  }
  // Planes que salieron del catálogo: se borra su carpeta para no compartir algo retirado.
  for (const name of fs.readdirSync(dir)) if (!keep.has(name)) fs.rmSync(path.join(dir, name), {recursive: true, force: true});
  // Planes ya pasados: se conserva la página (los links viejos siguen andando) pero no las imágenes pesadas.
  for (const e of valid) if (!upcoming(e)) for (const img of ['og.jpg', 'post.jpg', 'story.jpg'])
    fs.rmSync(path.join(dir, e.id, img), {force: true});
  console.log(`ONDA compartir: ${valid.length} páginas (${written} actualizadas)`);
}
