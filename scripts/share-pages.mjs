// ONDA · páginas para compartir cada plan (/e/<id>/) y manifiesto para las tarjetas de imagen.
// Sin dependencias. Si falla, la agenda sigue funcionando: solo cambia la vista previa al compartir.
//   node scripts/share-pages.mjs --manifest   → output/share-manifest.json (lo usa scripts/share-cards.py)
//   node scripts/share-pages.mjs              → site/e/<id>/index.html para cada plan publicado
import fs from 'node:fs';
import {precioDeOferta, organizadorDe} from './datos-evento.mjs';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {INDEXAR_EN_GOOGLE} from './indexacion.mjs';
import {estacionHead, estacionHeader} from './estaciones.mjs';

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

let selectVisual;
function visualFor(e) {
  const ctx = {}; ctx.globalThis = ctx;
  for (const f of ['format-registry.js', 'visual-selector.js', 'visuals.js'])
    runInNewContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx);
  selectVisual = ev => ctx.ONDAVisual.select(ev);
  visualFor = ev => ctx.ONDAVisual.select({...ev, imageUrl: null}); // tarjetas: solo ilustraciones propias de ONDA
  return visualFor(e);
}

// La ficha muestra lo mismo que el detalle de la agenda: foto de la fuente con crédito si la hay; si no, ilustración de ONDA.
const images = (() => { try { return JSON.parse(fs.readFileSync(path.join(SITE, 'data/event-images.json'), 'utf8')); } catch { return {}; } })();
function cover(e) {
  visualFor(e); // carga el selector una sola vez
  const media = images[e.id];
  const v = selectVisual(media && !e.imageUrl ? {...e, ...media} : e);
  if (!v || !v.src) return '';
  const photo = v.scope === 'foto';
  const src = v.src.replace(/^\.\//, '/');
  const label = photo ? `Imagen: ${v.credit}` : v.freePhoto ? `Foto ilustrativa de uso libre · ${v.credit}` : v.scope === 'identidad' ? 'Portada ONDA · no es el afiche oficial' : 'Imagen ilustrativa · no es fotografía del evento';
  const link = (photo || v.freePhoto) && httpsUrl(v.sourceUrl);
  return `<figure class="f-visual${photo && v.imageType === 'poster' ? ' poster' : ''}"><img${photo ? ' class="onda-photo"' : ''} src="${esc(src)}" alt="${esc(v.caption || e.title)}" onerror="this.parentNode.remove()"><figcaption>${link ? `<a href="${esc(link)}" rel="nofollow noopener" target="_blank">${esc(label)}</a>` : esc(label)}</figcaption></figure>`;
}
const tickets_ = (() => {
  const ctx = {URL}; ctx.globalThis = ctx;
  runInNewContext(fs.readFileSync(path.join(SITE, 'ticket-actions.js'), 'utf8'), ctx);
  return ctx.ONDATickets;
})();

// Agregar al calendario: mismas funciones que usa la agenda (site/share.js), sin duplicar reglas.
const share = (() => {
  const ctx = {URL, encodeURIComponent}; ctx.globalThis = ctx;
  runInNewContext(fs.readFileSync(path.join(SITE, 'share.js'), 'utf8'), ctx);
  return ctx.ONDAShare;
})();

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const isoTime = t => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t || '') ? t : '');
const httpsUrl = u => (typeof u === 'string' && /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : null);
// Un archivo de datos abiertos (.yaml o .json en GitHub) no es una página para la gente: va la del organizador.
const DATOS = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^?#]+\.(ya?ml|json)$/i;
const fuenteDe = e => DATOS.test(e.sourceUrl || '') ? httpsUrl(e.organizerUrl) : httpsUrl(e.sourceUrl);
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
  if (e.priceTier === 'gratis') { ld.isAccessibleForFree = true; ld.offers = {'@type': 'Offer', price: 0, priceCurrency: 'UYU', url: httpsUrl(e.ticketUrl) || fuenteDe(e) || url, availability: 'https://schema.org/InStock'}; }
  else {
    const precio = precioDeOferta(e);
    const ofertaUrl = httpsUrl(e.ticketUrl);
    if (precio) ld.offers = {'@type': 'Offer', ...precio, url: ofertaUrl || fuenteDe(e) || url, availability: 'https://schema.org/InStock'};
    else if (ofertaUrl) ld.offers = {'@type': 'Offer', url: ofertaUrl};
  }
  const organizador = organizadorDe(e);
  if (organizador) ld.organizer = organizador;
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}

