(async function () {
  const TZ = 'America/Montevideo';
  const UTC_OFFSET = -3; // Uruguay no cambia la hora en verano

  // ---------- idiomas: español, inglés y portugués ----------
  // Lo que viene de la fuente (descripción, notas) queda en español por ahora, como en ONDA.
  const TXT = {
    es: {
      locale: 'es-UY', aviso: 'Prueba interna',
      dias: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
      diasLargo: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
      meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
      mesesLargo: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
      fechaLarga: (dl, d, m) => `${dl} ${d} de ${m}`,
      momento: { sunset: 'Sunset', noche: 'Noche', after: 'After' }, aConfirmar: 'A confirmar',
      vistas: { hoy: 'Hoy', finde: 'El finde', temporada: 'Todo el verano', mias: 'Mis fiestas' },
      titular: { hoy: 'hoy', finde: 'el finde', temporada: 'este verano' },
      pregunta: e => `¿Dónde bailamos <em>${e}</em>?`, tuyas: 'Tus <em>fiestas</em>',
      estaNoche: 'Esta noche', manana: 'Mañana', todoEste: 'Todo el Este',
      temporada: 'Temporada', arrancaManana: 'arranca mañana', faltan: n => `faltan ${n} días`,
      horaConfirmar: 'Hora a confirmar', horaConfirmarMin: 'hora a confirmar',
      vacio: { hoy: 'Hoy no hay nada cargado.', finde: 'Este finde no hay nada cargado.', temporada: 'Con ese filtro no hay nada.', mias: 'Todavía no guardaste ninguna.' },
      pistaMias: 'Tocá el corazón de una fiesta y queda acá, guardada en tu teléfono.',
      proxima: (t, n) => `La próxima es ${t}, ${n}.`, verTodo: 'Ver todo el verano',
      guardar: 'Guardar en mis fiestas', sacar: 'Sacar de mis fiestas',
      pie: (n, s, d) => `${n} fiestas cargadas, tomadas del ${s} el ${d}. Fechas y precios según cada fuente: confirmá antes de comprar.`,
      quienToca: 'Quién toca', escuchar: 'Escuchar', cerrarTema: 'Cerrar', abrirSpotify: 'Abrir en Spotify', buscarSpotify: 'Buscar en Spotify', precio: 'Precio', ojo: 'Ojo', verFuente: 'Ver en la fuente',
      comprarEn: n => `Comprar en ${n}`, dondeEntradas: 'Ver dónde hay entradas',
      wa: 'Mandar por WhatsApp', agendar: 'Agendar', verOnda: 'Ver en ONDA', fuente: 'Fuente', sinDato: 'sin dato', revisado: f => `, revisado el ${f}`,
      waToca: 'Toca', waInfo: 'Entradas e info', waVamos: '¿Vamos?', masInfo: 'Más info',
      arrancaEn: t => `Arranca en ${t}`, yaArranco: 'Ya arrancó',
      zona: 'Cambiar zona', cuando: 'Cuándo', mom: 'Momento', cerrar: 'Cerrar', volver: 'Volver', detalle: 'Detalle de la fiesta', idioma: 'Idioma'
    },
    en: {
      locale: 'en-US', aviso: 'Internal test',
      dias: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      diasLargo: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      meses: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      mesesLargo: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      fechaLarga: (dl, d, m) => `${dl}, ${m} ${d}`,
      momento: { sunset: 'Sunset', noche: 'Night', after: 'After' }, aConfirmar: 'TBC',
      vistas: { hoy: 'Today', finde: 'Weekend', temporada: 'All summer', mias: 'My parties' },
      titular: { hoy: 'today', finde: 'this weekend', temporada: 'this summer' },
      pregunta: e => `Where do we dance <em>${e}</em>?`, tuyas: 'Your <em>parties</em>',
      estaNoche: 'Tonight', manana: 'Tomorrow', todoEste: 'All of Punta',
      temporada: 'Season', arrancaManana: 'starts tomorrow', faltan: n => `${n} days to go`,
      horaConfirmar: 'Time TBC', horaConfirmarMin: 'time TBC',
      vacio: { hoy: 'Nothing listed today.', finde: 'Nothing listed this weekend.', temporada: 'Nothing with that filter.', mias: 'You haven’t saved any yet.' },
      pistaMias: 'Tap a party’s heart and it stays here, saved on your phone.',
      proxima: (t, n) => `Next up is ${t}, ${n}.`, verTodo: 'See all summer',
      guardar: 'Save to my parties', sacar: 'Remove from my parties',
      pie: (n, s, d) => `${n} parties listed, taken from the ONDA catalogue on ${d}. Dates and prices as each source has them: check before you buy.`,
      quienToca: 'Who’s playing', escuchar: 'Listen', cerrarTema: 'Close', abrirSpotify: 'Open in Spotify', buscarSpotify: 'Search on Spotify', precio: 'Price', ojo: 'Heads up', verFuente: 'See the source',
      comprarEn: n => `Buy on ${n}`, dondeEntradas: 'Where to get tickets',
      wa: 'Send on WhatsApp', agendar: 'Add to calendar', verOnda: 'See it on ONDA', fuente: 'Source', sinDato: 'unknown', revisado: f => `, checked on ${f}`,
      waToca: 'Playing', waInfo: 'Tickets and info', waVamos: 'Shall we go?', masInfo: 'More info',
      arrancaEn: t => `Starts in ${t}`, yaArranco: 'On now',
      zona: 'Change area', cuando: 'When', mom: 'Time of day', cerrar: 'Close', volver: 'Back', detalle: 'Party details', idioma: 'Language'
    },
    pt: {
      locale: 'pt-BR', aviso: 'Teste interno',
      dias: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      diasLargo: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
      meses: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
      mesesLargo: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
      fechaLarga: (dl, d, m) => `${dl}, ${d} de ${m}`,
      momento: { sunset: 'Sunset', noche: 'Noite', after: 'After' }, aConfirmar: 'A confirmar',
      vistas: { hoy: 'Hoje', finde: 'Fim de semana', temporada: 'Todo o verão', mias: 'Minhas festas' },
      titular: { hoy: 'hoje', finde: 'no fim de semana', temporada: 'neste verão' },
      pregunta: e => `Onde a gente dança <em>${e}</em>?`, tuyas: 'Suas <em>festas</em>',
      estaNoche: 'Hoje à noite', manana: 'Amanhã', todoEste: 'Todo o Leste',
      temporada: 'Temporada', arrancaManana: 'começa amanhã', faltan: n => `faltam ${n} dias`,
      horaConfirmar: 'Horário a confirmar', horaConfirmarMin: 'horário a confirmar',
      vacio: { hoy: 'Nada programado para hoje.', finde: 'Nada programado neste fim de semana.', temporada: 'Nada com esse filtro.', mias: 'Você ainda não salvou nenhuma.' },
      pistaMias: 'Toque no coração de uma festa e ela fica aqui, salva no seu celular.',
      proxima: (t, n) => `A próxima é ${t}, ${n}.`, verTodo: 'Ver todo o verão',
      guardar: 'Salvar em minhas festas', sacar: 'Tirar de minhas festas',
      pie: (n, s, d) => `${n} festas programadas, tiradas do catálogo da ONDA em ${d}. Datas e preços segundo cada fonte: confira antes de comprar.`,
      quienToca: 'Quem toca', escuchar: 'Ouvir', cerrarTema: 'Fechar', abrirSpotify: 'Abrir no Spotify', buscarSpotify: 'Buscar no Spotify', precio: 'Preço', ojo: 'Atenção', verFuente: 'Ver na fonte',
      comprarEn: n => `Comprar na ${n}`, dondeEntradas: 'Onde comprar ingressos',
      wa: 'Mandar no WhatsApp', agendar: 'Agendar', verOnda: 'Ver na ONDA', fuente: 'Fonte', sinDato: 'sem dado', revisado: f => `, conferido em ${f}`,
      waToca: 'Toca', waInfo: 'Ingressos e info', waVamos: 'Bora?', masInfo: 'Mais info',
      arrancaEn: t => `Começa em ${t}`, yaArranco: 'Já começou',
      zona: 'Mudar região', cuando: 'Quando', mom: 'Momento', cerrar: 'Fechar', volver: 'Voltar', detalle: 'Detalhes da festa', idioma: 'Idioma'
    }
  };
  const CLAVE_IDIOMA = 'surbeat:idioma';
  let idioma = 'es';
  try {
    const guardado = localStorage.getItem(CLAVE_IDIOMA);
    const nav = (navigator.language || 'es').slice(0, 2);
    idioma = TXT[guardado] ? guardado : TXT[nav] ? nav : 'es';
  } catch (_) {}
  let t = TXT[idioma];

  const [config, data, extra, boleteria, musica] = await Promise.all([
    fetch('config.json').then(r => r.json()),
    fetch('data/fiestas.json').then(r => r.json()),
    fetch('data/lineups.json').then(r => r.json()).catch(() => ({ lineups: {} })),
    fetch('data/entradas.json').then(r => r.json()).catch(() => ({ entradas: {} })),
    fetch('data/escuchar.json').then(r => r.json()).catch(() => ({ temas: {} }))
  ]);
  // dentro de la vista previa (página enmarcada) el reproductor de Spotify no carga: ahí solo va el link
  const enmarcada = (() => { try { return window.top !== window.self; } catch (_) { return true; } })();
  // nombre de la ticketera según el dominio del link
  const TICKETERAS = { 'venti.live': 'Venti', 'passline.com': 'Passline', 'get-in.com': 'Get In', 'mientrada.com.uy': 'MI Entrada',
    'wearebombo.com': 'Bombo', 'entraste.com': 'Entraste', 'redtickets.uy': 'RedTickets', 'tickantel.com.uy': 'Tickantel' };
  function ticketera(url) { try { const h = new URL(url).hostname.replace(/^www\./, ''); return TICKETERAS[h] || h; } catch (_) { return ''; } }

  // la noche de fiesta sigue hasta las 7 de la mañana: a las 3 AM "esta noche" es todavía la de ayer
  const hoyCalendario = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  const hoy = horaEste() < 7 ? sumar(hoyCalendario, -1) : hoyCalendario;
  const fiestas = data.fiestas
    .filter(f => f.date >= hoy)
    .map(f => ({ ...f, momento: momento(f), inicio: inicio(f), ticketUrl: f.ticketUrl || boleteria.entradas[f.id] || null, artistas: f.lineup || extra.lineups[f.id] || [] }));
  const estado = { vista: 'temporada', zona: 'todas', momento: null };
  const $ = id => document.getElementById(id);

  // ---------- mis fiestas: se guardan en el teléfono, sin cuenta ----------
  const CLAVE = 'surbeat:mis-fiestas';
  let mias = new Set();
  try { mias = new Set(JSON.parse(localStorage.getItem(CLAVE) || '[]')); } catch (_) {}
  function guardarMias() { try { localStorage.setItem(CLAVE, JSON.stringify([...mias])); } catch (_) {} }

  // corazón pixelado: 7 x 6 cuadraditos; apagado dibuja solo el borde
  const PIX = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  const lleno = (x, y) => PIX[y]?.[x] === 'X';
  const CELDAS = PIX.flatMap((fila, y) => [...fila].map((c, x) => c === 'X' ? { x, y,
    borde: [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !lleno(x + dx, y + dy)) } : null)).filter(Boolean);
  function corazon(id) {
    const on = mias.has(id);
    const rects = CELDAS.filter(c => on || c.borde).map(c => `<rect x="${c.x}" y="${c.y}" width="1" height="1"/>`).join('');
    return `<button class="corazon${on ? ' on' : ''}" data-guardar="${esc(id)}" aria-pressed="${on}" aria-label="${on ? t.sacar : t.guardar}">
      <svg viewBox="0 0 7 6" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg></button>`;
  }
  function contarMias() { const n = fiestas.filter(f => mias.has(f.id)).length; $('cuenta-mias').textContent = n ? n : ''; }

  // ---------- fechas y horas ----------
  function dia(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
  function sumar(iso, n) { const d = dia(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function diasEntre(a, b) { return Math.round((dia(b) - dia(a)) / 864e5); }
  function hora(f) { return f.time ? f.time.replace(/^23:59$/, '00:00') : null; }
  function inicio(f) {
    if (!f.time) return null;
    const [h, m] = f.time.split(':').map(Number);
    return dia(f.date).getTime() + (h - UTC_OFFSET) * 36e5 + m * 6e4;
  }
  function momento(f) {
    if (f.parte === 'sunset') return 'sunset';
    if (!f.time) return null;
    const h = Number(f.time.slice(0, 2));
    return h >= 3 && h < 10 ? 'after' : 'noche';
  }
  function rangoFinde() {
    const dow = dia(hoy).getUTCDay();
    if (dow === 5 || dow === 6 || dow === 0) return [hoy, sumar(hoy, dow === 0 ? 0 : 7 - dow)];
    return [sumar(hoy, 5 - dow), sumar(hoy, 7 - dow)];
  }
  function fechaLarga(iso) { const d = dia(iso); return t.fechaLarga(t.diasLargo[d.getUTCDay()], d.getUTCDate(), t.mesesLargo[d.getUTCMonth()]); }
  function nombreNoche(iso) { return iso === hoy ? t.estaNoche : iso === sumar(hoy, 1) ? t.manana : fechaLarga(iso); }
  function cortoNoche(iso) { const d = dia(iso); return `${t.dias[d.getUTCDay()]} ${d.getUTCDate()} ${t.meses[d.getUTCMonth()]}`; }

  // cuenta regresiva: solo para lo que arranca en las próximas 24 horas o arrancó hace poco
  function regresiva(f) {
    if (!f.inicio) return '';
    const min = Math.round((f.inicio - Date.now()) / 6e4);
    if (min > 24 * 60 || min < -5 * 60) return '';
    if (min <= 0) return t.yaArranco;
    const h = Math.floor(min / 60), m = min % 60;
    return t.arrancaEn(h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`);
  }
  function chipRegresiva(f) { const r = regresiva(f); return r ? `<span class="regresiva" data-regresiva="${esc(f.id)}">${r}</span>` : ''; }
  function refrescarRegresivas() {
    document.querySelectorAll('[data-regresiva]').forEach(el => {
      const f = fiestas.find(x => x.id === el.dataset.regresiva);
      const r = f ? regresiva(f) : '';
      r ? (el.textContent = r) : el.remove();
    });
  }

  // ---------- la página sigue la hora del día en el Este ----------
  function horaEste() { return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date())) % 24; }
  function cielo() {
    const h = horaEste();
    const fase = h >= 5 && h < 8 ? 'amanecer' : h >= 8 && h < 17 ? 'dia' : h >= 17 && h < 21 ? 'atardecer' : 'noche';
    document.body.dataset.cielo = fase;
  }

  // ---------- textos fijos de la página ----------
  function textosFijos() {
    document.documentElement.lang = t.locale;
    $('aviso').textContent = t.aviso || config.aviso;
    $('pie').textContent = t.pie(fiestas.length, data.source, new Date(data.generatedAt).toLocaleDateString(t.locale, { timeZone: TZ }));
    document.querySelectorAll('.cuando button').forEach(b => { b.firstChild.textContent = t.vistas[b.dataset.vista] + (b.dataset.vista === 'mias' ? ' ' : ''); });
    document.querySelectorAll('.momentos button').forEach(b => { b.textContent = t.momento[b.dataset.momento]; });
    $('zona').setAttribute('aria-label', t.zona);
    document.querySelector('.cuando').setAttribute('aria-label', t.cuando);
    document.querySelector('.momentos').setAttribute('aria-label', t.mom);
    document.querySelector('.idiomas').setAttribute('aria-label', t.idioma);
    $('ficha').setAttribute('aria-label', t.detalle);
    document.querySelectorAll('.idiomas button').forEach(b => {
      b.classList.toggle('on', b.dataset.idioma === idioma);
      b.setAttribute('aria-pressed', b.dataset.idioma === idioma);
    });
    const zonas = config.zonas.filter(z => fiestas.some(f => f.city === z));
    $('zonas').innerHTML = `<button data-zona="todas">${t.todoEste}</button>` +
      zonas.map(z => `<button data-zona="${esc(z)}">${esc(z)}</button>`).join('');
    marcar('#zonas button', 'zona', estado.zona);
    cinta();
  }

  // ---------- cinta tipo bolsa: todo el line up de la temporada ----------
  const primera = fiestas[0];
  const fechasPorArtista = {};
  fiestas.forEach(f => f.artistas.forEach(a => (fechasPorArtista[a] = (fechasPorArtista[a] || 0) + 1)));
  function cinta() {
    const piezas = [];
    if (primera && primera.date > hoy) {
      const n = diasEntre(hoy, primera.date);
      piezas.push(`<span class="cotiza"><b>${t.temporada}</b> <i>▲</i> ${n === 1 ? t.arrancaManana : t.faltan(n)}</span>`);
    }
    fiestas.forEach(f => {
      const lugar = esc((f.place || f.city || '').split(',')[0]);
      const nombres = f.artistas.length ? f.artistas : [f.title];
      nombres.forEach(a => {
        const veces = fechasPorArtista[a] > 1 ? ` <em>×${fechasPorArtista[a]}</em>` : '';
        piezas.push(`<span class="cotiza"><b>${esc(a)}</b>${veces} <i>▲</i> ${cortoNoche(f.date)} · ${lugar}</span>`);
      });
    });
    const vuelta = piezas.join('');
    $('cinta').innerHTML = vuelta + vuelta;
    $('cinta').style.animationDuration = `${Math.max(30, piezas.length * 3.2)}s`;
  }

  // ---------- lista ----------
  function filtrar() {
    let fs = fiestas;
    if (estado.vista === 'mias') fs = fs.filter(f => mias.has(f.id));
    if (estado.vista === 'hoy') fs = fs.filter(f => f.date === hoy);
    if (estado.vista === 'finde') { const [a, b] = rangoFinde(); fs = fs.filter(f => f.date >= a && f.date <= b); }
    if (estado.zona !== 'todas') fs = fs.filter(f => f.city === estado.zona);
    if (estado.momento) fs = fs.filter(f => f.momento === estado.momento);
    return fs;
  }

  // ---------- artes geométricos: cada fiesta tiene el suyo ----------
  // La forma sale del lugar (el mismo boliche siempre se reconoce), los colores del momento
  // (sunset, noche, after) y los detalles de la fiesta, así dos fiestas nunca quedan iguales.
  const PALETAS = {
    sunset: { fondo: '#140C0A', a: '#FF6A3D', b: '#E9A23B', c: '#F3EEE3' },
    noche: { fondo: '#0D0D0D', a: '#E6FB4E', b: '#F3EEE3', c: '#3A3A34' },
    after: { fondo: '#0B1530', a: '#F3EEE3', b: '#E6FB4E', c: '#25335F' },
    sinhora: { fondo: '#111111', a: '#E6FB4E', b: '#9A968C', c: '#2A2926' }
  };
  const FORMA_LUGAR = [[/narbona/i, 'arcos'], [/open park/i, 'anillos'], [/cipriani/i, 'pixeles'], [/medell[ií]n/i, 'triangulos'],
    [/maca|atchugarry/i, 'sol'], [/roll and rock|playa brava/i, 'olas'], [/serena|mansa/i, 'franjas']];
  const FORMAS = ['arcos', 'anillos', 'pixeles', 'triangulos', 'sol', 'olas', 'franjas'];
  function semilla(txt) { let h = 2166136261; for (const c of txt) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function azar(n) { return () => { n = (n + 0x6D2B79F5) | 0; let x = Math.imul(n ^ (n >>> 15), 1 | n); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function arte(f) {
    const p = PALETAS[f.momento] || PALETAS.sinhora;
    const r = azar(semilla(f.id));
    const lugar = FORMA_LUGAR.find(([re]) => re.test(f.place || ''));
    const forma = lugar ? lugar[1] : FORMAS[semilla(f.place || f.id) % FORMAS.length];
    const col = () => [p.a, p.a, p.b, p.c][Math.floor(r() * 4)];
    let g = '';
    if (forma === 'arcos') { // cuartos de círculo en grilla, cada uno girado
      for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) {
        const rot = Math.floor(r() * 4) * 90, cx = x * 30 + 15, cy = y * 30 + 15;
        g += r() < .82 ? `<path d="M${cx - 15} ${cy - 15}h30a30 30 0 0 1-30 30z" fill="${col()}" transform="rotate(${rot} ${cx} ${cy})"/>` : '';
      }
    } else if (forma === 'anillos') { // anillos concéntricos corridos
      const cx = 70 + r() * 40, cy = 10 + r() * 30, n = 5 + Math.floor(r() * 3);
      for (let i = n; i > 0; i--) g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i * 11}" fill="${i % 2 ? (i === 1 ? p.b : p.a) : p.fondo}"/>`;
    } else if (forma === 'pixeles') { // grilla de cuadrados que se llena hacia arriba a la derecha
      for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) {
        const peso = (x / 7) * .6 + (1 - y / 5) * .4;
        if (r() < peso * .95) g += `<rect x="${x * 15 + 2}" y="${y * 15 + 2}" width="11" height="11" fill="${r() < .15 ? p.b : p.a}"/>`;
      }
    } else if (forma === 'triangulos') { // sierra de triángulos, como cerros
      const n = 3 + Math.floor(r() * 3), w = 120 / n;
      for (let i = 0; i < n; i++) {
        const alto = 40 + r() * 45;
        g += `<path d="M${(i * w).toFixed(1)} 90L${(i * w + w / 2).toFixed(1)} ${(90 - alto).toFixed(1)}L${((i + 1) * w).toFixed(1)} 90z" fill="${i % 2 ? p.c : p.a}"/>`;
      }
      g += `<circle cx="${(20 + r() * 80).toFixed(1)}" cy="16" r="7" fill="${p.b}"/>`;
    } else if (forma === 'sol') { // sol grande cortado por franjas
      const cx = 60 + (r() - .5) * 40;
      g += `<circle cx="${cx.toFixed(1)}" cy="58" r="38" fill="${p.a}"/>`;
      for (let i = 0; i < 4; i++) g += `<rect x="0" y="${50 + i * 9}" width="120" height="${2 + i * 1.5}" fill="${p.fondo}"/>`;
      g += `<rect x="0" y="86" width="120" height="4" fill="${p.b}"/>`;
    } else if (forma === 'olas') { // medias lunas apiladas
      for (let y = 0; y < 4; y++) for (let x = -1; x < 5; x++) {
        const cx = x * 30 + (y % 2 ? 15 : 0);
        g += `<path d="M${cx - 15} ${y * 22 + 22}a15 15 0 0 1 30 0z" fill="${y % 2 ? p.c : (r() < .25 ? p.b : p.a)}"/>`;
      }
    } else { // franjas diagonales anchas con un círculo
      const ang = r() < .5 ? -30 : 30;
      g += `<g transform="rotate(${ang} 60 45)">`;
      for (let i = -2; i < 7; i++) g += i % 2 ? '' : `<rect x="-40" y="${i * 18}" width="200" height="10" fill="${i % 4 ? p.c : p.a}"/>`;
      g += `</g><circle cx="${(30 + r() * 60).toFixed(1)}" cy="${(20 + r() * 30).toFixed(1)}" r="14" fill="${p.b}"/>`;
    }
    return `<svg class="arte" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="90" fill="${p.fondo}"/>${g}</svg>`;
  }

  function afiche(f, conFecha) {
    const d = dia(f.date);
    const fecha = conFecha ? `<span class="fecha"><small>${t.dias[d.getUTCDay()]}</small>${d.getUTCDate()} ${t.meses[d.getUTCMonth()]}</span>` : '';
    return `<div class="afiche a-${f.momento || 'sinhora'}">${arte(f)}${fecha}</div>`;
  }

  function fila(f) {
    const cuando = [hora(f) || t.horaConfirmar, f.city].filter(Boolean).join(' · ');
    return `<div class="fila">
      <button class="abrir" data-abrir="${esc(f.id)}">
        ${afiche(f, true)}
        <div>
          ${chipRegresiva(f)}
          <h3>${esc(f.title)}</h3>
          <p class="cuando-donde">${esc(cuando)}</p>
          ${f.artistas.length ? `<p class="quien">${f.artistas.map(esc).join(' · ')}</p>` : ''}
        </div>
      </button>
      ${f.ticketUrl ? `<a class="entradas" href="${esc(f.ticketUrl)}" target="_blank" rel="noopener">${t.comprarEn(esc(ticketera(f.ticketUrl)))} →</a>` : ''}
      ${corazon(f.id)}
    </div>`;
  }

  function render() {
    $('titular').innerHTML = estado.vista === 'mias' ? t.tuyas : t.pregunta(t.titular[estado.vista]);
    contarMias();
    $('zona').innerHTML = `${esc(estado.zona === 'todas' ? t.todoEste : estado.zona)} <span>↓</span>`;
    const fs = filtrar();
    if (!fs.length) {
      const pista = estado.vista === 'mias' ? t.pistaMias
        : primera ? t.proxima(esc(primera.title), nombreNoche(primera.date).toLowerCase()) : '';
      $('lista').innerHTML = `<div class="vacio"><p>${t.vacio[estado.vista]}</p><small>${pista}</small>
        <button class="cta" data-reset>${t.verTodo}</button></div>`;
      return;
    }
    // las fiestas vienen ordenadas por fecha, así que esta noche siempre queda arriba, y resaltada
    const porNoche = {};
    fs.forEach(f => (porNoche[f.date] ||= []).push(f));
    $('lista').innerHTML = Object.entries(porNoche).map(([iso, lista]) =>
      `<section class="noche${iso === hoy ? ' esta-noche' : ''}"><h2>${nombreNoche(iso)} <b>· ${lista.length}</b></h2>${lista.map(fila).join('')}</section>`).join('');
  }

  // ---------- ficha ----------
  function enlaceCalendario(f) {
    const ini = f.date.replace(/-/g, '') + (f.time ? 'T' + f.time.replace(':', '') + '00' : '');
    const fin = f.time ? ini : sumar(f.date, 1).replace(/-/g, '');
    const p = new URLSearchParams({ action: 'TEMPLATE', text: f.title, dates: `${ini}/${fin}`, ctz: TZ,
      location: [f.place, f.city].filter(Boolean).join(', '), details: f.sourceUrl ? `${t.masInfo}: ${f.sourceUrl}` : '' });
    return `https://calendar.google.com/calendar/render?${p}`;
  }

  function enlaceWhatsapp(f) {
    const lineas = [
      f.title,
      `${fechaLarga(f.date)}${hora(f) ? ' · ' + hora(f) : ''}${f.place ? ' · ' + f.place.split(',')[0] : ''}`,
      f.artistas.length ? `${t.waToca}: ${f.artistas.join(', ')}` : '',
      f.ticketUrl || f.sourceUrl ? `${t.waInfo}: ${f.ticketUrl || f.sourceUrl}` : '',
      t.waVamos
    ].filter(Boolean);
    return `https://wa.me/?text=${encodeURIComponent(lineas.join('\n'))}`;
  }

  // ---------- escuchar: un tema conocido de cada DJ ----------
  function filaArtista(a) {
    const tema = musica.temas[a];
    if (!tema) return `<div class="artista"><b>${esc(a)}</b><a class="spoti" href="https://open.spotify.com/search/${encodeURIComponent(a)}" target="_blank" rel="noopener">${t.buscarSpotify}</a></div>`;
    const link = `https://open.spotify.com/track/${encodeURIComponent(tema.id)}`;
    const boton = enmarcada
      ? `<a class="escuchar" href="${link}" target="_blank" rel="noopener">${t.escuchar}</a>`
      : `<button class="escuchar" data-escuchar="${esc(tema.id)}" aria-expanded="false">${t.escuchar}</button>`;
    return `<div class="artista"><b>${esc(a)}</b>${boton}<p class="tema">${esc(tema.tema)}</p><div class="reproductor" hidden></div></div>`;
  }
  function alternarTema(b) {
    const fila = b.closest('.artista'), caja = fila.querySelector('.reproductor');
    const abierto = b.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('.escuchar[aria-expanded="true"]').forEach(x => {
      x.setAttribute('aria-expanded', 'false'); x.textContent = t.escuchar;
      const c = x.closest('.artista').querySelector('.reproductor'); c.hidden = true; c.innerHTML = '';
    });
    if (abierto) return;
    const id = encodeURIComponent(b.dataset.escuchar);
    caja.innerHTML = `<iframe title="Spotify" src="https://open.spotify.com/embed/track/${id}?utm_source=generator&theme=0" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
      <a class="abrir-spoti" href="https://open.spotify.com/track/${id}" target="_blank" rel="noopener">${t.abrirSpotify}</a>`;
    caja.hidden = false;
    b.setAttribute('aria-expanded', 'true'); b.textContent = t.cerrarTema;
  }

  function abrir(id) {
    const f = fiestas.find(x => x.id === id);
    if (!f) return cerrar();
    const d = dia(f.date);
    const meta = [t.diasLargo[d.getUTCDay()] + ' ' + d.getUTCDate(), hora(f) || t.horaConfirmarMin, f.city].filter(Boolean).join(' · ');
    const precio = f.cost && !/^Consultar/.test(f.cost) ? f.cost : t.verFuente;
    const cta = f.ticketUrl
      ? `<a class="cta" href="${esc(f.ticketUrl)}" target="_blank" rel="noopener">${t.comprarEn(esc(ticketera(f.ticketUrl)))}</a>`
      : f.sourceUrl ? `<a class="cta" href="${esc(f.sourceUrl)}" target="_blank" rel="noopener">${t.dondeEntradas}</a>` : '';
    const verif = f.checkedAt ? t.revisado(f.checkedAt.split('-').reverse().join('/')) : '';
    $('ficha').innerHTML = `<div class="ficha-in">
      <header class="barra"><a class="marca" href="#" aria-label="${t.volver}">Su<span class="r">R</span> Beat<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></a>
        <button class="cerrar" data-cerrar aria-label="${t.cerrar}">✕</button></header>
      <div class="afiche a-${f.momento || 'sinhora'}">${arte(f)}<span class="etiqueta">${t.momento[f.momento] || t.aConfirmar}</span></div>
      ${chipRegresiva(f)}
      <div class="titulo-ficha"><h1>${esc(f.title)}</h1>${corazon(f.id)}</div>
      <p class="linea-meta">${esc(meta)}</p>
      ${f.place ? `<p class="lugar">${esc(f.place)}</p>` : ''}
      ${f.artistas.length ? `<h2>${t.quienToca}</h2>${f.artistas.map(filaArtista).join('')}` : ''}
      ${f.description ? `<p class="desc" lang="es">${esc(f.description)}</p>` : ''}
      <dl class="datos"><dt>${t.precio}</dt><dd>${esc(precio)}</dd>${f.note ? `<dt>${t.ojo}</dt><dd lang="es">${esc(f.note)}</dd>` : ''}</dl>
      ${cta}
      <div class="secundarias">
        <a class="boton wa" href="${esc(enlaceWhatsapp(f))}" target="_blank" rel="noopener">${t.wa}</a>
        <a class="boton" href="${esc(enlaceCalendario(f))}" target="_blank" rel="noopener">${t.agendar}</a>
        ${f.ondaUrl ? `<a class="boton" href="${esc(f.ondaUrl)}" target="_blank" rel="noopener">${t.verOnda}</a>` : ''}
      </div>
      <p class="fuente">${t.fuente}: ${esc(f.sourceName || t.sinDato)}${verif}.</p>
    </div>`;
    $('ficha').hidden = false;
    $('ficha').scrollTop = 0;
    document.body.classList.add('trabado');
  }

  function cerrar() {
    $('ficha').hidden = true;
    document.body.classList.remove('trabado');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (estado.vista === 'mias') render();
  }

  function rutear() {
    const m = location.hash.match(/^#f=(.+)$/);
    m ? abrir(decodeURIComponent(m[1])) : cerrar();
  }

  // ---------- eventos ----------
  function marcar(sel, attr, valor) { document.querySelectorAll(sel).forEach(b => b.classList.toggle('on', b.dataset[attr] === valor)); }

  document.body.addEventListener('click', e => {
    const el = e.target.closest('button, a.marca');
    if (!el) return;
    const ds = el.dataset;
    if (el.classList.contains('marca')) { e.preventDefault(); cerrar(); window.scrollTo(0, 0); return; }
    if (ds.idioma) {
      idioma = ds.idioma; t = TXT[idioma];
      try { localStorage.setItem(CLAVE_IDIOMA, idioma); } catch (_) {}
      textosFijos(); render();
      if (!$('ficha').hidden) rutear();
      return;
    }
    if (ds.guardar) {
      mias.has(ds.guardar) ? mias.delete(ds.guardar) : mias.add(ds.guardar);
      guardarMias();
      document.querySelectorAll(`[data-guardar="${CSS.escape(ds.guardar)}"]`).forEach(b => { b.outerHTML = corazon(ds.guardar); });
      contarMias();
      if (estado.vista === 'mias' && $('ficha').hidden) render();
      return;
    }
    if (ds.escuchar) { alternarTema(el); return; }
    if (ds.abrir) { location.hash = 'f=' + encodeURIComponent(ds.abrir); return; }
    if ('cerrar' in ds) { history.length > 1 && location.hash ? history.back() : cerrar(); return; }
    if (ds.vista) { estado.vista = ds.vista; marcar('.cuando button', 'vista', estado.vista); }
    else if (ds.momento) { estado.momento = estado.momento === ds.momento ? null : ds.momento; marcar('.momentos button', 'momento', estado.momento); }
    else if (ds.zona) { estado.zona = ds.zona; marcar('#zonas button', 'zona', estado.zona); $('zonas').hidden = true; }
    else if (el.id === 'zona') { $('zonas').hidden = !$('zonas').hidden; return; }
    else if ('reset' in ds) {
      Object.assign(estado, { vista: 'temporada', zona: 'todas', momento: null });
      marcar('.cuando button', 'vista', 'temporada'); marcar('.momentos button', 'momento', null); marcar('#zonas button', 'zona', 'todas');
    }
    else return;
    render();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('ficha').hidden) cerrar(); });
  window.addEventListener('hashchange', rutear);

  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  cielo();
  textosFijos();
  render();
  rutear();
  setInterval(() => { cielo(); refrescarRegresivas(); }, 30e3);

  // ---------- app en el teléfono: guarda la página para abrirla sin señal ----------
  // En la vista previa privada no corre (el marco no deja); en surbeat.app sí.
  if (!enmarcada && 'serviceWorker' in navigator && location.protocol === 'https:') {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (_) {}
  }
})();
