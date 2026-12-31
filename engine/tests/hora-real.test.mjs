import test from 'node:test';
import assert from 'node:assert/strict';
import {sinHoraDeRelleno} from '../../scripts/hora-real.mjs';

const ET = globalThis.ONDAEventTime;
import '../../site/event-time.js';

const fiesta = {id: 'fiesta', title: 'Fiesta', category: 'Fiestas', date: '2026-12-31', time: '23:59', city: 'La Barra', status: 'confirmado'};

test('la hora de relleno no llega a la agenda publicada', () => {
  const [f, otra] = sinHoraDeRelleno([fiesta, {...fiesta, id: 'otra', time: '23:55'}]);
  assert.equal(f.time, null);
  assert.equal(f.horaPorConfirmar, true);
  assert.equal(otra.time, '23:55');
  assert.equal(otra.horaPorConfirmar, undefined);
  assert.equal(fiesta.time, '23:59', 'no modifica el original');
});

test('la fiesta sin hora sigue visible hasta la misma hora que antes', () => {
  const [f] = sinHoraDeRelleno([fiesta]);
  assert.deepEqual(ET.eventWindow(f), ET.eventWindow(fiesta));
  assert.ok(ET.isCurrent(f, ET.uyInstant('2027-01-01', '03:00')));
  assert.equal(ET.timingNote(f, ET.uyInstant('2027-01-01', '03:00')), '');
});
