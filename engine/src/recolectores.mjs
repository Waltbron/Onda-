// ONDA · Recolectores ("motorcitos"): leen fuentes públicas y dejan PISTAS en la bandeja de revisión.
// Nunca tocan manual.json, automatic.json ni site/data/events.json. Lo que encuentran se revisa antes de salir.
import {parseJSONLDEvents} from './html-adapter.mjs';
import {parseICS} from './ics-adapter.mjs';

export const ZONAS=['punta del este','la barra','manantiales','jose ignacio','punta ballena','piriapolis','san carlos','garzon','la juanita','pan de azucar','solanas','portezuelo','punta colorada','sauce de portezuelo','balneario buenos aires','el chorro','aigua','pueblo eden','las flores','bella vista','chihuahua','pinares','cantegril','san rafael','playa mansa','playa brava','la mansa','la brava','ocean park','el tesoro','la capuera','gorlero','conrad','enjoy punta','medio y medio','maca','atchugarry','casapueblo','arboretum lussich','maldonado'];
export const fold=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const CIUDADES={'punta del este':'Punta del Este','maldonado':'Maldonado','la barra':'La Barra','manantiales':'Manantiales','jose ignacio':'José Ignacio','punta ballena':'Punta Ballena','piriapolis':'Piriápolis','san carlos':'San Carlos','garzon':'Garzón','pan de azucar':'Pan de Azúcar','aigua':'Aiguá','pueblo eden':'Pueblo Edén','solanas':'Punta Ballena','portezuelo':'Punta Ballena','punta colorada':'Piriápolis','la juanita':'José Ignacio','cantegril':'Punta del Este','san rafael':'Punta del Este','gorlero':'Punta del Este','conrad':'Punta del Este','enjoy punta':'Punta del Este','playa mansa':'Punta del Este','playa brava':'Punta del Este','la capuera':'Piriápolis','el chorro':'Manantiales','las flores':'Piriápolis','bella vista':'Piriápolis','balneario buenos aires':'José Ignacio','pinares':'Punta del Este','maca':'Manantiales','atchugarry':'Manantiales','medio y medio':'Punta Ballena','casapueblo':'Punta Ballena','arboretum lussich':'Punta Ballena','el tesoro':'La Barra','ocean park':'Maldonado','chihuahua':'Punta Ballena','la mansa':'Punta del Este','la brava':'Punta del Este','sauce de portezuelo':'Punta Ballena'};
export function zonaDe(texto){
  const t=' '+fold(texto)+' ';
  for(const z of ZONAS)if(t.includes(' '+z+' '))return CIUDADES[z]||null;
  return null;
}
export const slug=s=>fold(s).replace(/ /g,'-').slice(0,70).replace(/-$/,'');
export function hoyUruguay(now=new Date()){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
// Enlaces de un listado que parecen fichas de evento, en el mismo dominio.
export function enlacesDeFichas(html,baseUrl,patron,max=12){
  const base=new URL(baseUrl),re=new RegExp(patron,'i');const out=new Set();
  for(const m of html.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)){
    try{const u=new URL(m[1].replace(/&amp;/g,'&'),baseUrl);if(u.protocol==='https:'&&u.hostname===base.hostname&&re.test(u.pathname+u.search)&&!/\.(png|jpe?g|gif|svg|webp|ico|css|js|json|xml|pdf|woff2?)$/i.test(u.pathname)&&!/\/(images|img|css|js|assets|static)\//i.test(u.pathname))out.add(u.href)}catch{}
    if(out.size>=max)break;
  }
  return [...out];
}
export function urlsDeSitemap(xml,patron,max=40){
  const re=new RegExp(patron,'i');const out=[];
  for(const m of String(xml).matchAll(/<url>([\s\S]*?)<\/url>/gi)){
    const loc=/<loc>\s*([^<\s]+)\s*<\/loc>/i.exec(m[1])?.[1];const lastmod=/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i.exec(m[1])?.[1]||null;
    if(loc&&re.test(loc))out.push({loc:loc.replace(/&amp;/g,'&'),lastmod});
  }
  out.sort((a,b)=>String(b.lastmod).localeCompare(String(a.lastmod)));
  return out.slice(0,max);
}
// Metadatos sueltos de una ficha (og:title) cuando no hay JSON-LD: sirve sólo para el diagnóstico.
export function metaDe(html){
  const g=k=>new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]+content=["']([^"']*)["']`,'i').exec(html)?.[1]||null;
  return {title:g('og:title'),description:g('og:description'),image:g('og:image')};
}
export function lugarDeJsonLd(html){
  const lugares=[];
  for(const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){
    try{const walk=x=>{if(Array.isArray(x))return x.forEach(walk);if(!x||typeof x!=='object')return;if(x.location){const l=x.location;const a=l.address;lugares.push([l.name,typeof a==='string'?a:[a?.streetAddress,a?.addressLocality,a?.addressRegion].join(' ')].join(' '))}if(x['@graph'])walk(x['@graph'])};walk(JSON.parse(m[1].trim()))}catch{}
  }
  return lugares.join(' | ');
}
// Convierte lo que devuelven los parsers en pistas con el formato de data/radar.
export function aPista(ev,{recolector,consultadoEn,ciudadFija=null,contexto=''}){
  const city=ciudadFija||zonaDe([ev.place,contexto].join(' '));
  if(!city)return null;
  const notas=[ev.time?ev.time:null,ev.endDate&&ev.endDate!==ev.date?`hasta ${ev.endDate}`:null,`recolector ${recolector}`,`consulta ${consultadoEn} UYT`].filter(Boolean).join('; ');
  return {key:`${slug(recolector)}-${slug(ev.title).slice(0,60)}-${ev.date}`.replace(/-+/g,'-'),title:ev.title.trim().slice(0,200),date:ev.date,venue:String(ev.place||'').slice(0,120),city,category:ev.category||'Cultura',sourceUrl:ev.sourceUrl,verificationStatus:'descubierto',publicationAllowed:false,notes:notas};
}
export function pistasDe(texto,{tipo,fuente,url,consultadoEn,ciudadFija,contexto}){
  const cfg={sourceId:fuente.id,baseUrl:url,sourceName:fuente.nombre,city:ciudadFija||''};
  const r=tipo==='ics'?parseICS(texto,cfg):parseJSONLDEvents(texto,cfg);
  const pistas=[],fueraDeZona=[];
  for(const ev of r.candidates){
    const p=aPista(ev,{recolector:fuente.id,consultadoEn,ciudadFija,contexto:tipo==='ics'?'':contexto});
    if(p)pistas.push(p);else fueraDeZona.push(ev.title);
  }
  return {pistas,fueraDeZona,rechazadas:r.issues.length};
}
// Deja sólo lo nuevo: no vencido, no repetido en bandejas anteriores ni en la agenda.
export function soloNuevas(pistas,{hoy,yaVistas,agenda}){
  const firma=x=>[fold(x.title),x.date].join('|');
  const enAgenda=new Set(agenda.map(firma)),urls=new Set(agenda.map(e=>String(e.sourceUrl||'').split('?')[0].replace(/\/$/,'')+'|'+e.date));
  const out=[],claves=new Set();
  for(const p of pistas){
    if(p.date<hoy||yaVistas.has(p.key)||claves.has(p.key))continue;
    if(enAgenda.has(firma(p))||urls.has(p.sourceUrl.split('?')[0].replace(/\/$/,'')+'|'+p.date))continue;
    claves.add(p.key);out.push(p);
  }
  return out;
}
// Instagram (API oficial "Business Discovery"): lee publicaciones públicas de cuentas profesionales.
// Del texto sólo saca una fecha si está escrita; todo lo demás queda para revisión humana.
const MESES={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
export function fechaDeTexto(texto,{publicadoEn}){
  const t=fold(texto),ref=new Date(publicadoEn);const anioRef=Number(hoyUruguay(ref).slice(0,4)),mesRef=Number(hoyUruguay(ref).slice(5,7));
  let d=null,m=null,y=null,x;
  if((x=/\b(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?: de (\d{4}))?\b/.exec(t))){d=+x[1];m=MESES[x[2]];y=x[3]?+x[3]:null}
  else if((x=/(?:^|[^\d])(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?(?![\d])/.exec(String(texto)))){d=+x[1];m=+x[2];y=x[3]?(x[3].length===2?2000+ +x[3]:+x[3]):null}
  if(!d||!m||m>12||d>31)return null;
  if(!y)y=m<mesRef-2?anioRef+1:anioRef;
  const s=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const v=new Date(s+'T12:00:00Z');return !Number.isNaN(v.valueOf())&&v.toISOString().startsWith(s)?s:null;
}
export function pistasDeInstagram(cuenta,posts,{consultadoEn,ciudadFija=null}){
  const out=[];
  for(const p of posts||[]){
    const texto=String(p.caption||'');const date=fechaDeTexto(texto,{publicadoEn:p.timestamp||new Date().toISOString()});
    if(!date||!/^https:\/\/www\.instagram\.com\//.test(p.permalink||''))continue;
    const city=ciudadFija||zonaDe(texto);if(!city)continue;
    const primera=texto.split('\n').map(s=>s.trim()).find(s=>s.length>=5)||`Publicación de @${cuenta}`;
    out.push({key:`ig-${slug(cuenta)}-${date}-${String(p.id||'').slice(-8)}`.replace(/[^a-z0-9-]/g,'').slice(0,110),title:primera.slice(0,140),date,venue:`@${cuenta}`,city,category:'Otra',sourceUrl:p.permalink,verificationStatus:'descubierto',publicationAllowed:false,notes:`Instagram @${cuenta}, publicado ${String(p.timestamp||'').slice(0,10)}; fecha leída del texto, confirmar; consulta ${consultadoEn} UYT`});
  }
  return out;
}
