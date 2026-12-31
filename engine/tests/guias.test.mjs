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

test('Año Nuevo: del 30/12 al 2/1, la noche del 31 junta lo que arranca pasada la medianoche, y el 3/1 pasa al año siguiente', () => {
  const ny = [
    ev('previa', '2026-12-30', {time: '19:00'}),
    ev('fiesta-31', '2026-12-31', {time: '23:59'}),
    ev('cena-31', '2026-12-31', {time: '21:00'}),
    ev('madrugada', '2027-01-01', {time: '00:30'}),
    ev('primero-noche', '2027-01-01', {time: '23:00'}),
    ev('dos', '2027-01-02'),
    ev('tres', '2027-01-03'),
    ev('polo', '2026-12-26', {endDate: '2027-01-04'}),
    ev('rocha', '2026-12-31', {city: 'La Paloma'}),
  ];
  const s = G.sections('fin-de-ano', ny, '2026-12-12');
  assert.deepEqual(s.map(x => x.title), ['Miércoles 30 de diciembre · la previa', 'Jueves 31 de diciembre · la noche del brindis',
    'Viernes 1 de enero · el primer día del año', 'Sábado 2 de enero · el primer finde', 'Durante esos días']);
  assert.deepEqual(s[1].items.map(e => e.id), ['cena-31', 'fiesta-31', 'madrugada']);
  assert.deepEqual(s.flatMap(x => x.items.map(e => e.id)).filter(id => ['tres', 'rocha'].includes(id)), []);
  assert.equal(G0.summary('fin-de-ano', ny, '2026-12-12'),
    'Para recibir el 2027 hay 7 planes cargados en Maldonado, Punta del Este y alrededores del miércoles 30 de diciembre al sábado 2 de enero, 3 para la noche del 31.');
  assert.match(G0.summary('fin-de-ano', ny, '2027-01-02'), /^Para arrancar el 2027 hay 2 planes cargados .* el sábado 2 de enero\.$/);
  assert.equal(G0.newYear('2027-01-03').year, 2028);
  assert.deepEqual(G.sections('fin-de-ano', ny, '2027-01-03'), []);
});

test('Medio y Medio: solo los shows de ese lugar, por mes y por noche, con resumen de la temporada', () => {
  const mym = (id, date, extra = {}) => ev(id, date, {place: 'Medio y Medio', city: 'Punta Ballena', time: '21:30', ...extra});
  const list = [
    mym('fattoruso', '2026-12-27'),
    mym('polenta', '2026-12-31', {time: '23:55'}),
    mym('ratones-1', '2027-01-09'),
    mym('ratones-2', '2027-01-10'),
    mym('pasado', '2026-12-10'),
    ev('otro-lugar', '2027-01-09', {city: 'Punta Ballena', place: 'Casapueblo'}),
  ];
  const s = G.sections('medio-y-medio', list, '2026-12-13');
  assert.deepEqual(s.map(x => x.group), ['Diciembre 2026', 'Diciembre 2026', 'Enero 2027', 'Enero 2027']);
  assert.deepEqual(s.flatMap(x => x.items.map(e => e.id)), ['fattoruso', 'polenta', 'ratones-1', 'ratones-2']);
  assert.equal(G0.summary('medio-y-medio', list, '2026-12-13'),
    'El Festival Medio y Medio tiene 4 noches de shows en Punta Ballena del domingo 27 de diciembre al domingo 10 de enero de 2027.');
  assert.match(G0.summary('medio-y-medio', [], '2026-12-13'), /^Por ahora no hay shows/);
});

