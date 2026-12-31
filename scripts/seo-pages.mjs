// ONDA · páginas para buscadores: hoy, este finde, planes gratis, agenda completa y Año Nuevo, más el sitemap.
// Sin dependencias ni llamadas a servidores: HTML estático armado desde site/data/events.json.
// El filtro vive en site/guias.js: el mismo código arma este HTML y, en el teléfono, rehace la lista del día.
//   node scripts/seo-pages.mjs [--today=AAAA-MM-DD]
import fs from 'node:fs';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {INDEXAR_EN_GOOGLE} from './indexacion.mjs';
import {LANGS} from './idiomas-textos.mjs';
import {CLEACH, CLEACH_LOGO, ETIQUETAS, FUENTES, PLAYAS, PLANES, CUIDADO, GUARDAVIDAS, HISTORIAS, FOTOS, FOTO_ZONA, FOTO_PLAYA, FOTO_PLAN} from './playas.mjs';
import {PLAYAS_TX} from './playas-textos.mjs';
import {estacionDe, estacionHead, estacionHeader} from './estaciones.mjs';
import {FUEGOS_SLUGS} from './fuegos.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');
const ORIGIN = 'https://enonda.app';
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/;

const arg = process.argv.find(a => a.startsWith('--today='));
const TODAY = arg ? arg.slice(8) : new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Montevideo'}).format(new Date());

const events = JSON.parse(fs.readFileSync(path.join(SITE, 'data/events.json'), 'utf8'));
// Paquete de textos de cada idioma (site/i18n/en.js, pt.js): va copiado dentro de la página y arma la lista en ese idioma.
const packSource = lang => lang === 'es' ? '' : fs.readFileSync(path.join(SITE, 'i18n', lang + '.js'), 'utf8')
  .split('\n').filter(l => !l.startsWith('//')).join('\n').trim();
const guiasFor = lang => {
  const ctx = {URL, URLSearchParams}; ctx.globalThis = ctx; // share.js usa URL para armar los enlaces
  if (lang !== 'es') runInNewContext(packSource(lang), ctx);
  // site/share.js arma el enlace de Google Calendar y el mensaje de WhatsApp de cada show del festival.
  runInNewContext(fs.readFileSync(path.join(SITE, 'share.js'), 'utf8'), ctx);
  runInNewContext(fs.readFileSync(path.join(SITE, 'guias.js'), 'utf8'), ctx);
  return ctx.ONDAGuias;
};
const G = guiasFor('es');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Imagen y créditos de la portada del festival, iguales en los tres idiomas.
const FEST_HERO = {img: '/assets/festival/medio-y-medio-escenario.webp', img720: '/assets/festival/medio-y-medio-escenario-720.webp',
  width: 1296, height: 864, creditUrl: 'https://www.medioymedio.com/shows'};

// Hoy llueve: la marca de cada lugar (bajo techo o al aire libre). Los planes nuevos la heredan solos.
export const LUGARES_TECHO = JSON.parse(fs.readFileSync(new URL('../data/lugares-techo.json', import.meta.url), 'utf8'));
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export const GUIDES = [
  {slug: 'que-hacer-hoy-punta-del-este', kind: 'hoy', nav: 'Hoy', h1: 'Qué hacer hoy en Punta del Este',
    title: 'Qué hacer hoy en Punta del Este y alrededores · ONDA',
    lead: 'Recitales, ferias, deporte, cultura y fiestas de hoy y de los próximos días en Punta del Este, Maldonado, La Barra, Punta Ballena, Piriápolis y José Ignacio.',
    empty: 'Por ahora no tenemos planes cargados para hoy. Mirá la agenda completa para los próximos días.'},
  {slug: 'que-hacer-este-finde-maldonado-punta-del-este', kind: 'finde', nav: 'Este finde', h1: 'Qué hacer este finde en Maldonado y Punta del Este',
    title: 'Qué hacer este finde en Maldonado y Punta del Este · ONDA',
    lead: 'Planes de viernes a domingo en Maldonado, Punta del Este y alrededores: música, fiestas, cultura, deporte y propuestas gratis, con fecha, lugar y fuente.',
    empty: 'Todavía no hay planes cargados para el finde. Mirá la agenda completa.'},
  {slug: 'planes-gratis-maldonado', kind: 'gratis', nav: 'Gratis', h1: 'Planes gratis en Maldonado',
    title: 'Planes gratis en Maldonado y Punta del Este · ONDA',
    lead: 'Eventos y actividades gratis en el departamento de Maldonado: Punta del Este, Maldonado, San Carlos, Piriápolis y más. Algunos piden reserva; está indicado en la fuente.',
    empty: 'Ahora no tenemos planes gratis cargados. Mirá la agenda completa.'},
  {slug: 'que-hacer-si-llueve-punta-del-este', kind: 'lluvia', nav: 'Si llueve', h1: 'Qué hacer si llueve en Punta del Este',
    title: 'Qué hacer si llueve en Punta del Este: planes bajo techo · ONDA',
    lead: 'Planes bajo techo para hoy y las próximas dos semanas en Punta del Este y Maldonado: teatro, cine, museos, salas y shows en lugares cerrados, con fecha, lugar y fuente.',
    empty: 'Por ahora no hay planes bajo techo cargados. Mirá la agenda completa.'},
  {slug: 'agenda-punta-del-este-maldonado', kind: 'agenda', nav: 'Agenda', h1: 'Agenda de eventos en Punta del Este y Maldonado',
    title: 'Agenda de eventos en Punta del Este y Maldonado · ONDA',
    lead: 'Todos los planes vigentes de la temporada en Punta del Este, Maldonado, La Barra, José Ignacio, Punta Ballena, Piriápolis y San Carlos, día por día, con lugar, precio y fuente.',
    empty: 'Por ahora no hay planes cargados. Volvé pronto.'},
  newYearGuide(G.newYear(TODAY).year),
  festivalGuide(),
  beachGuide(),
  candlelightGuide(),
];

// La playa: el estado del mar de cada playa lo muestra Cleach (cleach.app, solo enlaces: no copiamos sus datos).
// El pique de cada playa, sus etiquetas y sus fuentes viven en scripts/playas.mjs; el amanecer y el atardecer
// los calcula site/guias.js; los planes salen de la agenda (paradores, beach houses, sunsets).
function beachGuide() {
  return {slug: 'playas-punta-del-este', kind: 'playa', nav: 'Playa', h1: 'La playa en Punta del Este',
    title: 'Playas de Punta del Este: el pique de cada una, estado del mar y atardecer · ONDA',
    lead: 'El pique de cada playa de Punta del Este, La Barra, José Ignacio, Punta Ballena y Piriápolis: dónde el agua es calma, dónde hay surf, dónde ir con perro o con silla anfibia, a qué hora sale y se pone el sol, y los planes frente al mar.',
    empty: 'Por ahora no hay planes de playa cargados. Mirá la agenda completa.',
    intro: (ref, lang) => beachIntro(ref, lang)};
}
// Textos fijos de la guía de playas en español; en inglés y portugués salen de scripts/playas-textos.mjs.
const PLAYA_ES = {kicker: 'Guía ONDA · Verano en el Este', fotosTexto: 'Las fotos son de Wikimedia Commons, con licencia libre; cada una lleva su autor y su licencia al pie. Las recortamos y las achicamos para que la página cargue rápido.', por: 'Estado del mar por', mar: 'Antes de salir, mirá en Cleach las olas, el viento, la temperatura, el índice UV y los avisos de la gente, playa por playa.',
  boton: 'Ver las playas en Cleach', amanece: 'Amanece', sePone: 'Se pone', nota: 'En la Mansa, Solanas y Punta Ballena el sol cae sobre el agua.',
  planes: 'Planes con el mar de fondo', hoy: 'Hoy', cerca: 'cerca de las', fuente: 'Fuente', leidos: 'Precios y horarios leídos el 21/12/2026.',
  piques: 'El pique de cada playa', todas: 'Todas', filtro: 'Filtrar playas', marHoy: 'Mar hoy', marHoyEn: 'Mar hoy en Cleach:',
  agenda: 'En la agenda', historia: 'La historia', fuentes: 'De dónde sale cada dato',
  fuentesTexto: 'El estado del mar de cada día lo mide Cleach. Lo demás lo revisamos el 21 de diciembre de 2026; las zonas para perros y la playa accesible pueden cambiar cada verano. Guardavidas:',
  planesPlaya: 'Planes de playa y atardecer',
  elegir: '¿Qué playa te queda mejor hoy?', elegirAyuda: 'Elegí qué buscás y te mostramos dónde ir. Antes de salir, mirá cómo está el mar en Cleach.',
  sugeridas: 'Para eso, te sugerimos', verTodas: 'Ver todas las playas con eso', cuidado: 'Cuidemos la playa',
  cuidadoAyuda: 'La playa es de todos y la vamos a seguir usando. Cinco cosas simples que hacen la diferencia.',
  noct: 'Esta noche, el mar se prende', noctCon: 'Con', noctTexto: 'Algunas olas brillan azul en la oscuridad. Mirá dónde vieron noctilucas en el mapa colaborativo de NoctilucasUY. Gratis.',
  luz: 'La última luz', luzSale: 'Amanecer', luzPuesta: 'Puesta del sol', luzManana: 'Mañana', luzDias: 'Próximos días',
  diaKicker: 'La guía del verano', diaT: 'Un día de playa, de punta a punta', diaCierre: 'Entrás a ONDA y tenés el día armado.',
  diaPasos: [['Mañana', 'Mirá cómo está el mar'], ['Mediodía', 'Elegí tu playa'], ['Tarde', 'Al agua con una tabla'], ['Atardecer', 'Esperá la última luz'], ['Noche', 'Elegí el plan de la noche']],
  salKicker: 'En la Mansa, a vela', salT: '¿Y si hoy salís a navegar?', salTexto: 'En la parada 18 de la Mansa hay un club de playa con escuela de vela y remo. Seis maneras de pasar el día en el agua:', salPuntos: [['Vela', 'clases y salidas en velero'], ['Catamaranes', 'paseos en el agua'], ['Kayak y tablas', 'alquiler en la playa'], ['SUP yoga', 'yoga sobre la tabla'], ['Sailing Camp', 'campamento de verano'], ['Guardería', 'para dejar tu barco o tabla']], salWa: 'Escribiles por WhatsApp', salIg: 'Su Instagram', salFirma: 'Vení, salí al agua con Sailing Punta del Este.',
  depKicker: 'Deporte en la arena', depNombre: 'Playa Deportiva · parada 9 de la Mansa', depT: '¿Armamos un partido?', depTexto: 'En la parada 9 de la Mansa la arena se vuelve cancha. La Intendencia arma ahí un centro de deportes al aire libre, con profes, que abre todos los días de 8 a 21: llegás, te sumás a una clase o armás el partido con lo que haya.', depPuntos: [['Beach vóley', 'canchas en la arena'], ['Fútbol y handball', 'en versión playa'], ['Beach tennis', 'paleta y arena'], ['Zumba y funcional', 'clases con profes'], ['Kayak y nado', 'travesías en el mar'], ['De noche', 'canchas con luz']], depNota: 'El 9 de enero llega acá la primera travesía a nado del verano, desde la Isla Gorriti. El verano pasado funcionó del 2 de enero al 1 de marzo, así que confirmá en la playa antes de ir.', depBoton: 'Ver en la Intendencia', depFuente: 'Fuente: Intendencia de Maldonado y Punta News, temporada 2026.',
  perKicker: 'Con tu perro', perT: '¿Vas con tu perro a la playa?', perTexto: 'Se puede, pero no en cualquier lado: la Intendencia marca zonas habilitadas, y ahí tu perro baja a la arena con collar y correa.', perBoton: 'Ver dónde se puede', perLista: [['Punta del Este', 'Mansa, paradas 39 y 40; Brava, paradas 25, 26 y 27'], ['Balneario Buenos Aires', 'calles 13 a 20'], ['Piriápolis', 'rambla de los Argentinos, entre Artigas y Julián Laguna'], ['Solís', 'en las desembocaduras de los arroyos Espinas y Las Flores']], perTip: 'En verano, evitá las horas de calor, llevale agua y nunca lo dejes en el auto.', perFuente: 'Fuente: Intendencia de Maldonado',
  tideKicker: 'Para hacer en el agua', tideT: '¿Te pinta surfear?', tideTexto: 'En Tidespots alquilás tablas de surf y paddle de otros surfistas: las buscás en el mapa y coordinás por chat con quien la alquila.', tideBoton: 'Explorar Tidespots', tideNota: 'Vení, buscá tu tabla con Tidespots: el botón te lleva a su web.',
  cleKicker: 'Antes de salir', cleFirma: 'Vení, mirá cómo está la playa con',
  cleachT: '¿Bandera roja o mar planchado?', cleachTexto: 'Vos elegís el plan; Cleach te cuenta cómo está el mar antes de salir, playa por playa.',
  cleachDatos: ['Olas', 'Viento', 'Temperatura', 'Índice UV', 'Avisos de la gente'], cleachTip: 'En su mapa aparecen los avisos recientes de la gente, como bandera roja o mucho viento.',
  cleachMapa: 'Ver el mapa de playas', cleachUy: 'Playas de Uruguay',
  noctTip: 'Para verlas: playa oscura, lejos de la rambla, y unos minutos sin mirar la pantalla.', noctBoton: 'Ver el mapa de hoy', noctGuia: 'Cómo y cuándo verlas', noctGuiaUrl: 'https://noctilucasuy.com/bioluminiscencia-uruguay.html'};
