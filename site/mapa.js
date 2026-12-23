'use strict';
// ONDA · mapa por zona. Se baja recién cuando alguien toca «Mapa» (lo carga app.js junto con Leaflet, que vive en /vendor/leaflet/).
// Un punto por zona con la cantidad de planes que muestran los filtros de la agenda; tocar el punto filtra la agenda por esa zona.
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

  // counts: [[zona, cantidad], ...]; opts: {onPick(zona), label(zona, n), outside(lista)}
  function show(canvas, note, counts, opts) {
    const L = root.L;
    if (!map) {
      map = L.map(canvas, {zoomControl: true, scrollWheelZoom: false}).setView([-34.9, -54.95], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
      layer = L.layerGroup().addTo(map);
    }
    layer.clearLayers();
    const points = [], outside = [];
    for (const [zona, n] of counts) {
      const at = ZONAS[zona];
      if (!at) { outside.push([zona, n]); continue; }
      points.push(at);
      const icon = L.divIcon({className: 'map-pin-wrap', iconSize: null,
        html: `<span class="map-pin${zona === picked ? ' on' : ''}"><b>${n}</b><span>${esc(zona)}</span></span>`});
      L.marker(at, {icon, title: opts.label(zona, n), keyboard: true}).on('click', () => { picked = zona; opts.onPick(zona); }).addTo(layer);
    }
    note.textContent = outside.length ? opts.outside(outside) : '';
    note.hidden = !outside.length;
    setTimeout(() => {
      map.invalidateSize();
      if (points.length > 1) map.fitBounds(points, {padding: [28, 28], maxZoom: 12});
      else if (points.length) map.setView(points[0], 12);
    }, 0);
  }
  function clear() { picked = null; }
  root.ONDAMapa = Object.freeze({show, clear, zonas: Object.keys(ZONAS)});
})(globalThis);