test('Medio y Medio: separa quién toca de quién abre y pone los botones de cada noche', () => {
  assert.deepEqual(plain(G0.lineup({title: 'Medio y Medio: la banda, abre Invitado'})), {head: 'La banda', opener: 'Invitado'});
  assert.deepEqual(plain(G0.lineup({title: 'Medio y Medio: Solista'})), {head: 'Solista', opener: ''});
  // Con site/share.js cargado, como en las páginas publicadas: el botón de calendario es el de Google.
  const conShare = {URL, URLSearchParams}; conShare.globalThis = conShare;
  for (const f of ['share.js', 'guias.js']) runInNewContext(fs.readFileSync(new URL('../../site/' + f, import.meta.url), 'utf8'), conShare);
  const html = conShare.ONDAGuias.render('medio-y-medio', [ev('noche', '2027-01-09', {place: 'Medio y Medio', city: 'Punta Ballena', title: 'Medio y Medio: Solista', ticketUrl: 'https://redtickets.uy/evento/1'})], '2026-12-13');
  assert.match(html, /id="mes-2027-01"/);
  assert.match(html, /class="b-entradas" href="https:\/\/redtickets\.uy\/evento\/1"/);
  assert.match(html, /href="https:\/\/calendar\.google\.com\/calendar\/render\?/);
  assert.doesNotMatch(html, /calendario\.ics/);
});

test('Año Nuevo: tarjetas con zona, datos clave y sin frases de relleno', () => {
  const html = G0.render('fin-de-ano', [ev('fiesta', '2026-12-31', {city: 'La Barra', time: '23:00', endTime: '06:00', ageRestriction: '18+', description: 'Con barra libre.'}),
    ev('relleno', '2026-12-31', {description: 'Fiesta de la temporada con entradas a la venta en RedTickets.'})], '2026-12-13');
  assert.match(html, /data-zona="barra"/);
  assert.match(html, /23:00 h a 06:00/);
  assert.match(html, /<span>\+18<\/span><span>Barra libre<\/span>/);
  assert.doesNotMatch(html, /Fiesta de la temporada/);
});

test('Agenda: filas con datos para filtrar, varios días plegados y herramientas', () => {
  const list = [ev('uno', '2026-12-19', {time: '21:00', priceTier: 'gratis', place: 'Plaza Artigas'}), ev('muestra', '2026-12-01', {endDate: '2027-01-10', category: 'Cultura'})];
  const html = G0.render('agenda', list, '2026-12-16');
  assert.match(html, /<details class="varios">/);
  assert.match(html, /data-cat="musica" data-zona="este" data-gratis="1" data-q="uno plaza artigas punta del este[^"]*musica[^"]*gratis[^"]*"/);
  assert.match(html, /id="mes-2026-12"/);
  const tools = G0.tools(list, '2026-12-16');
  assert.match(tools, /data-g="cat" data-v="musica"/);
  assert.match(tools, /href="#mes-2026-12"/);
  assert.equal(G0.tools([], '2026-12-16'), '');
});

test('Playa: paradores, beach houses, arena y atardeceres; sin congresos en hoteles de playa', () => {
  const l = [
    ev('parador', '2026-12-27', {place: 'Roll and Rock Beach House, Parada 8, Playa Brava', category: 'Fiestas'}),
    ev('sunset', '2026-12-30', {title: 'Sunset en La Rinconada', city: 'Piriápolis', place: 'La Rinconada'}),
    ev('boliche', '2026-12-24', {title: 'Navidad en La Rinconada', city: 'Piriápolis', place: 'La Rinconada'}),
    ev('huella', '2027-02-04', {place: 'Parador La Huella', city: 'José Ignacio'}),
    ev('nado', '2026-12-23', {place: 'Muelle de Mailhos, Playa Mansa', category: 'Deporte'}),
    ev('congreso', '2027-02-27', {place: 'Solanas Vacation Club Crystal Beach', category: 'Encuentros'}),
    ev('sala', '2026-12-27', {place: 'Cantegril'}),
    ev('pasado', '2026-12-01', {place: 'Playa Mansa'}),
  ];
  const s = G.sections('playa', l, '2026-12-21');
  assert.deepEqual(s.flatMap(x => x.items.map(e => e.id)), ['nado', 'parador', 'sunset', 'huella']);
  assert.deepEqual([...new Set(s.map(x => x.group))], ['Diciembre 2026', 'Febrero 2027']);
  assert.match(G0.summary('playa', l, '2026-12-21'), /^Hay 4 planes en la playa/);
  assert.match(G0.summary('playa', [], '2026-12-21'), /^Por ahora no hay planes de playa/);
});

test('Playa: hora del atardecer en Punta del Este, calculada sin internet', () => {
  // timeanddate.com: 5/12/2025, 19:42 en Punta del Este.
  const min = t => +t.slice(0, 2) * 60 + +t.slice(3);
  assert.ok(Math.abs(min(G0.sunset('2025-12-05')) - min('19:42')) <= 2);
  assert.ok(min(G0.sunset('2027-06-21')) < min('18:00'));
  const x = G0.sun('2026-12-21');
  assert.match(x.today, /^Hoy el sol se pone a las 19:5\d$/);
  assert.equal((x.html.match(/<li>/g) || []).length, 6);
});

test('Playa: amanecer y piques con etiquetas y fuentes conocidas', async () => {
  const min = t => +t.slice(0, 2) * 60 + +t.slice(3);
  // timeanddate.com: 5/12/2025, amanece 5:18 en Punta del Este.
  assert.ok(Math.abs(min(G0.sunrise('2025-12-05')) - min('05:18')) <= 2);
  const {PLAYAS, PLANES, ETIQUETAS, FUENTES} = await import('../../scripts/playas.mjs');
  for (const p of PLANES) for (const f of p.fuentes) assert.ok(FUENTES[f], `${p.titulo}: fuente ${f}`);
  const tags = new Set(ETIQUETAS.map(x => x[0]));
  for (const [, list] of PLAYAS) for (const [nombre, slug, t, pique, fuentes] of list) {
    for (const k of t.split(' ').filter(Boolean)) assert.ok(tags.has(k), `${nombre}: etiqueta ${k}`);
    for (const f of fuentes) assert.ok(FUENTES[f], `${nombre}: fuente ${f}`);
    assert.ok(!pique || fuentes.length, `${nombre}: pique sin fuente`);
    const paginas = slug === null ? [] : Array.isArray(slug) ? slug.map(x => x[1]) : [slug];
    for (const p of paginas) assert.ok(/^[a-z0-9-]+$/.test(p), `${nombre}: página de Cleach`);
  }
});

test('Playa: la guía está completa en inglés y portugués', async () => {
  const {PLAYAS, PLANES, CUIDADO, ETIQUETAS, HISTORIAS} = await import('../../scripts/playas.mjs');
  const {PLAYAS_TX} = await import('../../scripts/playas-textos.mjs');
  for (const lang of ['en', 'pt']) {
    const X = PLAYAS_TX[lang];
    for (const [k] of ETIQUETAS) assert.ok(X.etiquetas[k], `${lang}: etiqueta ${k}`);
    for (const [zona, l] of PLAYAS) {
      assert.ok(X.zonas[zona], `${lang}: zona ${zona}`);
      for (const [nombre, slug, , pique] of l) {
        if (pique) assert.ok(X.piques[nombre], `${lang}: pique de ${nombre}`);
        if (Array.isArray(slug)) for (const [t] of slug) assert.ok(X.tramos[t], `${lang}: tramo ${t}`);
      }
    }
    assert.equal(X.planes.length, PLANES.length, `${lang}: planes`);
    assert.equal(X.cuidado.length, CUIDADO.length, `${lang}: cuidado`);
    assert.ok(X.guia.slug.startsWith(lang + '/'), `${lang}: dirección`);
  }
  for (const [nombre, h] of Object.entries(HISTORIAS)) assert.ok(h.fuentes && h.fuentes.length && h.es, `${nombre}: historia sin fuente`);
});

test('una fuente que es un archivo de datos no manda a la gente al código', () => {
  const e = ev('datos', '2026-12-23', {sourceName: 'events.uy', sourceUrl: 'https://github.com/a/b/blob/main/events/2026/x.yaml', organizerUrl: 'https://www.instagram.com/p/abc/'});
  const h = G0.render('agenda', [e], '2026-12-16');
  assert.doesNotMatch(h, /blob\/main/);
  assert.match(h, /events\.uy/);
  assert.match(h, /href="\/e\/datos\/"/);
});

test('Candlelight: solo los títulos que empiezan con Candlelight, por mes, con el botón de Fever', () => {
  const list = [
    ev('c1', '2027-01-09', {title: 'Candlelight: Vivaldi', place: 'Jean Clevers Parque Hotel', time: '17:30', sourceName: 'Fever', ticketUrl: 'https://feverup.com/m/1'}),
    ev('c2', '2027-02-06', {title: 'Candlelight: Queen vs. ABBA', place: 'Jean Clevers Parque Hotel', sourceName: 'Fever', ticketUrl: 'https://feverup.com/m/2'}),
    ev('otro', '2027-01-09', {title: 'Concierto a la luz de la luna'}),
  ];
  const s = G.sections('candlelight', list, '2026-12-21');
  assert.deepEqual(s.map(x => x.items.map(e => e.id)), [['c1'], ['c2']]);
  assert.deepEqual(s.map(x => x.month), ['2027-01', '2027-02']);
  const html = G0.render('candlelight', list, '2026-12-21');
  assert.match(html, /id="mes-2027-01"/);
  assert.match(html, /class="cl-titulo"[^>]*>Vivaldi</);
  assert.doesNotMatch(html, /class="show|shows"/);
  assert.match(html, /aria-label="Entradas para Vivaldi en Fever"/);
  assert.equal(G0.summary('candlelight', list, '2026-12-21'),
    'Candlelight tiene 2 conciertos a la luz de las velas en Punta del Este del sábado 9 de enero al sábado 6 de febrero.');
  assert.match(G0.summary('candlelight', [], '2026-12-21'), /^Por ahora no hay funciones de Candlelight/);
});

test('las tarjetas de Fin de Año y Medio y Medio llevan su última fecha, para sacarlas en el teléfono cuando pasan', () => {
  const show = ev('fattoruso', '2026-12-27', {place: 'Medio y Medio', city: 'Punta Ballena', time: '21:30'});
  assert.match(G.render('medio-y-medio', [show], '2026-12-13'), /<li class="show" data-hasta="2026-12-27">/);
  const muestra = ev('muestra-larga', '2026-12-20', {endDate: '2027-01-05'});
  const html = G0.render('agenda', [muestra], '2026-12-21') + G0.render('fin-de-ano', [ev('fiesta', '2026-12-31', {category: 'Fiestas', time: '23:30'})], '2026-12-21');
  assert.ok(!/data-hasta="2026-12-20"/.test(html), 'un plan de varios días usa su fecha de fin');
});
