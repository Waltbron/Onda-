/* ONDA · vista de calendario de la agenda.
   Un mes en grilla: cada día marca cuántos planes tiene y al tocarlo se ven sus planes.
   Sin dependencias ni pedidos extra: usa la misma lista que la agenda (con búsqueda, tipo y "Gratis" aplicados).
   Textos: T('texto en español'). En /en/ y /pt/ toma el paquete ONDA_I18N y, si falta una frase, la traducción de acá. */
(function (root, make) {
  const api = make(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ONDACalendar = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const DAY = 86400000;
  const MAX_DAYS = 120; // tope por plan: una exposición larga no recorre años de grilla
  const validDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'));
  const toMs = d => Date.parse(d + 'T00:00:00Z');
  const toIso = ms => new Date(ms).toISOString().slice(0, 10);
  const addDays = (d, n) => toIso(toMs(d) + n * DAY);

  // Días del calendario en que ocurre un plan. Una salida nocturna que termina de madrugada
  // (fin al día siguiente antes del mediodía, o sin hora de fin y arranca de noche) cuenta sólo su primer día.
  function planDays(e) {
    if (!e || !validDate(e.date)) return [];
    let end = validDate(e.endDate) && e.endDate > e.date ? e.endDate : e.date;
    if (end === addDays(e.date, 1)) {
      const early = /^(0\d|1[01]):/.test(e.endTime || '');
      const lateStart = !e.endTime && /^(19|2[0-3]):/.test(e.time || '');
      if (early || lateStart) end = e.date;
    }
    const days = [];
    for (let d = e.date; d <= end && days.length < MAX_DAYS; d = addDays(d, 1)) days.push(d);
    return days;
  }

  // Agrupa planes por día. "main": lo que pasa ese día (cuenta para marcar el día).
  // "ongoing": exposiciones que siguen abiertas después de su inauguración (no inflan el conteo).
  function buckets(items) {
    const map = new Map();
    for (const e of items || []) {
      for (const d of planDays(e)) {
        if (!map.has(d)) map.set(d, {main: [], ongoing: []});
        const b = map.get(d);
        (e.kind === 'exposicion' && d !== e.date ? b.ongoing : b.main).push(e);
      }
    }
    // Primero lo que arranca ese día, por hora; después lo que viene de días anteriores.
    for (const [d, b] of map) {
      const order = (x, y) => (x.date === d) - (y.date === d) ? (y.date === d) - (x.date === d) : String(x.time || '99').localeCompare(String(y.time || '99')) || x.title.localeCompare(y.title);
      b.main.sort(order); b.ongoing.sort(order);
    }
    return map;
  }

  // Intensidad de la marca del día: 0 nada, 1 (1-2 planes), 2 (3-5), 3 (6 o más).
  const level = n => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3);

  // Celdas de un mes ("2026-12"), semana de lunes a domingo. null = hueco fuera del mes.
  function monthCells(ym) {
    const first = ym + '-01';
    const lead = (new Date(toMs(first)).getUTCDay() + 6) % 7;
    const cells = Array(lead).fill(null);
    for (let d = first; d.slice(0, 7) === ym; d = addDays(d, 1)) cells.push(d);
    while (cells.length % 7) cells.push(null);
    return cells;
  }
  const shiftMonth = (ym, n) => { const d = new Date(toMs(ym + '-01')); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };

  // Último mes con planes (para no navegar hacia meses vacíos).
  function lastMonth(items, fromYm) {
    let max = fromYm;
    for (const e of items || []) {
      const days = planDays(e);
      const ym = days.length ? days[days.length - 1].slice(0, 7) : '';
      if (ym > max) max = ym;
    }
    return max;
  }
  function nextBusyDay(map, after) {
    let best = '';
    for (const [d, b] of map) if (d > after && b.main.length && (!best || d < best)) best = d;
    return best;
  }

  const api = {planDays, buckets, level, monthCells, shiftMonth, lastMonth, nextBusyDay, refresh() {}};
  const doc = root && root.document;
  if (!doc || !doc.getElementById('agendaViews')) return api;

  // ---------- Textos ----------
  const OWN = {
    en: {'Cómo ver la agenda': 'How to view the agenda', 'Lista': 'List', 'Calendario': 'Calendar', 'Mes anterior': 'Previous month', 'Mes siguiente': 'Next month',
      'Pocos planes': 'A few plans', 'Muchos planes': 'Lots of plans', '{n} plan': '{n} plan', '{n} planes': '{n} plans', 'Sin planes': 'No plans',
      'Ese día no hay planes con estos filtros.': 'No plans that day with these filters.', 'Próximo día con planes: {d} →': 'Next day with plans: {d} →',
      'Hora a confirmar': 'Time TBC', 'Todo el día': 'All day', 'En curso': 'Ongoing', 'Hasta el {d}': 'Until {d}', 'Gratis': 'Free', 'Exposiciones abiertas ese día ({n})': 'Exhibitions open that day ({n})',
      'Tocá un día para ver sus planes.': 'Tap a day to see its plans.', 'Hoy': 'Today', '{d}, {n}': '{d}, {n}'},
    pt: {'Cómo ver la agenda': 'Como ver a agenda', 'Lista': 'Lista', 'Calendario': 'Calendário', 'Mes anterior': 'Mês anterior', 'Mes siguiente': 'Próximo mês',
      'Pocos planes': 'Poucos programas', 'Muchos planes': 'Muitos programas', '{n} plan': '{n} programa', '{n} planes': '{n} programas', 'Sin planes': 'Sem programas',
      'Ese día no hay planes con estos filtros.': 'Nesse dia não há programas com estes filtros.', 'Próximo día con planes: {d} →': 'Próximo dia com programas: {d} →',
      'Hora a confirmar': 'Horário a confirmar', 'Todo el día': 'O dia todo', 'En curso': 'Em andamento', 'Hasta el {d}': 'Até {d}', 'Gratis': 'Grátis', 'Exposiciones abiertas ese día ({n})': 'Exposições abertas nesse dia ({n})',
      'Tocá un día para ver sus planes.': 'Toque num dia para ver os programas.', 'Hoy': 'Hoje', '{d}, {n}': '{d}, {n}'}
  };
  const I18N = root.ONDA_I18N || null;
  const LOCALE = (I18N && I18N.locale) || 'es-UY';
  const T = (s, v) => {
    const r = (I18N && I18N.t && I18N.t[s]) ?? (I18N && OWN[I18N.lang] && OWN[I18N.lang][s]) ?? s;
    return v ? String(r).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : r;
  };
  const plural = n => T(n === 1 ? '{n} plan' : '{n} planes', {n});
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fmt = (d, o) => new Intl.DateTimeFormat(LOCALE, {...o, timeZone: 'UTC'}).format(new Date(toMs(d) + 12 * 3600000));
  const longDay = d => fmt(d, {weekday: 'long', day: 'numeric', month: 'long'});
  const shortDay = d => fmt(d, {weekday: 'short', day: 'numeric', month: 'short'}).replace(/\./g, '');
  const monthTitle = ym => fmt(ym + '-01', {month: 'long', year: 'numeric'});
  const weekdays = Array.from({length: 7}, (_, i) => fmt(addDays('2026-12-07', i), {weekday: 'narrow'})); // 7/12/2026 es lunes
  const today = () => (root.ONDAEventTime ? root.ONDAEventTime.uyDate() : toIso(Date.now() - 3 * 3600000));
  const track = (name, data) => { try { if (typeof root.gtag === 'function') root.gtag('event', name, data); } catch (_) {} };

  // ---------- Estado y armado ----------
  const box = doc.getElementById('calendario');
  const section = doc.getElementById('agenda');
  const ui = {view: 'lista', month: '', day: '', items: [], map: new Map()};
  try { if (root.localStorage && root.localStorage.getItem('onda-vista') === 'calendario') ui.view = 'calendario'; } catch (_) {}
  if (root.location && root.location.hash === '#calendario') ui.view = 'calendario';

  const views = doc.getElementById('agendaViews');
  views.innerHTML = '<div class="view-switch" role="group" aria-label="' + esc(T('Cómo ver la agenda')) + '">' +
    '<button type="button" data-view="lista" aria-pressed="false">' + esc(T('Lista')) + '</button>' +
    '<button type="button" data-view="calendario" aria-pressed="false">' + esc(T('Calendario')) + '</button></div>';

  function setView(view, fromUser) {
    ui.view = view === 'calendario' ? 'calendario' : 'lista';
    views.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === ui.view)));
    section.classList.toggle('is-calendar', ui.view === 'calendario');
    box.hidden = ui.view !== 'calendario';
    if (fromUser) {
      try { root.localStorage && root.localStorage.setItem('onda-vista', ui.view); } catch (_) {}
      track('onda_vista_agenda', {vista: ui.view});
    }
    render();
  }

  function dayLabel(d, n) { return T('{d}, {n}', {d: longDay(d), n: n ? plural(n) : T('Sin planes')}); }

  function planRow(e, d) {
    const multi = planDays(e).length > 1;
    const started = multi && d !== e.date;
    const time = started ? T('En curso') : /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time || '') ? e.time : multi ? T('Todo el día') : '';
    const until = multi && e.endDate && e.endDate > d ? '<span class="cal-tag">' + esc(T('Hasta el {d}', {d: fmt(e.endDate, {day: 'numeric', month: 'short'}).replace(/\./g, '')})) + '</span>' : '';
    const free = e.priceTier === 'gratis' ? '<span class="cal-tag is-free">' + esc(T('Gratis')) + '</span>' : '';
    return '<li><button type="button" class="cal-plan detail-btn" data-id="' + esc(e.id) + '">' +
      '<span class="cal-time' + (time && !started && time !== T('Todo el día') ? '' : ' is-tbc') + '">' + esc(time || T('Hora a confirmar')) + '</span>' +
      '<span class="cal-info"><strong>' + esc(e.title) + '</strong><small>' + esc([e.place, e.city].filter(Boolean).join(' · ')) + '</small>' +
      (free || until ? '<span class="cal-tags">' + free + until + '</span>' : '') + '</span>' +
      '<span class="cal-go" aria-hidden="true">→</span></button></li>';
  }

  function render() {
    if (ui.view !== 'calendario') return;
    const now = today();
    const nowYm = now.slice(0, 7);
    const maxYm = lastMonth(ui.items, nowYm);
    if (!ui.day || ui.day < now) ui.day = now;
    if (!ui.month || ui.month < nowYm) ui.month = ui.day.slice(0, 7);
    if (ui.month > maxYm) ui.month = maxYm;
    const map = ui.map;
    const cells = monthCells(ui.month).map(d => {
      if (!d) return '<span class="cal-day is-out" aria-hidden="true"></span>';
      const n = (map.get(d) || {main: []}).main.length;
      const past = d < now;
      const cls = 'cal-day lvl-' + (past ? 0 : level(n)) + (d === now ? ' is-today' : '') + (d === ui.day ? ' is-selected' : '') + (past ? ' is-past' : '');
      return '<button type="button" class="' + cls + '" data-day="' + d + '"' + (past ? ' disabled' : '') +
        ' aria-pressed="' + (d === ui.day) + '" aria-label="' + esc(dayLabel(d, past ? 0 : n)) + '">' +
        '<span class="cal-num">' + Number(d.slice(8)) + '</span>' + (n && !past ? '<span class="cal-count">' + n + '</span>' : '') + '</button>';
    }).join('');
    const b = map.get(ui.day) || {main: [], ongoing: []};
    let list;
    if (b.main.length) {
      list = '<ul class="cal-plans">' + b.main.map(e => planRow(e, ui.day)).join('') + '</ul>';
    } else {
      const next = nextBusyDay(map, ui.day);
      list = '<p class="cal-empty">' + esc(T('Ese día no hay planes con estos filtros.')) + '</p>' +
        (next ? '<button type="button" class="cal-next" data-day="' + next + '">' + esc(T('Próximo día con planes: {d} →', {d: shortDay(next)})) + '</button>' : '');
    }
    if (b.ongoing.length) list += '<details class="cal-ongoing"><summary>' + esc(T('Exposiciones abiertas ese día ({n})', {n: b.ongoing.length})) + '</summary><ul class="cal-plans">' + b.ongoing.map(e => planRow(e, ui.day)).join('') + '</ul></details>';
    const head = (ui.day === now ? T('Hoy') + ' · ' : '') + longDay(ui.day);
    box.innerHTML =
      '<div class="cal-head"><button type="button" class="cal-nav" data-step="-1" aria-label="' + esc(T('Mes anterior')) + '"' + (ui.month <= nowYm ? ' disabled' : '') + '>‹</button>' +
      '<h3 class="cal-month">' + esc(monthTitle(ui.month)) + '</h3>' +
      '<button type="button" class="cal-nav" data-step="1" aria-label="' + esc(T('Mes siguiente')) + '"' + (ui.month >= maxYm ? ' disabled' : '') + '>›</button></div>' +
      '<div class="cal-week" aria-hidden="true">' + weekdays.map(w => '<span>' + esc(w) + '</span>').join('') + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<p class="cal-legend"><span class="cal-key lvl-1" aria-hidden="true"></span>' + esc(T('Pocos planes')) + '<span class="cal-key lvl-3" aria-hidden="true"></span>' + esc(T('Muchos planes')) + '</p>' +
      '<div class="cal-list" aria-live="polite"><h4 class="cal-list-head">' + esc(head) + (b.main.length ? ' <span>' + esc(plural(b.main.length)) + '</span>' : '') + '</h4>' + list + '</div>';
  }

  function pick(d, fromUser) {
    ui.day = d;
    ui.month = d.slice(0, 7);
    render();
    if (fromUser) {
      track('onda_calendario_dia', {dia: d, planes: (ui.map.get(d) || {main: []}).main.length});
      const head = box.querySelector('.cal-list-head');
      if (head && head.getBoundingClientRect && root.innerHeight && head.getBoundingClientRect().top > root.innerHeight - 80) head.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }
  function step(n) {
    const now = today(), next = shiftMonth(ui.month, n), maxYm = lastMonth(ui.items, now.slice(0, 7));
    if (next < now.slice(0, 7) || next > maxYm) return;
    ui.month = next;
    // Al cambiar de mes se elige el primer día con planes (o hoy, si es el mes actual).
    const first = next === now.slice(0, 7) ? now : (nextBusyDay(ui.map, addDays(next + '-01', -1)) || next + '-01');
    ui.day = first.slice(0, 7) === next ? first : next + '-01';
    render();
  }

  // Un enlace a enonda.app/#calendario abre la agenda directo en el calendario.
  root.addEventListener && root.addEventListener('hashchange', () => { if (root.location.hash === '#calendario') setView('calendario', true); });
  views.addEventListener('click', ev => { const b = ev.target.closest('[data-view]'); if (b) setView(b.dataset.view, true); });
  box.addEventListener('click', ev => {
    const nav = ev.target.closest('.cal-nav'); if (nav) { step(Number(nav.dataset.step)); return; }
    const day = ev.target.closest('[data-day]'); if (day && !day.disabled) pick(day.dataset.day, true);
  });
  // Deslizar el dedo sobre la grilla cambia de mes.
  let touchX = null, touchY = null;
  box.addEventListener('touchstart', ev => { if (!ev.target.closest('.cal-grid')) return; touchX = ev.touches[0].clientX; touchY = ev.touches[0].clientY; }, {passive: true});
  box.addEventListener('touchend', ev => {
    if (touchX === null) return;
    const dx = ev.changedTouches[0].clientX - touchX, dy = ev.changedTouches[0].clientY - touchY;
    touchX = touchY = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, {passive: true});

  // La agenda llama a refresh() con su lista ya filtrada cada vez que cambia algo.
  api.refresh = items => { ui.items = Array.isArray(items) ? items : []; ui.map = buckets(ui.items); render(); };
  setView(ui.view, false);
  return api;
});
