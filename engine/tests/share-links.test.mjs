import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const scope={URL,encodeURIComponent};
scope.globalThis=scope;
runInNewContext(readFileSync(new URL('../../site/share.js',import.meta.url),'utf8'),scope);
const share=scope.ONDAShare;
const e={id:'onda-abc123',title:'Jam del bosque',date:'2026-11-28',time:'19:30',place:'Parque El Jagüel',city:'Maldonado',cost:'UYU 250'};
test('el enlace compartido abre la ficha en ONDA y no traslada parámetros publicitarios',()=>{
 const u=new URL(share.permalink('https://onda-lab-hormiga.netlify.app/?utm_source=red#agenda',e.id));
 assert.equal(u.pathname,'/e/'+e.id+'/');assert.equal(u.search,'');assert.equal(u.hash,'');
});
test('WhatsApp contiene evento, fecha, lugar, direcciones y enlace profundo',()=>{
 const u=new URL(share.whatsapp(e,'https://onda-lab-hormiga.netlify.app/'));
 assert.equal(u.hostname,'api.whatsapp.com');assert.equal(u.pathname,'/send');const text=u.searchParams.get('text');
 assert.ok(text.includes('Jam del bosque'));assert.ok(text.includes('28/11/2026 a las 19:30 h'));
 assert.ok(text.includes('Cómo llegar: https://www.google.com/maps/search/'));
 assert.ok(text.includes('https://onda-lab-hormiga.netlify.app/e/onda-abc123/'));
 assert.ok(text.indexOf('/e/onda-abc123/')<text.indexOf('google.com/maps'),'el enlace de ONDA va antes que Maps para la vista previa');
});
test('no acepta identificadores maliciosos ni enlaces sin protocolo web',()=>{
 assert.throws(()=>share.permalink('https://onda-lab-hormiga.netlify.app/','<script>alert</script>'));
 assert.throws(()=>share.permalink('javascript:alert(1)',e.id));
});
test('si hay dirección física, evita inventar otro nombre de sede en Maps',()=>{
 const url=share.directions({...e,address:'Ruta 104 km 4,5, Manantiales'});
 assert.ok(decodeURIComponent(url).includes('Ruta 104 km 4,5'));
 assert.equal(url.includes('Parque%20El%20Jag%C3%BCel'),false);
});
test('no duplica Uruguay cuando la dirección ya lo incluye',()=>{
 const url=decodeURIComponent(share.directions({...e,address:'Narbona, La Barra, Maldonado, Uruguay'}));
 assert.equal((url.match(/Uruguay/g)||[]).length,1);
});
test('la terna conserva hasta tres IDs en orden sin llevar filtros, publicidad ni parámetros sueltos',()=>{
 const target=share.shortlistUrl('https://enonda.app/?utm_source=abc&private=xyz#agenda',['plan-b','plan-a','plan-b','plan-c','plan-d']);
 const url=new URL(target);
 assert.equal(url.hash,'#plan-del-grupo');
 assert.deepEqual([...share.shortlistFromUrl(target)],['plan-b','plan-a','plan-c']);
 assert.deepEqual([...url.searchParams.keys()],['planes']);
 assert.deepEqual([...share.shortlistFromUrl('https://enonda.app/?planes=xx%2C%3Cscript%3E%2Cxx%2Cvalid')],['xx','valid']);
 assert.throws(()=>share.shortlistUrl('https://enonda.app/', ['<tag>']));
});
test('WhatsApp incluye un enlace directo para cada opción y no una pantalla intermedia',()=>{
 const rows=[{id:'uno',title:'Música',when:'Viernes · 20 h',where:'Maldonado'},{id:'dos',title:'Feria',when:'Sábado',where:'Punta del Este'}];
 const u=new URL(share.shortlistWhatsApp('https://enonda.app/?utm=x',rows)), body=u.searchParams.get('text');
 assert.equal(u.hostname,'api.whatsapp.com');assert.equal(u.pathname,'/send');
 assert.match(body,/1\. Música\nViernes · 20 h · Maldonado\nhttps:\/\/enonda\.app\/e\/uno\//);
 assert.match(body,/2\. Feria\nSábado · Punta del Este\nhttps:\/\/enonda\.app\/e\/dos\//);
 assert.match(body,/Respondan 1 o 2/);
 assert.equal((body.match(/https:\/\//g)||[]).length,2);
 assert.doesNotMatch(body,/\?planes=|utm=/);
 assert.match(new URL(share.shortlistWhatsApp('https://enonda.app/',rows.slice(0,1))).searchParams.get('text'),/¿Te prendés\?/);
});
test('WhatsApp conserva los emojis del mensaje (sin pasar por wa.me)',()=>{
 const text=new URL(share.whatsapp(e,'https://enonda.app/')).searchParams.get('text');
 for(const emoji of ['✨','📅','📍','🔗','🗺️'])assert.ok(text.includes(emoji),'falta '+emoji);
 assert.ok(!share.whatsapp(e,'https://enonda.app/').includes('wa.me'));
});
test('AhiVoy: arma el enlace con coordenadas, nombre y via=onda solo para lugares revisados',()=>{
 const url=new URL(share.bus({...e,place:'Cine Teatro Cantegril',city:'Punta del Este'}));
 assert.equal(url.origin+url.pathname,'https://ahivoy.uy/s/ir');
 assert.equal(url.searchParams.get('d'),'-34.92469,-54.94564');
 assert.equal(url.searchParams.get('dn'),'Cine Teatro Cantegril');
 assert.equal(url.searchParams.get('via'),'onda');
 assert.equal(new URL(share.bus({...e,place:'Medio y Medio',city:'Punta Ballena'})).searchParams.get('d'),'-34.88819,-55.04181');
 assert.ok(share.bus({...e,place:'Argentino Hotel',city:'Piriápolis'}).includes('dn=Argentino%20Hotel'));
});
test('AhiVoy: sin coordenadas revisadas no hay enlace (lugar genérico, otra ciudad o sin lugar)',()=>{
 assert.equal(share.bus(e),'');
 assert.equal(share.bus({...e,place:'Punta del Este',city:'Punta del Este'}),'');
 assert.equal(share.bus({...e,place:'Medio y Medio',city:'Montevideo'}),'');
 assert.equal(share.bus({...e,place:'Open Park',city:'Punta del Este'}),'');
 assert.equal(share.bus({...e,place:'',city:'Piriápolis'}),'');
});
