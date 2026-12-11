// ONDA · service worker: guarda en el dispositivo la agenda y los archivos del sitio.
// - Páginas, JS y CSS: primero la red (siempre la versión publicada), sin conexión la copia guardada.
// - Datos (/data/): la copia guardada al instante. El sitio después los pide con cache 'no-cache':
//   eso va a la red, actualiza la copia y, si cambió algo, la página se rehace sola.
// - Imágenes y demás: la copia guardada al instante y, por detrás, la versión nueva.
// Sin lógica de agenda acá: filtrar, buscar y ordenar lo hace el navegador con /data/events.json.
const CACHE = 'onda-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('onda-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

async function fromNetwork(request) {
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}
async function networkFirst(request) {
  try { return await fromNetwork(request); }
  catch (error) { return (await caches.match(request, {ignoreSearch: request.mode === 'navigate'})) || Promise.reject(error); }
}
async function staleWhileRevalidate(event) {
  const cached = await caches.match(event.request);
  const fresh = fromNetwork(event.request);
  if (cached) { event.waitUntil(fresh.catch(() => {})); return cached; }
  return fresh;
}

self.addEventListener('fetch', event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' || request.cache === 'no-cache' || request.cache === 'reload' || /\.(js|css)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
  } else if (url.pathname.startsWith('/data/')) {
    event.respondWith(caches.match(request).then(cached => cached || fromNetwork(request)));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});
