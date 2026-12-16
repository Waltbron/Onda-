// ONDA · Recolectores ("motorcitos"): leen fuentes públicas y dejan PISTAS en la bandeja de revisión.
// Nunca tocan manual.json, automatic.json ni site/data/events.json. Lo que encuentran se revisa antes de salir.
import {parseJSONLDEvents} from './html-adapter.mjs';
import {parseICS} from './ics-adapter.mjs';

export const ZONAS=['punta del este','la barra','manantiales','jose ignacio','punta ballena','piriapolis','san carlos','garzon','la juanita','pan de azucar','solanas','portezuelo','punta colorada','sauce de portezuelo','balneario buenos aires','el chorro','aigua','pueblo eden','las flores','bella vista','chihuahua','pinares','cantegril','san rafael','playa mansa','playa brava','la mansa','la brava','ocean park','el tesoro','la capuera','gorlero','conrad','enjoy punta','medio y medio','maca','atchugarry','casapueblo','arboretum lussich','maldonado','pde','roll and rock','open park','medellin polo club','montoya','aguaverde'];
export const fold=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const CIUDADES={'punta del este':'Punta del Este','maldonado':'Maldonado','la barra':'La Barra','manantiales':'Manantiales','jose ignacio':'José Ignacio','punta ballena':'Punta Ballena','piriapolis':'Piriápolis','san carlos':'San Carlos','garzon':'Garzón','pan de azucar':'Pan de Azúcar','aigua':'Aiguá','pueblo eden':'Pueblo Edén','solanas':'Punta Ballena','portezuelo':'Punta Ballena','punta colorada':'Piriápolis','la juanita':'José Ignacio','cantegril':'Punta del Este','san rafael':'Punta del Este','gorlero':'Punta del Este','conrad':'Punta del Este','enjoy punta':'Punta del Este','playa mansa':'Punta del Este','playa brava':'Punta del Este','la capuera':'Piriápolis','el chorro':'Manantiales','las flores':'Piriápolis','bella vista':'Piriápolis','balneario buenos aires':'José Ignacio','pinares':'Punta del Este','maca':'Manantiales','atchugarry':'Manantiales','medio y medio':'Punta Ballena','casapueblo':'Punta Ballena','arboretum lussich':'Punta Ballena','el tesoro':'La Barra','ocean park':'Maldonado','chihuahua':'Punta Ballena','la mansa':'Punta del Este','la brava':'Punta del Este','sauce de portezuelo':'Punta Ballena','pde':'Punta del Este','roll and rock':'Punta del Este','open park':'Punta del Este','medellin polo club':'Punta del Este','montoya':'La Barra','aguaverde':'La Barra'};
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
  const p={key:`${slug(recolector)}-${slug(ev.title).slice(0,60)}-${ev.date}`.replace(/-+/g,'-'),title:ev.title.trim().slice(0,200),date:ev.date,venue:String(ev.place||'').slice(0,120),city,category:ev.category||'Cultura',sourceUrl:ev.sourceUrl,verificationStatus:'descubierto',publicationAllowed:false,notes:notas};
  // Datos para publicar solo (fuentes con publicarSolo); no se guardan en la bandeja.
  Object.defineProperty(p,'_ev',{value:{time:ev.time||null,endTime:ev.endTime||null,recolector},enumerable:false,writable:true});
  return p;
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

