// ONDA · guía corta «Fuegos de fin de año» (31/12/2026), en español, inglés y portugués.
// Páginas sueltas, sin scripts; solo la tipografía de ONDA, como las otras guías. Se arman a mano: node scripts/fuegos.mjs
// Datos verificados el 31/12/2026; las fuentes van al pie de cada página.
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'site');
const ORIGIN = 'https://enonda.app';
export const FUEGOS_SLUGS = {es: 'fuegos-fin-de-ano-punta-del-este', en: 'new-years-eve-fireworks-punta-del-este', pt: 'fogos-reveillon-punta-del-este'};

const FIESTAS = {tommy: '/e/redtickets-la-fiesta-punta-reveillon-2027-2026-12-31/', bang: '/e/redtickets-fin-de-ano-fuegos-big-bang-2026-12-31/'};
const FUENTES = [
  ['https://maldonado.gub.uy/noticias/intendente-destaca-medidas-adoptadas-fomentar-convivencia-respeto', 'Intendencia de Maldonado, 29/12/2026'],
  ['https://www.fmgente.com.uy/noticias/intendencia-lanzo-campana-para-fomentar-85205.html', 'FM Gente, 15/12/2026'],
  ['https://cadenadelmar.uy/eventos/punta-del-este-2026-fue-recibido-por-miles-con-fuegos-artificiales-drones-y-la-ciudad-desbordada-15890', 'Cadena del Mar, Año Nuevo 2026'],
  ['https://www.fmgente.com.uy/noticias/colapso-punta-este-vivio-comienzo-79183.html', 'FM Gente, 1/1/2026'],
  ['https://juntosenpunta.com/ano-nuevo-en-punta-del-este/', 'Juntos en Punta'],
  ['https://semanariolaprensa.com/confirmado-piriapolis-tendra-nuevamente-el-tradicional-baile-de-fin-de-ano-de-la-goleta-en-la-rambla/', 'Semanario La Prensa, 26/12/2026'],
  ['https://www.codesa.com.uy/2026/12/ano-nuevo-2027-ultimas-salidas-del-31.html', 'Codesa, horarios del 31'],
];

