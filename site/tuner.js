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
      spectrum = $('spectrum'), title = $('tunerDay'), num = $('tunerNum'), meta = $('tunerMeta'), back = $('todayBtn'),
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
      const max = Math.max(1, ...counts.values());
      let month = '', previous = '';
      spectrum.innerHTML = list.map(d => {
        const n = counts.get(d) || 0, m = d.slice(0, 7), weekday = new Date(d + 'T12:00:00Z').getUTCDay();
        const label = m !== month ? '<span class="sp-month" aria-hidden="true">' + fmt(d, {month: 'short'}) + '</span>' : '';
        const gap = previous && d !== addDays(previous, 1) && !label ? '<span class="sp-gap" aria-hidden="true">···</span>' : '';
        month = m; previous = d;
        // Raíz cuadrada: una noche enorme (31/12) no deja planos a los demás días.
        const h = n ? Math.round(5 + 28 * Math.sqrt(n / max)) : 2;
        return gap + label + '<button type="button" class="sp-day' + (n ? '' : ' is-quiet') + (weekday === 0 || weekday === 6 ? ' is-weekend' : '') +
          '" data-day="' + d + '" tabindex="-1"' + (n ? '' : ' aria-disabled="true"') +
          ' aria-label="' + cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'})) + ': ' + plans(n) + '">' +
          '<i style="height:' + h + 'px"></i><b>' + Number(d.slice(8)) + '</b><small>' + fmt(d, {weekday: 'narrow'}) + '</small></button>';
      }).join('') + '<span class="sp-needle" aria-hidden="true"></span><svg class="sp-wave" aria-hidden="true"><path/></svg>';
      measure();
    }

    // La onda: una línea sobre las barras, como un gráfico de actividad. Quieta muestra los datos; al moverse ondula y se calma sola.
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let points = [], energy = 0, phase = 0, ripple = 0, lastY = scrollY;
    function measure() {
      const svg = spectrum.querySelector('.sp-wave');
      if (!svg) return;
      points = [...spectrum.querySelectorAll('.sp-day')].map(b => ({x: b.offsetLeft + b.offsetWidth / 2, y: b.firstElementChild.offsetTop - 3}));
      svg.setAttribute('width', points.length ? points[points.length - 1].x + 16 : 0);
      svg.setAttribute('height', spectrum.clientHeight);
      trace();
      place();
    }
    // La aguja del dial se corre hasta el día en sintonía.
    function place() {
      const needle = spectrum.querySelector('.sp-needle'), on = spectrum.querySelector('.sp-day.on');
      if (!needle) return;
      needle.hidden = !on;
      if (on) needle.style.transform = 'translateX(' + (on.offsetLeft + on.offsetWidth / 2 - 1) + 'px)';
    }
    function trace() {
      const path = spectrum.querySelector('.sp-wave path');
      if (!path || !points.length) return;
      const yAt = (p, i) => (p.y + Math.sin(phase + i * 1.3) * 4 * energy).toFixed(1);
      let d = 'M' + points[0].x + ' ' + yAt(points[0], 0);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], half = (b.x - a.x) / 2;
        const swing = Math.sin(phase * 1.4 + i * 2.1) * 9 * energy;
        d += 'C' + (a.x + half) + ' ' + (Number(yAt(a, i - 1)) + swing).toFixed(1) + ' ' + (b.x - half) + ' ' + (Number(yAt(b, i)) - swing).toFixed(1) + ' ' + b.x + ' ' + yAt(b, i);
      }
      path.setAttribute('d', d);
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
    addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    // Si una tipografía llega tarde, las posiciones cambian: se vuelve a medir.
    document.fonts?.addEventListener?.('loadingdone', measure);
    const settle = () => { clearTimeout(settling); settling = setTimeout(measure, 700); };
    let settling = 0;

    function show() {
      const n = counts.get(selected) || 0;
      // El número es la portada del día; el nombre va al lado, sin cortarse en pantallas angostas.
      num.textContent = selected ? Number(selected.slice(8)) : '';
      title.textContent = selected ? nameOf(selected) : T('Sin planes');
      const far = selected && selected > addDays(today(), 300);
      meta.textContent = selected ? fmt(selected, far ? {month: 'long', year: 'numeric'} : {month: 'long'}) + ' · ' + plans(n) : T('con estos filtros');
      back.hidden = !selected || selected === days[0];
      const index = Math.max(0, days.indexOf(selected));
      dial.setAttribute('aria-valuemin', '1');
      dial.setAttribute('aria-valuemax', String(Math.max(1, days.length)));
      dial.setAttribute('aria-valuenow', String(index + 1));
      dial.setAttribute('aria-valuetext', title.textContent + ' ' + num.textContent + ', ' + meta.textContent);
      spectrum.querySelectorAll('.sp-day.on').forEach(b => { b.classList.remove('on'); b.removeAttribute('aria-current'); b.tabIndex = -1; });
      const on = bar(selected);
      if (!on) { place(); return; }
      on.classList.add('on'); on.setAttribute('aria-current', 'date'); on.tabIndex = 0;
      place();
      // Solo se mueve la banda, nunca la página.
      spectrum.scrollTo({left: on.offsetLeft - spectrum.clientWidth * .32, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }

    function set(day) {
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
    }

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
        drawSpectrum();
        selected = keep;
        show();
        settle();
      },
      tune,
      // Ese día o, si con los filtros quedó vacío, el siguiente que tenga algo.
      tuneNear(day) { tune(counts.has(day) ? day : days.find(d => d > day) || days[days.length - 1]); }
    };
  };
})(globalThis);
