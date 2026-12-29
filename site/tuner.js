'use strict';
// ONDA · «Sintonizá la fecha»: la O como perilla y el espectro de actividad por día.
// Un solo estado (el día en sintonía) que comparten el desplazamiento de la agenda, la perilla y las barras.
// No filtra ni ordena: recibe de app.js los días con sus planes ya filtrados y le pide mostrar un día.
(function (root) {
  const STEP = 30;        // grados de giro por día
  const NEAR_DAYS = 45;   // tramo en el que se dibujan también los días sin planes
  root.ONDATuner = function ({T, locale, today, addDays, reveal}) {
    const $ = id => document.getElementById(id);
    const tuner = $('tuner'), dial = $('dial'), ring = $('dialRing'), wave = $('dialWave'),
      spectrum = $('spectrum'), title = $('tunerDay'), meta = $('tunerMeta'), back = $('todayBtn'),
      grid = $('eventGrid');
    let days = [], counts = new Map(), selected = '', turn = 0, pinned = false, frame = 0;
    const fmt = (day, options) => new Intl.DateTimeFormat(locale, {...options, timeZone: 'UTC'})
      .format(new Date(day + 'T12:00:00Z')).replace(/\./g, '');
    const cap = s => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
    const plans = n => T(n === 1 ? '{n} plan' : '{n} planes', {n});
    const nameOf = day => day === today() ? T('Hoy') : day === addDays(today(), 1) ? T('Mañana') : cap(fmt(day, {weekday: 'long'}));
    const bar = day => spectrum.querySelector('[data-day="' + day + '"]');

    function drawSpectrum() {
      const first = today(), near = addDays(first, NEAR_DAYS), last = days[days.length - 1] || first;
      const list = [];
      for (let d = first; d <= (last < near ? last : near); d = addDays(d, 1)) list.push(d);
      days.filter(d => d > near).forEach(d => list.push(d));
      let month = first.slice(0, 7), previous = '';
      spectrum.innerHTML = list.map(d => {
        const n = counts.get(d) || 0, m = d.slice(0, 7), weekday = new Date(d + 'T12:00:00Z').getUTCDay();
        const label = m !== month ? '<span class="sp-month" aria-hidden="true">' + fmt(d, {month: 'short'}) + '</span>' : '';
        const gap = previous && d !== addDays(previous, 1) && !label ? '<span class="sp-gap" aria-hidden="true">···</span>' : '';
        month = m; previous = d;
        return gap + label + '<button type="button" class="sp-day' + (n ? '' : ' is-quiet') + (weekday === 0 || weekday === 6 ? ' is-weekend' : '') +
          '" data-day="' + d + '" tabindex="-1"' + (n ? '' : ' aria-disabled="true"') +
          ' aria-label="' + cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'})) + ': ' + plans(n) + '">' +
          '<b>' + Number(d.slice(8)) + '</b><small>' + fmt(d, {weekday: 'short'}) + '</small></button>';
      }).join('') + '<svg class="sp-wave" aria-hidden="true"><path class="sp-scale"/><path class="sp-area"/><path class="sp-line"/><circle class="sp-dot" r="4.5"/></svg>';
      measure();
    }

    // La onda es el gráfico: cuanto más alta, más planes ese día. Quieta muestra los datos; al moverse ondula y se calma sola.
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const BASE = 50, RISE = 42; // alto de la franja de la onda (ver .spectrum en sintonia.css)
    let points = [], energy = 0, phase = 0, ripple = 0, lastY = scrollY;
    function measure() {
      const svg = spectrum.querySelector('.sp-wave');
      if (!svg) return;
      const max = Math.max(1, ...counts.values());
      // Raíz cuadrada: una noche enorme (31/12) no deja planos a los demás días.
      points = [...spectrum.querySelectorAll('.sp-day')].map(b => {
        const n = counts.get(b.dataset.day) || 0;
        return {day: b.dataset.day, x: b.offsetLeft + b.offsetWidth / 2, y: BASE - (n ? 6 + (RISE - 6) * Math.sqrt(n / max) : 0)};
      });
      const width = points.length ? points[points.length - 1].x + spectrum.clientWidth / 2 : spectrum.clientWidth;
      svg.setAttribute('width', width);
      svg.setAttribute('height', BASE + 8);
      let scale = '';
      for (let x = 4; x < width; x += 11) scale += 'M' + x + ' ' + (BASE + 3) + 'v4';
      svg.querySelector('.sp-scale').setAttribute('d', scale);
      trace();
    }
    function trace() {
      const line = spectrum.querySelector('.sp-line');
      if (!line || !points.length) return;
      const yAt = (p, i) => (p.y + Math.sin(phase + i * 1.3) * 3 * energy);
      let d = 'M' + points[0].x + ' ' + yAt(points[0], 0).toFixed(1);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], half = (b.x - a.x) / 2;
        const swing = Math.sin(phase * 1.4 + i * 2.1) * 8 * energy;
        d += 'C' + (a.x + half) + ' ' + (yAt(a, i - 1) + swing).toFixed(1) + ' ' + (b.x - half) + ' ' + (yAt(b, i) - swing).toFixed(1) + ' ' + b.x + ' ' + yAt(b, i).toFixed(1);
      }
      line.setAttribute('d', d);
      spectrum.querySelector('.sp-area').setAttribute('d', d + 'L' + points[points.length - 1].x + ' ' + BASE + 'L' + points[0].x + ' ' + BASE + 'Z');
      const i = points.findIndex(p => p.day === selected), dot = spectrum.querySelector('.sp-dot');
      if (i >= 0) { dot.setAttribute('cx', points[i].x); dot.setAttribute('cy', yAt(points[i], i).toFixed(1)); }
    }
    function ride() {
      phase += .28;
      energy *= .93;
      if (energy < .04) energy = 0;
      trace();
      ripple = energy ? requestAnimationFrame(ride) : 0;
    }
    function kick(force) {
      if (still.matches) return;
      energy = Math.min(1, energy + force);
      if (!ripple) ripple = requestAnimationFrame(ride);
    }

    // Poner un día bajo la aguja. Solo se mueve la banda, nunca la página.
    let hand = false, settle = 0; // hand: la persona está corriendo la banda con el dedo
    function center(smooth) {
      const on = bar(selected);
      if (!on) return;
      hand = false;
      clearTimeout(settle);
      spectrum.scrollTo({left: on.offsetLeft + on.offsetWidth / 2 - spectrum.clientWidth / 2, behavior: smooth && !still.matches ? 'smooth' : 'auto'});
    }

    function show() {
      const n = counts.get(selected) || 0;
      title.textContent = selected ? nameOf(selected) : T('Sin planes');
      const far = selected && selected > addDays(today(), 300);
      meta.textContent = selected ? fmt(selected, far ? {month: 'long', year: 'numeric'} : {month: 'long'}) + ' · ' + plans(n) : T('con estos filtros');
      back.hidden = !selected || selected === days[0];
      const index = Math.max(0, days.indexOf(selected));
      dial.setAttribute('aria-valuemin', '1');
      dial.setAttribute('aria-valuemax', String(Math.max(1, days.length)));
      dial.setAttribute('aria-valuenow', String(index + 1));
      dial.setAttribute('aria-valuetext', title.textContent + ' ' + Number(selected.slice(8)) + ', ' + meta.textContent);
      spectrum.querySelectorAll('.sp-day.on').forEach(b => { b.classList.remove('on'); b.removeAttribute('aria-current'); b.tabIndex = -1; });
      const on = bar(selected);
      if (on) { on.classList.add('on'); on.setAttribute('aria-current', 'date'); on.tabIndex = 0; }
      trace();
    }

    function set(day, byHand) {
      if (day === selected) return;
      const a = days.indexOf(selected), b = days.indexOf(day);
      selected = day;
      kick(.6);
      if (a >= 0 && b >= 0) {
        turn += (b - a) * STEP;
        ring.style.transform = 'rotate(' + turn + 'deg)';
        wave.style.transform = 'translateX(' + (-(turn / STEP) * 7 % 26) + 'px)';
      }
      show();
      if (!byHand) center(true);
    }

    // Correr la banda con el dedo: el día que pasa bajo la aguja queda en sintonía; al soltar, la agenda va a ese día.
    ['pointerdown', 'touchstart', 'wheel'].forEach(type => spectrum.addEventListener(type, () => { hand = true; }, {passive: true}));
    spectrum.addEventListener('scroll', () => {
      if (!hand || !points.length) return;
      const needle = spectrum.scrollLeft + spectrum.clientWidth / 2;
      let best = null;
      for (const p of points) if (counts.get(p.day) && (!best || Math.abs(p.x - needle) < Math.abs(best.x - needle))) best = p;
      if (!best) return;
      pinned = true;
      set(best.day, true);
      clearTimeout(settle);
      settle = setTimeout(() => { pinned = true; reveal(selected); }, 180);
    }, {passive: true});
    // Con mouse también se arrastra (con el dedo ya lo hace el navegador).
    let slide = null, slid = false;
    spectrum.addEventListener('pointerdown', ev => { slid = false; if (ev.pointerType === 'mouse' && !ev.button) slide = {x: ev.clientX, left: spectrum.scrollLeft}; });
    addEventListener('pointermove', ev => {
      if (!slide || (!slid && Math.abs(ev.clientX - slide.x) < 5)) return;
      slid = true;
      spectrum.classList.add('dragging');
      spectrum.scrollLeft = slide.left - (ev.clientX - slide.x);
    });
    addEventListener('pointerup', () => {
      if (!slide) return;
      slide = null;
      if (!slid) return;
      spectrum.classList.remove('dragging');
      if (spectrum.contains(document.activeElement)) document.activeElement.blur();
      pinned = true;
      center(true);
      reveal(selected);
    });
    spectrum.addEventListener('click', ev => { if (slid) { slid = false; ev.stopImmediatePropagation(); } }, true);
    addEventListener('resize', () => { measure(); center(false); });
    document.fonts?.ready.then(() => { measure(); center(false); });

    // Saltar a un día: lo muestra y queda fijo hasta que la persona vuelve a desplazarse.
    function tune(day) {
      if (!counts.get(day)) return;
      pinned = true;
      set(day);
      reveal(day);
    }
    function step(delta) {
      const i = days.indexOf(selected);
      const next = days[Math.max(0, Math.min(days.length - 1, i + delta))];
      if (next && next !== selected) tune(next);
    }

    // El día en sintonía es el del último encabezado que pasó por debajo del sintonizador.
    function follow() {
      frame = 0;
      if (pinned || document.querySelector('dialog[open]')) return;
      const line = Math.max(tuner.getBoundingClientRect().bottom, 0) + 48;
      let current = days[0] || '';
      for (const head of grid.querySelectorAll('.day-head[data-day]')) {
        if (head.getBoundingClientRect().top > line) break;
        current = head.dataset.day;
      }
      set(current);
    }
    addEventListener('scroll', () => { kick(Math.min(.35, Math.abs(scrollY - lastY) / 160)); lastY = scrollY; if (!frame) frame = requestAnimationFrame(follow); }, {passive: true});
    const release = () => { pinned = false; };
    ['wheel', 'touchstart', 'mousedown'].forEach(type => addEventListener(type, release, {passive: true}));
    addEventListener('keydown', ev => { if (!tuner.contains(ev.target) || /^(Page|End| )/.test(ev.key)) release(); });

    spectrum.addEventListener('click', ev => { const b = ev.target.closest('.sp-day'); if (b) tune(b.dataset.day); });
    back.addEventListener('click', () => tune(days[0]));

    // Teclado: flechas e Inicio, igual en la perilla y en las barras.
    tuner.addEventListener('keydown', ev => {
      const delta = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[ev.key];
      if (!ev.target.closest('.dial,.sp-day') || (!delta && ev.key !== 'Home')) return;
      ev.preventDefault();
      delta ? step(delta) : tune(days[0]);
      if (ev.target.closest('.sp-day')) bar(selected)?.focus({preventScroll: true});
    });

    // Girar con el dedo: cada 30° pasa a un día con planes. Tocarla sin girar avanza uno.
    let grab = null;
    const angle = ev => { const r = dial.getBoundingClientRect(); return Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    dial.addEventListener('pointerdown', ev => {
      grab = {last: angle(ev), sum: 0, moved: 0};
      dial.setPointerCapture?.(ev.pointerId);
      dial.classList.add('held');
    });
    dial.addEventListener('pointermove', ev => {
      if (!grab) return;
      const now = angle(ev);
      let diff = now - grab.last;
      if (diff > 180) diff -= 360; if (diff < -180) diff += 360;
      grab.last = now; grab.sum += diff; grab.moved += Math.abs(diff);
      while (Math.abs(grab.sum) >= STEP) { const s = Math.sign(grab.sum); grab.sum -= s * STEP; step(s); }
    });
    const drop = ev => {
      if (!grab) return;
      if (ev.type === 'pointerup' && grab.moved < 8) step(1);
      grab = null;
      dial.classList.remove('held');
    };
    dial.addEventListener('pointerup', drop);
    dial.addEventListener('pointercancel', drop);
    dial.addEventListener('click', ev => { if (ev.detail === 0) step(1); }); // activación por lector de pantalla

    return {
      get day() { return selected; },
      // Nuevos planes (carga o filtro): redibuja y conserva el día, o el siguiente que tenga algo.
      update(nextCounts) {
        const signature = JSON.stringify([...nextCounts]) + today();
        counts = nextCounts;
        days = [...counts.keys()].sort();
        if (signature === this.signature) return;
        this.signature = signature;
        const keep = counts.has(selected) ? selected : days.find(d => d > selected) || days[days.length - 1] || '';
        selected = keep;
        drawSpectrum();
        show();
        center(false);
      },
      tune,
      // Ese día o, si con los filtros quedó vacío, el siguiente que tenga algo.
      tuneNear(day) { tune(counts.has(day) ? day : days.find(d => d > day) || days[days.length - 1]); }
    };
  };
})(globalThis);
