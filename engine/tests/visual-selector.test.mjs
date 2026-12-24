import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const ctx={};ctx.globalThis=ctx;
for(const f of ['format-registry.js','visual-selector.js','visuals.js'])runInNewContext(readFileSync(new URL('../../site/'+f,import.meta.url),'utf8'),ctx);
const V=ctx.ONDAVisuals,select=ctx.ONDAVisual.select;
const events=JSON.parse(readFileSync(new URL('../../site/data/events.json',import.meta.url),'utf8'));
const e=(title,category='Cultura',place='Museo MACA',tags=[])=>({id:title,title,category,place,city:'Maldonado',tags,description:''});
test('50 imágenes de la biblioteca (48 ilustraciones aprobadas + polo de uso libre y atardecer) con permisos de uso evento, experiencia o ambos',()=>{
 assert.equal(V.catalog.length,50);
 assert.equal(new Set(Array.from(V.catalog.map(x=>x.id))).size,50);
 assert.ok(V.catalog.every(x=>['evento','experiencia','ambos'].includes(x.usage)));
 for(const x of V.catalog)assert.ok(existsSync(new URL('../../site/'+x.src.slice(2),import.meta.url)));
});
test('cine no es teatro MACA, teatro fuera de MACA no usa esa sede',()=>{
 assert.equal(select(e('Cine MACA · Cortos para infancias')).id,'onda_evento_cine_proyeccion_generica_01');
 assert.equal(select(e('El coleccionista de cuentos · Teatro MACA')).id,'onda_cultura_teatro_maca_funcion_01');
 assert.notEqual(select(e('Obra teatral','Cultura','Teatro de San Carlos')).id,'onda_cultura_teatro_maca_funcion_01');
});
test('ilustraciones concretas para ballet, jazz, charla, running',()=>{
 assert.equal(select(e('Clase abierta de ballet y masterclass')).id,'onda_evento_ballet_danza_clase_01');
 assert.equal(select(e('Más que Jazz · Las Rodetts','Música')).id,'onda_evento_jazz_ensamble_vivo_01');
 assert.equal(select(e('Charla y conferencia cultural')).id,'onda_evento_charla_conferencia_generica_01');
 assert.equal(select(e('INJU5K Piriápolis','Deporte','Plaza Artigas',['running'])).id,'onda_evento_running_carrera_popular_01');
});
test('evita imágenes engañosas: guitarra no es chelo; monumento no es paella, triatlón no es running',()=>{
 assert.equal(select(e('Festival de Guitarra','Música','Maldonado')).scope,'ambiente');
 assert.equal(select(e('Inauguración del monumento a Capital Nacional de la Paella','Cultura','Rambla de Piriápolis')).scope,'ambiente');
 assert.equal(select(e('IRONMAN 70.3 Punta del Este','Deporte','Punta del Este',['triatlon'])).id,'onda_deporte_triatlon_costero_mansa_01');
 assert.equal(select(e('Tour de San Carlos','Deporte','San Carlos',['ciclismo'])).scope,'ambiente');
});

