// ONDA Lab · Asignador visual v5.
// Uso: 'evento'/'experiencia'/'ambos'; coincidencia de formato y sede; reuso no contiguo.
(function(root){
'use strict';
const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const EVENT_ONLY=new Set([
'onda_evento_cine_proyeccion_generica_01','onda_evento_running_carrera_popular_01',
'onda_evento_jazz_ensamble_vivo_01','onda_evento_ballet_danza_clase_01',
'onda_evento_charla_conferencia_generica_01','onda_evento_presentacion_libro_autor_01',
'onda_evento_musica_camara_chelo_piano_01','onda_musica_sunset_casapueblo_publico_01',
'onda_musica_recital_plaza_san_carlos_01','onda_cultura_teatro_maca_funcion_01',
'onda_gastronomia_paella_gigante_piriapolis_01','onda_musica_arboretum_lussich_intimo_01',
'onda_musica_portal_jam_01','onda_musica_dj_casapueblo_01','onda_musica_acustico_jardin_01',
'onda_deporte_running_costero_brava_01',
'onda_deporte_triatlon_costero_mansa_01',
'onda_deporte_trail_running_sierras_animas_01',
'onda_deporte_natacion_aguas_abiertas_01',
'onda_musica_narakan_jam_01',
'onda_musica_concierto_vocal_femenina_01',
'onda_cultura_exposicion_pintura_sala_historica_01',
'onda_musica_ensamble_guitarra_clasica_01'
]);
const EXPERIENCE_ONLY=new Set([
'onda_lifestyle_paseo_jose_ignacio_01','onda_familias_pan_azucar_carpincho_01',
'onda_naturaleza_chajas_laguna_diario_01','onda_familias_jaguel_trepa_01',
'onda_familias_cometa_playa_mansa_01','onda_deporte_rollers_rambla_01',
'onda_bienestar_paseo_perro_mansa_01'
]);
const usage=id=>EVENT_ONLY.has(id)?'evento':EXPERIENCE_ONLY.has(id)?'experiencia':'ambos';
// Imágenes genéricas que son fotos de uso libre: llevan autor y licencia al pie, como pide la licencia.
const FREE_PHOTOS=Object.freeze({
 onda_deporte_polo_partido_foto_01:{credit:'Clément Bucco-Lechat · CC BY-SA 3.0',
  sourceUrl:'https://commons.wikimedia.org/wiki/File:Jaeger-LeCoultre_Polo_Masters_2013_-_31082013_-_Match_Lynx_Energy_vs_Legacy_26.jpg'}
});
function candidates(e){
 const category=normal(e.category),name=normal(e.title),tags=normal(Array.isArray(e.tags)?e.tags.join(' '):'');
 const info=[name,normal(e.description),tags].join(' '),venue=normal(e.place),local=[venue,normal(e.city),normal(e.address)].join(' ');
 const music=/^(musica|fiestas)$/.test(category),culture=category==='cultura',sport=category==='deporte';
 const matches=(text,re)=>re.test(text),arr=[];
 function add(id,score,scope,description){
   if(usage(id)==='experiencia')return;
   const entry={id,src:'./assets/editorial/'+id+'.webp',score,scope,usage:usage(id),
     contextual:scope==='sede',about:description,caption:description+'. Ilustración conceptual ONDA, no es fotografía, cartel ni acreditación del evento.'};
   const free=FREE_PHOTOS[id];
   if(free)Object.assign(entry,{credit:free.credit,sourceUrl:free.sourceUrl,freePhoto:true,
     caption:description+'. Foto ilustrativa de uso libre; no es de este evento.'});
   const prev=arr.findIndex(x=>x.id===id);
   if(prev<0)arr.push(entry);else if(arr[prev].score<score)arr[prev]=entry;
 }
 // Imágenes portables declaradas en un registro; permisos y contexto se siguen validando aquí.
 for(const item of root.ONDAFormats?.candidates(e)||[])add(item.id,item.score,item.scope,item.description);
 // Sede exacta + coincidencia temática: nunca proyectar otra ciudad o escenario.
 if(music&&matches(local,/casapueblo/)&&matches(info,/\b(dj|electronica|techno|house|sunset)\b/))
  add('onda_musica_sunset_casapueblo_publico_01',100,'sede','Sunset electrónico en Casapueblo');
 if(music&&matches(local,/plaza artigas/)&&matches(local,/san carlos/)&&matches(info,/\b(recital|concierto|festival|banda|jornadas carolinas)\b/))
  add('onda_musica_recital_plaza_san_carlos_01',100,'sede','Recital en Plaza Artigas de San Carlos');
 if(music&&matches(local,/arboretum|lussich/)&&matches(info,/\b(musica|recital|acustic|concierto|cantautor|guitarra|jazz)\b/))
  add('onda_musica_arboretum_lussich_intimo_01',100,'sede','Concierto en Arboretum Lussich');
 if(music&&matches(venue+' '+name,/portal bosque|portal jam/)&&matches(info,/\b(jam|improvisacion)\b/))
  add('onda_musica_portal_jam_01',100,'sede','Jam en Portal Bosque');
 if(culture&&matches(local,/maca|atchugarry/)&&matches(info,/\b(teatro|funcion teatral|obra teatral|comedia)\b/)&&!matches(info,/\b(cine|pelicula|documental|proyeccion)\b/))
  add('onda_cultura_teatro_maca_funcion_01',100,'sede','Función de teatro en MACA');
 if(culture&&matches(local,/maca|atchugarry/)&&matches(info,/\b(escultura|muestra de arte|exposicion de arte)\b/))
  add('onda_cultura_maca_esculturas_01',99,'sede','Recorrido de esculturas del MACA');
 if(culture&&matches(venue,/paseo san fernando/)&&matches(info,/\b(libro|literatura|feria literaria)\b/))
  add('onda_cultura_feria_libro_paseo_san_fernando_01',100,'sede','Feria de libros en Paseo San Fernando');
 if(culture&&matches(venue,/pueblo gaucho/)&&matches(info,/\b(feria|turismo|rural|artesania|productores)\b/))
  add('onda_cultura_feria_rural_pueblo_gaucho_01',100,'sede','Feria rural en Pueblo Gaucho');
 if(category==='gastronomia'&&matches(local,/piriapolis/)&&matches(info,/\b(paella|cocina comunitaria)\b/)&&!matches(info,/\b(monumento|inauguracion|homenaje)\b/))
  add('onda_gastronomia_paella_gigante_piriapolis_01',100,'sede','Paella comunitaria en Piriápolis');
 if(category==='gastronomia'&&matches(venue,/rambla/)&&matches(local,/piriapolis/)&&matches(info,/\b(feria|gastronomica|food truck|mercado)\b/))
  add('onda_gastronomia_feria_rambla_piriapolis_01',100,'sede','Feria gastronómica en rambla de Piriápolis');
 if(category==='encuentros'&&matches(venue,/el popu/)&&matches(info,/\b(bar|encuentro|social|musica)\b/))
  add('onda_lifestyle_patio_nocturno_la_barra_01',100,'sede','Encuentro en El Popu');
 if(sport&&matches(local,/laguna garzon/)&&matches(info,/\bkayak\b/))
  add('onda_naturaleza_kayak_laguna_garzon_01',100,'sede','Kayak en Laguna Garzón');
 if(sport&&matches(local,/laguna del sauce|laguna sauce/)&&matches(info,/\b(vela|navegacion)\b/))
  add('onda_deporte_vela_laguna_sauce_01',100,'sede','Navegación a vela en Laguna del Sauce');
 if(sport&&matches(local,/la barra|arroyo maldonado/)&&matches(info,/\b(sup|paddle|stand up paddle)\b/))
  add('onda_deporte_sup_puente_barra_01',100,'sede','Paddle sobre el Arroyo Maldonado');
 if(sport&&matches(local,/la barra/)&&matches(info,/\b(skate|skateboard)\b/))
  add('onda_deporte_skate_la_barra_01',100,'sede','Skate en La Barra');
 // Formatos sin identificación de sede.
 // Polo: foto genérica de un partido (uso libre); el nombre del club de la sede no cuenta.
 if(sport&&matches(name+' '+tags,/\bpolo\b/))
  add('onda_deporte_polo_partido_foto_01',98,'formato','Partido de polo');
 // After, sunset o fiesta al atardecer: escena ONDA de atardecer, sin sede reconocible.
 if(music&&matches(info,/\b(after|afters|sunset|atardecer|puesta de sol|day party)\b/)&&!matches(info,/\b(orquesta|sinfonic[oa]|filarmonic[oa]|coro|camerata)\b/)&&!matches(local,/casapueblo/))
  add('onda_fiesta_atardecer_after_01',86,'formato','Fiesta al atardecer');

 // Nuevas escenas aprobadas: compatibilidad de formato, sede y geografía.
 const formatId=root.ONDAFormats?.classify(e)?.id;
 if(culture&&e.kind==='exposicion'&&matches(venue,/museo regional francisco mazzoni|museo mazzoni/)&&matches(info,/\b(pintura|exposicion|muestra)\b/))
   add('onda_cultura_exposicion_pintura_sala_historica_01',103,'sede','Exposición pictórica en espacio cultural patrimonial');
 if(culture&&(e.kind==='exposicion'||matches(info,/\b(exposicion de pintura|muestra de arte)\b/)))
   add('onda_cultura_exposicion_pintura_sala_historica_01',40,'formato','Ilustración conceptual de exposición; no retrata esta muestra');
 if(music&&matches(venue,/pueblo narakan/)&&matches(info,/\b(jam|improvisacion|soul|funk|jazz)\b/))
   add('onda_musica_narakan_jam_01',104,'sede','Música en vivo en Pueblo Narakan');
 if(music&&matches(info,/\b(hilda lizarazu|cantante femenina|voz femenina|cantautora)\b/)&&matches(info,/\b(concierto|rock|pop|show|canciones)\b/))
   add('onda_musica_concierto_vocal_femenina_01',96,'formato','Concierto con cantante femenina en sala');
 if(sport&&formatId==='running'&&matches(local,/playa brava|punta del este/))
   add('onda_deporte_running_costero_brava_01',102,'formato','Corrida costera en Punta del Este');
 if(sport&&formatId==='triatlon'&&matches(local,/punta del este|playa mansa/))
   add('onda_deporte_triatlon_costero_mansa_01',102,'formato','Triatlón costero en Punta del Este');
 if(sport&&formatId==='ciclismo'&&matches(local,/piriapolis/)&&matches(info,/\b(ciclismo|ruta|fondo|bicicleta)\b/))
   add('onda_deporte_ciclismo_ruta_piriapolis_01',102,'sede','Ciclismo de ruta en paisaje de Piriápolis');
 if(sport&&formatId==='trail_running'&&matches(local,/sierras?|animas|pan de azucar|maldonado|piriapolis/))
   add('onda_deporte_trail_running_sierras_animas_01',95,'formato','Trail running en terreno serrano');
 if(sport&&formatId==='beach_voley'&&matches(local,/playa mansa|punta del este/))
   add('onda_deporte_beach_volley_playa_mansa_01',96,'formato','Vóley de playa entre amigos');
 if(sport&&matches(info,/\b(surf|surfista|surfear)\b/)&&matches(local,/montoya|la barra/))
   add('onda_deporte_surf_montoya_maniobra_01',102,'sede','Surf en Playa Montoya o La Barra');





 if(culture&&matches(info,/\b(mosaico|ceramica|taller creativo|taller de arte|taller de dibujo)\b/))
  add('onda_cultura_taller_creativo_mosaicos_01',94,'formato','Taller artístico');


 if(music&&matches(info,/\b(acustico|acustica|cantautor|guitarra acustica)\b/)&&matches(info,/\b(concierto|musica|recital|canciones|show)\b/)&&!matches(info,/\b(orquesta|metal|sinfonica|rock pesado)\b/))
  add('onda_musica_acustico_jardin_01',83,'formato','Concierto acústico conceptual');
 if(music&&matches(info,/\b(canciones desnudas|concierto intimo|guitarra y voz)\b/))
  add('onda_musica_acustico_jardin_01',57,'formato','Música íntima conceptual, no representa a los artistas');


 if(sport&&matches(info,/\b(surf|surfista|surfear)\b/)&&matches(local,/playa brava|punta del este/))
  add('onda_deporte_surf_playa_brava_01',92,'formato','Surf en Punta del Este');
 if(sport&&matches(info,/\b(gravel|mountain bike|mountain-bike|mtb|ciclismo de sendero)\b/)&&matches(local,/arboretum|lussich/))
  add('onda_naturaleza_bicicleta_sendero_lussich_01',92,'sede','Ciclismo en Lussich');

 if(category==='aire libre'&&matches(info,/\b(dunas|caminata costera|senderismo costero|pasarela de playa)\b/))
  add('onda_naturaleza_caminata_dunas_pasarela_01',92,'formato','Caminata por las dunas');

 // Propuesta 2026-12-11: mejores coincidencias con imágenes ya aprobadas, antes del ambiente general.
 if(music&&matches(info,/\b(camerata|candlelight|pianista|piano|vivaldi|cuarteto de cuerdas)\b/))
  add('onda_evento_musica_camara_chelo_piano_01',88,'formato','Concierto de música clásica o de cámara');
 if(music&&matches(info,/\b(jazz|escalandrum|malosetti)\b/))
  add('onda_evento_jazz_ensamble_vivo_01',87,'formato','Música de jazz en vivo');
 if(culture&&matches(info,/\b(conferencia|charla|neurociencia|ideas|bachrach)\b/))
  add('onda_evento_charla_conferencia_generica_01',80,'formato','Charla frente al público');
 if(culture&&matches(info,/\b(poetas?|poesia|lectura de poemas)\b/))
  add('onda_evento_presentacion_libro_autor_01',80,'formato','Lectura y conversación literaria');
 if(category==='encuentros'&&matches(info,/\b(congreso|foro|meetup|summit|jornadas? profesional|agronegocios)\b/))
  add('onda_evento_charla_conferencia_generica_01',80,'formato','Congreso o encuentro profesional');
 if(category==='encuentros'&&matches(info,/\b(bienestar|yoga|meditacion)\b/))
  add('onda_bienestar_yoga_patio_luminoso_01',80,'formato','Jornada de bienestar al aire libre');

 // Selección flexible: el ambiente ilustra la actividad, no asegura artista, escenario ni fecha.
 const ambient={
  musica:['onda_musica_acustico_jardin_01','onda_musica_concierto_vocal_femenina_01','onda_evento_jazz_ensamble_vivo_01'],
  fiestas:['onda_lifestyle_patio_nocturno_la_barra_01'],
  cultura:['onda_cultura_exposicion_pintura_sala_historica_01','onda_evento_charla_conferencia_generica_01','onda_cultura_taller_creativo_mosaicos_01'],
  gastronomia:['onda_gastronomia_feria_rambla_piriapolis_01','onda_gastronomia_paella_gigante_piriapolis_01'],
  'aire libre':['onda_naturaleza_caminata_dunas_pasarela_01'],
  bienestar:['onda_bienestar_yoga_patio_luminoso_01'],
  encuentros:['onda_lifestyle_patio_nocturno_la_barra_01']
 };
 const sports={
  ciclismo:['onda_deporte_ciclismo_ruta_piriapolis_01'],
  surf:['onda_deporte_surf_playa_brava_01','onda_deporte_surf_montoya_maniobra_01'],
  beach_voley:['onda_deporte_beach_volley_playa_mansa_01'],
  trail_running:['onda_deporte_trail_running_sierras_animas_01','onda_evento_running_carrera_popular_01'],
  running:['onda_evento_running_carrera_popular_01','onda_deporte_running_costero_brava_01'],
  natacion_aguas_abiertas:['onda_deporte_natacion_aguas_abiertas_01'],
  triatlon:['onda_deporte_triatlon_costero_mansa_01'],
  tenis:['onda_deporte_tenis_ultimo_punto_01']
 };
 let pool=sport?(sports[formatId]||[]):(ambient[category]||[]);
 if(culture&&matches(info,/\b(monumento|inauguracion|homenaje)\b/))pool=pool.filter(id=>id!=='onda_cultura_exposicion_pintura_sala_historica_01');
 // Banco por tipo: cada ficha arranca en una variante distinta según su id, para que no se repita siempre la primera.
 if(pool.length>1){const k=stableHash(e.id)%pool.length;pool=pool.slice(k).concat(pool.slice(0,k))}
 for(const [i,id] of pool.entries())add(id,22-i,'ambiente','Escena conceptual de la actividad; no representa artistas, lugar ni evento concreto');

 return arr.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}

const BRANDS=Object.freeze([
 {id:'onda_fallback_serigrafia_01_azul_naranja',variant:'fb-01',about:'Azul tinta, naranja y marfil'},
 {id:'onda_fallback_serigrafia_02_fucsia_naranja',variant:'fb-02',about:'Azul tinta, fucsia y naranja'},
 {id:'onda_fallback_serigrafia_03_lima_violeta',variant:'fb-03',about:'Lima, violeta y naranja'}
]);
function stableHash(input){let hash=2166136261;for(const ch of String(input??''))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;return hash}
function fallback(e,blocked=new Set()){
 const shift=stableHash(e.id)%BRANDS.length;
 const choices=BRANDS.map((_,i)=>BRANDS[(shift+i)%BRANDS.length]);
 const brand=choices.find(x=>!blocked.has(x.id))||choices[0];
 return {id:brand.id,src:'./assets/editorial/'+brand.id+'.webp',scope:'identidad',usage:'evento',score:0,variant:brand.variant,contextual:false,
 about:brand.about,caption:'Identidad gráfica ONDA; no representa el evento, el artista ni la sede.'};
}
// La URL real de la fuente es suficiente para usar la imagen en esta beta.
// Crédito, estado de derechos y origen se conservan si están disponibles, sin bloqueo burocrático.
const remoteHttps=x=>typeof x==='string'&&/^https:\/\/[a-z0-9.-]+(?:\/[^\s<>"']*)?$/i.test(x)&&!x.includes('@')&&!/\/(?:undefined|null|nan)(?:[/?#]|$)/i.test(x);
const photoAsset=x=>remoteHttps(x)||(typeof x==='string'&&/^\.\/assets\/[a-z0-9/_-]+\.(?:jpe?g|png|webp)$/i.test(x));
function photo(e){
 if(!e||!photoAsset(e.imageUrl))return null;
 const caption=String(e.imageAlt||('Imagen del evento '+(e.title||''))).trim();
 const credit=String(e.imageCredit||e.sourceName||'Fuente del evento').trim();
 const sourceUrl=remoteHttps(e.imageSourceUrl)?e.imageSourceUrl:remoteHttps(e.sourceUrl)?e.sourceUrl:null;
 const posterFromMaca=/^https:\/\/entradas\.macamuseo\.org\/evento\/[^?#]+\/og(?:[?#]|$)/i.test(e.imageUrl);
 const imageType=e.imageType==='poster'||e.imageType==='flyer'||posterFromMaca?'poster':e.imageType||'photo';
 return {id:'foto:'+e.imageUrl,src:e.imageUrl,scope:'foto',usage:'evento',score:200,
  contextual:true,caption,credit,sourceUrl,imageType,imageLayout:e.imageLayout||'auto',aspectRatio:e.imageAspectRatio||0};
}
function select(e){return photo(e)||candidates(e)[0]||fallback(e)}
function allocate(events,{columns=1}={}){
 // Imágenes reutilizables: prohibición local únicamente para vecinos reales en la grilla.
 const cols=Number.isInteger(columns)&&columns>0?columns:1;
 const result=new Map(),placed=[];
 for(const e of events){
  if(!e?.id||result.has(e.id))continue;
  const i=placed.length,blocked=new Set();
  if(i>0&&i%cols!==0)blocked.add(result.get(placed[i-1].id).id);
  if(i>=cols)blocked.add(result.get(placed[i-cols].id).id);
  const choices=candidates(e);
  const visual=photo(e)||choices.find(x=>!blocked.has(x.id))||fallback(e,blocked);
  result.set(e.id,visual);placed.push(e);
 }
 return result;
}
root.ONDAVisual=Object.freeze({usage,candidates,photo,select,allocate,fallback});
})(globalThis);
