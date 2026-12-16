#!/usr/bin/env node
// ONDA · corre los recolectores y deja pistas nuevas en data/radar/inbox-AAAA-MM-DD-recolectores.json.
// No publica: lo que encuentra pasa por revisión (npm run radar:review) antes de llegar a la agenda.
// Excepción: las fuentes con "publicarSolo" (MACA, pedido de Javier del 12/12/2026) se cargan en la agenda
// sin revisión, salvo que tengan dudas (fecha rara, posible duplicado, sin hora): esas van a la bandeja.
// Uso: node scripts/recolectar.mjs [--diagnostico] [--solo=id1,id2] [--sin-escribir]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mayFetch} from '../engine/src/robots-policy.mjs';
import {pistaDeVenti,pistaDeTexto,enlacesDeFichas,urlsDeSitemap,metaDe,lugarDeJsonLd,pistasDe,pistasDeInstagram,soloNuevas,hoyUruguay,extrasDeFicha,dudasDe,agruparFunciones,fichaOnda,aficheDe} from '../engine/src/recolectores.mjs';
import {publicCatalog} from '../engine/src/pipeline.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const leer=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const args=process.argv.slice(2),diag=args.includes('--diagnostico'),sinEscribir=args.includes('--sin-escribir')||diag;
const solo=(args.find(a=>a.startsWith('--solo='))||'').slice(7).split(',').filter(Boolean);
const cfg=leer('data/recolectores.json'),UA=cfg.agente,pausa=cfg.pausaMs||1500;
const ahora=new Date(),hoy=hoyUruguay(ahora);
const consultadoEn=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Montevideo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(ahora);
const dormir=ms=>new Promise(r=>setTimeout(r,ms));
const robotsCache=new Map();
async function bajar(url,limite=3_000_000){
  const r=await fetch(url,{headers:{'User-Agent':UA,'Accept':'text/html,application/xhtml+xml,application/xml,text/calendar,*/*;q=0.5','Accept-Language':'es-UY,es;q=0.9'},redirect:'follow',signal:AbortSignal.timeout(25000)});
  const fin=new URL(r.url),ini=new URL(url);
  if(fin.hostname.replace(/^www\./,'')!==ini.hostname.replace(/^www\./,''))throw Error('redirige a otro sitio: '+fin.hostname);
  const t=await r.text();if(t.length>limite)throw Error('página demasiado grande');
  return {status:r.status,text:t,url:r.url};
}
async function permitido(url){
  const o=new URL(url).origin;
  if(!robotsCache.has(o)){
    try{const r=await bajar(o+'/robots.txt',300000);robotsCache.set(o,r.status===200?r.text:(r.status===404?'User-agent: *\nAllow: /':''));}
    catch(e){robotsCache.set(o,'')}
  }
  return mayFetch(robotsCache.get(o),url,UA);
}
// Fichas que ya pasaron por la bandeja o ya están en la agenda: no se vuelven a bajar.
const sinBarra=u=>String(u||'').split(/[?#]/)[0].replace(/\/$/,'');
const urlsConocidas=new Set();
for(const n of fs.readdirSync(path.join(root,'data/radar')).filter(n=>/^inbox-.*\.json$/.test(n))){try{for(const c of leer('data/radar/'+n).candidates||[])urlsConocidas.add(sinBarra(c.sourceUrl))}catch{}}
for(const e of [...leer('data/manual.json'),...leer('site/data/events.json')]){urlsConocidas.add(sinBarra(e.sourceUrl));urlsConocidas.add(sinBarra(e.ticketUrl))}
// Fichas de sitemaps ya leídas (también las que quedaron fuera del Este), para no pedirlas de nuevo. Se olvidan a los 120 días.
const archivoLeidas=path.join(root,'data/radar/ya-leidas.json');
const yaLeidas=fs.existsSync(archivoLeidas)?JSON.parse(fs.readFileSync(archivoLeidas,'utf8')):{};
for(const [u,d] of Object.entries(yaLeidas)){if(Date.parse(d)<Date.now()-120*864e5)delete yaLeidas[u];else urlsConocidas.add(u)}
async function correr(f){
  const inf={id:f.id,nombre:f.nombre,tipo:f.tipo,url:f.url||null,robots:null,paginas:[],pistas:[],fueraDeZona:[],rechazadas:0,errores:[]};
  const ciudadFija=f.ciudad||null;
  const leerFicha=async(u)=>{
    const ok=await permitido(u);if(!ok.allowed){inf.paginas.push({url:u,robots:ok.reason});return}
    await dormir(f.pausaMs||pausa);
    if(f.lector==='venti'||f.lector==='texto'){
      try{const r=await bajar(u);const {pista,motivo}=f.lector==='venti'?pistaDeVenti(r.text,r.url,{consultadoEn}):pistaDeTexto(r.text,r.url,{consultadoEn,ciudad:f.ciudad,lugar:f.lugar,recolector:f.id,categoria:f.categoria});
        if(pista)inf.pistas.push(pista);else if(motivo==='fuera del Este')inf.fueraDeZona.push(u);else inf.rechazadas++;
        inf.paginas.push({url:u,status:r.status,pistas:pista?1:0,...(motivo?{motivo}:{})});
      }catch(e){inf.errores.push(u+': '+e.message)}
      return;
    }
    try{const r=await bajar(u);const ld=(r.text.match(/application\/ld\+json/gi)||[]).length;
      const res=pistasDe(r.text,{tipo:'html',fuente:f,url:r.url,consultadoEn,ciudadFija,contexto:lugarDeJsonLd(r.text)});
      const extra=extrasDeFicha(r.text);for(const p of res.pistas)Object.defineProperty(p,'_extra',{value:extra,enumerable:false});
      inf.pistas.push(...res.pistas);inf.fueraDeZona.push(...res.fueraDeZona);inf.rechazadas+=res.rechazadas;
      inf.paginas.push({url:u,status:r.status,jsonLd:ld,pistas:res.pistas.length,...(diag?{meta:metaDe(r.text)}:{})});
    }catch(e){inf.errores.push(u+': '+e.message)}
  };
  try{
    if(f.tipo==='instagram'){
      const id=process.env.IG_USER_ID,token=process.env.IG_TOKEN;
      if(!id||!token||!f.cuentas?.length){inf.errores.push('sin configurar: '+(f.requiere||''));return inf}
      for(const c of f.cuentas){
        const cuenta=typeof c==='string'?c:c.usuario;const campos=`business_discovery.username(${cuenta}){media.limit(${f.porCuenta||12}){id,caption,permalink,timestamp}}`;
        const url=`https://graph.facebook.com/${f.version||'v25.0'}/${encodeURIComponent(id)}?fields=${encodeURIComponent(campos)}&access_token=${encodeURIComponent(token)}`;
        try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});const j=await r.json();
          if(j.error){inf.errores.push(`@${cuenta}: ${j.error.message}`);continue}
          const posts=j.business_discovery?.media?.data||[];
          const p=pistasDeInstagram(cuenta,posts,{consultadoEn,ciudadFija:typeof c==='object'?c.ciudad||null:null});
          inf.pistas.push(...p);inf.paginas.push({url:`instagram:@${cuenta}`,status:r.status,publicaciones:posts.length,pistas:p.length});
        }catch(e){inf.errores.push(`@${cuenta}: ${e.message}`)}
        await dormir(500);
      }
      return inf;
    }
    const ok=await permitido(f.url);inf.robots=ok.reason;
    if(!ok.allowed){inf.errores.push('robots.txt no permite leer: '+ok.reason);return inf}
    const r=await bajar(f.url);
    if(f.tipo==='ics'){const res=pistasDe(r.text,{tipo:'ics',fuente:f,url:r.url,consultadoEn,ciudadFija});inf.pistas.push(...res.pistas);inf.fueraDeZona.push(...res.fueraDeZona);inf.rechazadas+=res.rechazadas;inf.paginas.push({url:f.url,status:r.status});return inf}
    if(f.tipo==='sitemap'){
      // filtroUrl: sólo fichas cuyo enlace sugiere el Este; las ya leídas antes no se vuelven a pedir.
      const filtro=f.filtroUrl?new RegExp(f.filtroUrl,'i'):null;
      const urls=urlsDeSitemap(r.text,f.fichas,5000).filter(u=>(!filtro||filtro.test(u.loc))&&!urlsConocidas.has(sinBarra(u.loc))).slice(0,f.max||15);
      inf.paginas.push({url:f.url,status:r.status,fichasEnSitemap:urls.length});
      for(const u of urls)await leerFicha(u.loc);
      return inf;
    }
    // listado: JSON-LD del propio listado y, si hay, de cada ficha enlazada
    const res=pistasDe(r.text,{tipo:'html',fuente:f,url:r.url,consultadoEn,ciudadFija,contexto:''});
    inf.pistas.push(...res.pistas);inf.fueraDeZona.push(...res.fueraDeZona);inf.rechazadas+=res.rechazadas;
    const fichas=f.fichas?enlacesDeFichas(r.text,r.url,f.fichas,f.max||10):[];
    inf.paginas.push({url:f.url,status:r.status,jsonLd:(r.text.match(/application\/ld\+json/gi)||[]).length,pistas:res.pistas.length,enlacesAFichas:fichas.length,bytes:r.text.length,...(diag?{meta:metaDe(r.text),muestraEnlaces:fichas.slice(0,3)}:{})});
    for(const u of fichas)await leerFicha(u);
  }catch(e){inf.errores.push(e.message)}
  return inf;
}
const lista=cfg.recolectores.filter(f=>solo.length?solo.includes(f.id):(diag?(f.activo||f.probar):f.activo));
const informes=[];
for(const f of lista){const i=await correr(f);informes.push(i);console.log(`${i.id}: ${i.pistas.length} pistas en zona, ${i.fueraDeZona.length} fuera de zona, ${i.errores.length} errores`)}
// Dedupe contra la agenda y contra todo lo que ya pasó por la bandeja
const dir=path.join(root,'data/radar');
const yaVistas=new Set();
for(const n of fs.readdirSync(dir).filter(n=>/^inbox-.*\.json$/.test(n))){try{for(const c of leer('data/radar/'+n).candidates||[])yaVistas.add(c.key)}catch{}}
const agenda=[...leer('data/manual.json'),...leer('data/automatic.json'),...leer('site/data/events.json')];
const solas=new Set(lista.filter(f=>f.publicarSolo).map(f=>f.id));
const nuevas=soloNuevas(informes.filter(i=>!solas.has(i.id)).flatMap(i=>i.pistas),{hoy,yaVistas,agenda});
// Fuentes que publican solas: todo lo próximo que no esté ya en la agenda (aunque haya pasado por la bandeja).
const horaAhora=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Montevideo',hour:'2-digit',minute:'2-digit',hour12:false}).format(ahora);
const publicadas=[],conDudas=[];
{
  const idsUsados=new Set(agenda.map(e=>e.id));
  for(const i of informes.filter(i=>solas.has(i.id))){
    const f=lista.find(x=>x.id===i.id);
    const propias=soloNuevas(i.pistas,{hoy,yaVistas:new Set(),agenda}).filter(p=>!(p.date===hoy&&p._ev?.time&&p._ev.time<=horaAhora));
    for(const grupo of agruparFunciones(propias)){
      const dudas=dudasDe(grupo[0],{agenda,hoy});
      if(dudas.length){if(!yaVistas.has(grupo[0].key)){grupo[0].duda=dudas.join('; ');conDudas.push(grupo[0])}continue}
      const ficha=fichaOnda(grupo,{hoy,fuente:f,idsUsados});Object.defineProperty(ficha,'_afiche',{value:aficheDe(ficha,grupo[0]._extra)});publicadas.push(ficha);
    }
  }
}
nuevas.push(...conDudas);
const resumen={generadoEn:ahora.toISOString(),hoy,modo:diag?'diagnostico':'recoleccion',nuevas:nuevas.length,publicadas:publicadas.map(e=>({id:e.id,title:e.title,date:e.date,time:e.time})),conDudas:conDudas.map(p=>({title:p.title,date:p.date,duda:p.duda})),recolectores:informes.map(i=>({id:i.id,nombre:i.nombre,robots:i.robots,encontradas:i.pistas.length,fueraDeZona:i.fueraDeZona.length,rechazadas:i.rechazadas,errores:i.errores,paginas:diag?i.paginas:i.paginas.length}))};
fs.mkdirSync(path.join(root,'data/reports'),{recursive:true});
fs.writeFileSync(path.join(root,diag?'data/reports/recolectores-diagnostico.json':'data/reports/recolectores.json'),JSON.stringify({...resumen,...(diag?{pistas:nuevas}:{})},null,2)+'\n');
if(!sinEscribir){
  let n=0;for(const i of informes)if(lista.find(f=>f.id===i.id)?.tipo==='sitemap')for(const pg of i.paginas)if(pg.status===200&&pg.url!==i.url){yaLeidas[sinBarra(pg.url)]=hoy;n++}
  if(n)fs.writeFileSync(archivoLeidas,JSON.stringify(yaLeidas,null,0).replace(/,"/g,',\n"')+'\n');
}
if(!sinEscribir&&nuevas.length){
  const archivo=path.join(dir,`inbox-${hoy}-recolectores.json`);
  const previo=fs.existsSync(archivo)?JSON.parse(fs.readFileSync(archivo,'utf8')):{schemaVersion:'1.0',project:'ONDA',generatedAt:null,generatedFrom:'recolectores-onda',ingestionStatus:'review-only',published:false,candidates:[]};
  previo.generatedAt=ahora.toISOString();previo.candidates.push(...nuevas);
  fs.writeFileSync(archivo,JSON.stringify(previo,null,2)+'\n');
  console.log(`Bandeja: ${nuevas.length} pistas nuevas en ${path.relative(root,archivo)}`);
}else console.log(`Pistas nuevas: ${nuevas.length}${sinEscribir?' (sin escribir)':''}`);
if(!sinEscribir&&publicadas.length){
  const manual=leer('data/manual.json');manual.push(...publicadas);
  const eventos=publicCatalog(manual,leer('data/automatic.json'),leer('data/overrides.json'));
  fs.writeFileSync(path.join(root,'data/manual.json'),JSON.stringify(manual,null,2)+'\n');
  fs.writeFileSync(path.join(root,'site/data/events.json'),JSON.stringify(eventos,null,2)+'\n');
  const imagenes=leer('site/data/event-images.json');let conAfiche=0;
  for(const e of publicadas)if(e._afiche&&!imagenes[e.id]){imagenes[e.id]=e._afiche;conAfiche++}
  if(conAfiche)fs.writeFileSync(path.join(root,'site/data/event-images.json'),JSON.stringify(imagenes,null,2)+'\n');
  console.log(`Publicadas sin revisión: ${publicadas.length} (${publicadas.map(e=>e.date+' '+e.title).join(' | ')})`);
}else console.log(`Para publicar solas: ${publicadas.length}${sinEscribir&&publicadas.length?' (sin escribir)':''}`);