const T = {
  es: {lang: 'es-UY', label: 'ES', home: '/', title: 'Fuegos artificiales de fin de año en Punta del Este: dónde verlos · ONDA',
    desc: 'Esta noche, 31 de diciembre: dónde mirar los fuegos de medianoche en Punta del Este, cómo volver y qué tener en cuenta.',
    kicker: 'Guía ONDA · Esta noche, 31 de diciembre', h1: 'Fuegos de medianoche en el Este',
    lead: 'Este año no hay un show de la Intendencia: lo que se ilumine a las 12 lo ponen privados. La buena noticia es que el cielo se mira desde la costa, y la costa es de todos.',
    donde: 'Dónde mirar',
    spots: [
      ['Playa Mansa, por la rambla', 'El punto clásico', 'Frente a la bahía y con la mayor concentración de gente. El año pasado el show grande salió del parador OVO, en la parada 3½, a las 00:00, con drones al lado; lo más lleno fue entre las bajadas 1 y 5. Para este año no encontramos el anuncio de que se repita.'],
      ['Puerto y Península', 'Más tranquilo', 'Se ve la costa de los dos lados. Buena opción si ya estás en la Península y volvés caminando.'],
      ['Playa Brava, por Los Dedos', 'Más aire', 'Otra alternativa abierta al mar. Suele haber más viento.'],
    ],
    otrasT: '¿Y fuera de Punta?',
    otras: 'En La Barra, José Ignacio y Piriápolis no encontramos un show público de fuegos confirmado. En Piriápolis, el baile de fin de año de La Goleta sigue en la rambla después de la cena.',
    fiestasT: 'Fiestas pagas que anuncian fuegos',
    fiestas: [['tommy', 'La Fiesta Punta · Tommy Bistró', 'Playa Solanas, desde las 22:00. Entradas publicadas: USD 250 a 310.'], ['bang', 'Fin de año en Big Bang', 'Sauce de Portezuelo, cena desde las 21:30.']],
    antesT: 'Antes de salir',
    antes: [['Llegá antes de las 23:30', 'El año pasado la gente empezó a juntarse horas antes.'],
      ['Caminá si podés', 'El año pasado el tránsito colapsó y cerraron calles cerca de la Mansa; aflojó cerca de las 2:30.'],
      ['Pensá la vuelta', 'Los ómnibus de Codesa hacen hoy sus últimas salidas temprano (ninguna después de las 20:15) y el 1 no hay servicio. Los taxis escasean después de las 12.'],
      ['Si brindás, no manejes', 'En Uruguay el límite de alcohol al volante es cero.'],
      ['Llevá un abrigo liviano', 'Y lo que lleves a la playa, que vuelva con vos.']],
    piroT: 'Sobre la pirotecnia',
    piro: 'La Intendencia pide no usar pirotecnia con ruido: hace daño a personas, animales y ambiente. Es una campaña; no encontramos una prohibición departamental. Si tenés perro o gato, dejalo adentro y acompañado.',
    emerg: 'Emergencias: 911.', planes: 'Ver los planes de Año Nuevo', fuentesT: 'De dónde sale cada dato',
    nota: 'Verificado el 31/12/2026 por la tarde. Los shows privados pueden cambiar sin aviso.', switch: 'Idioma'},
  en: {lang: 'en', label: 'EN', home: '/en/', title: 'New Year’s Eve fireworks in Punta del Este: where to watch · ONDA',
    desc: 'Tonight, December 31: where to watch the midnight fireworks in Punta del Este, how to get back and what to keep in mind.',
    kicker: 'ONDA guide · Tonight, December 31', h1: 'Midnight fireworks in the East',
    lead: 'There is no city show this year: whatever lights up at midnight is privately run. The good news is that you watch the sky from the shore, and the shore belongs to everyone.',
    donde: 'Where to watch',
    spots: [
      ['Playa Mansa, along the rambla', 'The classic spot', 'Facing the bay, with the biggest crowds. Last year the main show was launched from the OVO beach club at stop 3½ at 00:00, with drones next to it; the busiest stretch was between beach accesses 1 and 5. We found no announcement that it returns this year.'],
      ['Harbour and Peninsula', 'Quieter', 'You can see the coast on both sides. A good pick if you are already on the Peninsula and walking home.'],
      ['Playa Brava, near The Fingers', 'More room to breathe', 'Another open-sea option. It is usually windier.'],
    ],
    otrasT: 'Outside Punta?',
    otras: 'We found no confirmed public fireworks show in La Barra, José Ignacio or Piriápolis. In Piriápolis, La Goleta’s New Year’s dance goes on along the rambla after dinner.',
    fiestasT: 'Ticketed parties that announce fireworks',
    fiestas: [['tommy', 'La Fiesta Punta · Tommy Bistró', 'Playa Solanas, from 22:00. Published tickets: USD 250 to 310.'], ['bang', 'New Year’s Eve at Big Bang', 'Sauce de Portezuelo, dinner from 21:30.']],
    antesT: 'Before you go',
    antes: [['Arrive before 23:30', 'Last year people started gathering hours earlier.'],
      ['Walk if you can', 'Last year traffic seized up and streets near the Mansa were closed; it eased around 2:30.'],
      ['Plan the way back', 'Codesa buses stop early today (no departures after 20:15) and there is no service on January 1. Taxis are scarce after midnight.'],
      ['If you drink, don’t drive', 'Uruguay’s legal alcohol limit for drivers is zero.'],
      ['Bring a light jacket', 'And take home whatever you bring to the beach.']],
    piroT: 'About fireworks and firecrackers',
    piro: 'The city government asks people not to use noisy fireworks: they harm people, animals and the environment. It is a campaign; we found no departmental ban. If you have a dog or cat, keep it indoors with company.',
    emerg: 'Emergencies: 911.', planes: 'See New Year’s plans (in Spanish)', fuentesT: 'Sources (in Spanish)',
    nota: 'Checked on the afternoon of December 31, 2026. Private shows can change without notice.', switch: 'Language'},
  pt: {lang: 'pt-BR', label: 'PT', home: '/pt/', title: 'Fogos de Réveillon em Punta del Este: onde assistir · ONDA',
    desc: 'Hoje, 31 de dezembro: onde ver os fogos da meia-noite em Punta del Este, como voltar e o que levar em conta.',
    kicker: 'Guia ONDA · Hoje, 31 de dezembro', h1: 'Fogos da meia-noite no Leste',
    lead: 'Este ano não há show da prefeitura: o que brilhar à meia-noite é de iniciativa privada. A boa notícia é que o céu se vê da orla, e a orla é de todos.',
    donde: 'Onde assistir',
    spots: [
      ['Playa Mansa, pela orla', 'O ponto clássico', 'De frente para a baía, onde se junta mais gente. No ano passado o show principal saiu do parador OVO, na parada 3½, à 00:00, com drones ao lado; o trecho mais cheio foi entre os acessos 1 e 5. Não encontramos anúncio de que se repita este ano.'],
      ['Porto e Península', 'Mais tranquilo', 'Dá para ver a costa dos dois lados. Boa opção se você já está na Península e volta a pé.'],
      ['Playa Brava, perto de Los Dedos', 'Mais espaço', 'Outra opção de frente para o mar aberto. Costuma ventar mais.'],
    ],
    otrasT: 'E fora de Punta?',
    otras: 'Em La Barra, José Ignacio e Piriápolis não encontramos um show público de fogos confirmado. Em Piriápolis, o baile de Réveillon da La Goleta continua na orla depois da ceia.',
    fiestasT: 'Festas pagas que anunciam fogos',
    fiestas: [['tommy', 'La Fiesta Punta · Tommy Bistró', 'Playa Solanas, a partir das 22:00. Ingressos publicados: USD 250 a 310.'], ['bang', 'Réveillon no Big Bang', 'Sauce de Portezuelo, jantar a partir das 21:30.']],
    antesT: 'Antes de sair',
    antes: [['Chegue antes das 23:30', 'No ano passado o público começou a se juntar horas antes.'],
      ['Vá a pé se puder', 'No ano passado o trânsito travou e fecharam ruas perto da Mansa; melhorou por volta das 2:30.'],
      ['Planeje a volta', 'Os ônibus da Codesa param cedo hoje (nenhuma saída depois das 20:15) e no dia 1 não há serviço. Táxi fica difícil depois da meia-noite.'],
      ['Se brindar, não dirija', 'No Uruguai o limite de álcool ao volante é zero.'],
      ['Leve um casaco leve', 'E o que levar para a praia, traga de volta.']],
    piroT: 'Sobre os fogos caseiros',
    piro: 'A prefeitura pede que não se usem fogos com estampido: fazem mal a pessoas, animais e ao ambiente. É uma campanha; não encontramos proibição departamental. Se você tem cachorro ou gato, deixe-o dentro de casa e acompanhado.',
    emerg: 'Emergências: 911.', planes: 'Ver os programas de Réveillon (em espanhol)', fuentesT: 'Fontes (em espanhol)',
    nota: 'Conferido na tarde de 31/12/2026. Shows privados podem mudar sem aviso.', switch: 'Idioma'},
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Tres estallidos de líneas finas, dibujados acá (sin imágenes).
const burst = (cx, cy, r, color, n) => Array.from({length: n}, (_, i) => {
  const a = i / n * 2 * Math.PI, k = i % 2 ? .72 : 1, p = f => [(cx + Math.cos(a) * r * f * k).toFixed(1), (cy + Math.sin(a) * r * f * k).toFixed(1)];
  const [x1, y1] = p(.28), [x2, y2] = p(1);
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}"/><circle cx="${x2}" cy="${y2}" r="1.6" fill="${color}" stroke="none"/>`;
}).join('');
export const CIELO = `<svg class="cielo" viewBox="0 0 400 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke-width="1.3" stroke-linecap="round">${burst(92, 80, 62, '#F76457', 22)}${burst(262, 66, 52, '#fff', 20)}${burst(345, 112, 34, '#FFB4AC', 16)}<path d="M0 156C50 146 100 166 150 156S250 146 300 156S375 164 400 156" stroke="#fff" opacity=".75"/><path d="M0 164C50 154 100 174 150 164S250 154 300 164S375 172 400 164" stroke="#F76457"/></g></svg>`;

