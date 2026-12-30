// Radios del Este: el receptor se arma recién al tocarlo y el audio va directo de la radio al teléfono.
// Sigue sonando mientras se recorre la agenda (misma página); no hay servidor ni copia del audio.
// Lista verificada a mano el 30/12/2026: «s» solo si el reproductor es de la radio y sus condiciones no lo
// prohíben; las demás se abren en su web.
(function () {
  var R = [
    {id: 'concierto', f: 95.1, n: 'Concierto Punta', l: 'Punta del Este', w: 'https://conciertofm.com/'},
    {id: 'cero', f: 101.5, n: 'Radiocero', l: 'Punta del Este', w: 'https://www.radiocero.uy/'},
    {id: 'mar', f: 106.5, n: 'Cadena del Mar', l: 'Maldonado', w: 'https://cadenadelmar.uy/', s: 'https://radios.solumedia.com/6454/stream'},
    {id: 'gente', f: 107.1, n: 'FM Gente', l: 'Maldonado', w: 'https://www.fmgente.com.uy/online'}
  ];
  var entrada = document.getElementById('radioAbrir');
  if (!entrada || !window.HTMLDialogElement) return;
  var actual = R[2], audio = null, estado = '', caida = false, hoja = null, barra = null;
  var ICONOS = '<svg data-icono="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><svg data-icono="stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg><svg data-icono="web" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h12v12h-2.5V9.3L6.8 19 5 17.2l9.7-9.7H7z"/></svg>';
  function x(f) { return ((f - 88) / 20 * 100).toFixed(2) + '%'; }
  function q(s) { return hoja.querySelector(s); }

  function pintar() {
    var suena = !!audio, directo = actual.s && !caida, ve = directo ? (suena ? 'stop' : 'play') : 'web';
    var texto = estado || (directo ? 'tocá para escuchar' : 'se escucha en su web');
    entrada.classList.toggle('sonando', suena);
    if (hoja) {
      q('[data-freq]').textContent = actual.f.toFixed(1);
      q('[data-nombre]').textContent = actual.n;
      q('[data-estado]').textContent = actual.l + ' · ' + texto;
      q('.rd-aguja').style.left = x(actual.f);
      q('.rd-gab').classList.toggle('al-aire', estado === 'en el aire');
      var p = q('.rd-perilla');
      p.dataset.ve = ve; p.href = actual.w;
      p.setAttribute('role', directo ? 'button' : 'link');
      p.setAttribute('aria-label', (ve === 'stop' ? 'Parar ' : ve === 'play' ? 'Escuchar ' : 'Abrir la web de ') + actual.n);
      [].forEach.call(hoja.querySelectorAll('[data-id]'), function (b) { b.setAttribute('aria-pressed', b.dataset.id === actual.id); });
    }
    if (suena && !barra) crearBarra();
    if (barra) {
      barra.hidden = !suena;
      barra.classList.toggle('al-aire', estado === 'en el aire');
      barra.querySelector('[data-que]').textContent = actual.f.toFixed(1) + ' ' + actual.n;
      barra.querySelector('[data-como]').textContent = estado;
    }
    document.body.classList.toggle('con-radio', suena);
  }

  function parar() {
    var a = audio; audio = null; estado = '';
    if (a) { a.pause(); a.removeAttribute('src'); a.load(); } // corta la descarga, no solo el sonido
  }

  function escuchar() {
    parar();
    var a = audio = new Audio();
    var falla = function () { if (a !== audio) return; parar(); caida = true; estado = 'no responde, probá en su web'; pintar(); };
    a.preload = 'none';
    a.addEventListener('playing', function () { if (a === audio) { estado = 'en el aire'; pintar(); } });
    a.addEventListener('waiting', function () { if (a === audio) { estado = 'sintonizando…'; pintar(); } });
    a.addEventListener('pause', function () { if (a === audio) { parar(); pintar(); } });
    a.addEventListener('error', falla);
    a.addEventListener('ended', falla);
    a.src = actual.s;
    estado = 'sintonizando…';
    pintar();
    a.play().catch(falla);
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({title: actual.n + ' ' + actual.f.toFixed(1), artist: 'ONDA · Radios del Este'});
        navigator.mediaSession.setActionHandler('pause', function () { parar(); pintar(); });
        navigator.mediaSession.setActionHandler('play', escuchar);
      } catch (e) {}
    }
  }

  function crear() {
    var marcas = '';
    for (var i = 0; i <= 40; i++) marcas += '<i' + (i % 8 ? '' : ' class="m"') + ' style="left:' + i * 2.5 + '%"></i>';
    [88, 92, 96, 100, 104, 108].forEach(function (f) { marcas += '<b style="left:' + x(f) + '">' + f + '</b>'; });
    var onda = 'M0 15';
    for (var j = 0; j < 6; j++) onda += ' q10 -13 20 0 t20 0 q10 -6 20 0 t20 0';
    hoja = document.createElement('dialog');
    hoja.className = 'rd-hoja';
    hoja.setAttribute('aria-labelledby', 'rdTitulo');
    hoja.innerHTML = '<div class="rd-cuerpo"><button type="button" class="rd-volver"><span aria-hidden="true">‹</span> Agenda</button><div class="rd-cabeza"><div><p class="rd-kicker">Radios del Este, en vivo</p>' +
      '<h2 id="rdTitulo">Sintonizá <em>el Este.</em></h2></div></div>' +
      '<section class="rd-gab" aria-label="Receptor"><div class="rd-visor"><div class="rd-datos"><p class="rd-freq"><span data-freq></span><small>FM</small></p>' +
      '<p class="rd-nombre" data-nombre></p><p class="rd-estado" data-estado role="status"></p></div>' +
      '<a class="rd-perilla" target="_blank" rel="noopener">' + ICONOS + '</a></div>' +
      '<svg class="rd-onda" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="' + onda + '"/></svg>' +
      '<div class="rd-dial" aria-hidden="true">' + marcas + '<span class="rd-aguja"></span></div></section>' +
      '<div class="rd-emisoras" role="group" aria-label="Emisoras">' + R.map(function (r) {
        return '<button type="button" data-id="' + r.id + '"><span>' + r.f.toFixed(1) + '</span>' + r.n + '<small>' + (r.s ? 'Suena acá' : 'Se abre en su web') + '</small></button>';
      }).join('') + '</div>' +
      '<p class="rd-nota">El audio sale directo de cada radio a tu teléfono y usa tus datos. ONDA no lo guarda ni lo retransmite. Las marcas y la programación son de cada emisora: ' +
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
      if (!b || b.dataset.id === actual.id) return;
      var seguia = !!audio;
      parar(); caida = false;
      actual = R.filter(function (r) { return r.id === b.dataset.id; })[0];
      if (seguia && actual.s) escuchar(); else pintar();
    });
  }

  function crearBarra() {
    barra = document.createElement('div');
    barra.className = 'rd-barra';
    barra.innerHTML = '<button type="button" class="rd-barra-ver"><i aria-hidden="true"></i><b data-que></b><span data-como></span></button>' +
      '<button type="button" class="rd-barra-parar" aria-label="Parar la radio">' + ICONOS + '</button>';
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
