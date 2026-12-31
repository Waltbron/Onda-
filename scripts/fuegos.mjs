// ONDA · guía corta «Fuegos de fin de año» (31/12/2026), en español, inglés y portugués.
// Mismo lenguaje que «La playa hoy»: cabecera y teclas de estación, papel, línea fina, día y noche.
// Se arman a mano: node scripts/fuegos.mjs
// Datos verificados el 31/12/2026; las fuentes van al pie de cada página.
import fs from 'node:fs';
import path from 'node:path';
import {LANGS} from './idiomas-textos.mjs';
import {estacionHead, estacionHeader} from './estaciones.mjs';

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
    kicker: 'Esta noche · 31 de diciembre', h1: 'Fuegos de medianoche en el Este',
    lead: 'A las 12, mirá hacia el agua. Este año no hay show de la Intendencia: lo que se encienda lo ponen privados, y el cielo es de todos.',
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
    kicker: 'Tonight · December 31', h1: 'Midnight fireworks in the East',
    lead: 'At midnight, look toward the water. There is no city show this year: whatever lights up is privately run, and the sky belongs to everyone.',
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
    kicker: 'Hoje · 31 de dezembro', h1: 'Fogos da meia-noite no Leste',
    lead: 'À meia-noite, olhe para a água. Este ano não há show da prefeitura: o que acender é de iniciativa privada, e o céu é de todos.',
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
const n1 = x => x.toFixed(1);
// El color va como atributo (por si no carga el estilo) y la clase lo cambia en modo noche.
const COLOR = {fa: '#2559d9', fc: '#f76457'};
const linea = (d, clase, ancho = 1.1) => `<path class="${clase}" stroke="${COLOR[clase]}" d="${d}" stroke-width="${ancho}"/>`;
// Un fuego: hebras finas que se abren y caen apenas, como se ven de verdad. Cada una termina en un punto.
function fuego(cx, cy, r, clase, n, giro = 0) {
  return Array.from({length: n}, (_, i) => {
    const a = (i + giro) / n * 2 * Math.PI, k = [1, .78, .9][i % 3];
    const x1 = cx + Math.cos(a) * r * .2, y1 = cy + Math.sin(a) * r * .2;
    const x2 = cx + Math.cos(a) * r * k, y2 = cy + Math.sin(a) * r * k + r * .26 * k;
    const qx = cx + Math.cos(a) * r * k * .72, qy = cy + Math.sin(a) * r * k * .72 - r * .02;
    return linea(`M${n1(x1)} ${n1(y1)}Q${n1(qx)} ${n1(qy)} ${n1(x2)} ${n1(y2)}`, clase, .9) + `<circle class="${clase}-p" fill="${COLOR[clase]}" cx="${n1(x2)}" cy="${n1(y2 + 2.6)}" r=".9"/>`;
  }).join('');
}
const agua = (y, clase, x = 0, l = 360) => linea(`M${x} ${y}c15-3 30 3 45 0s30-3 45 0 30 3 45 0 30-3 45 0 30 3 45 0 30-3 45 0 30 3 45 0 30-3 45 0`, clase, .9);
// La escena: la bahía con la península y su faro, un velero y tres fuegos. Dibujo propio, solo líneas.
export const CIELO = `<svg class="cielo" viewBox="0 0 360 236" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
${fuego(104, 74, 56, 'fc', 21)}${fuego(225, 52, 42, 'fa', 17, .5)}${fuego(289, 108, 27, 'fc', 13)}
<path class="fc sube" stroke="#f76457" d="M112 186C110 160 106 132 104 104" stroke-width=".9" stroke-dasharray="1 6"/>
${linea('M0 188H206', 'fa', 1)}${linea('M206 188C224 186 232 178 246 178H262V170H270V178H278V166H290V178H300V172H312V178C330 178 344 184 360 188', 'fa', 1.1)}
${linea('M320 178L323 142H331L334 178M321 142H333M323 142V135H331V142M322 135Q327 128 332 135M327 128V123M324 160H330', 'fa', 1.1)}
${linea('M46 183H78L72 191H53ZM62 183V152M62 154C72 164 76 172 77 180H62M59 160C54 167 50 173 49 180H59', 'fa', 1.1)}
${linea('M90 200h28M97 209h15M214 198h22M222 206h9M282 197h15', 'fc', .9)}${agua(218, 'fa')}${agua(230, 'fc', -20)}
</g></svg>`;
const ICONOS = [
  // Mansa: agua quieta y un destello encima.
  linea('M8 34h32M12 40h24', 'fa', 1.2) + linea('M24 8v7M24 23v5M14 18h6M28 18h7M18 12l3 3M27 21l3 3M30 12l-3 3M21 21l-3 3', 'fc', 1.1),
  // Puerto: un velero.
  linea('M10 34h28l-5 7H15ZM24 34V8M24 10c8 8 11 15 12 21H24M21 16c-4 5-7 10-8 15h8', 'fa', 1.2),
  // Brava: viento y mar movido.
  linea('M8 14h22c6 0 6-8 1-8M8 21h29c6 0 6 8 0 8', 'fc', 1.1) + linea('M6 38c4-7 10-7 13-2 2 3 5 3 6 0 4-7 10-7 13-2l4 4', 'fa', 1.2),
];
const icono = i => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${ICONOS[i]}</g></svg>`;
const OLAS = `<svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke-width="1.4" vector-effect="non-scaling-stroke" d="M0 19c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg>`;