const CSS = `*{box-sizing:border-box}body{margin:0;background:#fff;color:#131B2C;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}a{color:#2559D9}
header{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-bottom:1px solid #e3e6ee}.wm{font:400 30px/1 "DM Serif Display",Georgia,serif;letter-spacing:-.06em;color:#131B2C;text-decoration:none}
.langs a{font-size:12px;font-weight:700;padding:6px 8px;text-decoration:none;color:#131B2C;opacity:.6}.langs a[aria-current]{opacity:1;border-bottom:2px solid #F76457}
.hero{background:#1E47C4;color:#fff;padding:14px 20px 26px}.hero>div{max-width:640px;margin:0 auto}.cielo{display:block;width:100%;max-height:200px}
.kicker{margin:10px 0 6px;font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#FFD0CB}
h1{margin:0 0 10px;font:400 clamp(36px,10vw,54px)/1 "DM Serif Display",Georgia,serif;letter-spacing:-.02em}.lead{margin:0;font-size:17px}
main{max-width:640px;margin:0 auto;padding:6px 20px 30px}h2{font:400 26px/1.15 "DM Serif Display",Georgia,serif;margin:30px 0 4px}
ol,ul{list-style:none;margin:0;padding:0}li{padding:14px 0;border-bottom:1px solid #e3e6ee}li b{display:block}li p{margin:4px 0 0;font-size:15px;color:#3d4759}
.tag{display:block;font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#D6453A;margin-bottom:2px}
.piro{margin:10px 0 0;padding:2px 0 2px 14px;border-left:2px solid #F76457}
.cta{display:inline-block;margin:22px 0 0;padding:12px 20px;border-radius:999px;background:#2559D9;color:#fff;text-decoration:none;font-weight:700}
footer{max-width:640px;margin:0 auto;padding:16px 20px 30px;border-top:1px solid #e3e6ee;font-size:13px;color:#5b6475}footer li{border:0;padding:2px 0}`;

