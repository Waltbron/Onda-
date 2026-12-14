import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {updatePipeline} from '../src/pipeline.mjs';
const now='2026-10-15T13:00:00.000Z';
const source={id:'test-source',name:'Fuente de ensayo aprobada',url:'https://test.example.org/eventos',expectedHost:'test.example.org',city:'Maldonado',enabled:true,permission:'approved',publicationPolicy:'automatic',minItems:1};
const sample=(id,title,date='2026-11-01',city='Maldonado')=>({sourceId:source.id,sourceName:source.name,sourceUrl:`https://test.example.org/eventos/${id}`,title,date,endDate:date,time:'19:00',endTime:'21:00',category:'Cultura',city,place:'Sala Centro',evidence:[{field:'date',text:`${date}T19:00:00-03:00`,origin:'jsonld.startDate'}]});
const run=(candidates,more={})=>updatePipeline({manual:[],automatic:[],state:{schema:1,sources:{}},sources:[source],results:[{sourceId:source.id,ok:true,candidates}],now,mode:'live',...more});

test('ficha nueva: dirección con nombre y fecha, no un código',()=>{
  const p=run([sample('a','Travesías Uruguay, Playa Solanas','2026-12-19')]);
  assert.equal(p.automatic[0].id,'travesias-uruguay-playa-solanas-2026-12-19');
});
test('mismo nombre y fecha en otro lugar: sufijo corto y estable, sin choque',()=>{
  const c=[sample('a','Feria de verano','2026-11-01','Maldonado'),sample('b','Feria de verano','2026-11-01','Piriápolis')];
  const p=run(c),q=run(c);
  const ids=p.automatic.map(e=>e.id);
  assert.equal(new Set(ids).size,2);assert.equal(ids[0],'feria-de-verano-2026-11-01');
  assert.match(ids[1],/^feria-de-verano-2026-11-01-[0-9a-f]{6}$/);
  assert.deepEqual(q.automatic.map(e=>e.id),ids);
});
test('ficha vieja con código se reconoce por su fuente y conserva su dirección',()=>{
  const p=run([sample('a','Actividad','2026-11-01')]);
  const old=p.automatic.map(e=>({...e,id:'onda-0123456789abcdef'}));
  const q=run([{...sample('a','Actividad cambiada','2026-11-01')}],{automatic:old,state:p.state});
  assert.equal(q.automatic.length,1);assert.equal(q.automatic[0].id,'onda-0123456789abcdef');
});
test('ninguna ficha publicada usa dirección en código y cada vieja redirige a una que existe',()=>{
  const pub=JSON.parse(fs.readFileSync(new URL('../../site/data/events.json',import.meta.url)));
  const moved=JSON.parse(fs.readFileSync(new URL('../../data/ids-anteriores.json',import.meta.url)));
  assert.deepEqual(pub.filter(e=>/^onda-[0-9a-f]{16}$/.test(e.id)).map(e=>e.id),[]);
  const auto=JSON.parse(fs.readFileSync(new URL('../../data/automatic.json',import.meta.url))).map(e=>e.id);
  for(const [a,b] of Object.entries(moved)){assert.match(a,/^onda-[0-9a-f]{16}$/);assert.ok(auto.includes(b),b)}
});