const CSS = `.fu .g-main{padding-top:0}
.fu-firma{display:flex;justify-content:center;align-items:center;gap:7px;margin:18px 0 0;font-size:11px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;color:var(--cobalt)}
.fu-firma img{width:18px;height:18px;border-radius:50%}
.cielo{display:block;width:100%;max-width:520px;margin:2px auto 0;height:auto}
.fa{stroke:var(--cobalt)}.fc{stroke:var(--accent)}circle.fa-p{fill:var(--cobalt)}circle.fc-p{fill:var(--accent)}
.estacion.fu h1{margin:14px 0 10px;text-align:center;font:400 clamp(38px,11vw,56px)/1.02 "DM Serif Display",Georgia,serif;letter-spacing:-.8px;text-wrap:balance}
.fu .lead{max-width:34ch;margin:0 auto;text-align:center;font-size:16px;color:var(--quiet)}
.estacion.fu .g-main h2{margin:36px 0 2px;padding:0 0 8px;border-bottom:1px solid var(--ink);font:400 25px/1.15 "DM Serif Display",Georgia,serif}
.fu ol,.fu ul{list-style:none;margin:0;padding:0}
.sitio{display:grid;grid-template-columns:48px minmax(0,1fr);gap:14px;padding:18px 0;border-bottom:1px solid var(--line)}
.ico{width:48px;height:48px}
.sitio small{display:block;font-size:10.5px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:var(--accent)}
.sitio b,.fiesta a{display:block;font:400 21px/1.2 "DM Serif Display",Georgia,serif}
.sitio p,.fiesta p{margin:5px 0 0;font-size:14.5px;line-height:1.5;color:var(--quiet)}
.otras{margin:12px 0 0;font-size:15px;line-height:1.55;color:var(--quiet)}
.fiesta{padding:14px 0;border-bottom:1px solid var(--line)}.estacion.fu .g-main .fiesta a{color:var(--ink);text-decoration:none}
.antes li{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;padding:13px 0;border-bottom:1px solid var(--line);font-size:14.5px;line-height:1.45}
.antes b{font-size:13.5px;color:var(--cobalt);line-height:1.5}
.fu .onda-caja{margin-top:28px}.fu .onda-caja p{margin:0;font-size:14.5px;line-height:1.5}
.fu .onda-caja .emerg{margin-top:8px;font-weight:800}
.fu details{margin-top:24px;font-size:13px;color:var(--quiet)}.fu summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}
.fu details li{padding:3px 0}`;

