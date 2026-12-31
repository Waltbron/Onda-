'use strict';
// ONDA · mapa por zona. Se baja recién cuando alguien toca «Mapa» (lo carga app.js junto con Leaflet, que vive en /vendor/leaflet/).
// Un punto por zona con la cantidad de planes que muestran los filtros de la agenda, y la misma lista en botones abajo; tocar uno filtra la agenda por esa zona.
// Puntos aproximados al centro de cada localidad: alcanzan para ubicarse, la dirección exacta sigue en «Cómo llegar» de cada ficha.
(function (root) {
  const ZONAS = {
    'Punta del Este': [-34.9620, -54.9450], 'Maldonado': [-34.9087, -54.9582], 'La Barra': [-34.9139, -54.8636],
    'Manantiales': [-34.8956, -54.8224], 'José Ignacio': [-34.8445, -54.6347], 'Punta Ballena': [-34.9095, -55.0458],
    'Piriápolis': [-34.8664, -55.2742], 'San Carlos': [-34.7912, -54.9183], 'Sauce de Portezuelo': [-34.8475, -55.1120],
    'Pueblo Edén': [-34.6386, -55.0083], 'Garzón': [-34.6022, -54.5517], 'Rocha': [-34.4833, -54.3333], 'La Paloma': [-34.6625, -54.1630]
  };
  let map = null, layer = null, picked = null;
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Vista inicial: la costa de Piriápolis a José Ignacio, donde está casi toda la agenda. Lo que queda afuera igual sale en la lista de zonas.
  const COSTA = [[-34.99, -55.30], [-34.77, -54.60]];
  // counts: [[zona, cantidad], ...]; list: contenedor de los botones de zona; opts: {onPick(zona), label(zona, n)}
  function show(canvas, list, counts, opts) {
    const L = root.L;
    if (!map) {
      map = L.map(canvas, {zoomControl: true, scrollWheelZoom: false});
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
      layer = L.layerGroup().addTo(map);
      map.fitBounds(COSTA);
      list.addEventListener('click', ev => { const b = ev.target.closest('[data-zona]'); if (b) pick(b.dataset.zona, opts); });
    }
    layer.clearLayers();
    for (const [zona, n] of counts) {
      const at = ZONAS[zona];
      if (!at) continue;
      const on = zona === picked;
      const icon = L.divIcon({className: 'map-pin-wrap', iconSize: null,
        html: `<span class="map-pin${on ? ' on' : ''}"><b>${n}</b>${on ? `<span>${esc(zona)}</span>` : ''}</span>`});
      L.marker(at, {icon, title: opts.label(zona, n), alt: opts.label(zona, n), keyboard: true, zIndexOffset: on ? 1000 : n})
        .on('click', () => pick(zona, opts)).addTo(layer);
    }
    list.innerHTML = counts.map(([zona, n]) => `<button type="button" class="map-zone${zona === picked ? ' on' : ''}" data-zona="${esc(zona)}" aria-pressed="${zona === picked}">${esc(zona)} <b>${n}</b></button>`).join('');
    setTimeout(() => map.invalidateSize(), 0);
  }
  function pick(zona, opts) { picked = zona; opts.onPick(zona); }
  function clear() { picked = null; }
  root.ONDAMapa = Object.freeze({show, clear, zonas: Object.keys(ZONAS)});
})(globalThis);
