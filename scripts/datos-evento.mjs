// Datos estructurados de eventos para Google: precio y organizador solo cuando la fuente los da.
// Regla de ONDA: gratis es Gratis; sin dato es "Precio a confirmar". Nunca se inventa un monto.

const MONEDA = [
  [/^(USD|US\$|U\$S)$/i, 'USD'],
  [/^(UYU|\$U|\$)$/i, 'UYU'],
];

function moneda(simbolo) {
  for (const [re, code] of MONEDA) if (re.test(simbolo)) return code;
  return null;
}

// "1.800" → 1800; "1460" → 1460. Los puntos son separadores de miles.
function numero(txt) {
  const n = Number(String(txt).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Precio más bajo publicado en el texto de la fuente, con su moneda.
// Devuelve null si no hay un monto claro: sin moneda, aproximado, a consultar o con dos monedas.
export function precioDesdeTexto(cost) {
  const txt = String(cost || '');
  if (!txt || /aprox|a confirmar|consultar/i.test(txt)) return null;
  const montos = [];
  const re = /(USD|US\$|U\$S|UYU|\$U|\$)\s*(\d[\d.]*(?:,\d+)?)(?:\s*(?:–|-|a)\s*(\d[\d.]*(?:,\d+)?))?/gi;
  for (const m of txt.matchAll(re)) {
    const code = moneda(m[1]);
    const desde = numero(m[2]);
    if (code && desde) montos.push({code, price: desde});
  }
  if (!montos.length) return null;
  const monedas = new Set(montos.map(m => m.code));
  if (monedas.size > 1) return null;
  return {price: Math.min(...montos.map(m => m.price)), priceCurrency: montos[0].code};
}

// Precio para la oferta: primero los campos de la fuente, después el texto publicado.
// Solo para planes pagos; los mixtos (parte gratis, parte paga) quedan sin monto.
export function precioDeOferta(e) {
  if (e.priceTier !== 'pago') return null;
  const amount = Number(e.priceAmount);
  const code = String(e.priceCurrency || '').toUpperCase();
  if (Number.isFinite(amount) && amount > 0 && /^(UYU|USD|ARS|BRL)$/.test(code)) return {price: amount, priceCurrency: code};
  return precioDesdeTexto(e.cost);
}

// Organizador solo cuando se sabe: la agenda propia del MACA o el sitio del organizador que da la fuente.
export function organizadorDe(e) {
  if (/^MACA\b/.test(e.sourceName || '')) {
    // La web del museo es la misma que usan las fichas de su agenda oficial (macamuseo.org).
    return {'@type': 'Organization', name: 'MACA · Museo de Arte Contemporáneo Atchugarry', url: 'https://macamuseo.org/'};
  }
  const url = typeof e.organizerUrl === 'string' && /^https:\/\/[^\s<>"']+$/i.test(e.organizerUrl) ? e.organizerUrl : null;
  if (url) return {'@type': 'Organization', name: new URL(url).hostname.replace(/^www\./, ''), url};
  return null;
}
