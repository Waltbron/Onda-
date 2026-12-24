#!/usr/bin/env node
// ONDA · Chequeo diario de imágenes de las tarjetas (corre en la publicación de las 00:10).
// Prueba cada foto guardada en site/data/event-images.json. Una foto que ya no existe (404/410),
// o que dos días seguidos no responde o no es una imagen, sale del índice y la tarjeta usa sola
// la genérica del tipo. Anota el resultado en data/estado-imagenes.json. Nunca frena la publicación.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const read=(p,d)=>{try{return JSON.parse(readFileSync(new URL(p,root),'utf8'))}catch{return d}};
const write=(p,x)=>writeFileSync(new URL(p,root),JSON.stringify(x,null,2)+'\n');
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());

export async function probe(url,{timeoutMs=8000,fetchImpl=fetch}={}){
 const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),timeoutMs);
 try{
  const res=await fetchImpl(url,{headers:{'Range':'bytes=0-2047','Accept':'image/*','User-Agent':'ONDA-imagenes/1.0 (chequeo de tarjetas)'},redirect:'follow',signal:ctrl.signal});
  try{await res.body?.cancel?.()}catch{}
  if(res.status===404||res.status===410)return 'no-existe';
  if(!res.ok)return 'falla';
  return /^image\//i.test(res.headers.get('content-type')||'')?'ok':'falla';
 }catch{return 'falla'}finally{clearTimeout(t)}
}

// Decide con lo de hoy y lo anotado ayer: 'no-existe' sale ya; 'falla' sale al segundo día seguido.
// Si falla más de 3 de cada 10, el problema es la red de ese momento, no las fotos: no se quita nada.
export function decide(results,prevFails={}){
 const keep={},drop=[],fails={},all=Object.values(results);
 const caida=all.length>=5&&all.filter(r=>r==='falla').length/all.length>0.3;
 if(caida){for(const id of Object.keys(results))if(results[id]!=='no-existe')keep[id]=true;
  return {keep,drop:Object.keys(results).filter(id=>results[id]==='no-existe'),fails:{...prevFails},redCaida:true}}
 for(const [id,r] of Object.entries(results)){
  if(r==='ok')keep[id]=true;
  else if(r==='no-existe')drop.push(id);
  else if((prevFails[id]||0)>=1)drop.push(id);
  else{keep[id]=true;fails[id]=1}
 }
 return {keep,drop,fails};
}

async function main(){
 const index=read('site/data/event-images.json',{}),prev=read('data/estado-imagenes.json',{});
 const events=(r=>r.events||r)(read('site/data/events.json',[])),hoy=today();
 const vigentes=new Set(events.filter(e=>(e.endDate||e.date||'')>=hoy).map(e=>e.id));
 const ids=Object.keys(index).filter(id=>vigentes.has(id)&&/^https:\/\//.test(index[id]?.imageUrl||''));
 const results={};
 for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map(async id=>{results[id]=await probe(index[id].imageUrl)}));
 const {drop,fails,redCaida}=decide(results,prev.fallasSeguidas||{});
 const rotas=[...(prev.urlsRotas||[])];
 if(drop.length){for(const id of drop){rotas.push(index[id].imageUrl);delete index[id]}write('site/data/event-images.json',index)}
 // Cobertura: cuántas tarjetas vigentes muestran foto propia y cuántas una genérica o la de ONDA.
 let conFoto=0;
 for(const e of events)if(vigentes.has(e.id)&&(e.imageUrl||index[e.id]))conFoto++;
 const total=vigentes.size,sinFoto=total-conFoto;
 const estado={fecha:hoy,revisadas:ids.length,ok:Object.values(results).filter(r=>r==='ok').length,
  quitadas:drop,fallasSeguidas:fails,redCaida:!!redCaida,urlsRotas:[...new Set(rotas)].slice(-300),tarjetasVigentes:total,conFotoPropia:conFoto,conGenerica:sinFoto,
  aviso:total>0&&sinFoto/total>0.6?'Más de 6 de cada 10 tarjetas no tienen foto propia: conviene sumar fotos o escenas genéricas.':null};
 write('data/estado-imagenes.json',estado);
 console.log(JSON.stringify({fecha:hoy,revisadas:estado.revisadas,ok:estado.ok,quitadas:drop.length,conFotoPropia:conFoto,conGenerica:sinFoto}));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(err=>{console.log('Chequeo de imágenes no se pudo completar: '+err.message)}).finally(()=>process.exit(0));