// Seguir este lugar: suscribirse al calendario del lugar (todos sus planes próximos, se actualiza solo).
// Va en un desplegable para no sumar botones a la ficha; funciona sin JavaScript.
function follow(e) {
  const v = share.venueOf(e);
  if (!v) return '';
  return `<details class="seguir"><summary>Seguir ${esc(v.name)}</summary><p>Sus planes próximos y los nuevos te aparecen solos en el calendario del celular.</p><p class="seguir-acciones"><a href="${esc(share.venueWebcal(ORIGIN + '/', v.slug))}" rel="nofollow">iPhone, Mac u Outlook</a>${out(share.venueGoogle(ORIGIN + '/', v.slug), 'Google Calendar ↗')}</p><p class="seguir-ayuda">En Google los planes nuevos pueden tardar hasta un día en aparecer. Para dejar de seguirlo, borrás el calendario «ONDA · ${esc(v.name)}».</p></details>`;
}
const out = (href, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}" rel="nofollow noopener" target="_blank">${label}</a>`;

// La fecha como en la agenda: número grande y día. Si dura varios días, el rango escrito.
function fechaGrande(e) {
  const d = day(e.date);
  if (e.endDate && e.endDate !== e.date) return `<div class="f-fecha"><strong>Fecha</strong>${esc(dateLabel(e))}</div>`;
  return `<div class="f-fecha"><strong>Fecha</strong><b>${d.day}</b> ${esc(d.weekday + ' · ' + d.month)}</div>`;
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
  // Fuente que es un archivo de datos abiertos (.yaml o .json en GitHub): el botón lleva a la publicación del
  // organizador y el crédito de los datos (con su licencia) enlaza al proyecto, no al archivo.
  const datos = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/[^?#]+\.(ya?ml|json)$/i.exec(e.sourceUrl || '');
  const src = datos ? httpsUrl(e.organizerUrl) || httpsUrl(e.ticketUrl) : httpsUrl(e.sourceUrl);
  const access = tickets_.access(e);
  const price = e.priceTier === 'gratis' ? priceText(e) : e.cost || priceText(e);
  const hour = timeLabel(e) ? timeLabel(e) + (isoTime(e.endTime) ? ` — ${e.endTime} h` : '') : 'Horario a confirmar';
  const fact = (k, v) => `<div><strong>${k}</strong>${esc(v)}</div>`;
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css">
${estacionHead()}<link rel="stylesheet" href="/ficha.css?v=se1">
${ld ? `<script type="application/ld+json">${ld}</script>\n` : ''}</head>
<body class="estacion g-plan">
${estacionHeader({lang: 'es', L: {home: '/'}, homeLabel: 'ONDA, inicio', langNav: '', switchLabel: 'Idioma', actual: '', hrefDe: x => `/${x.slug}/`})}<main class="g-main g-ficha">
${cover(e)}
<p class="f-kicker">${esc([e.category || 'Plan', e.city].filter(Boolean).join(' · '))}</p>
<h1>${esc(e.title)}</h1>
${e.description ? `<p class="lead">${esc(e.description)}</p>` : ''}
<div class="f-grid${e.endDate && e.endDate !== e.date ? ' varios-dias' : ''}">
${fechaGrande(e)}
${fact('Hora', hour)}
${fact('Lugar', placeLabel(e))}
${fact('Precio', price)}
</div>
${upcoming(e) ? '' : '<p class="empty">Este plan ya pasó. Mirá qué hay en la agenda.</p>'}
<p class="f-note"><strong>Antes de salir:</strong> ${esc(String(e.note || '').replace(/\s*\(consultad[oa] el \d{1,2}\/\d{1,2}\/\d{4}\)/g, '').replace(/,\s*consultad[oa] el \d{1,2}\/\d{1,2}\/\d{4}/g, '').trim() || 'Comprobá posibles cambios de horario y disponibilidad en la fuente.')}${e.weatherSensitive ? ' · Si es al aire libre, consultá el pronóstico.' : ''}</p>
<div class="f-links">
${access.hasDirectTicket && upcoming(e) ? out(access.url, esc(access.label), 'primary') : ''}
${upcoming(e) ? `${out(share.whatsapp(e, ORIGIN + '/'), 'Compartir por WhatsApp ↗', 'wa')}
<a href="calendario.ics" rel="nofollow">Agregar al calendario</a>
${out(share.calendarGoogle(e, ORIGIN + '/'), 'Google Calendar ↗')}` : ''}
${out(share.directions(e), 'Cómo llegar ↗')}${upcoming(e) && share.bus(e) ? '\n' + out(share.bus(e), 'En ómnibus con AhiVoy ↗') : ''}
${src ? out(src, datos ? 'Publicación del organizador ↗' : 'Fuente original ↗') : ''}
</div>
${follow(e)}
<p class="f-source">${esc('Fuente: ' + (e.sourceName || 'no informada'))}. La publicación original es la referencia para reprogramaciones, suspensión o cambios de precio. ONDA no vende entradas.${datos ? ` Datos abiertos de <a href="https://github.com/${esc(datos[1])}" rel="nofollow noopener">${esc(datos[1].split('/')[1])}</a>.` : ''}</p>
<div class="f-links"><a class="more" href="${esc(app)}">Ver en la agenda de ONDA</a></div>
${upcoming(e) && e.category === 'Fiestas' ? `<details class="vuelta"><summary>¿Cómo volvés?</summary><p>En temporada, a la salida de una fiesta los autos pueden demorar y salir caros. Conviene dejar la vuelta resuelta antes de ir.</p><p class="vuelta-acciones"><a href="https://wa.me/?text=${encodeURIComponent(`¿Cómo volvemos de ${e.title} (${placeLabel(e)})? ¿Quién maneja, quién pide auto y a qué hora salimos?`)}" rel="noopener" target="_blank">Coordinar con el grupo</a><a href="https://repartija.app/" rel="noopener" target="_blank">Dividir el viaje en Repartija</a></p></details>` : ''}
</main>
<footer class="g-footer"><nav class="f-guias" aria-label="Guías"><a href="/que-hacer-hoy-punta-del-este/">Hoy</a><a href="/que-hacer-este-finde-maldonado-punta-del-este/">Este finde</a><a href="/planes-gratis-maldonado/">Gratis</a><a href="/agenda-punta-del-este-maldonado/">Agenda completa</a></nav><p><a href="/">ONDA</a>, la agenda de Punta del Este, Maldonado y alrededores. Confirmá horario y precio en la fuente antes de salir.</p></footer>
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
  // Calendario de cada lugar que se puede seguir: /lugar/<slug>.ics con sus planes próximos, por fecha.
  // Se escribe aunque hoy no tenga planes, para que una suscripción vieja siga andando.
  const lugares = path.join(SITE, 'lugar');
  fs.mkdirSync(lugares, {recursive: true});
  const byVenue = new Map(share.venues().map(v => [v.slug, []]));
  for (const e of valid) { const v = share.venueOf(e); if (v && upcoming(e)) byVenue.get(v.slug).push(e); }
  for (const [slug, list] of byVenue) {
    list.sort((a, b) => a.date.localeCompare(b.date) || String(a.time || (a.horaPorConfirmar ? '23:59' : '')).localeCompare(String(b.time || (b.horaPorConfirmar ? '23:59' : ''))));
    fs.writeFileSync(path.join(lugares, slug + '.ics'), share.venueIcs(slug, list, ORIGIN + '/'));
  }
  for (const name of fs.readdirSync(lugares)) if (!byVenue.has(name.replace(/\.ics$/, ''))) fs.rmSync(path.join(lugares, name), {force: true});
  // Planes que salieron del catálogo: se borra su carpeta para no compartir algo retirado.
  for (const name of fs.readdirSync(dir)) if (!keep.has(name)) fs.rmSync(path.join(dir, name), {recursive: true, force: true});
  // Planes ya pasados: se conserva la página (los links viejos siguen andando) pero no las imágenes pesadas.
  for (const e of valid) if (!upcoming(e)) for (const img of ['og.jpg', 'post.jpg', 'story.jpg'])
    fs.rmSync(path.join(dir, e.id, img), {force: true});
  // Fichas que cambiaron de dirección (antes /e/onda-<código>/): la vieja redirige para siempre a la nueva,
  // así no se rompen enlaces compartidos ni lo que Google ya tiene guardado.
  const moved = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/ids-anteriores.json'), 'utf8')); } catch { return {}; } })();
  const rules = Object.entries(moved).filter(([a, b]) => ID.test(a) && ID.test(b) && a !== b)
    .flatMap(([a, b]) => [`/e/${a} /e/${b}/ 301!`, `/e/${a}/* /e/${b}/:splat 301!`]);
  fs.writeFileSync(path.join(SITE, '_redirects'), `# Generado por scripts/share-pages.mjs desde data/ids-anteriores.json. No editar a mano.\n${rules.join('\n')}\n`);
  console.log(`ONDA compartir: ${valid.length} páginas (${written} actualizadas), ${byVenue.size} lugares para seguir, ${rules.length / 2} direcciones viejas redirigidas`);
}
