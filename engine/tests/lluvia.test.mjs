import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../../site/guias.js';
const G = globalThis.ONDAGuias;
const lugares = JSON.parse(fs.readFileSync(new URL('../../data/lugares-techo.json', import.meta.url), 'utf8'));
const ev = (place, extra = {}) => ({id: 'x-' + place, title: 'Plan', date: '2026-12-21', city: 'Punta del Este', place, category: 'Cultura', status: 'verificado', ...extra});

test('Si llueve: los lugares marcados y las salas nuevas entran; el aire libre y lo dudoso no', () => {
  G.setTecho(lugares);
  assert.equal(G.bajoTecho(ev('Cine Teatro Cantegril')), true);
  assert.equal(G.bajoTecho(ev('Museo Nuevo de Prueba')), true, 'un museo nuevo hereda la marca por su nombre');
  assert.equal(G.bajoTecho(ev('Teatro de Verano')), false);
  assert.equal(G.bajoTecho(ev('Parque MACA')), false);
  assert.equal(G.bajoTecho(ev('Teatro MACA')), false, 'sin marca hasta confirmar');
  assert.equal(G.bajoTecho(ev('Medio y Medio')), false);
  assert.equal(G.bajoTecho(ev('Museo Nuevo de Prueba', {category: 'Deporte'})), false);
  assert.equal(G.bajoTecho(ev('Cine Teatro Cantegril', {weatherSensitive: true})), false);
  assert.equal(G.bajoTecho(ev('Bar cualquiera')), false);
});

test('Si llueve: la guía muestra solo planes bajo techo de hoy y las dos semanas siguientes', () => {
  G.setTecho(lugares);
  const list = [ev('Cine Teatro Cantegril'), ev('Playa Brava'), ev('Sala Maldonado', {id: 'lejos', date: '2027-02-01'})];
  const items = G.sections('lluvia', list, '2026-12-21').flatMap(s => s.items);
  assert.deepEqual(items.map(e => e.place), ['Cine Teatro Cantegril']);
  assert.match(G.summary('lluvia', list, '2026-12-21'), /1 plan bajo techo/);
});