test('reutiliza imágenes pertinentes lejos y separa vecinos inmediatos',()=>{
 const jazz=i=>({...e('Concierto de jazz','Música'),id:'jazz-'+i});
 const out=V.allocate([jazz(1),jazz(2),jazz(3),jazz(4),jazz(1)],{columns:1});
 assert.equal(out.size,4);
 assert.equal(out.get('jazz-1').id,'onda_evento_jazz_ensamble_vivo_01');
 assert.notEqual(out.get('jazz-1').id,out.get('jazz-2').id);
 assert.equal(out.get('jazz-3').id,'onda_evento_jazz_ensamble_vivo_01');
});
test('evita repeticiones contiguas en móvil, tablet y escritorio y no inventa actividades',()=>{
 for(const cols of [1,2,3]){
  const es=Array.from({length:21},(_,i)=>({...e('Concierto de jazz','Música'),id:'jazz-'+i}));
  const out=V.allocate(es,{columns:cols});
  for(let i=0;i<es.length;i++){
   const visual=out.get(es[i].id);
   assert.ok(['onda_evento_jazz_ensamble_vivo_01','onda_musica_acustico_jardin_01','onda_musica_concierto_vocal_femenina_01'].includes(visual.id));
   if(i%cols!==0&&ctx.ONDAVisual.candidates(es[i]).length>1)assert.notEqual(visual.id,out.get(es[i-1].id).id);
   if(i>=cols)assert.notEqual(visual.id,out.get(es[i-cols].id).id);
  }
  const again=V.allocate(es,{columns:cols});
  for(const x of es)assert.equal(out.get(x.id).id,again.get(x.id).id);
 }
});
test('cada evento del catálogo obtiene imagen compatible real o portada editorial sin archivo falso',()=>{
 assert.ok(events.length>=79);
 for(const x of V.allocate(events).values()){
  assert.ok(x);
  if(x.src){assert.ok(existsSync(new URL('../../site/'+x.src.slice(2),import.meta.url)));assert.notEqual(x.usage,'experiencia')}
  else assert.equal(x.scope,'identidad');
 }
});
test('experiencias todavía sin relatos editoriales no aparecen en la página pública',()=>{
 const html=readFileSync(new URL('../../site/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 assert.ok(!html.includes('id="vivencias"'));
 assert.ok(!html.includes('id="storyGrid"'));
 assert.ok(!html.includes('href="#vivencias"'));
 assert.ok(!app.includes('renderVisualStories'));
 assert.match(app,/activeVisualPlan/);
});

test('las tres identidades serigráficas aprobadas están disponibles como WebP de reserva',()=>{
 const names=['onda_fallback_serigrafia_01_azul_naranja','onda_fallback_serigrafia_02_fucsia_naranja','onda_fallback_serigrafia_03_lima_violeta'];
 const seen=new Set();
 for(let i=0;i<150;i++){
  const img=select({...e('Actividad sin portada','Desconocida','Lugar ficticio'),id:'unknown-'+i});
  assert.equal(img.scope,'identidad');
  assert.ok(names.includes(img.id),img.id);
  assert.ok(existsSync(new URL('../../site/'+img.src.slice(2),import.meta.url)));
  seen.add(img.id);
 }
 assert.equal(seen.size,3);
});

test('ONDA Lab v5: 11 nuevas aprobadas y archivos WebP en ruta local',()=>{
 const newIds=["onda_deporte_running_costero_brava_01","onda_deporte_triatlon_costero_mansa_01","onda_deporte_ciclismo_ruta_piriapolis_01","onda_deporte_trail_running_sierras_animas_01","onda_deporte_surf_montoya_maniobra_01","onda_deporte_beach_volley_playa_mansa_01","onda_deporte_natacion_aguas_abiertas_01","onda_musica_narakan_jam_01","onda_musica_concierto_vocal_femenina_01","onda_cultura_exposicion_pintura_sala_historica_01","onda_musica_ensamble_guitarra_clasica_01"];
 assert.equal(new Set(newIds).size,11);
 for(const id of newIds){const image=V.catalog.find(x=>x.id===id);assert.ok(image,'Falta '+id);assert.ok(existsSync(new URL('../../site/'+image.src.slice(2),import.meta.url)),id);}
});
test('ONDA Lab v5: formatos y lugares realmente compatibles',()=>{
 const byId=id=>events.find(e=>e.id===id);
 assert.equal(select(byId('idm-exposicion-la-luz-guillermo-molina-2026')).id,'onda_cultura_exposicion_pintura_sala_historica_01');
 assert.equal(select(byId('idm-festival-guitarra-maldonado-20261126')).id,'onda_musica_ensamble_guitarra_clasica_01');
 assert.equal(select(byId('redtickets-narakan-jam-20261122')).id,'onda_musica_narakan_jam_01');
 assert.equal(select(byId('redtickets-hilda-lizarazu-maldonado-20261122')).id,'onda_musica_concierto_vocal_femenina_01');
 assert.equal(select(byId('ironman-70-3-punta-del-este-2027-03-07')).id,'onda_deporte_triatlon_costero_mansa_01');
 for(const id of ['travesias-uruguay-puente-de-la-barra-2027-02-20','travesias-uruguay-playa-solanas-2026-12-19','knock-out-sprint-travesias-uruguay-2026-12-06'])
  assert.equal(select(byId(id)).id,'onda_deporte_natacion_aguas_abiertas_01');
 assert.equal(select(byId('campeonato-nacional-de-triatlon-fecha-piriapolis-2027-02-28')).scope,'ambiente','Piriápolis no usa imagen de Punta del Este');
 assert.equal(select(byId('tour-de-san-carlos-2027-01-29')).scope,'ambiente','San Carlos no usa imagen del Cerro San Antonio');
 assert.equal(select(byId('cordera-caravana-magica-maldonado-20261128')).scope,'ambiente','No usar cantante femenina para Cordera');
 assert.equal(select(e('Festival de guitarra eléctrica','Música','Sala Maldonado')).scope,'ambiente','No confundir guitarra clásica con eléctrica');
});
test('ONDA Lab v5: menos fallback en agenda vigente y sin repetición de vecinos',()=>{
 const future=events.filter(e=>(e.endDate||e.date)>='2026-11-22'&&!['cancelado','finalizado','retirado'].includes(e.status)).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||'')));
 // El catálogo cambia con cada captura: no fijar la cantidad exacta (antes 40 rompía el motor al sumar eventos).
 assert.ok(future.length>=10,'agenda vigente con al menos 10 eventos: '+future.length);
 for(const columns of [1,2,3]){
  const selected=V.allocate(future,{columns});
  const count=[...selected.values()].filter(v=>v.scope==='identidad').length;
  // Proporcional al tamaño de la agenda (antes un tope fijo de 14 sobre 40 fichas).
  assert.ok(count<=Math.ceil(future.length*0.35),'fallbacks restantes en '+columns+' columnas: '+count+' de '+future.length);
  for(let i=0;i<future.length;i++){
   const image=selected.get(future[i].id),blocked=new Set();
   if(i%columns!==0)blocked.add(selected.get(future[i-1].id).id);
   if(i>=columns)blocked.add(selected.get(future[i-columns].id).id);
   const available=ctx.ONDAVisual.candidates(future[i]).some(x=>!blocked.has(x.id));
   if(available&&image.scope!=='foto')assert.equal(blocked.has(image.id),false,'Se repite pese a existir alternativa');
  }
 }
});