const PLAYA_EXTRA = {
  en: {kicker: 'ONDA guide · Summer in the East', fotosTexto: 'Photos come from Wikimedia Commons under free licenses; each one shows its author and license. We cropped and resized them so the page loads fast.', elegir: 'Which beach suits you today?', elegirAyuda: 'Pick what you are after and we show you where to go. Before you leave, check the sea on Cleach.',
    sugeridas: 'For that, we suggest', verTodas: 'See every beach with that', cuidado: 'Take care of the beach',
    cuidadoAyuda: 'The beach belongs to everyone and we will keep using it. Five simple things that make a difference.',
    noct: 'Tonight, the sea lights up', noctCon: 'With', noctTexto: 'Some waves glow blue in the dark. See where people spotted noctilucas on the NoctilucasUY community map. Free.',
    luz: 'The last light', luzSale: 'Sunrise', luzPuesta: 'Sunset', luzManana: 'Tomorrow', luzDias: 'Next days',
    diaKicker: 'The summer guide', diaT: 'A beach day, start to finish', diaCierre: 'Open ONDA and your day is sorted.',
    diaPasos: [['Morning', 'Check the sea'], ['Midday', 'Pick your beach'], ['Afternoon', 'Into the water with a board'], ['Sunset', 'Catch the last light'], ['Night', 'Choose tonight\'s plan']],
    salKicker: 'Sailing on the Mansa', salT: 'Fancy a sail today?', salTexto: 'At stop 18 on Playa Mansa there\'s a beach club with a sailing and rowing school. Six ways to spend the day on the water:', salPuntos: [['Sailing', 'lessons and sailboat outings'], ['Catamarans', 'trips on the water'], ['Kayaks and boards', 'rentals on the beach'], ['SUP yoga', 'yoga on the board'], ['Sailing Camp', 'summer camp'], ['Boat storage', 'a spot for your boat or board']], salWa: 'Message them on WhatsApp', salIg: 'Their Instagram', salFirma: 'Come out on the water with Sailing Punta del Este.',
    depKicker: 'Sport on the sand', depNombre: 'Playa Deportiva · stop 9 on the Mansa', depT: 'Up for a game?', depTexto: 'At stop 9 on Playa Mansa the sand turns into a court. The city runs an open-air sports area there, with coaches, open every day from 8 am to 9 pm: just show up, join a class or start a game with whoever is around.', depPuntos: [['Beach volleyball', 'courts on the sand'], ['Football and handball', 'beach style'], ['Beach tennis', 'paddle and sand'], ['Zumba and fitness', 'classes with coaches'], ['Kayak and swims', 'open-sea crossings'], ['At night', 'lit courts']], depNota: 'On January 9 the first open-water swim of the summer finishes here, from Isla Gorriti. Last summer it ran from January 2 to March 1, so check at the beach before you go.', depBoton: 'See the city\'s page', depFuente: 'Source: Intendencia de Maldonado and Punta News, 2026 season.',
    perKicker: 'With your dog', perT: 'Taking your dog to the beach?', perTexto: 'You can, but not just anywhere: the city marks dog-friendly zones, and there your dog goes on the sand with a collar and leash.', perBoton: 'See where you can go', perLista: [['Punta del Este', 'Mansa, stops 39 and 40; Brava, stops 25, 26 and 27'], ['Balneario Buenos Aires', 'streets 13 to 20'], ['Piriápolis', 'Rambla de los Argentinos, between Artigas and Julián Laguna'], ['Solís', 'where the Espinas and Las Flores streams meet the sea']], perTip: 'In summer, avoid the hottest hours, bring water and never leave your dog in the car.', perFuente: 'Source: Intendencia de Maldonado',
    tideKicker: 'For time in the water', tideT: 'Up for a surf?', tideTexto: 'On Tidespots you rent surf and paddle boards from other surfers: find one on the map and arrange it by chat with the owner.', tideBoton: 'Explore Tidespots', tideNota: 'Come find your board with Tidespots: the button takes you to their site.',
    cleKicker: 'Before you go', cleFirma: 'Come see how the beach looks with',
    cleachT: 'Red flag or glassy sea?', cleachTexto: 'You pick the plan; Cleach tells you what the sea is like before you go, beach by beach.',
    cleachDatos: ['Waves', 'Wind', 'Temperature', 'UV index', "People's reports"], cleachTip: "Its map shows people's recent reports, like a red flag or strong wind.",
    cleachMapa: 'See the beach map', cleachUy: 'Uruguay beaches',
    noctTip: 'To see them: a dark beach, away from the promenade lights, and a few minutes without looking at your phone.', noctBoton: "See today's map", noctGuia: 'How and when to see them', noctGuiaUrl: 'https://noctilucasuy.com/bioluminescence-uruguay.html'},
  pt: {kicker: 'Guia ONDA · Verão no Leste', fotosTexto: 'As fotos são do Wikimedia Commons, com licença livre; cada uma traz o autor e a licença. Recortamos e reduzimos para a página carregar rápido.', elegir: 'Qual praia combina com você hoje?', elegirAyuda: 'Escolha o que você procura e mostramos onde ir. Antes de sair, veja como está o mar no Cleach.',
    sugeridas: 'Para isso, sugerimos', verTodas: 'Ver todas as praias com isso', cuidado: 'Cuidemos da praia',
    cuidadoAyuda: 'A praia é de todos e vamos continuar usando. Cinco coisas simples que fazem a diferença.',
    noct: 'Esta noite, o mar acende', noctCon: 'Com', noctTexto: 'Algumas ondas brilham azul no escuro. Veja onde viram noctilucas no mapa colaborativo do NoctilucasUY. Grátis.',
    luz: 'A última luz', luzSale: 'Nascer do sol', luzPuesta: 'Pôr do sol', luzManana: 'Amanhã', luzDias: 'Próximos dias',
    diaKicker: 'O guia do verão', diaT: 'Um dia de praia, do começo ao fim', diaCierre: 'Você entra no ONDA e tem o dia montado.',
    diaPasos: [['Manhã', 'Veja como está o mar'], ['Meio-dia', 'Escolha sua praia'], ['Tarde', 'Para a água com uma prancha'], ['Pôr do sol', 'Espere a última luz'], ['Noite', 'Escolha o programa da noite']],
    salKicker: 'Na Mansa, à vela', salT: 'E se hoje você sair para velejar?', salTexto: 'Na parada 18 da Mansa tem um clube de praia com escola de vela e remo. Seis jeitos de passar o dia na água:', salPuntos: [['Vela', 'aulas e saídas de veleiro'], ['Catamarãs', 'passeios na água'], ['Caiaque e pranchas', 'aluguel na praia'], ['SUP yoga', 'ioga sobre a prancha'], ['Sailing Camp', 'acampamento de verão'], ['Guarderia', 'para deixar seu barco ou prancha']], salWa: 'Fale com eles no WhatsApp', salIg: 'Instagram deles', salFirma: 'Vem para a água com a Sailing Punta del Este.',
    depKicker: 'Esporte na areia', depNombre: 'Playa Deportiva · parada 9 da Mansa', depT: 'Bora jogar?', depTexto: 'Na parada 9 da Mansa a areia vira quadra. A Intendência monta ali um centro de esportes ao ar livre, com professores, aberto todos os dias das 8 às 21: você chega, entra numa aula ou arma o jogo com quem estiver por lá.', depPuntos: [['Vôlei de praia', 'quadras na areia'], ['Futebol e handebol', 'versão praia'], ['Beach tennis', 'raquete e areia'], ['Zumba e funcional', 'aulas com professores'], ['Caiaque e nado', 'travessias no mar'], ['À noite', 'quadras iluminadas']], depNota: 'No dia 9 de janeiro chega aqui a primeira travessia a nado do verão, desde a Isla Gorriti. No verão passado funcionou de 2 de janeiro a 1º de março, então confirme na praia antes de ir.', depBoton: 'Ver na Intendência', depFuente: 'Fonte: Intendencia de Maldonado e Punta News, temporada 2026.',
    perKicker: 'Com seu cachorro', perT: 'Vai à praia com seu cachorro?', perTexto: 'Pode, mas não em qualquer lugar: a Intendência marca áreas liberadas, e ali seu cachorro desce à areia com coleira e guia.', perBoton: 'Ver onde pode', perLista: [['Punta del Este', 'Mansa, paradas 39 e 40; Brava, paradas 25, 26 e 27'], ['Balneario Buenos Aires', 'ruas 13 a 20'], ['Piriápolis', 'Rambla de los Argentinos, entre Artigas e Julián Laguna'], ['Solís', 'nas fozes dos arroios Espinas e Las Flores']], perTip: 'No verão, evite as horas de calor, leve água e nunca o deixe no carro.', perFuente: 'Fonte: Intendencia de Maldonado',
    tideKicker: 'Para fazer na água', tideT: 'Bora surfar?', tideTexto: 'No Tidespots você aluga pranchas de surf e stand up paddle de outros surfistas: encontra no mapa e combina pelo chat com quem aluga.', tideBoton: 'Explorar Tidespots', tideNota: 'Vem, encontre sua prancha com o Tidespots: o botão leva ao site deles.',
    cleKicker: 'Antes de sair', cleFirma: 'Vem, veja como está a praia com',
    cleachT: 'Bandeira vermelha ou mar liso?', cleachTexto: 'Você escolhe o programa; o Cleach conta como está o mar antes de sair, praia por praia.',
    cleachDatos: ['Ondas', 'Vento', 'Temperatura', 'Índice UV', 'Avisos das pessoas'], cleachTip: 'No mapa aparecem os avisos recentes das pessoas, como bandeira vermelha ou muito vento.',
    cleachMapa: 'Ver o mapa de praias', cleachUy: 'Praias do Uruguai',
    noctTip: 'Para vê-las: praia escura, longe da orla iluminada, e alguns minutos sem olhar a tela.', noctBoton: 'Ver o mapa de hoje', noctGuia: 'Como e quando ver', noctGuiaUrl: 'https://noctilucasuy.com/bioluminescencia-uruguai.html'}};
