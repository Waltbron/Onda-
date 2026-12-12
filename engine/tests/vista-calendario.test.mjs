import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const scope = {};
scope.globalThis = scope;
runInNewContext(read('site/calendario.js'), scope);
const cal = scope.ONDACalendar;

test('un plan de un día ocupa sólo su día', () => {
  assert.deepEqual([...cal.planDays({date: '2026-12-20', time: '21:00'})], ['2026-12-20']);
});
test('una fiesta que termina de madrugada cuenta sólo la noche en que arranca', () => {
  assert.deepEqual([...cal.planDays({date: '2026-12-31', endDate: '2027-01-01', time: '23:30', endTime: '06:00'})], ['2026-12-31']);
  assert.deepEqual([...cal.planDays({date: '2027-01-12', endDate: '2027-01-13', time: '23:00'})], ['2027-01-12']);
});
test('un festival de varios días ocupa todos sus días', () => {
  assert.equal(cal.planDays({date: '2027-01-04', endDate: '2027-01-11'}).length, 8);
  assert.deepEqual([...cal.planDays({date: '2026-12-31', endDate: '2027-01-01', time: '16:00', endTime: '20:00'})], ['2026-12-31', '2027-01-01']);
});
test('las exposiciones no inflan el conteo del día después de inaugurar', () => {
  const m = cal.buckets([
    {id: 'a', title: 'Muestra', kind: 'exposicion', date: '2027-01-07', endDate: '2027-01-22'},
    {id: 'b', title: 'Jazz', kind: 'evento', date: '2027-01-08', time: '21:00'},
    {id: 'c', title: 'Feria', kind: 'evento', date: '2027-01-08', time: '10:00'}
  ]);
  assert.deepEqual([...m.get('2027-01-07').main.map(e => e.id)], ['a']);
  assert.deepEqual([...m.get('2027-01-08').main.map(e => e.id)], ['c', 'b'], 'ordenados por hora');
  assert.deepEqual([...m.get('2027-01-08').ongoing.map(e => e.id)], ['a']);
});
test('niveles de marca: 1-2, 3-5, 6 o más', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 20].map(n => cal.level(n)), [0, 1, 1, 2, 2, 3, 3]);
});
test('la grilla del mes empieza el lunes y completa semanas', () => {
  const dic = cal.monthCells('2026-12'); // 1/12/2026 es martes
  assert.equal(dic[0], null);
  assert.equal(dic[1], '2026-12-01');
  assert.equal(dic.length % 7, 0);
  assert.equal(dic.filter(Boolean).length, 31);
  assert.equal(cal.shiftMonth('2026-12', 1), '2027-01');
});
test('navega hasta el último mes con planes y encuentra el próximo día con planes', () => {
  const items = [{id: 'x', title: 'X', date: '2027-03-02'}, {id: 'y', title: 'Y', date: '2026-12-20'}];
  assert.equal(cal.lastMonth(items, '2026-12'), '2027-03');
  assert.equal(cal.nextBusyDay(cal.buckets(items), '2026-12-20'), '2027-03-02');
});
test('la portada carga la vista sin frenar el primer dibujo y antes de app.js', () => {
  const h = read('site/index.html');
  assert.match(h, /calendario\.css" media="print" onload/);
  assert.ok(h.indexOf('calendario.js') < h.indexOf('app.js'));
  assert.match(h, /id="agendaViews"/);
  assert.match(h, /id="calendario"[^>]*hidden/);
  assert.match(read('site/app.js'), /ONDACalendar\?\.refresh\(all\)/);
});
test('los textos de la vista son traducibles con T()', () => {
  const js = read('site/calendario.js');
  for (const s of ['Lista', 'Calendario', 'Hora a confirmar', 'Gratis']) assert.ok(js.includes(`T('${s}')`), s);
  assert.match(js, /ONDA_I18N/);
});
