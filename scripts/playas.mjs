// ONDA · guía de playas: el pique de cada playa, con etiquetas para filtrar y la fuente de cada dato.
// Solo lo que no muestra Cleach (olas, viento, UV y avisos los ve la gente en Cleach, con el enlace de cada playa).
// Datos revisados el 21/12/2026. Cada pique lleva sus fuentes (claves de FUENTES). Si una fuente cambia, se corrige acá.
// Las reglas de perros y la playa accesible pueden cambiar de una temporada a otra: van con su fuente y su fecha.

export const CLEACH = 'https://www.cleach.app';
// Logo de Cleach como crédito, puesto el 21/12/2026 por decisión de Javier. Para sacarlo: false acá (queda en texto). Su sitio dice
// «© 2026 Cleach. Todos los derechos reservados.» y no tiene página de marca (revisado 21/12/2026).
export const CLEACH_LOGO = true;

export const ETIQUETAS = [
  ['calma', 'Agua calma'], ['ninos', 'Con niños'], ['surf', 'Surf'], ['atardecer', 'Atardecer'], ['perro', 'Con perro'],
  ['accesible', 'Accesible'], ['deporte', 'Deportes'], ['paseo', 'Para caminar'], ['pesca', 'Pesca'], ['fiesta', 'Ambiente de fiesta'], ['nudista', 'Nudista'],
];

export const FUENTES = {
  im: ['Intendencia de Maldonado · Playas', 'https://www.maldonado.gub.uy/descubre-maldonado/playas'],
  imAcc: ['Intendencia de Maldonado · Turismo accesible', 'https://www.maldonado.gub.uy/turismo-accesible'],
  accDic25: ['Montevideo Portal, 25/12/2025 · playas accesibles', 'https://www.montevideo.com.uy/Tiempo-libre/Reabren-playas-accesibles-en-Maldonado-con-nuevas-sillas-anfibias-y-mejoras-uc947591'],
  guardavidas: ['Revista CERO, 27/11/2026 · guardavidas', 'https://www.revistacero.com.uy/guardavidas-playas-maldonado-hasta-31-marzo-2027'],
  chihuahua: ['Montevideo Portal, 12/12/2012 · límites de Chihuahua', 'https://www.montevideo.com.uy/Archivo/Playa-chihuahua-establecen-nuevos-limites-uc186940'],
  wikiPde: ['Wikipedia · Punta del Este', 'https://es.wikipedia.org/wiki/Punta_del_Este'],
  wikiBallena: ['Wikipedia · Punta Ballena', 'https://es.wikipedia.org/wiki/Punta_Ballena'],
  wikiColorada: ['Wikipedia · Punta Colorada', 'https://en.wikipedia.org/wiki/Punta_Colorada'],
  fodors: ['Fodor\'s · Punta del Este', 'https://www.fodors.com/world/south-america/uruguay/punta-del-este/review-445951.html'],
  culture: ['Culture Trip · surf en Punta del Este', 'https://theculturetrip.com/south-america/uruguay/articles/the-best-surf-beaches-in-punta-del-este'],
  observador: ['El Observador · playas para surf', 'https://www.elobservador.com.uy/nota/las-cinco-mejores-playas-para-hacer-surf-en-maldonado-y-rocha-202162816450'],
  sanfran: ['InfoCasas · San Francisco', 'https://www.infocasas.com.uy/blog/?p=1533'],
  costero: ['Intendencia de Maldonado · Recuperación del espacio costero', 'https://maldonado.gub.uy/recuperacion-del-espacio-costero'],
  presidencia: ['Presidencia, 02/01/2018 · cuidar las playas', 'https://www.gub.uy/presidencia/comunicacion/noticias/gobierno-insta-veraneantes-cuidar-playas-proteger-ecosistemas-marinos-uruguay'],
  fauna: ['Ministerio de Ambiente, 18/09/2023 · fauna en la playa', 'https://www.gub.uy/ministerio-ambiente/comunicacion/noticias/recomendaciones-ante-deteccion-casos-influenza-aviar-lobos-marinos'],
  gorriti: ['Lanchas a Isla Gorriti (servicio desde el puerto)', 'https://www.islagorriti.com/'],
  casapueblo: ['Casapueblo · Ceremonia al Sol', 'https://casapueblo.com.uy/ceremonia-al-sol/'],
  miradores: ['Uber Uruguay · miradores de Punta del Este', 'https://www.uber.com/es-UY/blog/mirador-punta-del-este'],
  wikiPiria: ['Wikipedia · Piriápolis', 'https://es.wikipedia.org/wiki/Piri%C3%A1polis'],
};

