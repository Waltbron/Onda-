// ONDA · portero: responde 403 a los bots de IA y programas de copia que se identifican.
// No frena a quien se disfraza de navegador. Google, WhatsApp, redes y las herramientas de ONDA
// no están en la lista. Cada pedido que pasa por acá cuenta en Netlify (2 créditos cada 10.000).
// Si la función falla, el sitio sigue igual (onError: 'bypass').
export const BLOQUEADOS = /gptbot|oai-searchbot|claudebot|claude-searchbot|anthropic-ai|ccbot|perplexitybot|perplexity-user|bytespider|amazonbot|meta-externalagent|meta-externalfetcher|cohere-ai|cohere-training|diffbot|imagesiftbot|omgili|timpibot|youbot|ai2bot|duckassistbot|mistralai-user|scrapy|python-requests|python-urllib|python-httpx|aiohttp|go-http-client|libwww-perl|httrack|colly|curl\/|wget\//i;

export default function protegerBots(request) {
  if (!BLOQUEADOS.test(request.headers.get('user-agent') || '')) return;
  return new Response('ONDA: acceso automatizado no autorizado. Condiciones: https://enonda.app/condiciones/\n', {
    status: 403,
    headers: {'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store'},
  });
}

export const config = {
  path: '/*',
  // Fuera del portero: las reglas, los calendarios (los leen las apps de calendario) y los archivos sueltos.
  excludedPath: ['/robots.txt', '/llms.txt', '/sitemap.xml', '/condiciones', '/condiciones/*', '/lugar/*', '/e/*/calendario.ics',
    '/assets/*', '/vendor/*', '/*.css', '/*.js', '/*.svg', '/*.png', '/*.jpg', '/*.webp', '/*.woff2'],
  onError: 'bypass',
};
