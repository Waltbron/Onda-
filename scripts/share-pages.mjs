// ONDA · páginas para compartir cada plan (/e/<id>/) y manifiesto para las tarjetas de imagen.
// Sin dependencias. Si falla, la agenda sigue funcionando: solo cambia la vista previa al compartir.
//   node scripts/share-pages.mjs --manifest   → output/share-manifest.json (lo usa scripts/share-cards.py)
//   node scripts/share-pages.mjs              → site/e/<id>/index.html para cada plan publicado
import fs from 'node:fs';
import path from 'node:path';
import {runInNewContext} from 'node:vm';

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

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

function page(e) {
  const url = `${ORIGIN}/e/${e.id}/`;
  const app = `/?plan=${encodeURIComponent(e.id)}`;
  const hasCard = fs.existsSync(path.join(SITE, 'e', e.id, 'og.jpg'));
  const image = hasCard ? `${url}og.jpg` : `${ORIGIN}/assets/og-onda.jpg`;
  const when = [dateLabel(e), timeLabel(e)].filter(Boolean).join(' · ');
  const desc = [when, placeLabel(e)].filter(Boolean).join(' · ') + '. Mirá el plan en ONDA, la agenda del Este.';
  const title = `${e.title} · ONDA`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, follow">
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
<meta http-equiv="refresh" content="0; url=${esc(app)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>body{margin:0;font:17px/1.5 system-ui,sans-serif;background:#faf7ef;color:#131b2c;display:grid;place-items:center;min-height:100vh;padding:24px;text-align:center}a{color:#f76457;font-weight:700}</style>
</head>
<body>
<main>
<p><strong>${esc(e.title)}</strong><br>${esc(desc)}</p>
<p><a href="${esc(app)}">Abrir el plan en ONDA →</a></p>
</main>
<script>location.replace(${JSON.stringify(app)});</script>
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
  }
  // Planes que salieron del catálogo: se borra su carpeta para no compartir algo retirado.
  for (const name of fs.readdirSync(dir)) if (!keep.has(name)) fs.rmSync(path.join(dir, name), {recursive: true, force: true});
  // Planes ya pasados: se conserva la página (los links viejos siguen andando) pero no las imágenes pesadas.
  for (const e of valid) if (!upcoming(e)) for (const img of ['og.jpg', 'post.jpg', 'story.jpg'])
    fs.rmSync(path.join(dir, e.id, img), {force: true});
  console.log(`ONDA compartir: ${valid.length} páginas (${written} actualizadas)`);
}