// [nombre, página en Cleach (o null, o tramos [[nombre, página]]), etiquetas, pique, fuentes, planes de ONDA que van en la tarjeta (lugar)]
export const PLAYAS = [
  ['Punta del Este', [
    ['La Mansa', [['Paradas 1 a 7', 'mansa-parada-1-a-7-31'], ['8 y 9', 'mansa-paradas-8-y-9-28'], ['12 a 16', 'mansa-paradas-12-a-16-26'], ['19 a 24', 'mansa-paradas-19-a-24-25'], ['Muelle de Mailhos', 'muelle-de-mailhos-34']],
      'calma ninos atardecer accesible', 'Agua de la bahía, casi siempre calma: la más cómoda para ir con niños, y el sol se pone sobre el mar. En la parada 8 la Intendencia arma en verano la playa accesible, con sillas anfibias (el verano pasado abrió el 2 de enero, de 7 a 20 h).', ['wikiPde', 'fodors', 'imAcc', 'accDic25'], /Playa Mansa|Mailhos/i],
    ['El Emir', 'el-emir-36', 'surf', 'Olas fuertes de izquierda y derecha a pasos del centro: de las preferidas de los surfistas. La punta de roca de la derecha es solo para expertos. Para nadar, con cuidado.', ['culture', 'fodors']],
    ['Playa de los Ingleses', 'playa-de-los-ingleses-35', 'paseo', 'Arena fina, viento y olas fuertes. Más para caminar que para bañarse.', ['fodors']],
    ['La Olla', 'la-olla-37', 'surf', 'Ola izquierda larga que rompe en roca y termina en arena. Hay escuela de surf en la arena, así que sirve para aprender. La corriente aumenta cuando sube el mar.', ['culture']],
    ['La Brava', [['Paradas 5 a 15', 'brava-parada-5-a-15-42'], ['20 a 30', 'brava-punta-del-este-parada-20-a-30-46']],
      'surf perro', 'El mar fuerte, del lado del océano, con olas de hasta 2 metros para surfistas con experiencia. Desde la arena se ve la Isla de Lobos. Entre las paradas 25 y 27 se puede ir con perro: es zona habilitada por la Intendencia.', ['observador', 'wikiPde', 'im'], /Playa Brava|Los Dedos/i],
  ]],
  ['La Barra y Manantiales', [
    ['Posta del Cangrejo', 'posta-del-cangrejo-55', 'surf', 'A pasos de La Barra, cerca de restaurantes y tiendas. Ola izquierda larga y escuela de surf en verano: buena para empezar. En temporada alta se llena.', ['culture']],
    ['Montoya', 'montoya-12', 'surf deporte fiesta', 'Gente joven, vóley y fútbol en la arena, y campeonatos de surf. Hay olas sobre arena todo el año.', ['fodors', 'culture'], /Montoya/i],
    ['Bikini', 'bikini-13', 'fiesta surf', 'La playa para ver y que te vean: en temporada alta hay DJs hasta el atardecer. Ola rápida para surfistas de nivel medio y avanzado.', ['fodors', 'culture']],
  ]],
  ['José Ignacio', [
    ['Brava de José Ignacio', 'brava-de-jose-ignacio-49', 'surf deporte', 'El lado del océano: surf de nivel medio a alto, con fondo de arena y roca. También se hace windsurf.', ['observador', 'fodors']],
    ['Mansa de José Ignacio', 'mansa-de-jose-ignacio-50', 'calma', 'Del otro lado de la península, el lado tranquilo para bañarse.', ['fodors']],
  ]],
  ['Pinares, Solanas y Punta Ballena', [
    ['Pinares', 'pinares-24', 'atardecer paseo', 'Sigue a la Mansa hacia el oeste. Agua más honda, arena con piedras y pocos servicios: tranquila, para caminar y mirar el sol.', ['fodors']],
    ['Solanas', 'solanas-8', 'calma ninos atardecer', 'Mira al poniente, con agua calma y arena fina: de las preferidas para ir con niños chicos. Arriba, en Punta Ballena, está Casapueblo.', ['wikiBallena', 'fodors'], /Solanas/i],
    ['Las Grutas', 'las-grutas-22', 'paseo', 'Del lado este de Punta Ballena: grutas, rocas y arena gruesa, con vista a Punta del Este y la Isla Gorriti.', ['wikiBallena']],
    ['Sauce de Portezuelo', 'sauce-de-portezuelo-18', 'calma atardecer', 'Portezuelo mira al poniente, con agua calma y mucha arena fina.', ['wikiBallena']],
    ['Chihuahua', null, 'nudista', 'La playa naturista de Maldonado. La Intendencia fijó la zona en 2012: entre el arroyo El Potrero y la calle El Foque, hasta las dunas, con carteles que la marcan.', ['im', 'chihuahua']],
  ]],
  ['Piriápolis y alrededores', [
    ['Piriápolis', 'piriapolis-6', 'accesible perro', 'La vida va por la rambla de los Argentinos. En verano hay playa accesible en La Rinconada, con sillas anfibias, y sobre la rambla, entre Artigas y Julián Laguna, se puede ir con perro.', ['imAcc', 'accDic25', 'im']],
    ['San Francisco', 'san-francisco-16', 'surf', 'Unos 2 km de arena blanca, con olas más fuertes y agua más honda que en el centro de Piriápolis: atrae surfistas. Ambiente familiar y pocos servicios, sobre todo paradores.', ['sanfran']],
    ['Punta Colorada', 'punta-colorada-7', 'deporte pesca', 'Tiene dos lados: en el manso se juega al fútbol y al vóley en la arena, y en el bravo se pesca. Las rocas del oeste forman piletas al reparo del viento.', ['wikiColorada']],
    ['Playa Grande y Playa Verde', [['Playa Grande', 'playa-grande-15'], ['Playa Verde', 'playa-verde-4']], '', '', []],
    ['Solís', 'solis-1', 'accesible perro', 'En verano la Intendencia pone playa accesible en el sector central. En las desembocaduras de los arroyos Espinas y Las Flores se puede ir con perro.', ['imAcc', 'accDic25', 'im']],
  ]],
];