// ── Publicación sin revisión (sólo fuentes con "publicarSolo", hoy: MACA) ──
// Javier pidió (12/12/2026) que todo lo del MACA se cargue sin preguntarle. Lo que tenga dudas
// (fecha rara, posible duplicado, sin hora) no sale solo: queda en la bandeja y en REVISION.md.
const SIN_ETIQUETAS=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/\s+/g,' ').trim();
export function extrasDeFicha(html){
  const m=metaDe(html);const texto=fold(SIN_ETIQUETAS(html));
  let imagen=m.image&&/^https:\/\//.test(m.image)?m.image.replace(/&amp;/g,'&'):null;
  if(imagen&&/(?:^|[\/._-])(?:logo|favicon|placeholder|default)(?:[\/._-]|$)/i.test(new URL(imagen).pathname))imagen=null;
  const gratis=/entrada libre|gratuit|gratis|sin costo/.test(texto);
  const reserva=/reserva/.test(texto);
  const precio=/(?:\$|uyu|usd|u\$s)\s?\d[\d.]*/i.exec(SIN_ETIQUETAS(html))?.[0]||null;
  const descripcion=SIN_ETIQUETAS(m.description||'').slice(0,320)||null;
  return {imagen,gratis,reserva,precio:gratis?null:precio,descripcion,aireLibre:/aire libre|en el parque/.test(texto)};
}
const PALABRAS_VACIAS=new Set(['de','del','la','el','los','las','en','con','por','para','y','un','una','al','maca','museo','teatro','cine','presentacion','concierto','funcion']);
const palabras=t=>fold(t).split(' ').filter(w=>w.length>=4&&!PALABRAS_VACIAS.has(w));
const esMaca=e=>/maca|atchugarry/.test(fold([e.place,e.address,e.venue,e.title].join(' ')));
export function dudasDe(p,{agenda,hoy}){
  const dudas=[];const ev=p._ev||{};
  const dias=(Date.parse(p.date+'T12:00:00Z')-Date.parse(hoy+'T12:00:00Z'))/864e5;
  if(dias>300)dudas.push('fecha muy lejana');
  if(!ev.time)dudas.push('sin hora');
  const mismas=agenda.filter(e=>e.date===p.date&&e.sourceUrl!==p.sourceUrl);
  const pal=new Set(palabras(p.title));
  for(const e of mismas){
    const comunes=palabras(e.title).filter(w=>pal.has(w));
    const otraFuenteMismoLugar=esMaca(e)&&!/macamuseo\.org/.test(String(e.sourceUrl))&&(!ev.time||!e.time||e.time===ev.time);
    if(comunes.length||otraFuenteMismoLugar){dudas.push(`posible duplicado de «${e.title}»`);break}
  }
  return dudas;
}
// Junta funciones del mismo evento y día (p. ej. 18:00 y 20:00) en una sola ficha.
export function agruparFunciones(pistas){
  const g=new Map();
  for(const p of pistas){const k=fold(p.title)+'|'+p.date;if(!g.has(k))g.set(k,[]);g.get(k).push(p)}
  return [...g.values()].map(ps=>ps.sort((a,b)=>String(a._ev?.time).localeCompare(String(b._ev?.time))));
}
const fechaCorta=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
export function fichaOnda(grupo,{hoy,fuente,idsUsados=new Set()}){
  const p=grupo[0],ev=p._ev||{},x=p._extra||{};
  const horas=[...new Set(grupo.map(q=>q._ev?.time).filter(Boolean))];
  const sala=String(p.venue||'').split(/\s+[—–-]\s+/).pop().trim();
  const titulo=p.title.replace(/''|“|”/g,'"').replace(/\s+/g,' ').trim();
  let id=`maca-${slug(titulo).slice(0,50)}-${p.date}`.replace(/-+/g,'-');
  for(let i=2;idsUsados.has(id);i++)id=`maca-${slug(titulo).slice(0,46)}-${p.date}-${i}`;
  idsUsados.add(id);
  const aire=x.aireLibre||/parque/i.test(sala);
  const notas=[horas.length>1?`Funciones a las ${horas.join(' y ')}.`:null,x.reserva?'La reserva no es la entrada: el código QR llega por correo al confirmar la asistencia.':null,`Cargado automáticamente desde la agenda oficial del MACA (consultada el ${fechaCorta(hoy)}).`].filter(Boolean).join(' ');
  return {id,title:titulo,kind:'evento',category:p.category||'Cultura',emoji:null,date:p.date,endDate:p.date,time:horas[0]||null,endTime:horas.length>1?null:(ev.endTime||null),
    city:fuente.ciudad||p.city||'Manantiales',place:sala&&sala.length<60?sala:'MACA',address:'MACA, Ruta 104 km 4,5, Manantiales, Maldonado, Uruguay',
    cost:x.gratis?(x.reserva?'Gratis · requiere reserva':'Entrada libre y gratuita'):(x.precio?`Desde ${x.precio}`:'Precio a confirmar'),
    priceTier:x.gratis?'gratis':(x.precio?'pago':'sin-informar'),
    description:x.descripcion||'Actividad en el MACA, Museo de Arte Contemporáneo Atchugarry.',note:notas,
    weatherSensitive:!!aire,rainNote:aire?'Es al aire libre: si llueve, confirmá en la fuente.':null,
    tags:['cultura',...(x.gratis?['gratis']:[])],sourceName:'MACA · reservas oficiales',sourceUrl:p.sourceUrl,checkedAt:hoy,ticketUrl:p.sourceUrl,
    confidence:'A',status:'verificado',imageUrl:null,timezone:'America/Montevideo',ageRestriction:null};
}
// El afiche va al índice de imágenes (site/data/event-images.json), que sobrevive a la ingesta.
export function aficheDe(ficha,extra){
  if(!extra?.imagen)return null;
  return {imageUrl:extra.imagen,imageType:'poster',imageAlt:`Afiche de «${ficha.title}»`,imageCredit:'MACA · agenda oficial',imageSourceUrl:ficha.sourceUrl};
}

