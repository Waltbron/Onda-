import test from 'node:test';
import assert from 'node:assert/strict';
import {zonaDe,enlacesDeFichas,urlsDeSitemap,pistasDe,soloNuevas,fechaDeTexto,pistasDeInstagram,lugarDeJsonLd} from '../src/recolectores.mjs';
import {evaluateRadarInboxes} from '../src/radar-review.mjs';
const ld=(ev)=>`<html><script type="application/ld+json">${JSON.stringify(ev)}</script></html>`;
const fuente={id:'prueba',nombre:'Prueba'};
test('zona: reconoce localidades del Este y descarta Montevideo',()=>{
  assert.equal(zonaDe('Sala Cantegril, Av. Roosevelt, Punta del Este'),'Punta del Este');
  assert.equal(zonaDe('Piriápolis, Maldonado'),'Piriápolis');
  assert.equal(zonaDe('Teatro Solís, Montevideo'),null);
});
test('listado: sólo enlaces del mismo sitio que parecen fichas',()=>{
  const html='<a href="/eventos/fiesta-1">a</a><a href="https://otro.com/eventos/x">b</a><a href="/contacto">c</a><a href="/eventos/fiesta-1">d</a>';
  assert.deepEqual(enlacesDeFichas(html,'https://www.ejemplo.uy/','/eventos/'),['https://www.ejemplo.uy/eventos/fiesta-1']);
});
test('sitemap: filtra y ordena por fecha de cambio',()=>{
  const xml='<urlset><url><loc>https://a.uy/eventos/1</loc><lastmod>2026-12-01</lastmod></url><url><loc>https://a.uy/eventos/2</loc><lastmod>2026-12-10</lastmod></url><url><loc>https://a.uy/blog/3</loc></url></urlset>';
  assert.deepEqual(urlsDeSitemap(xml,'/eventos/').map(x=>x.loc),['https://a.uy/eventos/2','https://a.uy/eventos/1']);
});
test('JSON-LD: deja pista en zona y descarta fuera de zona, nunca publicable',()=>{
  const html=ld([{'@type':'Event',name:'Fiesta en la playa',startDate:'2026-12-20T23:00:00-03:00',url:'https://a.uy/eventos/1',location:{name:'Parador Solanas',address:{addressLocality:'Punta Ballena'}}},{'@type':'Event',name:'Concierto en Montevideo',startDate:'2026-12-21',url:'https://a.uy/eventos/2',location:{name:'Teatro Solís',address:{addressLocality:'Montevideo'}}}]);
  const r=pistasDe(html,{tipo:'html',fuente,url:'https://a.uy/',consultadoEn:'2026-12-12 10:00',contexto:''});
  assert.equal(r.pistas.length,1);assert.equal(r.fueraDeZona.length,1);
  const p=r.pistas[0];assert.equal(p.city,'Punta Ballena');assert.equal(p.date,'2026-12-20');assert.equal(p.publicationAllowed,false);assert.equal(p.verificationStatus,'descubierto');assert.match(p.notes,/23:00/);
  assert.match(lugarDeJsonLd(html),/Punta Ballena/);
});
test('ciudad fija para fuentes de un solo lugar',()=>{
  const r=pistasDe(ld({'@type':'Event',name:'Concierto de jazz',startDate:'2026-12-20',url:'https://maca.org/e/1'}),{tipo:'html',fuente,url:'https://maca.org/',consultadoEn:'x',ciudadFija:'Manantiales'});
  assert.equal(r.pistas[0].city,'Manantiales');
});
test('sólo nuevas: saca vencidas, repetidas y lo que ya está en la agenda',()=>{
  const base={sourceUrl:'https://a.uy/e/1',city:'Maldonado',publicationAllowed:false,verificationStatus:'descubierto'};
  const pistas=[{...base,key:'a-vieja-2026-12-01',title:'Vieja',date:'2026-12-01'},{...base,key:'a-vista-2026-12-20',title:'Vista',date:'2026-12-20'},{...base,key:'a-agenda-2026-12-21',title:'Fiesta Agenda',date:'2026-12-21',sourceUrl:'https://a.uy/e/2'},{...base,key:'a-nueva-2026-12-22',title:'Nueva',date:'2026-12-22',sourceUrl:'https://a.uy/e/3'}];
  const r=soloNuevas(pistas,{hoy:'2026-12-12',yaVistas:new Set(['a-vista-2026-12-20']),agenda:[{title:'Fiesta agenda',date:'2026-12-21',sourceUrl:'https://otra.uy'}]});
  assert.deepEqual(r.map(x=>x.key),['a-nueva-2026-12-22']);
});
test('Instagram: fecha escrita en el texto, año siguiente si ya pasó el mes',()=>{
  assert.equal(fechaDeTexto('Este sábado 20 de diciembre en La Barra',{publicadoEn:'2026-12-10T12:00:00Z'}),'2026-12-20');
  assert.equal(fechaDeTexto('Nos vemos el 3/1',{publicadoEn:'2026-12-10T12:00:00Z'}),'2027-01-03');
  assert.equal(fechaDeTexto('sin fecha',{publicadoEn:'2026-12-10T12:00:00Z'}),null);
  const p=pistasDeInstagram('bar.ejemplo',[{id:'179',caption:'FIESTA DE VERANO\n20 de diciembre, Manantiales',permalink:'https://www.instagram.com/p/abc/',timestamp:'2026-12-10T12:00:00+0000'},{id:'180',caption:'Promo 2x1',permalink:'https://www.instagram.com/p/def/'}],{consultadoEn:'x'});
  assert.equal(p.length,1);assert.equal(p[0].city,'Manantiales');assert.equal(p[0].title,'FIESTA DE VERANO');
});
test('la bandeja de recolectores pasa la revisión del radar sin intentar publicar',()=>{
  const r=pistasDe(ld({'@type':'Event',name:'Feria de diseño',startDate:'2026-12-20',url:'https://a.uy/e/9',location:{name:'Plaza de San Carlos'}}),{tipo:'html',fuente,url:'https://a.uy/',consultadoEn:'x'});
  const inbox={schemaVersion:'1.0',ingestionStatus:'review-only',published:false,candidates:r.pistas};
  const rep=evaluateRadarInboxes({inboxes:[{file:'inbox-2026-12-12-recolectores.json',data:inbox}],manual:[],automatic:[],now:'2026-12-12T13:00:00Z'});
  assert.equal(rep.invalid,0);assert.equal(rep.pending,1);assert.equal(rep.published,false);
});
import {extrasDeFicha,dudasDe,agruparFunciones,fichaOnda,aficheDe} from '../src/recolectores.mjs';
const pistaMaca=(title,date,time,url)=>{const p={key:'maca-entradas-x-'+date,title,date,venue:'Museo de Arte Contemporáneo Atchugarry — Teatro MACA',city:'Manantiales',category:'Cultura',sourceUrl:url,verificationStatus:'descubierto',publicationAllowed:false,notes:''};Object.defineProperty(p,'_ev',{value:{time,endTime:null}});return p};
test('MACA: ficha gratis, con imagen y funciones juntas',()=>{
  const x=extrasDeFicha('<meta property="og:image" content="https://cdn.uy/flyers/el-24.png"><meta property="og:description" content="Obra de teatro."><p>Entrada libre y gratuita. Reservar todavía no es la entrada.</p>');
  assert.equal(x.gratis,true);assert.equal(x.reserva,true);assert.equal(x.imagen,'https://cdn.uy/flyers/el-24.png');
  const g=agruparFunciones([pistaMaca('El 24','2026-12-13','20:00','https://entradas.macamuseo.org/evento/el-24'),pistaMaca('El 24','2026-12-13','18:00','https://entradas.macamuseo.org/evento/el-24')]);
  assert.equal(g.length,1);for(const p of g[0])Object.defineProperty(p,'_extra',{value:x});
  const f=fichaOnda(g[0],{hoy:'2026-12-12',fuente:{ciudad:'Manantiales'}});
  assert.equal(f.time,'18:00');assert.equal(f.priceTier,'gratis');assert.equal(f.cost,'Gratis · requiere reserva');assert.equal(f.place,'Teatro MACA');assert.match(f.note,/18:00 y 20:00/);assert.equal(f.status,'verificado');
  assert.equal(f.imageUrl,null);assert.equal(aficheDe(f,x).imageUrl,'https://cdn.uy/flyers/el-24.png');
});
test('MACA: sin precio se publica igual con «Precio a confirmar»',()=>{
  const p=pistaMaca('Concierto de piano','2026-12-20','20:00','https://entradas.macamuseo.org/evento/piano');Object.defineProperty(p,'_extra',{value:extrasDeFicha('<p>Concierto.</p>')});
  const f=fichaOnda([p],{hoy:'2026-12-12',fuente:{}});assert.equal(f.cost,'Precio a confirmar');assert.equal(f.priceTier,'sin-informar');
  assert.deepEqual(dudasDe(p,{agenda:[],hoy:'2026-12-12'}),[]);
});
test('MACA: dudas por duplicado de otra fuente, fecha lejana o sin hora',()=>{
  const agenda=[{title:'Tócame, con amor · Ballet Nacional del Sodre',date:'2026-12-22',time:'20:30',place:'Parque MACA',sourceUrl:'https://estilopunta.com/x'}];
  assert.match(dudasDe(pistaMaca('Ballet Nacional SODRE','2026-12-22','20:30','https://entradas.macamuseo.org/evento/ballet'),{agenda,hoy:'2026-12-12'}).join(),/posible duplicado/);
  assert.match(dudasDe(pistaMaca('Algo','2028-01-10','20:00','https://entradas.macamuseo.org/evento/a'),{agenda:[],hoy:'2026-12-12'}).join(),/lejana/);
  assert.match(dudasDe(pistaMaca('Algo','2026-12-20',null,'https://entradas.macamuseo.org/evento/a'),{agenda:[],hoy:'2026-12-12'}).join(),/sin hora/);
  // Dos actividades del MACA el mismo día, ambas de su web oficial, no son duplicado.
  assert.deepEqual(dudasDe(pistaMaca('Presentación del libro','2026-12-12','18:00','https://entradas.macamuseo.org/evento/libro'),{agenda:[{title:'Íntimamente Amanda',date:'2026-12-12',time:'18:00',place:'Cine MACA',sourceUrl:'https://entradas.macamuseo.org/evento/amanda'}],hoy:'2026-12-12'}),[]);
});