// Planes con el mar de fondo: la parte editorial de la guía. Precios y horarios con la fecha en que se leyeron.
// {kicker, titulo, texto, datos: [[etiqueta, valor]], fuentes, ceremonia?: true (la hora se calcula con el atardecer)}
export const PLANES = [
  {kicker: 'A 15 minutos en lancha', titulo: 'Un día en la Isla Gorriti',
    texto: 'Frente a la Mansa hay una isla con bosque de pinos, restos de una batería con cañones antiguos y dos playas al reparo: Playa Honda, donde fondean los veleros en verano, y Puerto Jardín. Es reserva natural y Patrimonio Histórico Nacional, así que no hay nada construido: llevá sombrilla, agua y comida, y traé tu basura de vuelta.',
    datos: [['Salidas', 'del puerto de Punta del Este, desde las 9, cada 30 minutos, si el mar deja'], ['Pasaje', '$ 500 ida y vuelta; menores de 9, $ 400; menores de 3, gratis'], ['Ojo', 'no se puede hacer fuego ni ir con mascotas']],
    fuentes: ['gorriti', 'wikiPde']},
  {kicker: 'Todos los días, 15 minutos antes de que se ponga el sol', titulo: 'La Ceremonia al Sol en Casapueblo', ceremonia: true,
    texto: 'En la terraza de la casa que Carlos Páez Vilaró construyó sobre Punta Ballena, cada tarde se despide al sol con sus palabras. Abajo, Solanas y Portezuelo miran al poniente: si preferís la arena, el atardecer es el mismo.',
    datos: [['Entrada', '$ 600; residentes y mayores de 65, $ 500; menores de 12, gratis'], ['Dónde', 'Carlos Páez Vilaró s/n, Punta Ballena']],
    fuentes: ['casapueblo', 'wikiBallena']},
  {kicker: 'En la punta de la península', titulo: 'El atardecer desde el Pabellón Nacional',
    texto: 'Donde termina la rambla Artigas hay una plaza con la bandera y bancos mirando al agua: el lugar de la ciudad para ver caer el sol. De camino, en el puerto, los lobos marinos descansan junto a los barcos de pesca.',
    datos: [['Cuánto sale', 'nada']],
    fuentes: ['miradores']},
  {kicker: 'Piriápolis desde arriba', titulo: 'El Cerro San Antonio',
    texto: 'A 130 metros sobre la bahía, con la capilla arriba y toda la costa de Piriápolis a la vista. Se sube en aerosilla, a pie o en auto, y después la playa está ahí abajo.',
    datos: [['Cómo subir', 'aerosilla, caminando o en auto']],
    fuentes: ['wikiPiria', 'sanfran']},
];

