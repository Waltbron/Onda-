// Sur Beat: guarda la página en el teléfono para que abra sin señal.
// La página y los estilos salen de lo guardado; las fiestas se piden a la red primero
// y, si no hay señal, se muestran las últimas que se guardaron.
const VERSION = 'surbeat-v2';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'config.json', 'manifest.webmanifest',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/apple-touch-icon.png',
  'data/fiestas.json', 'data/lineups.json', 'data/entradas.json', 'data/escuchar.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Spotify, fuentes y ticketeras van directo
  const esDato = url.pathname.endsWith('.json') && url.pathname.includes('/data/');
  if (esDato || req.mode === 'navigate') {
    // red primero, lo guardado si no hay señal
    e.respondWith(fetch(req).then(r => {
      const copia = r.clone();
      caches.open(VERSION).then(c => c.put(req, copia));
      return r;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // estilos, código e íconos: lo guardado primero
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    const copia = res.clone();
    caches.open(VERSION).then(c => c.put(req, copia));
    return res;
  })));
});
