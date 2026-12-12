import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

const DIR=new URL('../../site/assets/editorial/',import.meta.url).pathname;
const THUMBS=join(DIR,'480');
const THUMBS_720=join(DIR,'720');
const webps=dir=>readdirSync(dir).filter(f=>f.endsWith('.webp'));

// Ancho y alto de un WebP leyendo solo su cabecera (VP8, VP8L o VP8X).
function webpSize(file){
 const b=readFileSync(file);
 assert.equal(b.toString('ascii',0,4),'RIFF',file);
 const kind=b.toString('ascii',12,16);
 if(kind==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
 if(kind==='VP8L'){const n=b.readUInt32LE(21);return [(n&0x3fff)+1,((n>>14)&0x3fff)+1]}
 if(kind==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
 throw new Error('WebP desconocido: '+file);
}

test('cada ilustración tiene su miniatura de 480 px (correr scripts/miniaturas.py si falta)',()=>{
 const thumbs=new Set(webps(THUMBS));
 const missing=webps(DIR).filter(f=>!thumbs.has(f));
 assert.deepEqual(missing,[]);
 for(const f of thumbs){
  assert.ok(statSync(join(DIR,f),{throwIfNoEntry:false}),'miniatura sin ilustración: '+f);
  const [w]=webpSize(join(THUMBS,f));
  assert.ok(w<=480,f+' mide '+w+' px de ancho');
 }
});

test('cada ilustración tiene su versión de 720 px para las recomendaciones en el celular',()=>{
 const thumbs=new Set(webps(THUMBS_720));
 assert.deepEqual(webps(DIR).filter(f=>!thumbs.has(f)),[]);
 for(const f of thumbs){
  assert.ok(statSync(join(DIR,f),{throwIfNoEntry:false}),'miniatura sin ilustración: '+f);
  assert.ok(webpSize(join(THUMBS_720,f))[0]<=720,f+' es más ancha que 720 px');
 }
});

test('las imágenes se mantienen livianas',()=>{
 const kb=(dir,f)=>statSync(join(dir,f)).size/1024;
 for(const f of webps(DIR)){
  assert.ok(webpSize(join(DIR,f))[0]<=1600,f+' es demasiado ancha');
  assert.ok(kb(DIR,f)<450,f+' pesa '+Math.round(kb(DIR,f))+' KB');
 }
 for(const f of webps(THUMBS))assert.ok(kb(THUMBS,f)<120,'miniatura '+f+' pesa '+Math.round(kb(THUMBS,f))+' KB');
 for(const f of webps(THUMBS_720)){
  assert.ok(kb(THUMBS_720,f)<220,'miniatura 720 '+f+' pesa '+Math.round(kb(THUMBS_720,f))+' KB');
  assert.ok(kb(THUMBS_720,f)<=kb(DIR,f),'la de 720 de '+f+' pesa más que la original');
 }
});

test('las tarjetas piden la miniatura y la ficha la imagen grande',()=>{
 const app=readFileSync(new URL('../../site/app.js',import.meta.url),'utf8');
 assert.match(app,/function artSrcset\(src\)/);
 assert.match(app,/editorialCover\(e,visual,CARD_SIZES\.rec\)/);
 assert.match(app,/editorialCover\(e,visual,CARD_SIZES\.agenda\)/);
 assert.match(app,/loading="lazy"/);
 // El reemplazo por una imagen de respaldo mantiene srcset en línea con src.
 assert.match(app,/img\.removeAttribute\('srcset'\)/);
 // Las miniaturas usan la misma ruta que la ilustración, dentro de 480/ y 720/.
 const fn=new Function(app.match(/function artSrcset\(src\)\{[^\n]*?\}(?=\n)/)[0]+';return artSrcset;')();
 assert.equal(fn('./assets/editorial/onda_naturaleza_01.webp'),'./assets/editorial/480/onda_naturaleza_01.webp 480w, ./assets/editorial/720/onda_naturaleza_01.webp 720w, ./assets/editorial/onda_naturaleza_01.webp 1000w');
 assert.equal(fn('https://ejemplo.com/foto.jpg'),'');
});
