// Radios del Este: el receptor se arma recién al tocarlo y el audio va directo de la radio al teléfono.
// Sigue sonando mientras se recorre la agenda y la playa (misma página); no hay servidor ni copia del audio.
// Si la señal se corta o no arranca, reintenta dos veces antes de avisar. Recuerda la última emisora en el teléfono.
// Lista revisada a mano el 30/12/2026: «s» (suena acá) solo si el reproductor es de la radio y sus condiciones no lo
// prohíben; las demás se abren en su web. Las que suenan acá van en «En la onda» con tecla grande; «o» marca solo a la
// que nos autorizó por escrito: va primera. Es un dato interno, no se muestra al oyente.
(function () {
  var R = [
    {id: 'sol', f: 91.7, n: 'Cadena del Sol', l: 'Rocha', w: 'https://cadenadelsolfm.com/'}, // su señal no arrancó en la prueba del 30/12
    {id: 'concierto', f: 95.1, n: 'Concierto Punta', l: 'Punta del Este', w: 'https://conciertofm.com/'},
    {id: 'bohemia', f: 98.9, n: 'Bohemia', l: 'Punta del Este', w: 'https://bohemiafm.com/'},
    {id: 'cero', f: 101.5, n: 'Radiocero', l: 'Punta del Este', w: 'https://www.radiocero.uy/'},
    {id: 'estena', f: 103.1, n: 'Esteña', l: 'Castillos, Rocha', w: 'https://estena.uy/en-vivo/', s: 'https://stream.radiopro.uy/listen/estena/estena'},
    {id: 'aspen', f: 103.5, n: 'Aspen Punta', l: 'Punta del Este', w: 'https://www.aspenpunta.com/', a: 'http://streaming3.hostingmontevideo.com:8022/;'},
    {id: 'voces', f: 104.5, n: 'FM Voces', l: 'Maldonado', w: 'https://fmvoces.com/'},
    {id: 'mar', f: 106.5, n: 'Cadena del Mar', l: 'Maldonado', w: 'https://cadenadelmar.uy/', s: 'https://radios.solumedia.com/6454/stream'},
    {id: 'gente', f: 107.1, n: 'FM Gente', l: 'Maldonado', w: 'https://www.fmgente.com.uy/online', s: 'https://cast1.asurahosting.com/proxy/btsasalv/stream', o: true} // autorizada por la radio por mail el 30/12
  ];
  // Idiomas: /en/ y /pt/ traen los textos en ONDA_I18N (site/i18n/); sin paquete queda en español.
  var T = function (s, v) {
    var d = window.ONDA_I18N && window.ONDA_I18N.t, r = d && d[s] != null ? d[s] : s;
    return v ? String(r).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : r;
  };
  var AIRE = T('en el aire'), SINTONIZANDO = T('sintonizando…'), RECONECTANDO = T('reconectando…');
  var entrada = document.getElementById('radioAbrir');
  if (!entrada || !window.HTMLDialogElement) return;
  var g = porId(guardada()), actual = g && g.s ? g : R.filter(function (r) { return r.o; })[0] || porId('mar'), intentos = 0, espera = 0, reconecta = false, audio = null, estado = '', caida = false, hoja = null, barra = null, visto = actual.f, giro = 0, rodando = 0;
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
    var texto = estado || (directo ? T('Suena acá') : actual.a ? T('se abre aparte') : T('se escucha en su web'));
    entrada.classList.toggle('sonando', suena);
    if (hoja) {
      rodar(actual.f);
      q('[data-nombre]').textContent = actual.n;
      q('[data-estado]').textContent = actual.l + ' · ' + texto;
      q('[data-accion]').textContent = ve === 'stop' ? T('Parar') : ve === 'play' ? T('Escuchar') : T('Abrir web');
      q('.rd-aguja').style.left = x(actual.f);
      var gab = q('.rd-gab');
      gab.classList.toggle('al-aire', estado === AIRE);
      gab.classList.toggle('buscando', estado === SINTONIZANDO || estado === RECONECTANDO);
      var p = q('.rd-perilla');
      p.dataset.ve = ve; p.href = actual.a || actual.w;
      p.setAttribute('role', directo ? 'button' : 'link');
      var v = {n: actual.n};
      p.setAttribute('aria-label', ve === 'stop' ? T('Parar {n}', v) : ve === 'play' ? T('Escuchar {n}', v) : T('Abrir la web de {n}', v));
      [].forEach.call(hoja.querySelectorAll('[data-id]'), function (b) {
        var esta = b.dataset.id === actual.id, sonando = esta && suena;
        b.classList.toggle('elegida', esta);
        b.classList.toggle('sonando', sonando);
        b.classList.toggle('al-aire', esta && estado === AIRE);
        if (b.tagName !== 'BUTTON') return;
        b.setAttribute('aria-pressed', sonando);
        var pie = b.querySelector('[data-pie]');
        pie.textContent = sonando ? T('Sonando · tocá para parar') : (pie.dataset.pre || '') + T('Suena acá');
      });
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
    if (rodando === meta) return; // ya está girando hacia esa emisora
    var el = q('[data-freq]'), gab = q('.rd-gab'), desde = visto, t0 = null, turno = ++giro;
    visto = meta;
    if (quieto || desde === meta) { rodando = 0; gab.classList.remove('en-estatica'); el.textContent = meta.toFixed(1); return; }
    rodando = meta;
    gab.classList.add('en-estatica');
    requestAnimationFrame(function paso(t) {
      if (turno !== giro) return;
      t0 = t0 || t;
      var p = Math.min((t - t0) / 450, 1);
      el.textContent = (desde + (meta - desde) * p).toFixed(1);
      if (p < 1) requestAnimationFrame(paso); else { rodando = 0; gab.classList.remove('en-estatica'); }
    });
    setTimeout(function () { if (turno === giro) { rodando = 0; el.textContent = meta.toFixed(1); gab.classList.remove('en-estatica'); } }, 700);
  }

  function elegir(id) {
    parar(); caida = false; actual = porId(id); vibrar();
    if (actual.s) try { localStorage.setItem('onda-radio', id); } catch (e) {} // al volver, arranca en una que suena acá
  }
  function sintonizar(id) {
    if (id === actual.id) { pintar(); return; }
    var seguia = !!audio;
    elegir(id);
    if (seguia && actual.s) escuchar(); else pintar();
  }
  // Tarjeta de una que suena acá: un toque la pone, otro la para. Las demás abren su web (y se para la nuestra).
  function tocar(id) {
    var r = porId(id);
    if (!r.s) { elegir(id); pintar(); return; }
    if (id === actual.id && audio) { parar(); pintar(); return; }
    if (id !== actual.id) elegir(id);
    caida = false;
    escuchar();
  }

  // Se puede arrastrar el dedo por el dial: la aguja sigue y al soltar queda en la emisora más cercana.
  function arrastre(dial) {
    var activo = false, sobre = null;
    function mover(e) {
      var c = dial.getBoundingClientRect(), f = 88 + Math.min(Math.max((e.clientX - c.left) / c.width, 0), 1) * 20, r = cercana(f);
      giro++; visto = f; rodando = 0;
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

  // La rejilla del parlante y su onda, chicas en la esquina. La onda se mueve con señal y se vuelve ruido al sintonizar.
  function parlante() {
    function trazo(base, alto, fase, paso, ruido) {
      var d = '';
      for (var k = 0; k <= 600; k += paso) d += (k ? ' L' : 'M') + k + ' ' + (base - alto * Math.sin((k + fase) * Math.PI / 100) + (ruido ? (k * 37) % 11 - 5 : 0)).toFixed(1);
      return d;
    }
    var puntos = '';
    for (var y = 6; y <= 16; y += 10) for (var px = 8; px <= 192; px += 12) puntos += '<circle cx="' + px + '" cy="' + y + '" r="2.2"/>';
    return '<svg class="rd-parlante" viewBox="0 0 200 44" aria-hidden="true"><g class="rd-puntos">' + puntos + '</g>' +
      '<path class="rd-onda rd-eco" d="' + trazo(32, 5, 70, 5) + '"/><path class="rd-onda rd-limpia" d="' + trazo(32, 7, 0, 5) + '"/><path class="rd-onda rd-ruido" d="' + trazo(32, 3, 0, 4, true) + '"/></svg>';
  }

  // En la onda: las que suenan acá, con tecla grande. Otras: teclas chicas que abren su web.
  var PLAY = '<span class="rd-play" aria-hidden="true"><svg class="p" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg><svg class="d" viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg></span>';
  var NIVEL = '<i aria-hidden="true"><s></s><s></s><s></s></i>';
  function grande(r) {
    return '<button type="button" class="rd-card" data-id="' + r.id + '"><span class="rd-num">' + r.f.toFixed(1) + '<small>FM</small></span>' +
      '<span class="rd-info"><b>' + r.n + '</b><small>' + NIVEL + '<span data-pie data-pre="' + r.l + ' · ">' + r.l + ' · ' + T('Suena acá') + '</span></small>' + '</span>' + PLAY + '</button>';
  }
  // Señal solo http: ONDA (https) no puede reproducirla adentro, así que la tecla la abre aparte en el navegador.
  function aparte(r) {
    return '<a class="rd-card" data-id="' + r.id + '" href="' + r.a + '" target="_blank" rel="noopener"><span class="rd-num">' + r.f.toFixed(1) + '<small>FM</small></span>' +
      '<span class="rd-info"><b>' + r.n + '</b><small>' + r.l + ' · ' + T('Se abre aparte') + ' <span aria-hidden="true">↗</span></small></span>' + PLAY + '</a>';
  }
  function tarjeta(r) {
    return '<a class="rd-card" data-id="' + r.id + '" href="' + r.w + '" target="_blank" rel="noopener" title="' + T('Abrir la web de {n}', {n: r.n}) + '"><span class="rd-num">' + r.f.toFixed(1) + '</span><b>' + r.n + '</b>' +
      '<small><span aria-hidden="true">↗</span> ' + T('Se escucha en su web') + '</small></a>';
  }

  function crear() {
    var marcas = '';
    for (var i = 0; i <= 40; i++) marcas += '<i' + (i % 8 ? '' : ' class="m"') + ' style="left:' + i * 2.5 + '%"></i>';
    [88, 92, 96, 100, 104, 108].forEach(function (f) { marcas += '<b style="left:' + x(f) + '">' + f + '</b>'; });
    R.forEach(function (r) { marcas += '<u style="left:' + x(r.f) + '"></u>'; });
    var logo = document.querySelector('.site-header .wordmark img');
    var suenan = R.filter(function (r) { return r.o; }).concat(R.filter(function (r) { return r.s && !r.o; }));
    var otras = R.filter(function (r) { return !r.s && !r.a; });
    var fuera = R.filter(function (r) { return r.a; });
    hoja = document.createElement('dialog');
    hoja.className = 'rd-hoja';
    hoja.setAttribute('aria-labelledby', 'rdTitulo');
    hoja.innerHTML = '<div class="rd-cuerpo"><div class="rd-tope"><button type="button" class="rd-volver"><span aria-hidden="true">‹</span> ' + T('Agenda') + '</button>' +
      (logo ? '<span class="rd-logo" aria-hidden="true"><img src="' + logo.src + '" alt="">NDA</span>' : '') + '</div>' +
      '<p class="rd-kicker">' + T('Radios del Este') + '</p>' +
      '<h2 id="rdTitulo">' + T('Sintonizá') + ' <em>' + T('el Este.') + '</em></h2>' +
      '<section class="rd-gab" aria-label="' + T('Receptor') + '"><div class="rd-cabeza"><span>' + T('Sintonizada') + '</span>' + parlante() + '</div>' +
      '<div class="rd-visor"><div class="rd-datos"><p class="rd-freq"><span data-freq></span><small>FM</small></p>' +
      '<p class="rd-nombre" data-nombre></p><p class="rd-estado" data-estado role="status"></p></div>' +
      '<div class="rd-mando"><a class="rd-perilla" target="_blank" rel="noopener">' + ICONOS + '</a><span data-accion aria-hidden="true"></span></div></div>' +
      '<div class="rd-dial" aria-hidden="true">' + marcas + '<span class="rd-aguja"></span></div></section>' +
      '<h3 class="rd-titulo">' + T('En la onda.') + '<svg viewBox="0 0 64 20" aria-hidden="true"><path d="M3 13C13 1 22 3 32 10s19 9 29-3"/></svg></h3>' +
      '<p class="rd-bajada">' + T('Suenan directo en ONDA.') + '</p>' +
      '<div class="rd-emisoras rd-enonda">' + suenan.map(grande).join('') + fuera.map(aparte).join('') + '</div>' +
      '<h3 class="rd-otras">' + T('Otras emisoras') + '</h3><div class="rd-emisoras">' + otras.map(tarjeta).join('') + '</div>' +
      '<p class="rd-nota">' + T('Cada emisora transmite desde su servicio oficial y usa tus datos. ONDA no guarda ni retransmite el audio.') + ' ' +
      suenan.map(function (r) { var d = r.w.split('/')[2].replace('www.', ''); return '<a href="' + r.w + '" target="_blank" rel="noopener">' + d + '</a>'; }).join(' · ') + '</p></div>';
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
    [].forEach.call(hoja.querySelectorAll('.rd-emisoras'), function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('[data-id]');
        if (b) tocar(b.dataset.id);
      });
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

  // La playa sin cortar la radio: son páginas aparte, así que mientras algo suena se abren encima de la agenda
  // (#playa) y el audio sigue en esta. Sin radio sonando, o en una pestaña nueva, el enlace funciona como siempre.
  var PLAYAS = /\/(playas-punta-del-este|en\/beaches-punta-del-este|pt\/praias-punta-del-este)\//;
  var PORTADA = /vista-aspen\/(en\/|pt\/)?(index\.html|con-iconos\.html)?$/;
  var playa = null;
  function modificado(e) { return e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey; }
  function abrirPlaya(url) {
    cerrarPlaya();
    var cargas = 0, marco = document.createElement('iframe');
    playa = document.createElement('div');
    playa.className = 'rd-playa';
    marco.title = T('La playa');
    marco.addEventListener('load', function () {
      cargas++;
      var d; try { d = marco.contentDocument; } catch (e) { return; }
      if (!d) return;
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || modificado(e)) return;
        if (a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; return; } // otros sitios, aparte
        if (!PORTADA.test(a.pathname)) return;
        e.preventDefault(); // volver a la agenda es cerrar la playa: cargar la portada adentro cortaría el sentido
        salirPlaya(a.hash, cargas);
      });
    });
    marco.src = url;
    playa.appendChild(marco);
    document.body.appendChild(playa);
    document.documentElement.classList.add('con-playa');
    if (location.hash !== '#playa') history.pushState({playa: url}, '', location.pathname + location.search + '#playa');
  }
  function cerrarPlaya() {
    if (!playa) return;
    playa.remove(); playa = null;
    document.documentElement.classList.remove('con-playa');
  }
  function salirPlaya(hash, cargas) {
    if (cargas === 1 && history.state && history.state.playa) history.back();
    else { cerrarPlaya(); history.replaceState(null, '', location.pathname + location.search); }
    if (hash === '#radios') { setTimeout(abrir, 60); return; }
    var destino = hash && document.getElementById(hash.slice(1));
    if (destino) setTimeout(function () { destino.scrollIntoView(); }, 60);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!audio || !a || a.target === '_blank' || modificado(e)) return;
    if (a.origin !== location.origin || !PLAYAS.test(a.pathname)) return;
    e.preventDefault();
    var menu = a.closest('details'); if (menu) menu.open = false;
    abrirPlaya(a.pathname + a.search + a.hash);
  });
  // Si se recarga estando en la playa, se vuelve a la playa (la radio se corta, como en cualquier recarga).
  if (location.hash === '#playa') {
    var volver = history.state && history.state.playa;
    if (volver && PLAYAS.test(volver)) location.replace(volver); else history.replaceState(null, '', location.pathname + location.search);
  }

  entrada.hidden = false;
  entrada.addEventListener('click', function (e) {
    e.preventDefault(); // no navegar: la radio tiene que seguir al volver a la agenda
    entrada.classList.add('hundida');
    abrir();
    setTimeout(function () { entrada.classList.remove('hundida'); }, 180);
  });
  addEventListener('popstate', function () {
    if (location.hash === '#radios') { abrir(); return; }
    if (hoja && hoja.open) hoja.close();
    if (location.hash !== '#playa') cerrarPlaya();
    else if (!playa && history.state && history.state.playa) abrirPlaya(history.state.playa);
  });
  if (location.hash === '#radios') abrir();
})();