// Venti (venti.live): sus fichas se arman con JavaScript y no traen JSON-LD, pero el og:title sí trae
// nombre, fecha y lugar: «Compra tus entradas para X en Venti | 27 de dic de 2026 | Lugar».
// Sólo deja pistas del Este para revisar; la hora y el precio se completan en la revisión.
const MES_CORTO={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12};
export function pistaDeVenti(html,url,{consultadoEn}){
  const titulo=metaDe(html).title;if(!titulo)return {pista:null,motivo:'sin og:title'};
  const t=titulo.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'");
  const m=/^Compra tus entradas para (.+?) en Venti \| (\d{1,2}) de ([a-z]{3})[a-z]* de (\d{4})(?: \| (.+))?$/i.exec(t.trim());
  if(!m||!MES_CORTO[fold(m[3])])return {pista:null,motivo:'og:title con otro formato'};
  const date=`${m[4]}-${String(MES_CORTO[fold(m[3])]).padStart(2,'0')}-${m[2].padStart(2,'0')}`;
  const nombre=m[1].replace(/\s+[-–]\s+\d{1,2} de [a-záéíóú]+(?:\s*@.*)?$/i,'').trim()||m[1];
  const lugar=(m[5]||'').trim();
  const zonaEn=[lugar,m[1],new URL(url).pathname.replace(/[-/]/g,' ')].join(' ');
  const p=aPista({title:nombre,date,place:lugar,sourceUrl:url,category:'Fiestas'},{recolector:'venti',consultadoEn,contexto:zonaEn});
  if(p)p.notes+='; datos del título de la ficha en Venti: confirmar hora y precio';
  return {pista:p,motivo:p?null:'fuera del Este'};
}

// Fichas sin JSON-LD que muestran la fecha escrita («Sábado, 19 de Diciembre», «21:00 hs»): Portal Bosque.
// Fuente de un solo lugar: ciudad y lugar fijos en data/recolectores.json. Sin fecha clara, no deja pista.
export function pistaDeTexto(html,url,{consultadoEn,ciudad,lugar,recolector,categoria='Música'}){
  const titulo=SIN_ETIQUETAS(metaDe(html).title||'').replace(/\s*[|·–-]\s*Portal Bosque\s*$/i,'').trim();
  if(!titulo)return {pista:null,motivo:'sin título'};
  const cuerpo=SIN_ETIQUETAS(String(html).replace(/<(script|style|noscript|head)\b[\s\S]*?<\/\1>/gi,' ').replace(/<(header|nav|footer)\b[\s\S]*?<\/\1>/gi,' '));
  if(/todos los (lunes|martes|miercoles|miércoles|jueves|viernes|sabados|sábados|domingos|dias|días)/i.test(cuerpo.slice(0,1500)))return {pista:null,motivo:'actividad que se repite'};
  const date=fechaDeTexto(cuerpo,{publicadoEn:new Date().toISOString()});
  if(!date)return {pista:null,motivo:'sin fecha'};
  const hora=/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:hs|h)\b/i.exec(cuerpo);
  const ev={title:titulo,date,time:hora?`${hora[1].padStart(2,'0')}:${hora[2]}`:null,place:lugar,sourceUrl:url,category:categoria};
  const p=aPista(ev,{recolector,consultadoEn,ciudadFija:ciudad});
  if(p&&!ev.time)p.notes+='; sin hora en la ficha';
  return {pista:p,motivo:p?null:'fuera del Este'};
}