// Lo que se elige arriba: perfiles para decidir, en el orden en que la gente suele pensar el día.
// Nombre de cada fuente en el idioma de la página (el enlace es el mismo).
const fl = (k, X) => (X && X.fuentes && X.fuentes[k]) || FUENTES[k][0];
const ELEGIR = ['ninos', 'calma', 'surf', 'perro', 'atardecer', 'fiesta', 'paseo', 'accesible', 'deporte', 'pesca', 'nudista'];
// Foto de Wikimedia Commons con su crédito al pie (autor y licencia, con enlace a la página del archivo).
// La de 480 px va a los teléfonos; la de 960, a pantallas grandes. Todas se cargan recién al acercarse, menos la portada.
const FOTO_TX = {es: 'Foto', en: 'Photo', pt: 'Foto'};
export function foto(k, lang, cls = '', {eager = false, sizes = '(max-width: 620px) 100vw, 820px'} = {}) {
  const F = FOTOS[k];
  if (!F) return '';
  const src = `/assets/playa/${k}`;
  return `<figure class="pf ${cls}"><img src="${src}-480.webp" srcset="${src}-480.webp 480w, ${src}.webp ${F.w}w" sizes="${sizes}" width="${F.w}" height="${F.h}" alt="${esc(F.alt[lang] || F.alt.es)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"><figcaption><a href="${esc(F.url)}" rel="nofollow noopener">${esc(FOTO_TX[lang])}: ${esc(F.autor)} · ${esc(F.lic)}</a></figcaption></figure>`;
}
// Una página por playa: /playas-punta-del-este/<playa>/ (y en inglés y portugués bajo su guía).
export const slugPlaya = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const guiaPlaya = lang => lang === 'es' ? 'playas-punta-del-este' : PLAYAS_TX[lang].guia.slug;
const conPagina = p => !!p[3];
const menos15 = t => {const m = +t.slice(0, 2) * 60 + +t.slice(3) - 15; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;};
// Portada de la guía de playas: la península desde el aire, el título encima y la hora en que se pone el sol hoy.
function beachHero(g, lang) {
  const U = {...PLAYA_ES, ...(lang === 'es' ? {} : PLAYAS_TX[lang].ui), ...(PLAYA_EXTRA[lang] || {})};
  return `<section class="pl-hero">
${foto('puerto', lang, 'pl-hero-foto', {eager: true, sizes: '100vw'})}
<div class="pl-hero-copy">
<p class="pl-kicker">${esc(U.kicker)}</p>
<h1>${esc(g.h1)}</h1>
<p class="pl-hero-cta"><a href="#elegir">${esc(U.elegir)} <span aria-hidden="true">↓</span></a><span class="pl-hero-sol">${esc(U.sePone)} ${esc(U.hoy.toLowerCase())} <b>${esc(guiasFor(lang).sunset(TODAY))}</b></span></p>
</div>
</section>
`;
}
// «La última luz»: fecha corta del día de referencia («Mié 30 dic.») y el día siguiente.
const diaSiguiente = ymd => new Date(Date.parse(ymd + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
function fechaCorta(ymd, lang) {
  const f = new Intl.DateTimeFormat({es: 'es-UY', en: 'en-US', pt: 'pt-BR'}[lang] || 'es-UY', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(ymd + 'T12:00:00Z')).replace(/,/g, '');
  return f.charAt(0).toUpperCase() + f.slice(1);
}
function beachIntro(ref, lang = 'es') {
  const X = lang === 'es' ? null : PLAYAS_TX[lang];
  const U = {...PLAYA_ES, ...(X ? X.ui : {}), ...(PLAYA_EXTRA[lang] || {})};
  const GL = guiasFor(lang), sun = GL.sun(ref), planes = GL.sections('playa', events, ref).flatMap(s => s.items);
  const tags = t => t.split(' ').filter(Boolean);
  const label = {...Object.fromEntries(ETIQUETAS), ...(X ? X.etiquetas : {})};
  const tx = (grupo, k) => (X && X[grupo][k]) || k;
  const usadas = ELEGIR.filter(k => PLAYAS.some(([, l]) => l.some(p => tags(p[2]).includes(k))));
  const credito = CLEACH_LOGO ? `${esc(U.por)} <img src="/assets/cleach-logo.png" alt="Cleach" width="40" height="37">` : `${esc(U.por)} <b>Cleach</b>`;
  const card = ([nombre, slug, t, pique, , lugar]) => {
    const enOnda = lugar ? planes.filter(e => lugar.test(e.place || '') && e.city !== 'José Ignacio')
      .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2) : [];
    const h = HISTORIAS[nombre] && HISTORIAS[nombre][lang];
    const texto = X ? (X.piques[nombre] || pique) : pique;
    return `<li class="pl-card" data-tags="${esc(t)}"><div class="pl-top"><h4>${pique ? `<a href="/${guiaPlaya(lang)}/${slugPlaya(nombre)}/">${esc(tx('nombres', nombre))}</a>` : esc(tx('nombres', nombre))}</h4>${typeof slug === 'string' ? `<a class="pl-mar" href="${CLEACH}/playas/${slug}" target="_blank" rel="noopener">${esc(U.marHoy)} <span aria-hidden="true">↗</span></a>` : ''}</div>
${tags(t).length ? `<p class="pl-tags">${tags(t).map(k => `<span class="t-${k}">${esc(label[k])}</span>`).join('')}</p>\n` : ''}${texto ? `<p class="pl-pique">${esc(texto)}</p>\n` : ''}${h ? `<p class="pl-historia"><span>${esc(U.historia)}</span> ${esc(h)}</p>\n` : ''}${Array.isArray(slug) ? `<p class="pl-tramos"><span>${esc(U.marHoyEn)}</span> ${slug.map(([n, s]) => `<a href="${CLEACH}/playas/${s}" target="_blank" rel="noopener">${esc(tx('tramos', n))}</a>`).join('')}</p>\n` : ''}${enOnda.length ? `<p class="pl-onda"><span>${esc(U.agenda)}</span> ${enOnda.map(e => `<a href="/e/${encodeURIComponent(e.id)}/">${esc(e.title)}</a> <small>${esc(GL.longDate(e.date).replace(/^\S+,? /, ''))}</small>`).join(' · ')}</p>` : ''}</li>`;
  };
  const fuentesDe = PLAYAS.flatMap(([, l]) => l).filter(p => p[4].length || HISTORIAS[p[0]])
    .map(p => `<li><b>${esc(tx('nombres', p[0]))}:</b> ${[...p[4].map(f => [fl(f, X), FUENTES[f][1]]), ...(HISTORIAS[p[0]]?.fuentes || [])].map(([t, u]) => `<a href="${esc(u)}" rel="nofollow noopener">${esc(t)}</a>`).join(', ')}</li>`).join('');
  const planesTx = X ? X.planes : PLANES;
  return `<div class="clima-banda" id="clima-banda" aria-live="polite" hidden></div>
<aside class="perro onda-caja" id="con-perro" aria-labelledby="per-t"><p class="o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.perKicker)}</span></p>
<svg class="per-dibujo" viewBox="0 0 120 104" aria-hidden="true"><g class="pr-linea" fill="none" stroke="#2559d9" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M26 36C26 30 29 26 34 24C44 18 58 22 60 34C61 40 59 45 55 49"/><path d="M33 25l-1.5-5 4.5 3 1-5.5 3.5 4.5 2.5-4.5 1.5 5.5"/><path d="M26 36C20 37 16 40 16 46c-1 7 1 13 5 18 1-2 3-2 4 1 1-3 3-3 5 0 1-2 3-3 5-1 2-4 3-8 3-13"/><path d="M19 41.5c3-2.5 7-2.5 10-1"/><path d="M48 24C56 20 65 24 65 33C65 41 61 47 56 47C56 39 53 31 48 24Z"/><path d="M29.5 31l1.5-3.5 2 2.2 2-3.6 2 2.6 2.5-3 1.2 3"/><path d="M38 51c.5 2.5 0 5-1.5 7l2 1-3 4 2 1.5-2.5 4.5 2 1C36 76 37 82 40 86V96M50 96V89C56 92 66 94 74 94L92 96C97 86 95 72 87 64C79 56 67 52 56 50"/><path d="M46 72V96M37 96h3M50 96h3M92 96h4M74 94C72 81 78 73 86 71"/><path d="M86 66C94 61 97 53 94 45l3 .5-1.5-3.5 3-1.5-4-2"/><path stroke-width="1" d="M63 60l4 1M66 66l3 .5M57 84l3 1"/></g><path fill="none" stroke="#f76457" class="pr-cola" stroke-width="1.8" stroke-linecap="round" d="M38 56.5C44 59 52 58 58 52.5"/><circle class="pr-ojo" cx="35.5" cy="36" r="1.7" fill="#2559d9"/><ellipse class="pr-ojo" cx="17.4" cy="43.4" rx="2.6" ry="2.1" fill="#2559d9"/><path fill="none" stroke="#f76457" class="pr-ola" stroke-width="1.4" stroke-linecap="round" d="M4 100c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 4 20 2"/></svg>
<h2 id="per-t">${esc(U.perT)}</h2>
<p class="tide-texto">${esc(U.perTexto)}</p>
<details class="per-dias"><summary class="b-tide b-per">${esc(U.perBoton)} <span aria-hidden="true">→</span></summary>
<ul class="per-lista">${U.perLista.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>
<p class="per-tip">${esc(U.perTip)}</p>
<p class="tide-nota per-fuente"><a href="https://maldonado.gub.uy/descubre-maldonado/playas" target="_blank" rel="noopener">${esc(U.perFuente)} <span aria-hidden="true">↗</span></a></p></details>
<svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></aside>
<section class="ph">
<div class="ph-cleach cle onda-caja" id="mar-hoy"><p class="o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.cleKicker)}</span></p>
<h2 class="cle-t">${esc(U.cleachT)}</h2>
<p class="ph-texto">${esc(U.cleachTexto)}</p>
<ul class="cle-datos">${U.cleachDatos.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
<p class="cle-tip">${esc(U.cleachTip)}</p>
<p class="cle-acciones"><a class="b-cleach" href="${CLEACH}/mapa" target="_blank" rel="noopener">${esc(U.cleachMapa)} <span aria-hidden="true">↗</span></a> <a class="cle-uy" href="${CLEACH}/destino/uruguay/" target="_blank" rel="noopener">${esc(U.cleachUy)} <span aria-hidden="true">↗</span></a></p>
<p class="cle-firma">${esc(U.cleFirma)} ${CLEACH_LOGO ? '<img src="/assets/cleach-logo.png" alt="Cleach" width="34" height="31" loading="lazy" decoding="async">' : '<b>Cleach</b>'}</p><svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></div>
<div class="luz" id="ultima-luz"><p class="luz-cab"><span>${esc(U.luz)}</span> <span id="luz-fecha">${esc(fechaCorta(ref, lang))}</span></p>
<svg class="luz-arco" viewBox="0 0 320 100" aria-hidden="true"><path class="la-arco" fill="none" stroke="#2559d9" stroke-width="1.6" stroke-dasharray="4 5" d="M29 74Q160-38 279 74"/><path class="la-sale" fill="none" stroke="#e47861" stroke-width="1.8" d="M22 74a7 7 0 0 1 14 0"/><path class="la-sol" fill="#e47861" d="M262 74a17 17 0 0 1 34 0z"/><path class="la-horizonte" fill="none" stroke="#2559d9" stroke-width="1.8" d="M14 74h292"/><path class="la-ola" fill="none" stroke="#2559d9" stroke-width="1.4" opacity=".55" d="M0 84c40-5 80 5 120 0s80-5 120 0 60 4 80 1"/><path class="la-ola" fill="none" stroke="#2559d9" stroke-width="1.4" opacity=".55" d="M0 94c40-5 80 5 120 0s80-5 120 0 60 4 80 1"/></svg>
<p class="luz-horas"><span><small>${esc(U.luzSale)}</small><b id="sol-sale">${esc(GL.sunrise(ref))}</b></span><span><small>${esc(U.luzPuesta)}</small><b id="sol-hoy">${esc(GL.sunset(ref))}</b></span></p>
<details class="luz-dias"><summary><span>${esc(U.luzManana)} · <b id="sol-manana">${esc(GL.sunset(diaSiguiente(ref)))}</b></span><span class="luz-mas">${esc(U.luzDias)} <span aria-hidden="true">›</span></span></summary>
<ol class="ph-dias" id="sol-dias">${sun.html}</ol></details>
<p class="ph-nota">${esc(U.nota)}</p></div>
</section>
<aside class="tide onda-caja" id="tide" aria-labelledby="tide-t"><div class="tide-copy"><p class="tide-kicker o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.tideKicker)}</span></p>
<h2 id="tide-t">${esc(U.tideT)}</h2>
<p class="tide-texto">${esc(U.tideTexto)}</p>
<p class="tide-acciones"><a class="b-tide" href="https://tidespots.com/alquilar-tabla.html" target="_blank" rel="noopener">${esc(U.tideBoton)} <span aria-hidden="true">↗</span></a></p>
<p class="tide-nota">${esc(U.tideNota)}</p></div>
<svg class="tide-dibujo" viewBox="0 0 120 140" aria-hidden="true"><path class="td-tabla" fill="none" stroke="#2559d9" stroke-width="1.4" stroke-linejoin="round" d="M44 10c-15 23-19 54-15 82 2 13 7 21 15 23 8-2 13-10 15-23 4-28 0-59-15-82z"/><path class="td-tabla" fill="none" stroke="#2559d9" stroke-width="1" d="M44 18v92"/><path class="td-remo" fill="none" stroke="#2559d9" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M88 16v78M80 16h16M88 94c-7 3-9 12-7 20 2 6 5 8 7 8s5-2 7-8c2-8 0-17-7-20z"/><path class="td-sol" fill="none" stroke="#e47861" stroke-width="1.4" d="M8 40a10 10 0 0 1 20 0"/><path class="td-ola" fill="none" stroke="#e47861" stroke-width="1.6" stroke-linecap="round" d="M4 124c10-9 19-9 29-2 7 5 14 5 19-2"/><path class="td-ola2" fill="none" stroke="#2559d9" stroke-width="1" stroke-linecap="round" d="M56 128c10-6 20-6 30 0s20 6 30 0"/></svg><svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></aside>
<aside class="tide onda-caja sail" id="sailing" aria-labelledby="sail-t"><div class="tide-copy"><p class="o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.salKicker)}</span></p>
<p class="sail-nombre">Sailing Punta del Este</p>
<h2 id="sail-t">${esc(U.salT)}</h2>
<p class="tide-texto">${esc(U.salTexto)}</p>
<ul class="aliado-puntos">${U.salPuntos.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>
<p class="tide-acciones sail-acciones"><a class="b-tide b-sail" href="https://wa.me/59898656714" target="_blank" rel="noopener">${esc(U.salWa)} <span aria-hidden="true">↗</span></a> <a class="sail-ig" href="https://www.instagram.com/sailingpunta/" target="_blank" rel="noopener">${esc(U.salIg)} <span aria-hidden="true">↗</span></a></p>
<p class="tide-nota sail-firma">${esc(U.salFirma)}</p></div>
<svg class="tide-dibujo" viewBox="0 0 120 140" aria-hidden="true"><path class="sl-vela" fill="none" stroke="#1C8C9C" stroke-width="1.4" stroke-linejoin="round" d="M60 14v86M60 18c18 16 30 44 32 78H60zM56 30c-12 16-20 38-22 66h22z"/><path class="sl-casco" fill="none" stroke="#2559d9" stroke-width="1.4" stroke-linejoin="round" d="M28 104h66l-8 10H36z"/><path class="sl-sol" fill="none" stroke="#e47861" stroke-width="1.4" d="M10 40a9 9 0 0 1 18 0"/><path class="sl-ola" fill="none" stroke="#e47861" stroke-width="1.6" stroke-linecap="round" d="M6 124c10-9 19-9 29-2 7 5 14 5 19-2"/><path class="sl-ola2" fill="none" stroke="#2559d9" stroke-width="1" stroke-linecap="round" d="M58 128c10-6 20-6 30 0s20 6 30 0"/></svg><svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></aside>
<aside class="tide onda-caja sail dep" id="playa-deportiva" aria-labelledby="dep-t"><div class="tide-copy"><p class="o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.depKicker)}</span></p>
<p class="sail-nombre">${esc(U.depNombre)}</p>
<h2 id="dep-t">${esc(U.depT)}</h2>
<p class="tide-texto">${esc(U.depTexto)}</p>
<ul class="aliado-puntos">${U.depPuntos.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>
<p class="dep-nota">${esc(U.depNota)}</p>
<p class="tide-acciones"><a class="b-tide b-dep" href="https://maldonado.gub.uy/descubre-maldonado/playas" target="_blank" rel="noopener">${esc(U.depBoton)} <span aria-hidden="true">↗</span></a></p>
<p class="tide-nota dep-fuente">${esc(U.depFuente)}</p></div>
<svg class="tide-dibujo" viewBox="0 0 120 140" aria-hidden="true"><path class="dp-red" fill="none" stroke="#2559d9" stroke-width="1.2" d="M18 58h84M18 58v54M102 58v54M18 72h84M30 58v14M42 58v14M54 58v14M66 58v14M78 58v14M90 58v14"/><circle class="dp-pelota" cx="62" cy="30" r="12" fill="none" stroke="#e47861" stroke-width="1.4"/><path class="dp-pelota" fill="none" stroke="#e47861" stroke-width="1.2" d="M51 26c7 3 15 3 22 0M53 37c5-6 13-9 20-8M60 18c-3 7-2 16 3 23"/><path class="dp-ola" fill="none" stroke="#2559d9" stroke-width="1" stroke-linecap="round" d="M6 124c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 4 18 2"/></svg><svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></aside>
<aside class="verano onda-caja" aria-labelledby="verano-t"><p class="ver-kicker o-firma"><img class="o-marca" src="/favicon.svg" alt="" width="18" height="18" loading="lazy" decoding="async"><span>${esc(U.diaKicker)}</span></p><h2 id="verano-t">${esc(U.diaT)}</h2>
<ol class="ver-pasos">${U.diaPasos.map(([h, t], i) => `<li><a href="#${['mar-hoy', 'elegir', 'tide', 'ultima-luz', 'planes-playa'][i]}"><small>${esc(h)}</small><span>${esc(t)}</span><b aria-hidden="true">→</b></a></li>`).join('')}</ol>
<p class="ver-cierre">${esc(U.diaCierre)}</p><svg class="o-olas" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true"><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 10c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-c" fill="none" stroke="#e47861" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 17c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/><path class="o-ola-a" fill="none" stroke="#2559d9" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 24c40-7 80 7 120 0s80-7 120 0 80 7 120 0 30-4 40-2"/></svg></aside>
<aside class="noct" aria-labelledby="noct-t"><p class="noct-con">${esc(U.noctCon)} <img src="/assets/noctilucasuy-logo.webp" alt="" width="40" height="40" loading="lazy" decoding="async"> <b>NoctilucasUY</b></p>
<h2 id="noct-t">${esc(U.noct)}</h2>
<p class="noct-texto">${esc(U.noctTexto)}</p>
<p class="noct-tip">${esc(U.noctTip)}</p>
<p class="noct-acciones"><a class="b-noct" href="https://noctilucasuy.com/" target="_blank" rel="noopener">${esc(U.noctBoton)} <span aria-hidden="true">↗</span></a> <a class="noct-guia" href="${esc(U.noctGuiaUrl)}" target="_blank" rel="noopener">${esc(U.noctGuia)} <span aria-hidden="true">↗</span></a></p>
<svg class="noct-ola" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="#00F0FF" d="M0 26 C40 10 70 10 100 24 S160 38 200 24 S260 8 300 22 S360 38 400 22"/></svg></aside>
<section class="elegir" id="elegir"><h2>${esc(U.elegir)}</h2>
<p class="elegir-ayuda">${esc(U.elegirAyuda)}</p>
<div class="pl-filtro" id="pl-filtro" role="group" aria-label="${esc(U.filtro)}" hidden><button type="button" data-t="" aria-pressed="true">${esc(U.todas)}</button>${usadas.map(k => `<button type="button" data-t="${k}" aria-pressed="false">${esc(label[k])}</button>`).join('')}</div>
<div class="sugeridas" id="pl-sugeridas" hidden><p class="sug-titulo">${esc(U.sugeridas)}</p><ul class="pl-cards" id="pl-sug-lista"></ul><p><a href="#piques">${esc(U.verTodas)} ↓</a></p></div>
</section>
<p class="ph-guardavidas">${esc(X ? X.guardavidas : GUARDAVIDAS)}</p>
<section class="planes-mar"><h2>${esc(U.planes)}</h2>
${PLANES.map((p0, i) => {const p = {...p0, ...(planesTx[i] || {})};
  return `<article class="pm">${FOTO_PLAN[i] ? foto(FOTO_PLAN[i], lang, 'pm-foto', {sizes: '(max-width: 620px) 100vw, 360px'}) : '<div class="pm-dibujo" aria-hidden="true"><span></span></div>'}<div class="pm-cuerpo"><p class="pm-kicker">${esc(p.kicker)}</p><h3>${esc(p.titulo)}</h3>
<p class="pm-texto">${esc(p.texto)}</p>
<dl class="pm-datos">${p0.ceremonia ? `<div><dt>${esc(U.hoy)}</dt><dd>${esc(U.cerca)} <b id="sol-ceremonia">${esc(menos15(GL.sunset(ref)))}</b></dd></div>` : ''}${p.datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<p class="pm-fuente">${esc(U.fuente)}: ${p0.fuentes.map(f => `<a href="${esc(FUENTES[f][1])}" rel="nofollow noopener">${esc(fl(f, X))}</a>`).join(', ')}. ${esc(U.leidos)}</p></div></article>`;}).join('\n')}
</section>
<section class="playas" id="piques"><h2>${esc(U.piques)}</h2>
${PLAYAS.map(([zona, l], zi) => `<div class="pl-zona z${zi}"><div class="pl-zona-cab">${foto(FOTO_ZONA[zona], lang, 'pl-zona-foto')}<h3>${esc(tx('zonas', zona))}</h3></div>\n<ul class="pl-cards">\n${l.map(card).join('\n')}\n</ul></div>`).join('\n')}
<section class="cuidado"><h3>${esc(U.cuidado)}</h3>
<p class="cuidado-ayuda">${esc(U.cuidadoAyuda)}</p>
<ul>${CUIDADO.map(([t0, d0, f], i) => {const [t, d] = X && X.cuidado[i] ? X.cuidado[i] : [t0, d0];
  return `<li><b>${esc(t)}</b> ${esc(d)} <small>${f.map(k => `<a href="${esc(FUENTES[k][1])}" rel="nofollow noopener">${esc(fl(k, X).split(' · ')[0])}</a>`).join(', ')}</small></li>`;}).join('')}</ul>
</section>
<details class="pl-fuentes"><summary>${esc(U.fuentes)}</summary><p>${esc(U.fuentesTexto)} <a href="${esc(FUENTES.guardavidas[1])}" rel="nofollow noopener">${esc(fl("guardavidas", X))}</a>.</p><p>${esc(U.fotosTexto)}</p><ul>${fuentesDe}</ul></details>
</section>
<h2 class="planes-playa" id="planes-playa">${esc(U.planesPlaya)}</h2>
`;
}

// Festival Medio y Medio, temporada 2027 (27/12/2026 al 27/2/2027). La grilla sale de los planes con lugar
// "Medio y Medio" (site/guias.js). Para la temporada siguiente: cambiar SEASON y revisar los textos fijos de acá.
// Fuentes (13/12/2026): grilla y dirección en medioymedio.com; escenarios en Montevideo Portal (23/11/2026);
// entradas, descuentos, menores y condiciones en las páginas de cada show en RedTickets.
function festivalGuide() {
  const SEASON = 2027;
  return {slug: 'festival-medio-y-medio-punta-ballena', kind: 'medio-y-medio', nav: 'Medio y Medio',
    h1: `Festival Medio y Medio ${SEASON} en Punta Ballena`,
    title: `Festival Medio y Medio ${SEASON}: grilla, bandas y entradas · ONDA`,
    lead: `La grilla día por día de la temporada ${SEASON} del Festival Medio y Medio en Punta Ballena: quién toca cada noche, quién abre, a qué hora, dónde comprar entradas y qué tener en cuenta para ir.`,
    empty: 'Por ahora no hay shows del Festival Medio y Medio cargados. Mirá la agenda completa.',
    links: [['Grilla oficial en medioymedio.com', 'https://www.medioymedio.com/shows'], ['Entradas en RedTickets', 'https://redtickets.uy/']],
    // Portada con la foto del escenario del sitio del festival (medioymedio.com/shows), con el filtro de fotos de ONDA.
    hero: {...FEST_HERO, kicker: 'Guía ONDA · Punta Ballena', h1: `Festival Medio y Medio ${SEASON}`,
      alt: 'Una banda tocando en el escenario del Medio y Medio, con el público adelante',
      credit: 'Foto: Medio y Medio', go: 'Ver la grilla', months: 'Ir a', monthNames: MESES,
      value: ['Cada noche con su botón de entradas', 'Agendala en tu calendario', 'Mandala al grupo por WhatsApp']},
    faq: items => {
      const times = items.map(e => e.time).filter(Boolean);
      const usual = [...new Set(times)].sort((a, b) => times.filter(t => t === b).length - times.filter(t => t === a).length)[0];
      const other = items.filter(e => e.time && e.time !== usual);
      const acts = [...new Set(items.map(e => e.title.replace(/^Medio y Medio:\s*/, '')))];
      return [
        ...(acts.length ? [[`¿Quiénes tocan en el Medio y Medio ${SEASON}?`, acts.join('; ') + '.']] : []),
        ['¿Dónde queda el Medio y Medio?',
          'En Av. del Parador Viejo y Brisas del Mar, Portezuelo, Punta Ballena (Maldonado), a unos 100 metros de la playa Portezuelo. Tiene dos escenarios: el Parque, un anfiteatro al aire libre que inauguró Luis Alberto Spinetta en 2007, y el Fattoruso, una sala cerrada. También es restaurante: la reserva para comer se hace aparte, en su sitio.'],
        ...(usual ? [['¿A qué hora empiezan los shows?',
          `Los shows arrancan a las ${usual} h${other.length ? `, salvo ${other.map(e => `${e.title.replace(/^Medio y Medio:\s*/, '')} (${G.longDate(e.date)}, ${e.time} h)`).join(' y ')}` : ''}. La hora de cada noche está en su ficha y en RedTickets.`]] : []),
        ['¿Dónde se compran las entradas?',
          'En RedTickets: cada show de la lista lleva a su ficha y de ahí a la compra. Hay mesas, que pueden ser compartidas, y general de pie. El precio se ve al elegir la ubicación. Con tarjeta de crédito BBVA hay 20% de descuento, y el Club de Beneficios de El País ofrece 2x1 con cupos limitados. Las entradas son nominativas: el nombre tiene que coincidir con el de la cédula.'],
        ['¿Pueden ir niños?',
          'Sí, los shows son aptos para todo público. Según RedTickets, en general de pie los menores de 5 años no pagan entrada.'],
        ['¿Qué no se puede entrar y qué pasa si se suspende?',
          'No se puede entrar con comida ni bebida, cámaras profesionales sin autorización ni objetos cortantes. Si un show se reprograma por fuerza mayor dentro de los 5 días siguientes, la entrada sigue valiendo con la misma ubicación; no hay cambio ni devolución.'],
      ];
    }};
}

// Candlelight en Punta del Este: conciertos a la luz de las velas con entradas en Fever.
// Portada dibujada (velas sobre fondo oscuro): sin fotos de Fever hasta que den permiso por escrito.
// Las respuestas salen de los datos de cada función (Fever, leídos el 17/12/2026); si cambian, cambian solas.
function candlelightGuide() {
  return {slug: 'candlelight-punta-del-este', kind: 'candlelight', nav: 'Candlelight',
    h1: 'Candlelight en Punta del Este: conciertos a la luz de las velas',
    title: 'Candlelight en Punta del Este: fechas, programas y entradas · ONDA',
    lead: 'Todas las fechas de Candlelight en Punta del Este: Vivaldi, Hans Zimmer, Queen y ABBA, Serrat, Adele, Taylor Swift y más, en cuarteto de cuerdas y a la luz de las velas. Con la hora, el precio y el botón para comprar en Fever.',
    empty: 'Por ahora no hay funciones de Candlelight cargadas. Mirá la agenda completa.',
    faq: items => {
      const places = [...new Set(items.map(e => e.place).filter(Boolean))];
      const addr = items.find(e => e.address)?.address;
      const uyu = items.map(e => +(/UYU\s?([\d.]+)/.exec(e.cost || '') || [])[1]?.replace(/\./g, '')).filter(n => n > 0);
      const shows = [...new Set(items.map(e => e.title.replace(/^Candlelight:\s*/, '')))];
      const kids = items.map(e => /Desde (\d+) años \(menores de (\d+) con un adulto\)/.exec(e.note || '')).find(Boolean);
      return [
        ['¿Qué es Candlelight?', 'Conciertos en vivo a la luz de las velas, con música clásica y versiones de pop, rock y bandas de película. En Punta del Este los toca el Cuarteto Ciudadela, en cuarteto de cuerdas, y cada concierto dura unos 60 minutos.'],
        ...(shows.length ? [['¿Qué programas hay esta temporada?', shows.join('; ') + '.']] : []),
        ...(places.length ? [['¿Dónde es?', `En el ${places.join(' y ')}${addr ? `, ${addr}` : ''}.`]] : []),
        ...(uyu.length ? [['¿Cuánto salen las entradas?', `Desde UYU ${Math.min(...uyu).toLocaleString('es-UY')}. El precio sube según la zona de la sala; se elige al comprar en Fever.`]] : []),
        ['¿A qué hora conviene llegar?', 'Las puertas abren 30 minutos antes y no se puede entrar una vez empezada la función. Algunas fechas tienen dos funciones: la hora de cada una está en su ficha.'],
        ...(kids ? [['¿Pueden ir niños?', `Sí, desde los ${kids[1]} años. Los menores de ${kids[2]} van con un adulto.`]] : []),
      ];
    }};
}

// Fin de Año y Año Nuevo: del 30/12 al 2/1. El año del título cambia solo el 3 de enero.
function newYearGuide(y) {
  return {slug: 'ano-nuevo-punta-del-este', kind: 'fin-de-ano', nav: 'Año Nuevo', h1: `Fin de Año y Año Nuevo ${y} en Punta del Este`,
    title: `Año Nuevo ${y} en Punta del Este: fiestas del 31 y planes · ONDA`,
    lead: `Fiestas, réveillons y planes para despedir el año y recibir el ${y} en Punta del Este, La Barra, Manantiales, José Ignacio, Punta Ballena y Piriápolis, del 30 de diciembre al 2 de enero, con precio, edad y fuente.`,
    empty: 'Todavía no hay planes cargados para Año Nuevo. Mirá la agenda completa.',
    // La guía de fuegos es de la noche del 31/12/2026: el enlace se va solo al otro día.
    ...(TODAY <= '2026-12-31' ? {links: [['Fuegos de medianoche: dónde mirarlos →', '/fuegos-fin-de-ano-punta-del-este/']]} : {}),
    // Portada con la foto de la península (Wikimedia Commons, con su crédito).
    hero: {theme: 'ny', kicker: 'Guía ONDA · Del 30 de diciembre al 2 de enero', h1: `Fin de Año ${y} en el Este`,
      sub: 'Fiestas, sunsets y el primer finde del año, con lo que hay que saber antes de comprar.', go: 'Ver los planes',
      tips: [['Reservá el traslado', 'El 31 los ómnibus cortan temprano y el 1 normalmente no hay. Después de las 12 cuesta conseguir taxi.',
          ['https://garita.uy/felices-fiestas', 'Ómnibus del 31 y el 1, en Garita ↗']],
        ['Comprá con tiempo', 'Muchas fiestas venden por lotes y suben de precio a medida que se agotan.'],
        ['Mirá la edad', 'Varias piden 19, 21, 24 o 30 años. Está marcado en cada plan cuando se sabe.']]},
    faq: items => {
      const usd = items.map(e => [...String(e.cost || '').matchAll(/USD\s?([\d.]+)/g)].map(m => +m[1].replace(/\./g, ''))).flat().filter(n => n > 0);
      return [
        [`¿Dónde recibir el ${y} en Punta del Este sin pagar entrada?`,
          'La rambla de Playa Mansa es el lugar más concurrido para el brindis de las 12; la Brava y la zona del Puerto también se llenan. La Intendencia de Maldonado ya no organiza fuegos artificiales: los que se ven son de privados. En la guía de fuegos de ONDA está dónde mirarlos.'],
        ...(usd.length ? [[`¿Cuánto sale una fiesta de Año Nuevo en Punta del Este?`,
          `En las fiestas de esta lista con precio publicado, las entradas van de USD ${Math.min(...usd)} a USD ${Math.max(...usd)}. Muchas venden por lotes y suben de precio a medida que se agotan; varias incluyen barra libre.`]] : []),
        ['¿Hay ómnibus el 31 y el 1 de enero?',
          'El 31 los ómnibus dejan de salir temprano, a la tarde. El 1 de enero, por el feriado de los trabajadores del transporte, normalmente no hay ómnibus en todo Uruguay y el servicio vuelve el 2. Después de las 12 cuesta conseguir taxi: conviene reservar el traslado con tiempo.'],
        ['¿Qué edad piden?',
          'Varias fiestas del 31 son solo para mayores de 19, 21, 24 o 30 años. La edad está en la ficha de cada plan y en la ticketera.'],
      ];
    }};
}

// Guías de un idioma: en español, GUIDES; en inglés y portugués, los textos de scripts/idiomas-textos.mjs.
// Una guía sin textos en ese idioma (por ahora, Fin de Año) sale solo en español.
export const guidesFor = lang => lang === 'es' ? GUIDES : GUIDES.filter(g => LANGS[lang].guides[g.kind]).map(g => {
  const t = LANGS[lang].guides[g.kind];
  return {kind: g.kind, ...t, ...(g.intro ? {intro: g.intro} : {}), ...(g.hero ? {hero: {...g.hero, ...t.hero}} : {})};
});
// Dirección de cada estación en el idioma de la página; la que no tiene ese idioma abre en español.
const estacionHref = lang => x => `/${(guidesFor(lang).find(g => g.kind === x.kind) || {slug: x.slug}).slug}/`;
const PAGE_ES = {navLabel: 'Guías', homeLabel: 'ONDA, inicio', switchLabel: 'Idioma',
  updated: 'Lista al {date}. Cada plan tiene su ficha y la fuente original; confirmá horario y precio ahí antes de salir.',
  cta: 'Ver toda la agenda de ONDA', more: 'Más guías:', onlyEs: 'Esta guía está solo en español', faq: 'Antes de salir',
  footer: '<a href="/">ONDA</a>, la agenda de Punta del Este, Maldonado y alrededores. Una idea de <a href="https://hormiga.fyi">Hormiga</a>.<br>© ONDA. No se permite copiar ni extraer este contenido sin autorización. <a href="/condiciones/">Condiciones de uso</a>'};
// Las tres versiones de una guía (mismo tipo), para hreflang, el sitemap y el selector de idioma.
export const guideAlternates = kind => Object.keys(LANGS).filter(lang => guidesFor(lang).some(g => g.kind === kind)).map(lang => ({lang, hreflang: LANGS[lang].hreflang, label: LANGS[lang].label,
  htmlLang: LANGS[lang].htmlLang, url: `${ORIGIN}/${guidesFor(lang).find(g => g.kind === kind).slug}/`}));

// Meses que tiene la lista del festival, para los accesos rápidos de la portada.
const months = items => [...new Set(items.map(e => e.date.slice(0, 7)))];
// Ondas de colores de la portada del festival: la ola de ONDA con los tonos de las luces del escenario.
const WAVES = ['#2BB3A3', '#F76457', '#F5B82E', '#2559D9', '#7FC8F8'].map((c, i) =>
  `<path d="M0 ${14 + i * 9} C 120 ${2 + i * 9}, 240 ${26 + i * 9}, 360 ${14 + i * 9} S 600 ${2 + i * 9}, 720 ${14 + i * 9} S 960 ${26 + i * 9}, 1080 ${14 + i * 9} S 1320 ${2 + i * 9}, 1440 ${14 + i * 9}" stroke="${c}"/>`).join('');
function newYearHero(g, items, areas) {
  const H = g.hero;
  const usd = items.flatMap(e => [...String(e.cost || '').matchAll(/USD\s?([\d.]+)/g)].map(m => +m[1].replace(/\./g, ''))).filter(n => n > 0);
  const stats = [[items.length, 'planes'], ...(usd.length ? [[`USD ${Math.min(...usd)}`, 'entradas desde']] : []), [new Set(items.map(e => e.city)).size, 'localidades']];
  return `<section class="ny-hero">
${foto('puerto', 'es', 'ny-foto', {eager: true, sizes: '100vw'})}
<div class="ny-copy">
<p class="ny-kicker">${esc(H.kicker)}</p>
<h1>${esc(H.h1)}</h1>
<p class="ny-sub">${esc(H.sub)}</p>
<p><a class="ny-go" href="#grilla">${esc(H.go)}</a></p>
</div>
</section>
<ul class="ny-stats">${stats.map(([n, t]) => `<li><b>${esc(n)}</b> <span>${esc(t)}</span></li>`).join('')}</ul>
<ul class="ny-tips">${H.tips.map(([t, d, link]) => `<li><b>${esc(t)}</b> <span>${esc(d)}</span>${link ? ` <a href="${esc(link[0])}" target="_blank" rel="noopener">${esc(link[1])}</a>` : ''}</li>`).join('')}</ul>
`;
}
// Botones de zona: van justo arriba de la lista. Sin JavaScript quedan ocultos.
function zoneChips(items, areas) {
  const present = areas.filter(a => items.some(e => a[2].includes(e.city)));
  return `<div class="ny-zonas" id="zonas" role="group" aria-label="Filtrar por zona" hidden><button type="button" data-zona="todas" aria-pressed="true">Todas las zonas</button>${present.map(a => `<button type="button" data-zona="${a[0]}" aria-pressed="false">${esc(a[1])}</button>`).join('')}</div>
`;
}
function candleHero(g, items) {
  const ms = months(items);
  return `<section class="cl-hero">
<figure class="pf cl-foto"><img src="/assets/candlelight/fever-publico-480.webp" srcset="/assets/candlelight/fever-publico-480.webp 480w, /assets/candlelight/fever-publico.webp 720w" sizes="(max-width:860px) 100vw, 828px" width="720" height="720" alt="Público aplaudiendo frente a una pared de velas en un concierto Candlelight" fetchpriority="high" decoding="async"><figcaption>Foto: Fever</figcaption></figure>
<div class="cl-copy">
<p class="cl-kicker">Destacado ONDA · Punta del Este</p>
<h1>Candlelight a la luz de las velas</h1>
<p class="cl-sub">Cuarteto de cuerdas en vivo, unos 60 minutos, rodeado de velas. Vivaldi, Hans Zimmer, Queen, Serrat, Adele y más.</p>
<p class="cl-cta"><a class="cl-go" href="#fechas">Ver las fechas</a>${ms.length > 1 ? ms.map(m => `<a class="cl-m" href="#mes-${m}">${esc(MESES[+m.slice(5) - 1])}</a>`).join('') : ''}</p>
</div>
</section>
`;
}
function hero(g, ms) {
  const H = g.hero;
  return `<section class="fest-hero">
<img class="fest-foto" src="${H.img720}" srcset="${H.img720} 720w, ${H.img} ${H.width}w" sizes="100vw" width="${H.width}" height="${H.height}" alt="${esc(H.alt)}" fetchpriority="high">
<div class="fest-copy">
<p class="fest-kicker">${esc(H.kicker)}</p>
<h1>${esc(H.h1)}</h1>
<p class="fest-cta"><a class="b-amber" href="#grilla">${esc(H.go)}</a>${ms.length > 1 ? `<span class="fest-meses" aria-label="${esc(H.months)}">${ms.map(m => `<a href="#mes-${m}">${esc(H.monthNames[+m.slice(5) - 1])}</a>`).join('')}</span>` : ''}</p>
</div>
<p class="fest-credito"><a href="${esc(H.creditUrl)}" rel="noopener">${esc(H.credit)}</a></p>
</section>
<svg class="fest-ondas" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g fill="none" stroke-width="3.2" stroke-linecap="round">${WAVES}</g></svg>
<ul class="fest-valor">${H.value.map(v => `<li>${esc(v)}</li>`).join('')}</ul>
`;
}

// Imagen de cada plan de playa: la misma ilustración propia de ONDA que usan las tarjetas de la agenda
// (site/visual-selector.js), en su versión de 480 px. Nunca una foto de terceros enlazada desde otro sitio.
let elegirVisual;
export function visualesPlaya(items) {
  if (!elegirVisual) {
    const ctx = {}; ctx.globalThis = ctx;
    for (const f of ['format-registry.js', 'visual-selector.js', 'visuals.js']) runInNewContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx);
    // Primero la foto de la fuente con su crédito (pedido de Javier, 23/12); si no hay, la imagen de ONDA.
    let fotos = {};
    try { fotos = JSON.parse(fs.readFileSync(path.join(SITE, 'data/event-images.json'), 'utf8')); } catch {}
    elegirVisual = e => ctx.ONDAVisual.select(fotos[e.id] && !e.imageUrl ? {...e, ...fotos[e.id]} : e);
  }
  const out = {};
  for (const e of items) {
    const v = elegirVisual(e);
    if (v?.scope === 'foto' && /^https:\/\//.test(v.src)) { out[e.id] = {src: v.src, foto: true, credit: v.credit, url: v.sourceUrl || null}; continue; }
    const m = /^\.?\/assets\/editorial\/([\w.-]+\.webp)$/.exec(v?.src || '');
    if (!m) continue;
    out[e.id] = {src: fs.existsSync(path.join(SITE, 'assets/editorial/480', m[1])) ? `/assets/editorial/480/${m[1]}` : `/assets/editorial/${m[1]}`};
    if (v.freePhoto) Object.assign(out[e.id], {foto: true, credit: v.credit, url: v.sourceUrl || null});
  }
  return out;
}
export function shell(g, list, hasPlans, resumen = '', items = [], lang = 'es') {
  const L = LANGS[lang], P = lang === 'es' ? PAGE_ES : {...PAGE_ES, ...L.guidePage, switchLabel: L.switchLabel};
  const url = `${ORIGIN}/${g.slug}/`;
  const nav = guidesFor(lang).map(x => `<a${x.slug === g.slug ? ' aria-current="page"' : ''} href="/${x.slug}/">${x.nav}</a>`).join('');
  const alternates = guideAlternates(g.kind);
  // Si la guía no existe en un idioma, ese botón queda apagado (y avisa por qué) en vez de mandar a la portada.
  const langNav = Object.keys(LANGS).map(k => {const a = alternates.find(x => x.lang === k), L2 = LANGS[k];
    if (!a) return `<span class="lang-off" lang="${L2.htmlLang}" title="${esc(P.onlyEs)}" aria-disabled="true">${L2.label}</span>`;
    return `<a href="${a.url.slice(ORIGIN.length)}" hreflang="${L2.hreflang}" lang="${L2.htmlLang}"${k === lang ? ' aria-current="page"' : ''}>${L2.label}</a>`;}).join('');
  const pack = packSource(lang);
  const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: g.title, url, inLanguage: L.htmlLang, dateModified: TODAY,
    isPartOf: {'@type': 'WebSite', name: 'ONDA', url: ORIGIN + '/'},
    breadcrumb: {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'ONDA', item: ORIGIN + L.home},
      {'@type': 'ListItem', position: 2, name: g.h1, item: url}]}};
  // Lista de los planes de la guía, cada uno con su ficha (que lleva los datos completos del evento).
  const faq = g.faq ? g.faq(items) : [];
  const faqLd = faq.length ? {'@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: L.htmlLang,
    mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))} : null;
  if (items.length) ld.mainEntity = {'@type': 'ItemList', numberOfItems: items.length,
    itemListElement: items.map((e, i) => ({'@type': 'ListItem', position: i + 1, url: `${ORIGIN}/e/${e.id}/`, name: e.title}))};
  return `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="tdm-reservation" content="1">
<!-- © ONDA · enonda.app. Prohibido copiar, extraer con bots (scraping), republicar o usar para entrenar IA sin autorización escrita. Google puede indexarlo. https://enonda.app/condiciones/ -->
<meta name="theme-color" content="#FAF7EF">
<title>${esc(g.title)}</title>
<meta name="description" content="${esc(g.lead)}">
<meta name="robots" content="${INDEXAR_EN_GOOGLE ? 'index, follow' : 'noindex, follow'}">
<link rel="canonical" href="${url}">
${alternates.map(a => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.url}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${alternates[0].url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="${L.ogLocale}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(g.h1)}">
<meta property="og:description" content="${esc(g.lead)}">
<meta property="og:image" content="${ORIGIN}${g.hero?.img || '/assets/og-onda.jpg'}">
${g.kind === 'playa' || g.hero?.theme === 'ny' ? '<link rel="preload" as="image" href="/assets/playa/puerto-480.webp" imagesrcset="/assets/playa/puerto-480.webp 480w, /assets/playa/puerto.webp 958w" imagesizes="100vw">\n' : ''}${g.hero?.img ? `<link rel="preload" as="image" href="${g.hero.img720}" imagesrcset="${g.hero.img720} 720w, ${g.hero.img} ${g.hero.width}w" imagesizes="100vw">\n` : ''}
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css?v=pl87">
${estacionDe(g.kind) ? estacionHead() : ''}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
${faqLd ? `<script type="application/ld+json">${JSON.stringify(faqLd).replace(/</g, '\\u003c')}</script>\n` : ''}
${pack ? `<script>${pack}</script>\n` : ''}${g.hero ? '<script src="/share.js" defer></script>\n' : ''}${g.kind === 'playa' ? '<script src="/clima.js" defer></script>\n' : ''}<script src="/guias.js" defer></script>
<script src="/sw-register.js" defer></script>
</head>
<body${g.hero ? ` class="${g.hero.theme === 'ny' ? 'g-ny' : 'g-fest estacion'}"` : g.kind === 'agenda' ? ' class="g-agenda"' : g.kind === 'playa' ? ' class="g-playa estacion"' : g.kind === 'candlelight' ? ' class="g-candle estacion"' : ''}>
${estacionDe(g.kind) ? estacionHeader({lang, L, homeLabel: esc(P.homeLabel), langNav, switchLabel: esc(P.switchLabel), actual: g.kind, hrefDe: estacionHref(lang)}) : `<header class="g-header">
<a class="wordmark" href="${L.home}" aria-label="${esc(P.homeLabel)}"><img src="/favicon.svg" alt="" width="34" height="34"><span aria-hidden="true">NDA</span></a>
<nav aria-label="${esc(P.navLabel)}">${nav}</nav>
<nav class="lang-switch" aria-label="${esc(P.switchLabel)}">${langNav}</nav>
</header>
`}${g.hero ? g.hero.theme === 'ny' ? newYearHero(g, items, guiasFor(lang).AREAS) : hero(g, months(items)) : g.kind === 'playa' ? beachHero(g, lang) : g.kind === 'candlelight' ? candleHero(g, items) : ''}<main class="g-main">
<p class="crumbs"><a href="${L.home}">ONDA</a> › ${esc(g.h1)}</p>
${g.hero || g.kind === 'playa' || g.kind === 'candlelight' ? '' : `<h1>${esc(g.h1)}</h1>\n`}<p class="lead">${esc(g.lead)}</p>
${resumen ? `<p class="resumen" id="guia-resumen">${esc(resumen)}</p>\n` : ''}${g.links ? `<p class="g-links">${g.links.map(([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`).join(' · ')}</p>\n` : ''}
<p class="updated">${esc(P.updated).replace('{date}', `<span id="guia-fecha">${esc(guiasFor(lang).longDate(TODAY))}</span>`)}</p>
${g.intro ? g.intro(TODAY, lang) : ''}${g.hero ? '<span id="grilla"></span>\n' : ''}${g.kind === 'candlelight' ? '<span id="fechas"></span>\n' : ''}${g.hero?.theme === 'ny' ? zoneChips(items, guiasFor(lang).AREAS) : ''}${g.kind === 'agenda' ? guiasFor(lang).tools(events, TODAY) : ''}${g.kind === 'lluvia' ? `<script type="application/json" id="lluvia-lugares">${JSON.stringify(LUGARES_TECHO).replace(/</g, '\\u003c')}</script>\n` : ''}${g.kind === 'playa' ? `<script type="application/json" id="pl-visuales">${JSON.stringify(visualesPlaya(items)).replace(/</g, '\\u003c')}</script>\n` : ''}<div id="guia-lista" data-kind="${g.kind}"${g.hero && g.hero.theme !== 'ny' ? ' class="festival-lista"' : ''}>
${list}</div>
<p class="empty" id="guia-vacia"${hasPlans ? ' hidden' : ''}>${esc(g.empty)}</p>
${faq.length ? `<section class="faq"><h2>${esc(P.faq)}</h2>\n${faq.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}\n</section>\n` : ''}
<p class="cta"><a href="${L.home}#agenda">${esc(P.cta)}</a></p>
</main>
<footer class="g-footer">
<p>${esc(P.more)} ${guidesFor(lang).filter(x => x.slug !== g.slug).map(x => `<a href="/${x.slug}/">${esc(x.h1)}</a>`).join(' · ')}</p>
<p>${P.footer}</p>
</footer>
</body>
</html>
`;
}

// Página de cada playa: el pique, sus perfiles, el estado del mar en Cleach y «Playa y después»:
// lo que hay hoy en la zona (o lo próximo), sacado de la agenda en cada publicación diaria.
const ZONA_AREA = {'Punta del Este': 'este', 'La Barra y Manantiales': 'barra', 'José Ignacio': 'ignacio', 'Pinares, Solanas y Punta Ballena': 'este', 'Piriápolis y alrededores': 'piria'};
const PAGINA_TX = {
  es: {title: n => `${n}, Punta del Este y alrededores: cómo es y qué hacer después · ONDA`, despues: 'Playa y después', hoyZona: 'Hoy cerca', proximos: 'Lo próximo cerca',
    nada: 'Por ahora no hay planes cargados cerca. Mirá la agenda completa.', volver: 'Todas las playas', zona: 'Zona', ver: 'Ver la agenda completa'},
  en: {title: n => `${n}, Punta del Este area: what it is like and what to do after · ONDA`, despues: 'Beach and after', hoyZona: 'Today nearby', proximos: 'Coming up nearby',
    nada: 'No plans listed nearby yet. Check the full calendar.', volver: 'All beaches', zona: 'Area', ver: 'See the full calendar'},
  pt: {title: n => `${n}, região de Punta del Este: como é e o que fazer depois · ONDA`, despues: 'Praia e depois', hoyZona: 'Hoje perto', proximos: 'Em breve perto',
    nada: 'Por enquanto não há programas perto. Veja a agenda completa.', volver: 'Todas as praias', zona: 'Região', ver: 'Ver a agenda completa'}};
export function beachPage(zona, p, lang) {
  const [nombre, slug, t, pique0] = p;
  const X = lang === 'es' ? null : PLAYAS_TX[lang], L = LANGS[lang], GL = guiasFor(lang), P = PAGINA_TX[lang];
  const U = {...PLAYA_ES, ...(X ? X.ui : {})};
  const label = {...Object.fromEntries(ETIQUETAS), ...(X ? X.etiquetas : {})};
  const tx = (grupo, k) => (X && X[grupo][k]) || k;
  const name = tx('nombres', nombre), pique = X ? (X.piques[nombre] || pique0) : pique0;
  const h = HISTORIAS[nombre] && HISTORIAS[nombre][lang];
  const url = `${ORIGIN}/${guiaPlaya(lang)}/${slugPlaya(nombre)}/`;
  const alts = Object.keys(LANGS).map(k => ({hreflang: LANGS[k].hreflang, label: LANGS[k].label, htmlLang: LANGS[k].htmlLang, url: `${ORIGIN}/${guiaPlaya(k)}/${slugPlaya(nombre)}/`}));
  const area = ZONA_AREA[zona];
  const vig = GL.current(events, TODAY).filter(e => GL.areaOf(e.city) === area);
  const hoy = vig.filter(e => e.date <= TODAY && (e.endDate || e.date) >= TODAY).slice(0, 6);
  const prox = hoy.length ? [] : vig.filter(e => e.date > TODAY).slice(0, 5);
  const fila = e => `<li><a href="/e/${encodeURIComponent(e.id)}/">${esc(e.title)}</a><small>${esc(GL.when(e))} · ${esc(GL.place(e))} · ${esc(GL.price(e))}</small></li>`;
  const cleach = typeof slug === 'string' ? `<a class="b-cleach" href="${CLEACH}/playas/${slug}" target="_blank" rel="noopener">${esc(U.marHoy)}, Cleach <span aria-hidden="true">↗</span></a>`
    : Array.isArray(slug) ? `<p class="pl-tramos"><span>${esc(U.marHoyEn)}</span> ${slug.map(([n, s]) => `<a href="${CLEACH}/playas/${s}" target="_blank" rel="noopener">${esc(tx('tramos', n))}</a>`).join('')}</p>` : '';
  const credito = CLEACH_LOGO ? `${esc(U.por)} <img src="/assets/cleach-logo.png" alt="Cleach" width="40" height="37">` : `${esc(U.por)} <b>Cleach</b>`;
  const ld = {'@context': 'https://schema.org', '@type': 'Beach', name, description: pique, url, inLanguage: L.htmlLang,
    containedInPlace: {'@type': 'Place', name: tx('zonas', zona) + ', Maldonado, Uruguay'}};
  const titulo = P.title(name);
  return `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="tdm-reservation" content="1">
<!-- © ONDA · enonda.app. Prohibido copiar, extraer con bots (scraping), republicar o usar para entrenar IA sin autorización escrita. Google puede indexarlo. https://enonda.app/condiciones/ -->
<meta name="theme-color" content="#FAF7EF">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(pique)}">
<meta name="robots" content="${INDEXAR_EN_GOOGLE ? 'index, follow' : 'noindex, follow'}">
<link rel="canonical" href="${url}">
${alts.map(a => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.url}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${alts[0].url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="${L.ogLocale}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(pique)}">
<meta property="og:image" content="${ORIGIN}/assets/og-onda.jpg">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&display=swap">
<link rel="stylesheet" href="/guias.css?v=pl87">
${estacionHead()}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script src="/sw-register.js" defer></script>
</head>
<body class="g-playa estacion">
${estacionHeader({lang, L, homeLabel: 'ONDA', langNav: alts.map(a => `<a href="${a.url.slice(ORIGIN.length)}" hreflang="${a.hreflang}" lang="${a.htmlLang}"${a.hreflang === L.hreflang ? ' aria-current="page"' : ''}>${a.label}</a>`).join(''), switchLabel: esc(L.switchLabel || 'Idioma'), actual: 'playa', hrefDe: estacionHref(lang), esPagina: false})}<main class="g-main playa-pagina">
<p class="crumbs"><a href="${L.home}">ONDA</a> › <a href="/${guiaPlaya(lang)}/">${esc(X ? X.guia.h1 : 'La playa en Punta del Este')}</a> › ${esc(name)}</p>
<section class="pp-hero">${foto(FOTO_PLAYA[nombre] || FOTO_ZONA[zona], lang, 'pp-foto', {eager: true})}<div class="pp-hero-copy"><p class="pp-zona">${esc(tx('zonas', zona))}</p>
<h1>${esc(name)}</h1></div></section>
${t ? `<p class="pl-tags">${t.split(' ').filter(Boolean).map(k => `<span class="t-${k}">${esc(label[k])}</span>`).join('')}</p>\n` : ''}<p class="pp-pique">${esc(pique)}</p>
${h ? `<p class="pl-historia"><span>${esc(U.historia)}</span> ${esc(h)}</p>\n` : ''}<div class="ph-cleach pp-cleach"><p class="ph-credito">${credito}</p>
<p class="ph-texto">${esc(U.mar)}</p>
${cleach}</div>
<section class="pp-despues"><h2>${esc(P.despues)}</h2>
<h3>${esc(hoy.length ? P.hoyZona : P.proximos)}</h3>
${hoy.length || prox.length ? `<ul class="pp-planes">${(hoy.length ? hoy : prox).map(fila).join('')}</ul>` : `<p>${esc(P.nada)}</p>`}
<p><a href="${L.home}#agenda">${esc(P.ver)}</a></p>
</section>
<p class="cta"><a href="/${guiaPlaya(lang)}/#piques">${esc(P.volver)}</a></p>
</main>
<footer class="g-footer"><p><a href="/">ONDA</a> · ${esc(U.por)} <a href="${CLEACH}" rel="noopener">Cleach</a></p><p>© ONDA · <a href="/condiciones/${lang === 'es' ? '' : '#' + lang}">/condiciones/</a></p></footer>
</body>
</html>
`;
}
export const playasConPagina = () => PLAYAS.flatMap(([zona, l]) => l.filter(conPagina).map(p => [zona, p]));

if (import.meta.url === `file://${process.argv[1]}`) {
  // Hoy llueve: la agenda publicada lleva la marca bajo techo de cada plan, para el selector de la portada.
  const GT = guiasFor('es'); GT.setTecho(LUGARES_TECHO);
  for (const e of events) { if (GT.bajoTecho(e)) e.techo = true; else delete e.techo; }
  fs.writeFileSync(path.join(SITE, 'data/events.json'), JSON.stringify(events, null, 2) + '\n');
  const counts = [];
  for (const lang of Object.keys(LANGS)) {
    const GL = guiasFor(lang);
    for (const g of guidesFor(lang)) {
      const n = GL.count(g.kind, events, TODAY);
      const items = [...new Map(GL.sections(g.kind, events, TODAY).flatMap(s => s.items).map(e => [e.id, e])).values()];
      fs.mkdirSync(path.join(SITE, g.slug), {recursive: true});
      if (g.kind === 'playa') GL.setVisuals(visualesPlaya(items));
      GL.setTecho(LUGARES_TECHO);
      fs.writeFileSync(path.join(SITE, g.slug, 'index.html'), shell(g, GL.render(g.kind, events, TODAY), n > 0, GL.summary(g.kind, events, TODAY), items, lang));
      if (lang === 'es') counts.push(`${g.kind} ${n}`);
    }
  }
  // Sitemap: portada, guías y todas las fichas que Google puede indexar (las de planes vigentes,
  // con el mismo criterio que scripts/share-pages.mjs; también las de fuera de Maldonado, como La Paloma).
  const vigente = e => ID.test(String(e.id || '')) && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') &&
    (e.endDate || e.date) >= TODAY && !['cancelado', 'finalizado', 'retirado'].includes(e.status);
  const fichas = events.filter(vigente).filter(e => fs.existsSync(path.join(SITE, 'e', e.id, 'index.html')))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  // Portada y guías van en los tres idiomas, cada una con sus versiones (hreflang); las fichas, en español.
  const homeAlternates = Object.values(LANGS).map(l => ({hreflang: l.hreflang, url: ORIGIN + l.home}));
  for (const lang of Object.keys(LANGS)) for (const [zona, p] of playasConPagina()) {
    const dir = path.join(SITE, guiaPlaya(lang), slugPlaya(p[0]));
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, 'index.html'), beachPage(zona, p, lang));
  }
  const playaAlts = n => Object.keys(LANGS).map(k => ({hreflang: LANGS[k].hreflang, url: `${ORIGIN}/${guiaPlaya(k)}/${slugPlaya(n)}/`}));
  const urls = [...homeAlternates.map(a => ({loc: a.url, lastmod: TODAY, freq: 'daily', alternates: homeAlternates})),
    ...GUIDES.flatMap(g => guideAlternates(g.kind).map(a => ({loc: a.url, lastmod: TODAY, freq: 'daily', alternates: guideAlternates(g.kind)}))),
    // Guía de fuegos de fin de año: páginas sueltas de scripts/fuegos.mjs; entran si existen.
    ...Object.values(FUEGOS_SLUGS).filter(sl => TODAY <= '2027-01-02' && fs.existsSync(path.join(SITE, sl, 'index.html')))
      .map(sl => ({loc: `${ORIGIN}/${sl}/`, lastmod: '2026-12-31', freq: 'daily'})),
    ...playasConPagina().flatMap(([, p]) => playaAlts(p[0]).map(a => ({loc: a.url, lastmod: TODAY, freq: 'daily', alternates: playaAlts(p[0])}))),
    ...fichas.map(e => ({loc: `${ORIGIN}/e/${e.id}/`, lastmod: /^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt || '') ? e.checkedAt : TODAY, freq: 'weekly'}))];
  fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(u => `  <url><loc>${esc(u.loc)}</loc>${(u.alternates || []).map(a => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.url)}"/>`).join('')}${u.alternates ? `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(u.alternates[0].url)}"/>` : ''}<lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq></url>`).join('\n')}
</urlset>
`);
  console.log(`ONDA guías (${TODAY}): ${counts.join(', ')}; sitemap con ${urls.length} direcciones`);
}
