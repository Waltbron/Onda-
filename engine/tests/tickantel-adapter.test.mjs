import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSitemap,parseTickantelPage,venueCity,guessCategory} from '../src/tickantel-adapter.mjs';
import {validateCandidate} from '../src/engine.mjs';
const page=(title,desc)=>`<!DOCTYPE html><html><head><title>${title} | Tickantel</title><meta property="og:title" content="${title} | Tickantel"/><meta name="description" content="${desc}"/></head><body></body></html>`;
const ctx={sourceId:'tickantel-maldonado',sourceName:'Tickantel',now:'2026-12-11T12:00:00Z'};
const url='https://tickantel.com.uy/ng/espectaculo/40099999/show-de-prueba';

test('sitemap: solo fichas de espectáculo en tickantel.com.uy',()=>{
  const xml=`<urlset><url><loc>https://tickantel.com.uy/ng/espectaculo/40022067/matias-valdez</loc></url>
  <url><loc>https://tickantel.com.uy/ng/abono/40000765/abono</loc></url><url><loc>https://otro.com/ng/espectaculo/1/x</loc></url>
  <url><loc>https://tickantel.com.uy/ng/espectaculo/40022067/matias-valdez</loc></url></urlset>`;
  assert.deepEqual(parseSitemap(xml),['https://tickantel.com.uy/ng/espectaculo/40022067/matias-valdez']);
});
test('ficha en Montevideo se descarta',()=>{
  const r=parseTickantelPage(page('Matías Valdez','Matías Valdez – 09/04/2027 en Sala Zitarrosa. Entradas desde $1.100. Comprá en Tickantel.'),url,ctx);
  assert.equal(r.skip,'fuera de Maldonado');
});
test('ficha en Punta del Este con fecha única y precio',()=>{
  const r=parseTickantelPage(page('Ave &amp; Fénix','Ave &amp; Fénix – 22/01/2027 en Cine Teatro Cantegril. Entradas desde $1.100. Comprá en Tickantel.'),url,ctx);
  const c=r.candidate;
  assert.equal(c.title,'Ave & Fénix');assert.equal(c.date,'2027-01-22');assert.equal(c.endDate,'2027-01-22');
  assert.equal(c.city,'Punta del Este');assert.equal(c.place,'Cine Teatro Cantegril');
  assert.equal(c.priceAmount,1100);assert.equal(c.ticketera,'Tickantel');assert.equal(c.ticketUrl,url);
  assert.equal(c.sourceItemId,'tickantel-40099999');
  validateCandidate(c);
});
test('rango de fechas "del … al …"',()=>{
  const c=parseTickantelPage(page('Muestra de verano','Muestra de verano del 11/12/2026 al 20/12/2026 en Casa de la Cultura de Maldonado. Entradas desde $400.'),url,ctx).candidate;
  assert.equal(c.date,'2026-12-11');assert.equal(c.endDate,'2026-12-20');assert.equal(c.city,'Maldonado');assert.equal(c.category,'Cultura');
});
test('sin fecha o sin metadatos no inventa nada',()=>{
  assert.equal(parseTickantelPage(page('Museo','Visitá el museo.'),url,ctx).skip,'sin fecha en la ficha');
  assert.equal(parseTickantelPage('<html></html>',url,ctx).skip,'sin metadatos');
});
test('salas y categorías',()=>{
  assert.equal(venueCity('Argentino Hotel'),'Piriápolis');assert.equal(venueCity('Medio y Medio'),'Punta Ballena');
  assert.equal(venueCity('Antel Arena'),null);assert.equal(venueCity('Teatro Macarena'),null);
  assert.equal(guessCategory('Nacional vs Peñarol'),'Deporte');assert.equal(guessCategory('Festival de verano'),'Música');
});
