import test from 'node:test';
import assert from 'node:assert/strict';
import {probe,decide} from '../../scripts/revisar-imagenes.mjs';

const fake=(status,type)=>async()=>({status,ok:status>=200&&status<300,headers:new Map([['content-type',type]]),body:null});

test('chequeo de imágenes: reconoce foto sana, borrada y caída', async()=>{
 assert.equal(await probe('https://x.uy/a.jpg',{fetchImpl:fake(206,'image/jpeg')}),'ok');
 assert.equal(await probe('https://x.uy/a.jpg',{fetchImpl:fake(404,'text/html')}),'no-existe');
 assert.equal(await probe('https://x.uy/a.jpg',{fetchImpl:fake(200,'text/html')}),'falla');
 assert.equal(await probe('https://x.uy/a.jpg',{fetchImpl:async()=>{throw Error('red')}}),'falla');
});

test('chequeo de imágenes: una foto borrada sale ya; una que falla sale al segundo día', ()=>{
 const results={a:'ok',b:'no-existe',c:'falla',d:'ok',e:'ok',f:'ok',g:'ok',h:'ok',i:'ok',j:'ok'};
 const day1=decide(results,{});
 assert.deepEqual(day1.drop,['b']);
 assert.deepEqual(day1.fails,{c:1});
 const day2=decide(results,day1.fails);
 assert.deepEqual(day2.drop.sort(),['b','c']);
});

test('chequeo de imágenes: si falla casi todo es la red, y no se quita nada por fallas', ()=>{
 const results=Object.fromEntries('abcdefgh'.split('').map(k=>[k,'falla']));
 const r=decide(results,{a:1,b:1});
 assert.equal(r.redCaida,true);
 assert.deepEqual(r.drop,[]);
});
