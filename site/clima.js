'use strict';
// ONDA · clima sutil: lee /data/clima.json (pronóstico de MET Norway que arma el deploy) y pinta
// - en La playa hoy, una banda chica: icono, temperatura prevista, localidad, hora y condición general;
// - en la portada, una microseñal al lado del día sintonizado (hoy: la hora que viene; otro día: la máxima).
// Es contexto para elegir planes, no un parte de playa: el estado de cada playa lo da Cleach.
// Sin pronóstico vigente no se muestra nada; nada se inventa ni se completa.
(function () {
  const ZONA = 'America/Montevideo';
  const lang = (document.documentElement.lang || 'es').slice(0, 2);
  const TX = {
    es: {pron: 'pronóstico de las {h}', viejo: 'pronóstico del {d}, puede estar desactualizado', max: 'máx.', inumet: 'Avisos oficiales de INUMET',
      fuente: 'Pronóstico: Instituto Meteorológico de Noruega (MET Norway), datos abiertos CC BY 4.0',
      c: {clearsky: 'Despejado', fair: 'Mayormente despejado', partlycloudy: 'Parcialmente nuboso', cloudy: 'Nublado', fog: 'Niebla',
        lluviaDebil: 'Lluvia débil', lluvia: 'Lluvia', lluviaFuerte: 'Lluvia fuerte', tormenta: 'Tormenta', aguanieve: 'Aguanieve', nieve: 'Nieve'}},
    en: {pron: 'forecast issued {h}', viejo: 'forecast from {d}, may be out of date', max: 'high', inumet: 'Official INUMET warnings',
      fuente: 'Forecast: Norwegian Meteorological Institute (MET Norway), open data CC BY 4.0',
      c: {clearsky: 'Clear', fair: 'Mostly clear', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog',
        lluviaDebil: 'Light rain', lluvia: 'Rain', lluviaFuerte: 'Heavy rain', tormenta: 'Thunderstorm', aguanieve: 'Sleet', nieve: 'Snow'}},
    pt: {pron: 'previsão das {h}', viejo: 'previsão de {d}, pode estar desatualizada', max: 'máx.', inumet: 'Avisos oficiais do INUMET',
      fuente: 'Previsão: Instituto Meteorológico da Noruega (MET Norway), dados abertos CC BY 4.0',
      c: {clearsky: 'Céu limpo', fair: 'Poucas nuvens', partlycloudy: 'Parcialmente nublado', cloudy: 'Nublado', fog: 'Nevoeiro',
        lluviaDebil: 'Chuva fraca', lluvia: 'Chuva', lluviaFuerte: 'Chuva forte', tormenta: 'Trovoada', aguanieve: 'Chuva com neve', nieve: 'Neve'}}
  }[lang] || null;
  if (!TX) return;
  const locale = {es: 'es-UY', en: 'en-US', pt: 'pt-BR'}[lang];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  // Fecha y hora de Uruguay, sin depender del huso del teléfono.
  const partes = new Intl.DateTimeFormat('en-CA', {timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'});
  const local = t => { const p = Object.fromEntries(partes.formatToParts(new Date(t)).map(x => [x.type, x.value])); return {dia: `${p.year}-${p.month}-${p.day}`, hora: +p.hour}; };
  const horaTxt = t => lang === 'en' ? new Intl.DateTimeFormat('en-US', {timeZone: ZONA, hour: 'numeric'}).format(new Date(t))
    : local(t).hora + (lang === 'es' ? ' h' : 'h');
  const reloj = t => new Intl.DateTimeFormat(locale, {timeZone: ZONA, hour: lang === 'en' ? 'numeric' : '2-digit', minute: '2-digit', hourCycle: lang === 'en' ? 'h12' : 'h23'}).format(new Date(t));
  const fecha = t => new Intl.DateTimeFormat(locale, {timeZone: ZONA, day: 'numeric', month: 'short', hour: lang === 'en' ? 'numeric' : '2-digit', minute: '2-digit', hourCycle: lang === 'en' ? 'h12' : 'h23'}).format(new Date(t));

  // Símbolos de MET Norway a una condición general y a un icono propio.
  function condicion(sym) {
    const base = sym.replace(/_(day|night|polartwilight)$/, ''), noche = /_night$/.test(sym);
    let c, ico;
    if (/thunder/.test(base)) { c = 'tormenta'; ico = 'tormenta'; }
    else if (/sleet/.test(base)) { c = 'aguanieve'; ico = 'nieve'; }
    else if (/snow/.test(base)) { c = 'nieve'; ico = 'nieve'; }
    else if (/rain/.test(base)) { c = /^light/.test(base) ? 'lluviaDebil' : /^heavy/.test(base) ? 'lluviaFuerte' : 'lluvia'; ico = 'lluvia'; }
    else if (TX.c[base]) { c = base; ico = base === 'clearsky' || base === 'fair' ? 'claro' : base === 'partlycloudy' ? 'algo' : base; }
    else return null;
    return {texto: TX.c[c], ico, noche};
  }
  const SOL = '<circle cx="12" cy="12" r="4.6" class="ci-sol" fill="#e47861"/><path class="ci-rayo" fill="none" stroke="#e47861" stroke-width="1.8" stroke-linecap="round" d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>';
  const LUNA = '<path class="ci-sol" fill="#e47861" d="M15.5 4.2a7.6 7.6 0 1 0 4.3 12.3A6.2 6.2 0 0 1 15.5 4.2z"/>';
  const NUBE = '<path class="ci-nube" fill="#fffdf8" stroke="#2559d9" stroke-width="1.7" stroke-linejoin="round" d="M7.4 19.5h10a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.6 1.3 3.4 3.4 0 0 0 .2 6.7z"/>';
  function icono(c) {
    const astro = c.noche ? LUNA : SOL, chico = `<g transform="translate(-3.6 -4) scale(.72)">${astro}</g>`;
    const x = {claro: astro, algo: chico + NUBE, cloudy: NUBE,
      fog: '<path class="ci-linea" fill="none" stroke="#2559d9" stroke-width="1.8" stroke-linecap="round" d="M4 9h16M3 13h18M5 17h14"/>',
      lluvia: NUBE.replace('M7.4 19.5', 'M7.4 16.5') + '<path class="ci-linea" fill="none" stroke="#2559d9" stroke-width="1.8" stroke-linecap="round" d="M9 19l-1 2.5M13 19l-1 2.5M17 19l-1 2.5"/>',
      tormenta: NUBE + '<path class="ci-sol" fill="#e47861" d="M12.5 13.5 10 18h2.4l-1.4 4 4-5.6h-2.5l1.5-2.9z"/>',
      nieve: NUBE + '<path class="ci-linea" fill="none" stroke="#2559d9" stroke-width="1.8" stroke-linecap="round" d="M9 21.5h.01M13 21.5h.01M17 21.5h.01"/>'}[c.ico] || NUBE;
    return `<svg class="clima-svg" viewBox="0 0 24 24" aria-hidden="true">${x}</svg>`;
  }

  let promesa = null;
  const cargar = () => promesa || (promesa = fetch('/data/clima.json', {cache: 'no-cache'})
    .then(r => r.ok ? r.json() : null).then(d => d && Array.isArray(d.pasos) ? d : null).catch(() => null));

  // La hora que viene: el primer paso horario desde hace media hora; si no cubre ahora, no hay dato.
  function proxima(d, ahora = Date.now()) {
    for (const [iso, temp, sym, horas] of d.pasos) {
      const t = Date.parse(iso);
      if (horas !== 1 || t < ahora - 30 * 60e3) continue;
      if (t > ahora + 90 * 60e3) return null;
      const c = condicion(sym);
      return c ? {t, temp, c} : null;
    }
    return null;
  }
  // Máxima de un día: solo si están las 24 horas de ese día, una por una.
  function maxima(d, dia) {
    const del = d.pasos.filter(([iso, , , horas]) => horas === 1 && local(Date.parse(iso)).dia === dia);
    if (del.length < 24) return null;
    const tarde = del.find(([iso]) => local(Date.parse(iso)).hora === 15) || del[12];
    const c = condicion(tarde[2].replace(/_night$/, '_day'));
    return c ? {temp: Math.max(...del.map(p => p[1])), c} : null;
  }
  const grados = n => Math.round(n) + '°';
  const credito = d => {
    const t = Date.parse(d.actualizado || d.generado);
    if (!Number.isFinite(t)) return '';
    return Date.now() - t > 24 * 3600e3 ? fill(TX.viejo, {d: fecha(t)}) : fill(TX.pron, {h: reloj(t)});
  };

  async function banda(el) {
    const d = await cargar(); if (!d) return;
    const p = proxima(d); if (!p) return;
    el.innerHTML = `<span class="clima-ico">${icono(p.c)}</span><span class="clima-temp">${grados(p.temp)}</span>`
      + `<span class="clima-txt"><span class="clima-lugar">${esc(d.lugar)} · ${esc(horaTxt(p.t))}</span><b class="clima-cond">${esc(p.c.texto)}</b>`
      + `<span class="clima-fuente"><span><a href="https://api.met.no/" target="_blank" rel="noopener" title="${esc(TX.fuente)}">MET Norway</a> · ${esc(credito(d))}</span>`
      + `<a class="clima-inumet" href="https://www.inumet.gub.uy/" target="_blank" rel="noopener" title="${esc(TX.inumet)}">INUMET <span aria-hidden="true">↗</span></a></span></span>`;
    el.hidden = false;
  }

  async function micro(el, dia) {
    const d = await cargar();
    const hoy = local(Date.now()).dia;
    const x = !d || !dia ? null : dia === hoy ? proxima(d) : maxima(d, dia);
    if (!x) { el.hidden = true; el.textContent = ''; return; }
    const cuando = dia === hoy ? horaTxt(x.t) + ' · ' : '';
    el.innerHTML = `${icono(x.c)}<span>${dia === hoy ? '' : esc(TX.max) + ' '}${grados(x.temp)} · ${esc(cuando)}${esc(d.lugar)}</span>`;
    el.title = x.c.texto + ' · MET Norway';
    el.hidden = false;
    const fila = el.closest('[data-clima-fila]');
    if (fila) fila.hidden = false;
  }

  document.querySelectorAll('[data-clima-dia]').forEach(el => micro(el, el.dataset.climaDia));
  const b = document.getElementById('clima-banda');
  if (b) banda(b);
  const m = document.getElementById('climaMicro');
  let ultimo = null;
  if (m) document.addEventListener('onda:dia', e => { if (e.detail !== ultimo) { ultimo = e.detail; micro(m, e.detail); } });
  // Puesta del sol en Punta del Este para la tarjeta del plan (mismo cálculo NOAA que site/guias.js).
  function puesta(ymd, lat = -34.9667, lon = -54.95) {
    const [y, m, d] = ymd.split('-').map(Number), rad = Math.PI / 180;
    const g = 2 * Math.PI / ((Date.UTC(y + 1, 0, 0) - Date.UTC(y, 0, 0)) / 864e5) * (Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5) - 1);
    const eqt = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const decl = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
    const t = Math.round(720 - 4 * (lon - ha) - eqt - 180);
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }
  window.ONDAClima = {condicion, proxima, maxima, local, micro, puesta};
})();