// Cuidemos la playa: buenas prácticas, cada una con su fuente oficial. [título, texto, fuentes]
export const CUIDADO = [
  ['Entrá por las bajadas', 'Las dunas frenan el viento y las olas y protegen la costa. Los atajos entre la arena las cortan: usá las pasarelas y los accesos habilitados.', ['costero', 'presidencia']],
  ['La arena se queda', 'No te lleves arena, piedras ni conchillas: eso acelera la erosión, y sacar arena está penado por ley. Tampoco se entra a la playa con vehículos.', ['presidencia']],
  ['Lo que traés, te lo llevás', 'Bolsas, botellas, latas y colillas vuelven con vos. En la Isla Gorriti, además, no se puede hacer fuego.', ['gorriti']],
  ['Si ves un lobo marino o un animal herido', 'No te acerques, no lo toques ni le des de comer, y mantené a tu perro con correa y lejos. Avisá a las autoridades.', ['fauna']],
  ['Perros, solo donde se puede', 'En Maldonado hay zonas habilitadas para ir con perro, marcadas en las tarjetas de cada playa. En el resto, mejor dejarlo en casa.', ['im']],
];

export const GUARDAVIDAS = 'Hay guardavidas en 94 puestos, de Solís Grande a José Ignacio, todos los días de 9:30 a 19:30 hasta el 31 de marzo. Bañate donde hay bandera.';

// La historia de cada playa (texto de Javier con ChatGPT, revisado contra una fuente antes de publicar).
// Clave: el nombre de la playa como en PLAYAS. {es, en, pt, fuentes: [[nombre, dirección]]}. Sin fuente, no se publica.
export const HISTORIAS = {};