test('una URL HTTPS de imagen por evento tiene prioridad; otros metadatos son opcionales',()=>{
 const x={...e('Concierto de jazz','Música','Medio y Medio'),
 imageUrl:'https://cdn.example.org/concierto.webp'};
 assert.equal(select(x).scope,'foto');
 assert.equal(select(x).caption,'Imagen del evento Concierto de jazz');
 assert.equal(V.allocate([x]).get(x.id).scope,'foto');
 assert.equal(select({...x,imageUrl:null}).id,'onda_evento_jazz_ensamble_vivo_01');
 for(const imageUrl of ['javascript:alert(1)','http://inseguro.test/a.png','https://evil.test/a.png" onerror="alert(1)'])
  assert.equal(ctx.ONDAVisual.photo({...x,imageUrl}),null);
});
test('ilustraciones temáticas se usan antes del fallback solo con categoría compatible',()=>{
 assert.equal(select(e('Tour de San Carlos','Deporte','San Carlos',['ciclismo'])).scope,'ambiente');
 assert.equal(select({...e('Exposición de pintura','Cultura','Museo'),kind:'exposicion'}).scope,'formato');
 assert.notEqual(select(e('Canciones desnudas','Música','Teatro MACA')).scope,'identidad');
 assert.equal(select(e('Inauguración de un monumento','Cultura','Piriápolis')).scope,'ambiente');
});
test('archivo de imágenes vinculado por ID se aplica a cargas y actualizaciones',()=>{
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 assert.match(app,/function attachImages/);
 assert.match(app,/data\/event-images\.json/);
 assert.match(app,/state\.events=attachImages\(data\)/);
 assert.match(app,/state\.events=attachImages\(items\)/);
});
test('filtro nativo, etiqueta, crédito y respaldo secuencial en tarjetas y modal',()=>{
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../../site/styles.css',import.meta.url),'utf8');
 assert.match(app,/data-fallback-src/);assert.match(app,/data-final-src/);
 assert.match(app,/backupStage/);assert.match(app,/modal-visual.*has-photo/);
 assert.match(css,/--onda-foto-saturacion/);assert.match(css,/\.rec-poster\.has-photo/);
 assert.match(css,/\.event-visual\.has-photo/);assert.match(css,/\.modal-visual\.has-photo/);
});

