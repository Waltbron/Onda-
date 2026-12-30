// Radios del Este: el receptor se arma recién al tocarlo y el audio va directo de la radio al teléfono.
// Sigue sonando mientras se recorre la agenda (misma página); no hay servidor ni copia del audio.
// Si la señal se corta o no arranca, reintenta dos veces antes de avisar. Recuerda la última emisora en el teléfono.
// Lista revisada a mano el 30/12/2026: «s» (suena acá) solo si el reproductor es de la radio y sus condiciones no lo
// prohíben; las demás se abren en su web.
(function () {
  var R = [
    {id: 'sol', f: 91.7, n: 'Cadena del Sol', l: 'Rocha', w: 'https://cadenadelsolfm.com/', s: 'https://audiostream.i9suaradio.com:1915/stream'},
    {id: 'concierto', f: 95.1, n: 'Concierto Punta', l: 'Punta del Este', w: 'https://conciertofm.com/'},
    {id: 'bohemia', f: 98.9, n: 'Bohemia', l: 'Punta del Este', w: 'https://bohemiafm.com/'},
    {id: 'cero', f: 101.5, n: 'Radiocero', l: 'Punta del Este', w: 'https://www.radiocero.uy/'},
    {id: 'estena', f: 103.1, n: 'Esteña', l: 'Castillos', w: 'https://estena.uy/en-vivo/', s: 'https://stream.radiopro.uy/listen/estena/estena'},
    {id: 'aspen', f: 103.5, n: 'Aspen Punta', l: 'Punta del Este', w: 'https://www.aspenpunta.com/'},
    {id: 'mar', f: 106.5, n: 'Cadena del Mar', l: 'Maldonado', w: 'https://cadenadelmar.uy/', s: 'https://radios.solumedia.com/6454/stream'},
    {id: 'gente', f: 107.1, n: 'FM Gente', l: 'Maldonado', w: 'https://www.fmgente.com.uy/online'}
  ];
  // Idiomas: /en/ y /pt/ traen los textos en ONDA_I18N (site/i18n/); sin paquete queda en español.
  var T = function (s, v) {
    var d = window.ONDA_I18N && window.ONDA_I18N.t, r = d && d[s] != null ? d[s] : s;
    return v ? String(r).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : r;
  };
  var AIRE = T('en el aire'), SINTONIZANDO = T('sintonizando…'), RECONECTANDO = T('reconectando…');
  var entrada = document.getElementById('radioAbrir');
  if (!entrada || !window.HTMLDialogElement) return;
  var actual = porId(guardada()) || porId('mar'), intentos = 0, espera = 0, reconecta = false, audio = null, estado = '', caida = false, hoja = null, barra = null, visto = actual.f, giro = 0;
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function guardada() { try { return localStorage.getItem('onda-radio'); } catch (e) { return null; } }
  function porId(id) { return R.filter(function (r) { return r.id === id; })[0]; }
  function cercana(f) { return R.reduce(function (a, r) { return Math.abs(r.f - f) < Math.abs(a.f - f) ? r : a; }); }
  function vibrar() { if (navigator.vibrate) navigator.vibrate(8); } // toque leve al pasar por una emisora, sin sonido
  var ICONOS = '<svg data-icono="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><svg data-icono="stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg><svg data-icono="web" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h12v12h-2.5V9.3L6.8 19 5 17.2l9.7-9.7H7z"/></svg>';
  function x(f) { return ((f - 88) / 20 * 100).toFixed(2) + '%'; }
  function q(s) { return hoja.querySelector(s); }

  function pintar() {
    var suena = !!audio, directo = actual.s && !caida, ve = directo ? (suena ? 'stop' : 'play') : 'web';
    var texto = estado || (directo ? T('tocá para escuchar') : T('se escucha en su web'));
    entrada.classList.toggle('sonando', suena);
    if (hoja) {
      rodar(actual.f);
      q('[data-nombre]').textContent = actual.n;
      q('[data-estado]').textContent = actual.l + ' · ' + texto;
      q('.rd-aguja').style.left = x(actual.f);
      q('.rd-gab').classList.toggle('al-aire', estado === AIRE);
      var p = q('.rd-perilla');
      p.dataset.ve = ve; p.href = actual.w;
      p.setAttribute('role', directo ? 'button' : 'link');
      var v = {n: actual.n};
      p.setAttribute('aria-label', ve === 'stop' ? T('Parar {n}', v) : ve === 'play' ? T('Escuchar {n}', v) : T('Abrir la web de {n}', v));
      [].forEach.call(hoja.querySelectorAll('[data-id]'), function (b) { b.setAttribute('aria-pressed', b.dataset.id === actual.id); });
    }
    if (suena && !barra) crearBarra();
    if (barra) {
      barra.hidden = !suena;
      barra.classList.toggle('al-aire', estado === AIRE);
      barra.querySelector('[data-que]').textContent = actual.f.toFixed(1) + ' ' + actual.n;
      barra.querySelector('[data-como]').textContent = estado;
    }
    document.body.classList.toggle('con-radio', suena);
  }

  // El número gira hasta la emisora nueva y la onda se vuelve estática un instante, como al sintonizar.
  function rodar(meta) {
    var el = q('[data-freq]'), desde = visto, t0 = null, turno = ++giro;
    visto = meta;
    if (quieto || desde === meta) { el.textContent = meta.toFixed(1); return; }
    var gab = q('.rd-gab');
    gab.classList.add('en-estatica');
    requestAnimationFrame(function paso(t) {
      if (turno !== giro) return;
      t0 = t0 || t;
      var p = Math.min((t - t0) / 450, 1);
      el.textContent = (desde + (meta - desde) * p).toFixed(1);
      if (p < 1) requestAnimationFrame(paso); else gab.classList.remove('en-estatica');
    });
    setTimeout(function () { if (turno === giro) { el.textContent = meta.toFixed(1); gab.classList.remove('en-estatica'); } }, 700);
  }

  function sintonizar(id) {
    if (id === actual.id) { pintar(); return; }
    var seguia = !!audio;
    parar(); caida = false; actual = porId(id); vibrar();
    try { localStorage.setItem('onda-radio', id); } catch (e) {}
    if (seguia && actual.s) escuchar(); else pintar();
  }

  // Se puede arrastrar el dedo por el dial: la aguja sigue y al soltar queda en la emisora más cercana.
  function arrastre(dial) {
    var activo = false, sobre = null;
    function mover(e) {
      var c = dial.getBoundingClientRect(), f = 88 + Math.min(Math.max((e.clientX - c.left) / c.width, 0), 1) * 20, r = cercana(f);
      giro++; visto = f;
      q('.rd-aguja').style.left = x(f);
      q('[data-freq]').textContent = f.toFixed(1);
      q('[data-nombre]').textContent = Math.abs(r.f - f) < 0.6 ? r.n : '· · ·';
      q('.rd-gab').classList.toggle('en-estatica', !quieto && Math.abs(r.f - f) >= 0.6);
      if (r !== sobre) { if (sobre) vibrar(); sobre = r; }
      return r;
    }
    dial.addEventListener('pointerdown', function (e) { activo = true; sobre = null; dial.setPointerCapture(e.pointerId); q('.rd-aguja').style.transition = 'none'; mover(e); });
    dial.addEventListener('pointermove', function (e) { if (activo) mover(e); });
    function soltar(e) {
      if (!activo) return;
      activo = false;
      var r = e.type === 'pointercancel' ? actual : mover(e);
      q('.rd-aguja').style.transition = '';
      q('.rd-gab').classList.remove('en-estatica');
      sintonizar(r.id);
    }
    dial.addEventListener('pointerup', soltar);
    dial.addEventListener('pointercancel', soltar);
  }

  function parar() {
    var a = audio; audio = null; estado = ''; reconecta = false; clearTimeout(espera);
    if (a) { a.pause(); a.removeAttribute('src'); a.load(); } // corta la descarga, no solo el sonido
  }

  function escuchar() {
    parar();
    var a = audio = new Audio();
    intentos = 0;
    function rendirse() { parar(); caida = true; estado = T('no responde, probá en su web'); pintar(); }
    // Sin señal: hasta dos reintentos sobre el mismo reproductor (así el teléfono no pide otro toque).
    function falla() {
      if (a !== audio || reconecta) return;
      clearTimeout(espera);
      if (intentos >= 2) { rendirse(); return; }
      intentos++; reconecta = true; estado = RECONECTANDO; pintar();
      espera = setTimeout(function () { if (a === audio) { reconecta = false; conectar(); } }, 1500 * intentos);
    }
    function vigilar() { clearTimeout(espera); espera = setTimeout(falla, 12000); }
    function conectar() {
      a.src = actual.s;
      a.load();
      vigilar();
      var p = a.play();
      if (p) p.catch(function (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') intentos = 2; falla(); });
    }
    a.preload = 'none';
    a.addEventListener('playing', function () { if (a === audio) { clearTimeout(espera); intentos = 0; estado = AIRE; pintar(); } });
    a.addEventListener('waiting', function () { if (a === audio && !reconecta) { estado = SINTONIZANDO; vigilar(); pintar(); } });
    a.addEventListener('pause', function () { if (a === audio && !reconecta && !a.ended && !a.error) { parar(); pintar(); } });
    a.addEventListener('error', falla);
    a.addEventListener('ended', falla);
    estado = SINTONIZANDO;
    conectar();
    pintar();
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({title: actual.n + ' ' + actual.f.toFixed(1), artist: T('ONDA · Radios del Este')});
        navigator.mediaSession.setActionHandler('pause', function () { parar(); pintar(); });
        navigator.mediaSession.setActionHandler('play', escuchar);
      } catch (e) {}
    }
  }

  function crear() {
    var marcas = '';
    for (var i = 0; i <= 40; i++) marcas += '<i' + (i % 8 ? '' : ' class="m"') + ' style="left:' + i * 2.5 + '%"></i>';
    [88, 92, 96, 100, 104, 108].forEach(function (f) { marcas += '<b style="left:' + x(f) + '">' + f + '</b>'; });
    R.forEach(function (r) { marcas += '<u style="left:' + x(r.f) + '"></u>'; });
    var ruido = 'M0 15';
    for (var k = 4; k <= 400; k += 4) ruido += ' L' + k + ' ' + (15 + ((k * 37) % 19 - 9)).toFixed(0);
    var onda = 'M0 15';
    for (var j = 0; j < 6; j++) onda += ' q10 -13 20 0 t20 0 q10 -6 20 0 t20 0';
    hoja = document.createElement('dialog');
    hoja.className = 'rd-hoja';
    hoja.setAttribute('aria-labelledby', 'rdTitulo');
    hoja.innerHTML = '<div class="rd-cuerpo"><button type="button" class="rd-volver"><span aria-hidden="true">‹</span> ' + T('Agenda') + '</button><div class="rd-cabeza"><div><p class="rd-kicker">' + T('Radios del Este, en vivo') + '</p>' +
      '<h2 id="rdTitulo">' + T('Sintonizá') + ' <em>' + T('el Este.') + '</em></h2></div></div>' +
      '<section class="rd-gab" aria-label="' + T('Receptor') + '"><div class="rd-visor"><div class="rd-datos"><p class="rd-freq"><span data-freq></span><small>FM</small></p>' +
      '<p class="rd-nombre" data-nombre></p><p class="rd-estado" data-estado role="status"></p></div>' +
      '<a class="rd-perilla" target="_blank" rel="noopener">' + ICONOS + '</a></div>' +
      '<svg class="rd-onda" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path class="rd-limpia" d="' + onda + '"/><path class="rd-ruido" d="' + ruido + '"/></svg>' +
      '<div class="rd-dial" aria-hidden="true">' + marcas + '<span class="rd-aguja"></span></div></section>' +
      '<div class="rd-emisoras" role="group" aria-label="' + T('Emisoras') + '">' + R.map(function (r) {
        return '<button type="button" data-id="' + r.id + '"><span>' + r.f.toFixed(1) + '</span>' + r.n + '<small>' + (r.s ? T('Suena acá') : T('Se abre en su web')) + '</small></button>';
      }).join('') + '</div>' +
      '<p class="rd-nota">' + T('El audio sale directo de cada radio a tu teléfono y usa tus datos. ONDA no lo guarda ni lo retransmite. Las marcas y la programación son de cada emisora:') + ' ' +
      R.map(function (r) { var d = r.w.split('/')[2].replace('www.', ''); return '<a href="' + r.w + '" target="_blank" rel="noopener">' + d + '</a>'; }).join(', ') + '.</p></div>';
    document.body.appendChild(hoja);
    q('.rd-volver').addEventListener('click', function () { hoja.close(); });
    // Se usa como una página (#radios): al volver atrás se cierra y la radio sigue.
    hoja.addEventListener('close', function () {
      if (location.hash !== '#radios') return;
      if (history.state && history.state.radios) history.back(); else history.replaceState(null, '', location.pathname + location.search);
    });
    var perilla = q('.rd-perilla');
    perilla.addEventListener('click', function (e) {
      if (!actual.s || caida) return; // se abre la web de la radio
      e.preventDefault();
      if (audio) { parar(); pintar(); } else escuchar();
    });
    perilla.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); perilla.click(); } });
    q('.rd-emisoras').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) sintonizar(b.dataset.id);
    });
    arrastre(q('.rd-dial'));
  }

  function crearBarra() {
    barra = document.createElement('div');
    barra.className = 'rd-barra';
    barra.innerHTML = '<button type="button" class="rd-barra-ver"><i aria-hidden="true"><s></s><s></s><s></s></i><b data-que></b><span data-como></span></button>' +
      '<button type="button" class="rd-barra-parar" aria-label="' + T('Parar la radio') + '">' + ICONOS + '</button>';
    barra.querySelector('.rd-barra-parar').dataset.ve = 'stop';
    document.body.appendChild(barra);
    barra.querySelector('.rd-barra-ver').addEventListener('click', abrir);
    barra.querySelector('.rd-barra-parar').addEventListener('click', function () { parar(); pintar(); });
  }

  function abrir() {
    if (!hoja) crear();
    pintar();
    if (location.hash !== '#radios') history.pushState({radios: 1}, '', location.pathname + location.search + '#radios');
    if (!hoja.open) hoja.showModal();
  }

  entrada.hidden = false;
  entrada.addEventListener('click', function (e) {
    e.preventDefault(); // no navegar: la radio tiene que seguir al volver a la agenda
    entrada.classList.add('hundida');
    setTimeout(function () { entrada.classList.remove('hundida'); abrir(); }, 140);
  });
  addEventListener('popstate', function () {
    if (location.hash === '#radios') abrir(); else if (hoja && hoja.open) hoja.close();
  });
  if (location.hash === '#radios') abrir();
})();