export function pagina(lang) {
  const t = T[lang], url = k => `${ORIGIN}/${FUEGOS_SLUGS[k]}/`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1E47C4">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url(lang)}">
${Object.keys(T).map(k => `<link rel="alternate" hreflang="${k}" href="${url(k)}">`).join('\n')}
<meta property="og:type" content="article">
<meta property="og:site_name" content="ONDA">
<meta property="og:url" content="${url(lang)}">
<meta property="og:title" content="${esc(t.h1)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:image" content="${ORIGIN}/assets/og-onda.jpg">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<style>${CSS}</style>
</head>
<body>
<header><a class="wm" href="${t.home}">ONDA</a><nav class="langs" aria-label="${t.switch}">${Object.keys(T).map(k => `<a href="/${FUEGOS_SLUGS[k]}/" hreflang="${k}"${k === lang ? ' aria-current="page"' : ''}>${T[k].label}</a>`).join('')}</nav></header>
<section class="hero"><div>${CIELO}<p class="kicker">${esc(t.kicker)}</p><h1>${esc(t.h1)}</h1><p class="lead">${esc(t.lead)}</p></div></section>
<main>
<h2>${esc(t.donde)}</h2>
<ol>${t.spots.map(([n, tag, d]) => `<li><span class="tag">${esc(tag)}</span><b>${esc(n)}</b><p>${esc(d)}</p></li>`).join('')}</ol>
<h2>${esc(t.otrasT)}</h2>
<p>${esc(t.otras)}</p>
<h2>${esc(t.fiestasT)}</h2>
<ul>${t.fiestas.map(([k, n, d]) => `<li><b><a href="${FIESTAS[k]}">${esc(n)}</a></b><p>${esc(d)}</p></li>`).join('')}</ul>
<h2>${esc(t.antesT)}</h2>
<ul>${t.antes.map(([n, d]) => `<li><b>${esc(n)}</b><p>${esc(d)}</p></li>`).join('')}</ul>
<h2>${esc(t.piroT)}</h2>
<p class="piro">${esc(t.piro)}</p>
<p><b>${esc(t.emerg)}</b></p>
<a class="cta" href="/ano-nuevo-punta-del-este/">${esc(t.planes)}</a>
</main>
<footer><p>${esc(t.nota)}</p><p><b>${esc(t.fuentesT)}</b></p><ul>${FUENTES.map(([u, n]) => `<li><a href="${esc(u)}" rel="noopener">${esc(n)}</a></li>`).join('')}</ul></footer>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const lang of Object.keys(T)) {
    const dir = path.join(SITE, FUEGOS_SLUGS[lang]);
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, 'index.html'), pagina(lang));
  }
  console.log('ONDA fuegos: 3 páginas');
}
