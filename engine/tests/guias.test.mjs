// Guías para buscadores (hoy, finde, gratis) y guardado de la agenda en el dispositivo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';

const ctx = {}; ctx.globalThis = ctx;
runInNewContext(fs.readFileSync(new URL('../../site/guias.js', import.meta.url), 'utf8'), ctx);
const G0 = ctx.ONDAGuias;
// Copia al reino de las pruebas para comparar con deepEqual.
const plain = x => JSON.parse(JSON.stringify(x));
const G = {sections: (...a) => plain(G0.sections(...a)), render: G0.render};
const ev = (id, date, extra = {}) => ({id, title: id, date, city: 'Punta del Este', place: 'Sala', category: 'Música', status: 'verificado', priceTier: 'consultar', ...extra});
// 2026-12-16 es miércoles.
const events = [
  ev('hoy-1', '2026-12-16', {time: '21:00'}),
  ev('ayer', '2026-12-15'),
  ev('viernes', '2026-12-18', {priceTier: 'gratis'}),
  ev('domingo', '2026-12-20'),
  ev('finde-siguiente', '2026-12-26'),
  ev('muestra', '2026-12-01', {endDate: '2027-01-10'}),
  ev('rocha', '2026-12-16', {city: 'La Paloma'}),
  ev('cancelado', '2026-12-16', {status: 'cancelado'}),
  ev('<script>', '2026-12-17', {sourceName: 'Fuente', sourceUrl: 'javascript:alert(1)'}),
];

test('hoy: del día y seis más, sin lo pasado, lo cancelado ni otro departamento; las muestras van una vez aparte', () => {
  const s = G.sections('hoy', events, '2026-12-16');
  const ids = s.flatMap(x => x.items.map(e => e.id));
  assert.deepEqual(ids, ['hoy-1', '<script>', 'viernes', 'domingo', 'muestra']);
  assert.match(s[0].title, /^Hoy, miércoles 16 de diciembre$/);
  assert.match(s[1].title, /^Mañana, /);
  assert.equal(s.at(-1).title, 'Muestras y planes de varios días');
});

test('finde: este fin de semana y el siguiente, agrupados', () => {
  const s = G.sections('finde', events, '2026-12-16');
  assert.deepEqual(s.filter(x => !x.title.startsWith('Durante')).flatMap(x => x.items.map(e => e.id)), ['viernes', 'domingo', 'finde-siguiente']);
  assert.ok(s.every(x => /^(Este finde|El finde siguiente): /.test(x.group)));
  // Un sábado, el finde en curso empieza hoy y no muestra el viernes ya pasado.
  assert.deepEqual(G.sections('finde', events, '2026-12-19')[0].items.map(e => e.id), ['domingo']);
});

test('gratis: solo lo gratis y vigente, por mes', () => {
  const s = G.sections('gratis', events, '2026-12-16');
  assert.deepEqual(s.map(x => x.title), ['Diciembre 2026']);
  assert.deepEqual(s[0].items.map(e => e.id), ['viernes']);
});

test('el HTML escapa textos y no enlaza fuentes que no sean web', () => {
  const html = G.render('hoy', events, '2026-12-16');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /href="\/e\/hoy-1\/"/);
});

test('la agenda se lee de la copia del dispositivo y se refresca sola', () => {
  const app = fs.readFileSync(new URL('../../site/app.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../../site/sw.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /no-store/, 'no-store salta la copia guardada');
  assert.match(app, /refreshCatalog\(\)/);
  assert.match(app, /visibilitychange'.*refreshCatalog/);
  assert.match(sw, /request\.cache === 'no-cache'/);
  assert.match(sw, /startsWith\('\/data\/'\)/);
  assert.match(fs.readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8'), /sw-register\.js/);
});

test('agenda: todo lo vigente de la zona, lo de varios días primero y después día por día agrupado por mes', () => {
  const s = G.sections('agenda', events, '2026-12-16');
  assert.equal(s[0].title, 'Muestras y planes de varios días');
  assert.deepEqual(s.slice(1).flatMap(x => x.items.map(e => e.id)), ['hoy-1', '<script>', 'viernes', 'domingo', 'finde-siguiente']);
  assert.ok(s.slice(1).every(x => x.group === 'Diciembre 2026'));
});

test('resumen: una frase con fecha y cantidades para cada guía', () => {
  assert.equal(G0.summary('hoy', events, '2026-12-16'),
    'Miércoles 16 de diciembre: hay 2 planes para hoy en Maldonado, Punta del Este y alrededores. En los próximos 7 días hay 5 planes.');
  assert.match(G0.summary('finde', events, '2026-12-16'), /^Este finde, del viernes 18 de diciembre al domingo 20 de diciembre, hay 3 planes .* \(1 gratis\)\.$/);
  assert.match(G0.summary('gratis', events, '2026-12-16'), /^Hay 1 plan gratis /);
  assert.match(G0.summary('agenda', events, '2026-12-16'), /^La agenda tiene 6 planes vigentes .* hasta el domingo 10 de enero de 2027\.$/);
  assert.match(G0.summary('hoy', [], '2026-12-16'), /no hay planes cargados para hoy/);
});