export function pagina(lang) {
  const t = T[lang], L = LANGS[lang], url = k => `${ORIGIN}/${FUEGOS_SLUGS[k]}/`;
  const langNav = Object.keys(T).map(k => `<a href="/${FUEGOS_SLUGS[k]}/" hreflang="${k}" lang="${LANGS[k].htmlLang}"${k === lang ? ' aria-current="page"' : ''}>${T[k].label}</a>`).join('');
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FAF7EF">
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
<link rel="stylesheet" href="/guias.css?v=pl6a">
${estacionHead()}<style>${CSS}</style>
</head>
<body class="estacion g-playa fu">
${estacionHeader({lang, L, homeLabel: 'ONDA', langNav, switchLabel: t.switch, actual: null, hrefDe: x => `/${L.guides?.[x.kind]?.slug || x.slug}/`})}<main class="g-main">
<p class="fu-firma"><img src="/favicon.svg" alt="" width="18" height="18"><span>${esc(t.kicker)}</span></p>
${CIELO}
<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.lead)}</p>
<h2>${esc(t.donde)}</h2>
<ol>${t.spots.map(([n, tag, d], i) => `<li class="sitio">${icono(i)}<div><small>${esc(tag)}</small><b>${esc(n)}</b><p>${esc(d)}</p></div></li>`).join('')}</ol>
<h2>${esc(t.otrasT)}</h2>
<p class="otras">${esc(t.otras)}</p>
<h2>${esc(t.fiestasT)}</h2>
<ul>${t.fiestas.map(([k, n, d]) => `<li class="fiesta"><a href="${FIESTAS[k]}">${esc(n)}</a><p>${esc(d)}</p></li>`).join('')}</ul>
<h2>${esc(t.antesT)}</h2>
<ul class="antes">${t.antes.map(([n, d]) => `<li><b>${esc(n)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
<aside class="onda-caja"><p class="o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18"><span>${esc(t.piroT)}</span></p><p>${esc(t.piro)}</p><p class="emerg">${esc(t.emerg)}</p>${OLAS}</aside>
<p class="cta"><a href="/ano-nuevo-punta-del-este/">${esc(t.planes)}</a></p>
<details><summary>${esc(t.fuentesT)}</summary><p>${esc(t.nota)}</p><ul>${FUENTES.map(([u, n]) => `<li><a href="${esc(u)}" rel="noopener">${esc(n)}</a></li>`).join('')}</ul></details>
</main>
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

// Destaque en la portada, hasta la 1:00 del 1/1 en Uruguay (04:00 UTC): se va solo en el teléfono.
// Se pegó en site/index.html; los textos en inglés y portugués están en scripts/idiomas-textos.mjs.
export function destaque() {
  const dibujo = `<svg viewBox="0 0 96 80" aria-hidden="true"><g fill="none" stroke-linecap="round">${fuego(34, 30, 27, 'fc', 15)}${fuego(72, 24, 18, 'fa', 11, .5)}${linea('M4 70c11-4 22 4 33 0s22-4 33 0 15 3 22 0', 'fa', 1)}${linea('M4 76c11-4 22 4 33 0s22-4 33 0 15 3 22 0', 'fc', 1)}</g></svg>`;
  return `<aside class="fuegos-hoy" id="fuegos-hoy">
      <style>.fuegos-hoy{max-width:828px;margin:10px 16px 0;border:1.5px solid var(--accent,#f76457);border-radius:16px;background:var(--boton,#fffdf8)}@media(min-width:861px){.fuegos-hoy{margin-inline:auto}}.fuegos-hoy a{display:flex;align-items:center;gap:12px;padding:12px 14px;color:var(--ink,#131b2c);text-decoration:none}.fuegos-hoy svg{flex:none;width:86px;height:72px}.fuegos-hoy .fa{stroke:var(--cobalt,#2559d9)}.fuegos-hoy .fc{stroke:var(--accent,#f76457)}.fuegos-hoy circle.fa-p{stroke:none;fill:var(--cobalt,#2559d9)}.fuegos-hoy circle.fc-p{stroke:none;fill:var(--accent,#f76457)}.fuegos-hoy small{display:block;font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:var(--accent,#f76457)}.fuegos-hoy strong{display:block;margin:2px 0;font:400 22px/1.15 "DM Serif Display",Georgia,serif}.fuegos-hoy span span{font-size:13.5px;font-weight:700;color:var(--cobalt,#2559d9)}</style>
      <a href="/fuegos-fin-de-ano-punta-del-este/">${dibujo}<span><small>Esta noche, a las 12</small><strong>Fuegos de medianoche</strong><span>Dónde mirarlos →</span></span></a>
    </aside>
    <script>(function(){var f=document.getElementById('fuegos-hoy');function q(){if(Date.now()>=Date.UTC(2027,0,1,4))f.remove()}q();setInterval(q,60000)})()</script>`;
}
