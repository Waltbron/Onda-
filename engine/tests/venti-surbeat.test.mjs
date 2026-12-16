import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pistaDeVenti} from '../src/recolectores.mjs';
import {esElectronica,parteDe,fiestasSurBeat} from '../src/sur-beat.mjs';
const og=t=>`<html><head><meta property="og:title" content="${t}"></head><body>You need to enable JavaScript</body></html>`;
const recolectores=JSON.parse(readFileSync(new URL('../../data/recolectores.json',import.meta.url),'utf8')).recolectores;

test('Venti: lee nombre, fecha y lugar del og:title y lo deja para revisar',()=>{
  const {pista}=pistaDeVenti(og('Compra tus entradas para COLYN - 27 de diciembre @ PDE en Venti | 27 de dic de 2026 | Roll and Rock Beach House'),'https://venti.live/evento/colyn-27-de-diciembre-en-pde',{consultadoEn:'2026-12-16 20:00'});
  assert.equal(pista.title,'COLYN');assert.equal(pista.date,'2026-12-27');assert.equal(pista.city,'Punta del Este');
  assert.equal(pista.venue,'Roll and Rock Beach House');assert.equal(pista.publicationAllowed,false);assert.equal(pista.category,'Fiestas');
});
test('Venti: descarta lo que no es del Este y los títulos con otro formato',()=>{
  assert.equal(pistaDeVenti(og('Compra tus entradas para Fiesta X en Venti | 3 de ene de 2027 | Crobar'),'https://venti.live/evento/fiesta-x-buenos-aires',{consultadoEn:'x'}).motivo,'fuera del Este');
  assert.equal(pistaDeVenti(og('Venti'),'https://venti.live/evento/a',{consultadoEn:'x'}).pista,null);
});
test('Venti va a revisión, respeta los 10 s que pide su robots.txt; Flashpass queda apagado',()=>{
  const v=recolectores.find(r=>r.id==='venti');assert.ok(v.activo);assert.ok(!v.publicarSolo);assert.ok(v.pausaMs>=10000);
  const f=recolectores.find(r=>r.id==='flashpass');assert.equal(f.activo,false);
});
test('Sur Beat: elige electrónica, deja afuera la cumbia y respeta el archivo curado',()=>{
  const e={id:'a',title:'Solomun en Open Park',category:'Fiestas',description:'DJ set de house',date:'2027-01-02'};
  assert.equal(esElectronica(e),true);
  assert.equal(esElectronica({...e,id:'b',title:'El Club de la Cumbia',description:'DJ'}),false);
  assert.equal(esElectronica({...e,id:'c',title:'Fiesta X',description:''}),false);
  assert.equal(esElectronica({...e,id:'c',title:'Fiesta X',description:''},{incluir:['c']}),true);
  assert.equal(esElectronica(e,{excluir:['a']}),false);
  assert.equal(esElectronica({...e,description:'',title:'My Tribe Closing'},{marcas:['my tribe']}),true);
  assert.equal(esElectronica({...e,category:'Deporte'}),false);
  assert.equal(esElectronica({...e,id:'d',title:'Casa Ajena',description:'Jam de candombe y DJ sets'}),false);
});
test('Sur Beat: momento por hora, orden por fecha y enlace a la ficha de ONDA',()=>{
  assert.equal(parteDe('17:00'),'sunset');assert.equal(parteDe('23:59'),'noche');assert.equal(parteDe('07:30'),'after');assert.equal(parteDe(null),null);
  const ev=[{id:'z',title:'Techno 2',category:'Fiestas',date:'2027-01-03',time:'23:00'},{id:'y',title:'Techno 1',category:'Fiestas',date:'2027-01-02'},{id:'v',title:'Techno viejo',category:'Fiestas',date:'2026-12-01'}];
  const out=fiestasSurBeat(ev,{desde:'2026-12-16',base:'https://enonda.app'});
  assert.deepEqual(out.map(f=>f.id),['y','z']);assert.equal(out[0].ondaUrl,'https://enonda.app/e/y/');assert.equal(out[1].parte,'noche');
});
test('Sur Beat en enonda.app: no se indexa y se arma en cada deploy',()=>{
  const toml=readFileSync(new URL('../../netlify.toml',import.meta.url),'utf8');
  assert.match(toml,/scripts\/sur-beat\.mjs && node scripts\/aligerar\.mjs/);
  assert.match(toml,/\/surbeat\/\*[\s\S]*?noindex/);
  assert.match(readFileSync(new URL('../../site/surbeat/index.html',import.meta.url),'utf8'),/noindex/);
});

import {pistaDeTexto} from '../src/recolectores.mjs';
test('Portal Bosque: fecha y hora escritas en la ficha, lugar fijo, va a revisión',()=>{
  const html=`<html><head><meta property="og:title" content="Portal Jam: Arriba el sol"><script>{"otra":"3 de marzo"}</script></head><body><nav>Agenda</nav><h1>Portal Jam: Arriba el sol</h1><p>Sábado, 19 de Diciembre</p><p>21:00 hs</p><p>Jardín del Cofre</p></body></html>`;
  const {pista}=pistaDeTexto(html,'https://www.portalbosque.com/actividad/portal-jam-2026',{consultadoEn:'2026-12-16 20:00',ciudad:'La Barra',lugar:'Portal Bosque',recolector:'portal-bosque'});
  assert.equal(pista.title,'Portal Jam: Arriba el sol');assert.match(pista.date,/-12-19$/);assert.match(pista.notes,/21:00/);
  assert.equal(pista.city,'La Barra');assert.equal(pista.publicationAllowed,false);
  const rep=pistaDeTexto('<meta property="og:title" content="Experiencia Portal"><body><p>Todos los Sabados y Domingos</p><p>9:00 hs</p></body>','https://www.portalbosque.com/actividad/x',{consultadoEn:'x',ciudad:'La Barra',lugar:'Portal Bosque',recolector:'portal-bosque'});
  assert.equal(rep.pista,null);
});