test('el filtro ONDA se aplica a fotos reales y la portada pública no muestra la demo del comparador',()=>{
 const html=readFileSync(new URL('../../site/index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../../site/styles.css',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="onda-foto-lab"/);
 assert.match(css,/\.event-visual\.has-photo \.editorial-art/);
 assert.match(css,/\.event-visual\.has-photo::after/);
});

test('foto ONDA usa la paleta corporativa sobre fotos de terceros',()=>{
 const css=readFileSync(new URL('../../site/styles.css',import.meta.url),'utf8');
 for(const token of ['--onda-foto-tinta:var(--ink)','--onda-foto-cobalto:var(--cobalt)',
  '--onda-foto-coral:var(--accent)','--onda-foto-marfil:var(--paper)',
  'color-mix(in srgb,var(--onda-foto-cobalto)','color-mix(in srgb,var(--onda-foto-coral)'])
  assert.ok(css.includes(token),'Falta '+token);
});

test('registros válidos y serigrafía residual sobre agenda futura',()=>{
 const idx=JSON.parse(readFileSync(new URL('../../site/data/event-images.json',import.meta.url),'utf8'));
 assert.ok(Object.keys(idx).length>=8,'El índice de imágenes perdió registros');
 assert.equal(Object.values(idx).some(x=>/\/undefined(?:$|\?)/.test(x.imageUrl)),false);
 const future=events.filter(x=>(x.endDate||x.date)>='2026-11-23').map(e=>({...e,...(idx[e.id]||{})}));
 for(const columns of [1,2,3]){
  const assigned=V.allocate(future,{columns});
  const brands=[...assigned.values()].filter(x=>x.scope==='identidad').length;
  assert.ok(brands<=Math.ceil(future.length*.35),'Serigrafías '+brands+'/'+future.length);
 }
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 assert.match(app,/data-second-src/);
 assert.match(app,/JSON.stringify\(\[items,state.imageIndex\]\)/);
});

test('MACA: afiche OG se muestra completo y distinto de fotografías recortables',()=>{
 const index=JSON.parse(readFileSync(new URL('../../site/data/event-images.json',import.meta.url),'utf8'));
 const poster=index['maca-mas-que-jazz-las-rodetts-20261128'];
 assert.equal(poster.imageType,'poster');
 const e=events.find(e=>e.id==='maca-mas-que-jazz-las-rodetts-20261128');
 assert.equal(V.forEvent({...e,...poster}).imageType,'poster');
 const other=events.find(e=>e.id==='cordera-caravana-magica-maldonado-20261128');
 assert.equal(V.forEvent({...other,...index[other.id]}).imageType,'photo');
 const css=readFileSync(new URL('../../site/styles.css',import.meta.url),'utf8');
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 for(const piece of ['.event-card.media-banner{display:flex;flex-direction:column',
  '.rec-poster.has-poster.has-photo .editorial-art',
  '.modal-visual.has-poster.has-photo .event-art-img',
  'object-fit:contain','aspect-ratio:auto'])assert.ok(css.includes(piece),'Falta: '+piece);
 assert.match(app,/visual\.imageType==='poster'/);
 assert.match(app,/closest\('\.event-card'\)\?\.classList\.remove\('has-poster','media-banner','media-side'\)/);
});

test('banco por tipo: las fichas de música sin foto se reparten entre las variantes, no siempre la misma',()=>{
 const counts={};
 for(let i=0;i<60;i++){const v=select({id:'musica-'+i,title:'Show '+i,category:'Música',place:'Bar',city:'Maldonado',tags:[],description:''});counts[v.id]=(counts[v.id]||0)+1}
 assert.ok(Object.keys(counts).length>=3,'usa al menos tres variantes');
 assert.ok(Math.max(...Object.values(counts))<=30,'ninguna variante se lleva más de la mitad');
});
