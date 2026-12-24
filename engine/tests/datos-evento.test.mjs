import test from 'node:test';
import assert from 'node:assert/strict';
import {precioDesdeTexto, precioDeOferta, organizadorDe} from '../../scripts/datos-evento.mjs';

test('precio: toma el monto más bajo publicado con su moneda', () => {
  assert.deepEqual(precioDesdeTexto('Desde UYU 1.650'), {price: 1650, priceCurrency: 'UYU'});
  assert.deepEqual(precioDesdeTexto('UYU 390–490'), {price: 390, priceCurrency: 'UYU'});
  assert.deepEqual(precioDesdeTexto('De USD 130 a 350'), {price: 130, priceCurrency: 'USD'});
  assert.deepEqual(precioDesdeTexto('Mujeres USD 250, hombres USD 310, niños USD 150'), {price: 150, priceCurrency: 'USD'});
  assert.deepEqual(precioDesdeTexto('General $ 1.520'), {price: 1520, priceCurrency: 'UYU'});
  assert.deepEqual(precioDesdeTexto('UYU 1460'), {price: 1460, priceCurrency: 'UYU'});
});

test('precio: sin monto claro no se inventa nada', () => {
  assert.equal(precioDesdeTexto('Entradas por tandas · consultar valores vigentes'), null);
  assert.equal(precioDesdeTexto('General aprox. USD 250'), null);
  assert.equal(precioDesdeTexto('Precio a confirmar'), null);
  assert.equal(precioDesdeTexto(''), null);
  assert.equal(precioDesdeTexto('UYU 500 o USD 20'), null);
});

test('precio de oferta: solo planes pagos; gratis y mixtos van por otro lado', () => {
  assert.equal(precioDeOferta({priceTier: 'mixto', cost: 'Entrada libre · menú $790'}), null);
  assert.equal(precioDeOferta({priceTier: 'consultar', cost: 'Desde UYU 500'}), null);
  assert.equal(precioDeOferta({priceTier: 'sin-informar', cost: ''}), null);
  assert.deepEqual(precioDeOferta({priceTier: 'pago', priceAmount: 900, priceCurrency: 'uyu', cost: 'Desde UYU 500'}), {price: 900, priceCurrency: 'UYU'});
  assert.deepEqual(precioDeOferta({priceTier: 'pago', cost: 'Desde USD 100'}), {price: 100, priceCurrency: 'USD'});
});

test('organizador: solo cuando la fuente lo da, siempre con su web', () => {
  assert.equal(organizadorDe({sourceName: 'MACA · agenda oficial'}).name, 'MACA · Museo de Arte Contemporáneo Atchugarry');
  assert.equal(organizadorDe({sourceName: 'MACA · reservas oficiales'}).url, 'https://macamuseo.org/');
  assert.deepEqual(organizadorDe({sourceName: 'events.uy', organizerUrl: 'https://www.rochacorre.uy/'}), {'@type': 'Organization', name: 'rochacorre.uy', url: 'https://www.rochacorre.uy/'});
  assert.equal(organizadorDe({sourceName: 'RedTickets'}), null);
  assert.equal(organizadorDe({sourceName: 'X', organizerUrl: 'javascript:alert(1)'}), null);
});

test('organizador: todo organizador publicado lleva url (pedido de Search Console)', async () => {
  const fs = await import('node:fs');
  const data = JSON.parse(fs.readFileSync(new URL('../../site/data/events.json', import.meta.url), 'utf8'));
  const events = Array.isArray(data) ? data : data.events;
  for (const e of events) {
    const o = organizadorDe(e);
    if (o) assert.match(o.url, /^https:\/\//, e.id);
  }
});
