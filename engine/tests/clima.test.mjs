import test from 'node:test';
import assert from 'node:assert/strict';
import {reducir} from '../../scripts/clima.mjs';

const ahora = Date.parse('2026-12-31T00:30:00Z');
const paso = (time, temp, uno, seis) => ({time, data: {instant: {details: temp == null ? {} : {air_temperature: temp}},
  ...(uno ? {next_1_hours: {summary: {symbol_code: uno}}} : {}), ...(seis ? {next_6_hours: {summary: {symbol_code: seis}}} : {})}});

test('clima: deja hora, temperatura, símbolo y horas que cubre; descarta lo incompleto', () => {
  const met = {properties: {meta: {updated_at: '2026-12-30T23:17:04Z'}, timeseries: [
    paso('2026-12-30T20:00:00Z', 20, 'clearsky_day'),          // pasado de hace más de 2 h: fuera
    paso('2026-12-31T01:00:00Z', 18.54, 'partlycloudy_night', 'clearsky_night'),
    paso('2026-12-31T02:00:00Z', null, 'clearsky_night'),     // sin temperatura: fuera
    paso('2026-12-31T03:00:00Z', 0, 'fog'),                   // 0 °C es un dato, no un vacío
    paso('2027-01-02T12:00:00Z', 19.5, null, 'clearsky_day'), // tramo de 6 h
    paso('2027-01-02T13:00:00Z', 19.5),                       // sin símbolo: fuera
    paso('2027-01-10T00:00:00Z', 19, 'cloudy')                // más allá de cuatro días: fuera
  ]}};
  const r = reducir(met, {ahora, lastModified: 'Wed, 30 Dec 2026 23:17:04 GMT'});
  assert.equal(r.fuente, 'MET Norway');
  assert.equal(r.actualizado, '2026-12-30T23:17:04Z');
  assert.equal(r.lastModified, 'Wed, 30 Dec 2026 23:17:04 GMT');
  assert.deepEqual(r.pasos, [
    ['2026-12-31T01:00:00Z', 18.5, 'partlycloudy_night', 1],
    ['2026-12-31T03:00:00Z', 0, 'fog', 1],
    ['2027-01-02T12:00:00Z', 19.5, 'clearsky_day', 6]
  ]);
});

test('clima: sin serie válida no hay archivo que mostrar', () => {
  assert.equal(reducir(null, {ahora}), null);
  assert.equal(reducir({properties: {timeseries: []}}, {ahora}), null);
});