// Fotos de la sección: solo de Wikimedia Commons con licencia libre (CC BY, CC BY-SA o CC0), con su autor y su licencia.
// Revisadas el 21/12/2026. ONDA las recortó y las comprimió (en La Barra se sacó la marca de agua del pie);
// el crédito va al pie de cada foto y enlaza a la página del archivo, donde está la licencia completa.
// Archivos en site/assets/playa/<clave>.webp (ancho 960) y <clave>-480.webp.
export const FOTOS = {
  puerto: {w: 958, h: 718, autor: 'Jimmy Baikovicius', lic: 'CC BY-SA 2.0', url: 'https://commons.wikimedia.org/wiki/File:Punta_del_Este_over_Mavic_Air_2_201229-0026-jikatu_(50774418958).jpg',
    alt: {es: 'La península de Punta del Este desde el aire, con el puerto lleno de veleros', en: 'The Punta del Este peninsula from the air, with the harbor full of sailboats', pt: 'A península de Punta del Este vista do alto, com o porto cheio de veleiros'}},
  brava: {w: 958, h: 718, autor: 'NaBUru38', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Anochecer_en_los_Dedos_de_Punta_del_Este,_abril_de_2024_-_06.jpg',
    alt: {es: 'La Brava al caer la tarde, desde la zona de Los Dedos', en: 'La Brava at dusk, seen from the Los Dedos area', pt: 'La Brava ao entardecer, vista da região de Los Dedos'}},
  mansa: {w: 958, h: 637, autor: 'Rosina Peixoto', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Playa_Mansa,_Punta_del_Este.JPG',
    alt: {es: 'La Mansa con el agua quieta y los edificios de Punta del Este al fondo', en: 'La Mansa with still water and the Punta del Este towers behind', pt: 'La Mansa com a água calma e os prédios de Punta del Este ao fundo'}},
  barra: {w: 958, h: 445, autor: 'Marcelo Campi', lic: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:La_Barra_(172035767).jpeg',
    alt: {es: 'La desembocadura del arroyo Maldonado en La Barra al atardecer, desde el aire', en: 'The mouth of the Maldonado stream at La Barra at sunset, from the air', pt: 'A foz do arroio Maldonado em La Barra ao pôr do sol, vista do alto'}},
  ignacio: {w: 958, h: 718, autor: 'Jimmy Baikovicius', lic: 'CC BY-SA 2.0', url: 'https://commons.wikimedia.org/wiki/File:Faro_de_Jos%C3%A9_Ignacio_a%C3%A9rea.jpg',
    alt: {es: 'El faro de José Ignacio sobre las rocas, con la playa detrás', en: 'The José Ignacio lighthouse on the rocks, with the beach behind', pt: 'O farol de José Ignacio sobre as pedras, com a praia atrás'}},
  ballena: {w: 647, h: 798, autor: 'Coquimbo58', lic: 'CC0', url: 'https://commons.wikimedia.org/wiki/File:Punta_Ballena_Aereo.jpg',
    alt: {es: 'Punta Ballena desde el aire, entre Portezuelo y Solanas', en: 'Punta Ballena from the air, between Portezuelo and Solanas', pt: 'Punta Ballena vista do alto, entre Portezuelo e Solanas'}},
  piria: {w: 958, h: 721, autor: 'CITY MVD', lic: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Piri%C3%A1polisgeneral.jpg',
    alt: {es: 'La bahía de Piriápolis desde lo alto, con la rambla y los cerros detrás', en: 'Piriápolis bay from above, with the promenade and the hills behind', pt: 'A baía de Piriápolis vista do alto, com a orla e os morros atrás'}},
  gorriti: {w: 598, h: 380, autor: 'Daniel Stonek', lic: 'CC BY 3.0', url: 'https://commons.wikimedia.org/wiki/File:Pedele2164.jpg',
    alt: {es: 'La Isla Gorriti desde el aire, frente a la costa de Punta del Este', en: 'Gorriti Island from the air, off the Punta del Este coast', pt: 'A Ilha Gorriti vista do alto, em frente à costa de Punta del Este'}},
  casapueblo: {w: 958, h: 636, autor: 'Wagner T. Cassimiro "Aranha"', lic: 'CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:Casapueblo.jpg',
    alt: {es: 'Casapueblo, la casa blanca de Carlos Páez Vilaró sobre el mar', en: 'Casapueblo, the white house Carlos Páez Vilaró built over the sea', pt: 'Casapueblo, a casa branca de Carlos Páez Vilaró sobre o mar'}},
  pabellon: {w: 960, h: 528, autor: 'Juan Pablo Orradre', lic: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Atardecer_en_plena_pen%C3%ADnsula_de_Punta_del_Este.jpg',
    alt: {es: 'El sol cae sobre el agua, visto desde la rambla de la península de Punta del Este', en: 'The sun going down over the water, seen from the Punta del Este peninsula promenade', pt: 'O sol se pondo sobre a água, visto da orla da península de Punta del Este'}},
  sanantonio: {w: 960, h: 540, autor: 'Rafael Pereira', lic: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Cerro_San_Antonio_en_Piriapolis.jpg',
    alt: {es: 'Piriápolis y su bahía al atardecer, vistas desde lo alto del Cerro San Antonio', en: 'Piriápolis and its bay at dusk, seen from the top of Cerro San Antonio', pt: 'Piriápolis e sua baía ao entardecer, vistas do alto do Cerro San Antonio'}}};
// Qué foto va en cada zona, en cada playa que tiene la suya y en cada plan (por su lugar en PLANES).
export const FOTO_ZONA = {'Punta del Este': 'brava', 'La Barra y Manantiales': 'barra', 'José Ignacio': 'ignacio',
  'Pinares, Solanas y Punta Ballena': 'ballena', 'Piriápolis y alrededores': 'piria'};
export const FOTO_PLAYA = {'La Mansa': 'mansa', 'La Brava': 'brava'};
export const FOTO_PLAN = ['gorriti', 'casapueblo', 'pabellon', 'sanantonio'];
