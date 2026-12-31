// ONDA · guías (hoy, este finde, gratis): un solo filtro para el armado estático y para el navegador.
// En el deploy, scripts/seo-pages.mjs lo usa para escribir el HTML que lee Google.
// En el teléfono, la misma función rehace la lista con la fecha del día y los datos ya guardados en el dispositivo.
(function(root){
'use strict';
// Departamento de Maldonado. La Paloma (Rocha) sigue en la agenda, no en estas guías.
const ZONE=new Set(['Punta del Este','Maldonado','Punta Ballena','Piriápolis','La Barra','José Ignacio','Manantiales',
 'San Carlos','Pan de Azúcar','Garzón','Pueblo Garzón','Aiguá','Solís','Portezuelo','Punta Negra','Las Flores']);
const CLOSED=new Set(['cancelado','finalizado','retirado']);
// Festival Medio y Medio (Punta Ballena): sus shows son los planes cargados con este lugar.
const MYM='Medio y Medio';
// Candlelight (conciertos a la luz de las velas, entradas en Fever): página propia, sin nada en común con la del Medio y Medio.
const CANDLE=/^Candlelight\b/i;
const candle=e=>CANDLE.test(e.title||'');
// Playa: planes en la arena, en paradores y beach houses, o al atardecer. Congresos y charlas en hoteles de playa no cuentan.
const BEACH_PLACE=/\b(playa|parador|beach|muelle|bah[ií]a)\b/i;
const BEACH_TITLE=/\b(sunset|atardecer|puesta de sol|playa|beach|nado|surf|kayak|paddle)\b/i;
const beach=e=>e.category!=='Encuentros'&&(BEACH_PLACE.test(e.place||'')||BEACH_TITLE.test(e.title||''));
// Hoy llueve: planes bajo techo. Cada lugar se marca una vez (data/lugares-techo.json, que la publicación pone en la página)
// y sus planes nuevos heredan la marca. Un lugar nuevo entra solo si su nombre ya dice que es una sala, un teatro o un museo.
let TECHO={techo:new Set(),fuera:new Set()};
const SALA=/^(museo|teatro|cine|sala|galer[ií]a|centro cultural|centro de convenciones|polideportivo|casa de la cultura)\b/i;
const NO_SALA=/\b(parque|plaza|playa|anfiteatro|de verano|aire libre)\b/i;
const bajoTecho=e=>{const p=String(e&&e.place||'').trim();if(!p||e.weatherSensitive)return false;
 if(TECHO.fuera.has(p))return false;if(TECHO.techo.has(p))return true;return e.category!=='Deporte'&&e.category!=='Aire libre'&&SALA.test(p)&&!NO_SALA.test(p)};
const setTecho=m=>{m=m&&typeof m==='object'?m:{};TECHO={techo:new Set(m.techo||[]),fuera:new Set([...(m.aire||[]),...(m.sinMarca||[])])}};
// Hora de la puesta del sol en Punta del Este (cálculo de la NOAA, sin pedir nada a ningún servidor).
// Uruguay no cambia la hora en verano: UTC-3 todo el año. Error de un par de minutos, como cualquier tabla.
function sunTime(ymd,rise,lat=-34.9667,lon=-54.95){
 const [y,m,d]=ymd.split('-').map(Number),rad=Math.PI/180;
 const n=Math.round((Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/864e5),len=(Date.UTC(y+1,0,0)-Date.UTC(y,0,0))/864e5;
 const g=2*Math.PI/len*(n-1);
 const eqt=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const decl=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const ha=Math.acos(Math.cos(90.833*rad)/(Math.cos(lat*rad)*Math.cos(decl))-Math.tan(lat*rad)*Math.tan(decl))/rad;
 const t=Math.round(720-4*(lon+(rise?ha:-ha))-eqt-180);
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
}
const sunset=ymd=>sunTime(ymd,false),sunrise=ymd=>sunTime(ymd,true);
// Textos en español. Las páginas en inglés y portugués traen su paquete (site/i18n/en.js, pt.js) en ONDA_I18N.guias;
// lo que falte en el paquete sale en español.
const ES={
 days:['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],
 months:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'],
 longDate:'{day} {d} de {month}',shortDate:'{day} {d} {month}',
 today:'Hoy, {date}',tomorrow:'Mañana, {date}',
 multi:'Muestras y planes de varios días',weekend:'Este finde',nextWeekend:'El finde siguiente',wholeWeekend:'Durante todo el finde',
 range:'{a} al {b}',from:'Del {a} al {b}',hour:'{t} h',
 free:'Gratis',ticket:'Con entrada',tbc:'Precio a confirmar',
 source:'Fuente: {s}',checked:' · revisado el {d}',
 plan:['plan','planes'],freePlan:['plan gratis','planes gratis'],currentPlan:['plan vigente','planes vigentes'],withFree:' ({n} gratis)',
 zone:'en Maldonado, Punta del Este y alrededores',
 hoyYes:'{Date}: hay {n} para hoy {zone}{free}. En los próximos 7 días hay {week}.',
 hoyNo:'{Date}: no hay planes cargados para hoy {zone}. En los próximos 7 días hay {week}.',
 findeYes:'Este finde, del {fri} al {sun}, hay {n} {zone}{free}.',
 findeNo:'Este finde, del {fri} al {sun}, todavía no hay planes cargados {zone}.',
 gratisYes:'Hay {n} {zone}, desde el {date}. Algunos piden reserva previa.',
 gratisNo:'Por ahora no hay planes gratis cargados {zone}.',
 lluviaYes:'{Date}: si llueve, hay {n} bajo techo para hoy {zone}{free}. En las próximas dos semanas hay {week}.',
 lluviaNo:'{Date}: hoy no hay planes bajo techo cargados {zone}. En las próximas dos semanas hay {week}.',
 agendaYes:'La agenda tiene {n} {zone}{free}, desde el {date} hasta el {last}{year}.',
 agendaNo:'Por ahora no hay planes cargados {zone}.',year:' de {y}',
 // Festival Medio y Medio: tarjeta de cada noche y su resumen.
 festYes:'El Festival Medio y Medio tiene {n} de shows en Punta Ballena {range}{year}.',
 candleYes:'Candlelight tiene {n} a la luz de las velas en Punta del Este {range}{year}.',
 candleNo:'Por ahora no hay funciones de Candlelight cargadas. La lista se completa a medida que salen las fechas.',concert:['concierto','conciertos'],
 festNo:'Por ahora no hay shows del Festival Medio y Medio cargados. La grilla se completa a medida que salen las fechas.',
 // Playa.
 illustration:'Ilustración ONDA',photoBy:'Foto: {c}',playaYes:'Hay {n} en la playa, en paradores o al atardecer {zone}, desde el {date}.',
 playaNo:'Por ahora no hay planes de playa cargados. La lista se completa a medida que salen.',
 sunToday:'Hoy el sol se pone a las {t}',riseToday:'Amanece a las {t}',sunDay:'{day} {d}',
 night:['noche','noches'],on:'el {a}',fromTo:'del {a} al {b}',
 opens:'Abre: {x}',tickets:'Entradas',addCal:'Agendar',gcal:'Google Calendar',whatsapp:'Compartir por WhatsApp',
 addCalLabel:'Agregar {x} al calendario (iPhone, Android, Outlook)',gcalLabel:'Agregar {x} a Google Calendar',
 whatsappLabel:'Compartir {x} por WhatsApp',ticketsLabel:'Entradas para {x} en RedTickets',ticketsLabelAt:'Entradas para {x} en {s}',
 // Agenda: buscador y filtros.
 search:'Buscar evento o lugar',all:'Todo',allAreas:'Todas las zonas',onlyFree:'Solo gratis',months_nav:'Ir a',
 area_este:'Punta del Este y Maldonado',area_barra:'La Barra y Manantiales',area_ignacio:'José Ignacio',area_piria:'Piriápolis y alrededores',area_otros:'Otras zonas',
 showing:['plan a la vista','planes a la vista'],noMatch:'No hay planes con esa búsqueda. Probá con menos filtros.',filterBy:'Filtrar por tipo y zona',
 categories:{}
};
const TX=Object.assign({},ES,root.ONDA_I18N&&root.ONDA_I18N.guias||{});
const fill=(s,v)=>String(s).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m);
const DAYS=TX.days,MONTHS=TX.months;

const toDate=ymd=>new Date(ymd+'T12:00:00Z');
const addDays=(ymd,n)=>{const d=toDate(ymd);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const longDate=ymd=>{const d=toDate(ymd);return fill(TX.longDate,{day:DAYS[d.getUTCDay()],d:d.getUTCDate(),month:MONTHS[d.getUTCMonth()]})};
const shortDate=ymd=>{const d=toDate(ymd);return fill(TX.shortDate,{day:DAYS[d.getUTCDay()].slice(0,3),d:d.getUTCDate(),month:MONTHS[d.getUTCMonth()].slice(0,3)})};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=u=>typeof u==='string'&&/^https?:\/\/[^\s<>"']+$/i.test(u)?u:null;
// Si la fuente es un archivo de datos abiertos (un .yaml o .json en GitHub), no se manda a la gente al código:
// el crédito queda como texto y la tarjeta lleva a la ficha, que tiene el enlace al organizador.
const DATOS=/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^?#]+\.(ya?ml|json)$/i;
const srcOf=e=>DATOS.test(e.sourceUrl||'')?null:link(e.sourceUrl);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo'}).format(new Date());
const end=e=>e.endDate&&e.endDate>e.date?e.endDate:e.date;
const multiDay=e=>end(e)>e.date;

function price(e){
 if(e.priceTier==='gratis')return TX.free;
 if((e.priceTier==='pago'||e.priceTier==='mixto')&&e.cost&&!/a confirmar|consultar/i.test(e.cost))return e.cost;
 return e.priceTier==='pago'?TX.ticket:TX.tbc;
}
function when(e){
 if(multiDay(e))return fill(TX.from,{a:shortDate(e.date),b:shortDate(end(e))});
 return shortDate(e.date)+(/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?' · '+fill(TX.hour,{t:e.time}):'');
}
const place=e=>[e.place,e.city&&!String(e.place||'').includes(e.city)?e.city:''].filter(Boolean).join(', ');

// Planes vigentes de la zona, ordenados por fecha y hora.
function current(events,day){
 return (Array.isArray(events)?events:[])
  .filter(e=>e&&e.id&&/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')&&!CLOSED.has(e.status)&&ZONE.has(e.city)&&end(e)>=day)
  .sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||''))||a.title.localeCompare(b.title));
}
const singleOn=(list,day)=>list.filter(e=>!multiDay(e)&&e.date===day);
const ongoing=(list,from,to)=>list.filter(e=>multiDay(e)&&e.date<=to&&end(e)>=from);

function dayTitle(day,ref){
 const label=longDate(day);
 return day===ref?fill(TX.today,{date:label}):day===addDays(ref,1)?fill(TX.tomorrow,{date:label}):cap(label);
}
// Viernes del finde en curso (o del próximo, de lunes a jueves).
function fridayOf(ref){const dow=toDate(ref).getUTCDay();return dow===0?addDays(ref,-2):dow===6?addDays(ref,-1):addDays(ref,5-dow)}
// Fin de Año: del 30 de diciembre al 2 de enero. Del 3 de enero en adelante, la página pasa sola al próximo Año Nuevo.
function newYear(ref){const y=+ref.slice(0,4),year=ref<=`${y}-01-02`?y:y+1;return {year,from:`${year-1}-12-30`,eve:`${year-1}-12-31`,first:`${year}-01-01`,to:`${year}-01-02`}}
// La noche del 31: lo del 31 y lo que arranca el 1 antes de las 6 (fiestas que empiezan pasada la medianoche).
const nightOf=(e,w)=>e.date===w.eve||(e.date===w.first&&/^0[0-5]:/.test(e.time||''));
// Secciones de una guía: [{title, items, group?}]. Lo que dura varios días va una sola vez, aparte.
function sections(kind,events,ref=today()){
 const list=current(events,ref),out=[];
 const days=(from,to,group)=>{for(let d=from;d<=to;d=addDays(d,1)){const items=singleOn(list,d);if(items.length)out.push({title:dayTitle(d,ref),items,group})}};
 if(kind==='hoy'||kind==='lluvia'){
  const to=addDays(ref,kind==='lluvia'?13:6),l=kind==='lluvia'?list.filter(bajoTecho):list;
  for(let d=ref;d<=to;d=addDays(d,1)){const items=singleOn(l,d);if(items.length)out.push({title:dayTitle(d,ref),items})}
  const many=ongoing(l,ref,to);
  if(many.length)out.push({title:TX.multi,items:many});
 }else if(kind==='finde'){
  const friday=fridayOf(ref);
  [friday,addDays(friday,7)].forEach((fri,i)=>{
   const sun=addDays(fri,2),from=fri<ref?ref:fri;
   const group=`${i===0?TX.weekend:TX.nextWeekend}: ${fill(TX.range,{a:shortDate(fri),b:shortDate(sun)})}`;
   days(from,sun,group);
   const many=ongoing(list,from,sun);
   if(many.length)out.push({title:TX.wholeWeekend,items:many,group});
  });
 }else if(kind==='agenda'){
  const many=list.filter(multiDay);
  if(many.length)out.push({title:TX.multi,items:many});
  const singles=list.filter(e=>!multiDay(e));
  for(const d of [...new Set(singles.map(e=>e.date))]){
   const [y,mo]=d.split('-').map(Number);
   out.push({title:dayTitle(d,ref),items:singles.filter(e=>e.date===d),group:`${cap(MONTHS[mo-1])} ${y}`});
  }
 }else if(kind==='fin-de-ano'){
  const w=newYear(ref),from=ref>w.from?ref:w.from;
  const inside=list.filter(e=>e.date<=w.to&&end(e)>=from);
  const late=e=>(e.date===w.first?'1':'0')+(e.time||'99');
  const night=inside.filter(e=>nightOf(e,w)&&end(e)<=w.first).sort((a,b)=>late(a).localeCompare(late(b)));
  const rest=inside.filter(e=>!night.includes(e));
  const add=(title,items)=>{if(items.length)out.push({title,items})};
  if(from<=w.from)add(`${cap(longDate(w.from))} · la previa`,rest.filter(e=>!multiDay(e)&&e.date===w.from));
  if(from<=w.eve)add(`${cap(longDate(w.eve))} · la noche del brindis`,night);
  add(`${cap(longDate(w.first))} · el primer día del año`,rest.filter(e=>!multiDay(e)&&e.date===w.first));
  add(`${cap(longDate(w.to))} · el primer finde`,rest.filter(e=>!multiDay(e)&&e.date===w.to));
  add('Durante esos días',rest.filter(multiDay));
 }else if(kind==='medio-y-medio'){
  const shows=list.filter(e=>e.place===MYM);
  for(const d of [...new Set(shows.map(e=>e.date))]){
   const [y,mo]=d.split('-').map(Number);
   out.push({title:dayTitle(d,ref),items:shows.filter(e=>e.date===d),group:`${cap(MONTHS[mo-1])} ${y}`,month:d.slice(0,7)});
  }
 }else if(kind==='candlelight'){
  const shows=list.filter(candle);
  for(const m of [...new Set(shows.map(e=>e.date.slice(0,7)))]){
   const [y,mo]=m.split('-').map(Number);
   out.push({title:`${cap(MONTHS[mo-1])} ${y}`,items:shows.filter(e=>e.date.slice(0,7)===m),month:m});
  }
 }else if(kind==='playa'){
  const l=list.filter(beach),many=l.filter(multiDay);
  if(many.length)out.push({title:TX.multi,items:many});
  for(const d of [...new Set(l.filter(e=>!multiDay(e)).map(e=>e.date))]){
   const [y,mo]=d.split('-').map(Number);
   out.push({title:dayTitle(d,ref),items:l.filter(e=>!multiDay(e)&&e.date===d),group:`${cap(MONTHS[mo-1])} ${y}`});
  }
 }else if(kind==='gratis'){
  const free=list.filter(e=>e.priceTier==='gratis');
  for(const m of [...new Set(free.map(e=>e.date.slice(0,7)))]){
   const [y,mo]=m.split('-').map(Number);
   out.push({title:`${cap(MONTHS[mo-1])} ${y}`,items:free.filter(e=>e.date.slice(0,7)===m)});
  }
 }
 return out;
}

function item(e){
 const src=srcOf(e);
 const source=e.sourceName?(src?`<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>`:esc(e.sourceName)):'';
 return `<li class="plan"><a class="plan-title" href="/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html">${esc(e.title)}</a>
<p class="plan-meta"><span>${esc(when(e))}</span><span>${esc(place(e))}</span><span>${esc(TX.categories[e.category]||e.category||'')}</span><span>${esc(price(e))}</span></p>
${source?`<p class="plan-source">${fill(esc(TX.source),{s:source})}</p>`:''}</li>`;
}
// Festival: cada noche es una tarjeta con la fecha grande, quién toca, quién abre y los botones
// para comprar, agendar y mandar por WhatsApp (site/share.js arma el calendario y el mensaje).
const ORIGIN='https://enonda.app/';
function lineup(e){
 const t=String(e.title||'').replace(/^Medio y Medio:\s*/i,'');
 const m=/^(.*?),\s*abre\s+(.+)$/i.exec(t);
 const head=m?m[1]:t;
 return {head:cap(head),opener:m?m[2]:''};
}
function show(e){
 const d=toDate(e.date),{head,opener}=lineup(e),ficha=`/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html`;
 const S=root.ONDAShare,ticket=link(e.ticketUrl)||srcOf(e)||link(e.organizerUrl);
 const safe=f=>{try{return S?f():null}catch{return null}};
 const gcal=safe(()=>S.calendarGoogle(e,ORIGIN)),wa=safe(()=>S.whatsapp(e,ORIGIN));
 const x=esc(head),hour=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?fill(TX.hour,{t:e.time}):'';
 const btn=(href,cls,label,aria,ext)=>`<a class="${cls}" href="${esc(href)}" aria-label="${esc(fill(aria,{x:head}))}"${ext?' rel="noopener" target="_blank"':''}>${esc(label)}</a>`;
 return `<li class="show" data-hasta="${end(e)}"><p class="show-fecha"><span class="show-dia">${d.getUTCDate()}</span><span class="show-mes">${esc(DAYS[d.getUTCDay()].slice(0,3))} · ${esc(MONTHS[d.getUTCMonth()].slice(0,3))}</span></p>
<div class="show-info"><a class="show-titulo" href="${ficha}">${x}</a>
${opener?`<p class="show-abre">${esc(fill(TX.opens,{x:opener}))}</p>`:''}<p class="show-meta"><span class="show-hora">${esc(hour)}</span><span>${esc(price(e))}</span></p>
<p class="show-acciones">${ticket?btn(ticket,'b-entradas',TX.tickets,TX.ticketsLabel,true):''}${btn(ficha+'calendario.ics','b-cal',TX.addCal,TX.addCalLabel)}${gcal?btn(gcal,'b-cal',TX.gcal,TX.gcalLabel,true):''}${wa?btn(wa,'b-wa',TX.whatsapp,TX.whatsappLabel,true):''}</p></div></li>`;
}
// Fin de Año: cada plan es una tarjeta con la hora grande, lo que hay que saber antes de comprar y los mismos botones.
// Las frases de relleno de las ticketeras no dicen nada del plan: no se muestran.
const GENERIC=/^(Fiesta de la temporada|Espectáculo|Show del Festival)\b.*entradas/i;
const AREAS=[['este','Punta del Este y Maldonado',['Punta del Este','Maldonado','Punta Ballena']],
 ['barra','La Barra y Manantiales',['La Barra','Manantiales']],['ignacio','José Ignacio',['José Ignacio','Garzón','Pueblo Garzón']],
 ['piria','Piriápolis y alrededores',['Piriápolis','Punta Negra','Las Flores','Solís','Portezuelo','Pan de Azúcar']]];
const areaOf=city=>(AREAS.find(a=>a[2].includes(city))||['otros'])[0];
// «¿Cómo volvés?»: solo en fiestas. Arma el mensaje al grupo y lleva a Repartija para dividir el viaje.
function ride(e){
 if(e.category!=='Fiestas')return'';
 const msg=`¿Cómo volvemos de ${e.title} (${place(e)})? ¿Quién maneja, quién pide auto y a qué hora salimos?`;
 return `<details class="vuelta"><summary>¿Cómo volvés?</summary><p>En temporada, a la salida de una fiesta los autos pueden demorar y salir caros. Conviene dejar la vuelta resuelta antes de ir.</p><p class="vuelta-acciones"><a href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Coordinar con el grupo</a><a href="https://repartija.app/" target="_blank" rel="noopener">Dividir el viaje en Repartija</a></p></details>`;
}
// Las fiestas del 31 lado a lado. Solo lo que está cargado; lo que falta se muestra como «—».
function compare(list){
 const l=list.flatMap(s=>s.items).filter(e=>e.category==='Fiestas'&&e.date.endsWith('-12-31'));
 if(l.length<2)return'';
 const rows=l.map(e=>{
  const age=/^\d{2}\+$/.test(e.ageRestriction||'')?'+'+e.ageRestriction.slice(0,2):'—';
  const cost=price(e),bar=/barra libre|open bar/i.test(e.description||'');
  return `<tr><th scope="row"><a href="/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html">${esc(e.title)}</a><small>${esc(e.city||'')}${bar?' · barra libre':''}</small></th><td>${esc(e.time||'—')}</td><td>${age}</td><td>${cost===TX.tbc?'—':esc(cost)}</td></tr>`;
 }).join('');
 return `<details class="tabla31"><summary>Comparar las ${l.length} fiestas del 31</summary><div class="tabla-caja"><table><thead><tr><th>Fiesta</th><th>Hora</th><th>Edad</th><th>Precio</th></tr></thead><tbody>${rows}</tbody></table></div><p>«—» significa que todavía no está confirmado. Chequealo en la fuente.</p></details>\n`;
}
function party(e){
 const ficha=`/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html`,S=root.ONDAShare,ticket=link(e.ticketUrl)||srcOf(e)||link(e.organizerUrl),src=srcOf(e);
 const safe=f=>{try{return S?f():null}catch{return null}};
 const gcal=safe(()=>S.calendarGoogle(e,ORIGIN)),wa=safe(()=>S.whatsapp(e,ORIGIN));
 const desc=e.description&&!GENERIC.test(e.description)?e.description:'';
 const age=/^\d{2}\+$/.test(e.ageRestriction||'')?'+'+e.ageRestriction.slice(0,2):'';
 const bar=/barra libre|open bar/i.test(e.description||'');
 const hm=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?t:'';
 const hour=multiDay(e)?`${shortDate(e.date)} – ${shortDate(end(e))}`:hm(e.time)?fill(TX.hour,{t:e.time})+(hm(e.endTime)?` a ${e.endTime}`:''):'Hora a confirmar';
 const cost=price(e),known=cost!==TX.tbc;
 const x=esc(e.title);
 const btn=(href,cls,label,aria,ext)=>`<a class="${cls}" href="${esc(href)}" aria-label="${esc(fill(aria,{x:e.title}))}"${ext?' rel="noopener" target="_blank"':''}>${esc(label)}</a>`;
 const source=e.sourceName?(src?`<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>`:esc(e.sourceName)):'';
 return `<li class="plan-card" data-zona="${areaOf(e.city)}" data-hasta="${end(e)}"><p class="card-hora">${esc(hour)}</p>
<a class="card-titulo" href="${ficha}">${x}</a>
<p class="card-lugar">${esc(place(e))}</p>
${desc?`<p class="card-desc">${esc(desc)}</p>\n`:''}<p class="card-datos"><span class="dato-precio${known?'':' sin-precio'}">${esc(cost)}</span>${age?`<span>${age}</span>`:''}${bar?'<span>Barra libre</span>':''}</p>
<p class="card-acciones">${ticket?btn(ticket,'b-entradas',e.category==='Deporte'?'Ver info':TX.tickets,e.category==='Deporte'?'Información de {x}':'Entradas para {x}',true):''}${btn(ficha+'calendario.ics','b-cal',TX.addCal,TX.addCalLabel)}${gcal?btn(gcal,'b-cal',TX.gcal,TX.gcalLabel,true):''}${wa?btn(wa,'b-wa',TX.whatsapp,TX.whatsappLabel,true):''}</p>${ride(e)}
${source?`<p class="card-fuente">${fill(esc(TX.source),{s:source})}</p>`:''}</li>`;
}
function renderNewYear(list){
 return compare(list)+list.map(s=>`<section class="tramo"><h2>${esc(s.title)}</h2>\n<ul class="cards">\n${s.items.map(party).join('\n')}\n</ul></section>\n`).join('');
}
// Agenda completa: día por día, con lo justo para elegir. Los filtros leen los data-* de cada fila.
const fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const CATS={'Música':'musica','Fiestas':'fiestas','Cultura':'cultura','Deporte':'deporte','Gastronomía':'gastro','Encuentros':'encuentros','Bienestar':'bienestar','Aire libre':'aire'};
const catLabel=c=>TX.categories[c]||c;
// Todo por lo que alguien puede buscar un plan: nombre, lugar, zona, tipo, día, mes, «gratis».
const words=s=>fold(s).replace(/[^a-z0-9ñ/]+/g,' ').trim();
function haystack(e){
 const d=e.date,last=end(e),dm=x=>`${+x.slice(8)}/${+x.slice(5,7)}`;
 const months=[];for(let m=d.slice(0,7);m<=last.slice(0,7)&&months.length<24;){months.push(MONTHS[+m.slice(5)-1]);const [y,n]=m.split('-').map(Number);m=n===12?`${y+1}-01`:`${y}-${String(n+1).padStart(2,'0')}`}
 const area=AREAS.find(a=>a[0]===areaOf(e.city));
 return words([e.title,e.place,e.city,area?area[1]:'',e.category,catLabel(e.category),e.description,(e.tags||[]).join(' '),
  multiDay(e)?months.join(' '):`${longDate(d)} ${shortDate(d)} ${dm(d)}`,
  e.priceTier==='gratis'?`${TX.onlyFree} gratis free`:'',d.endsWith('-12-31')?'año nuevo fin de año':''].join(' '));
}
const SKIP=new Set(['de','del','el','la','las','los','en','y','e','o','a','the','in','of','da','do','no','na']);
const matches=(hay,q)=>words(q).split(' ').filter(w=>w&&!SKIP.has(w)).every(w=>(' '+hay).includes(' '+w));
function row(e){
 const cost=price(e),hm=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?e.time:'';
 const cls=e.priceTier==='gratis'?'p-gratis':cost===TX.tbc?'p-nose':'p-pago';
 const src=srcOf(e);
 const source=e.sourceName?(src?`<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>`:esc(e.sourceName)):'';
 return `<li class="fila" data-cat="${CATS[e.category]||'otros'}" data-zona="${areaOf(e.city)}" data-gratis="${e.priceTier==='gratis'?1:0}" data-q="${esc(haystack(e))}">
<p class="fila-hora">${multiDay(e)?esc(shortDate(end(e)).replace(/^\S+ /,'→ ')):hm?esc(hm):'·'}</p>
<div><a class="fila-titulo" href="/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html">${esc(e.title)}</a>
<p class="fila-lugar">${multiDay(e)?esc(when(e))+' · ':''}${esc(place(e))}</p>
<p class="fila-datos"><span class="tag">${esc(catLabel(e.category)||'')}</span><span class="${cls}">${esc(cost)}</span>${source?`<span class="fila-fuente">${source}</span>`:''}</p></div></li>`;
}
function renderAgenda(list){
 let html='',month=null;
 for(const s of list){
  const rows=`<ul class="filas">\n${s.items.map(row).join('\n')}\n</ul>`;
  if(!s.group){html+=`<details class="varios"><summary>${esc(s.title)} <b>${s.items.length}</b></summary>\n${rows}</details>\n`;continue}
  if(s.group!==month){month=s.group;html+=`<h2 class="mes" id="mes-${s.items[0].date.slice(0,7)}">${esc(month)}</h2>\n`}
  html+=`<section class="dia"><h3>${esc(s.title)}</h3>\n${rows}</section>\n`;
 }
 return html;
}
// Buscador, tipo, zona y meses: solo con lo que hay cargado.
function tools(events,ref=today()){
 const items=sections('agenda',events,ref).flatMap(s=>s.items);
 if(!items.length)return '';
 const chip=(group,value,label,on)=>`<button type="button" data-g="${group}" data-v="${value}" aria-pressed="${on?'true':'false'}">${esc(label)}</button>`;
 const cats=Object.keys(CATS).map(c=>[c,items.filter(e=>e.category===c).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 const areas=[...AREAS.map(a=>a[0]),'otros'].filter(a=>items.some(e=>areaOf(e.city)===a));
 const months=[...new Set(items.filter(e=>!multiDay(e)).map(e=>e.date.slice(0,7)))];
 return `<div class="ag-tools" id="ag-tools">
<div class="ag-js" hidden>
<input type="search" id="ag-q" placeholder="${esc(TX.search)}" aria-label="${esc(TX.search)}" autocomplete="off">
<div class="ag-chips" role="group" aria-label="${esc(TX.filterBy)}">${chip('cat','',TX.all,true)}${chip('gratis','1',TX.onlyFree)}${cats.map(([c])=>chip('cat',CATS[c],catLabel(c))).join('')}</div>
<div class="ag-chips" role="group" aria-label="${esc(TX.filterBy)}">${chip('zona','',TX.allAreas,true)}${areas.map(a=>chip('zona',a,TX['area_'+a])).join('')}</div>
<p class="ag-count" id="ag-count" role="status" data-uno="${esc(TX.showing[0])}" data-muchos="${esc(TX.showing[1])}"></p>
</div>
<nav class="ag-meses" aria-label="${esc(TX.months_nav)}">${months.map(m=>`<a href="#mes-${m}">${esc(cap(MONTHS[+m.slice(5)-1]).slice(0,3))}${m.slice(0,4)!==ref.slice(0,4)?' '+m.slice(2,4):''}</a>`).join('')}</nav>
<p class="empty" id="ag-nada" hidden>${esc(TX.noMatch)}</p>
</div>
`;
}
function renderFestival(list){
 let html='',month=null;
 for(const s of list){
  if(s.month!==month){
   if(month)html+='</ul>\n';
   month=s.month;html+=`<h2 class="mes" id="mes-${s.month}">${esc(s.group)}</h2>\n<ul class="shows">\n`;
  }
  html+=s.items.map(show).join('\n')+'\n';
 }
 return month?html+'</ul>\n':html;
}
// HTML de la lista. El mismo texto sale en el deploy y en el teléfono.
// Playa: los planes como tarjetas con imagen, la fecha en grande, la zona y el precio a la vista.
// Las imágenes las pone la publicación (#pl-visuales): ilustraciones de ONDA o la foto de la fuente con su crédito.
// Un plan sin imagen lleva el color de su zona con un atardecer dibujado.
let VIS={};
const ZONA_CORTA={este:'Punta del Este',barra:'La Barra',ignacio:'José Ignacio',piria:'Piriápolis'};
function beachCard(e){
 const z=areaOf(e.city),v=VIS[e.id],cost=price(e),hm=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?e.time:'';
 const cls=e.priceTier==='gratis'?'gratis':cost===TX.tbc?'nose':'pago';
 const mon=d=>MONTHS[+d.slice(5,7)-1].slice(0,3);
 const fecha=multiDay(e)?`<b>${+e.date.slice(8)}–${+end(e).slice(8)}</b>${esc(mon(end(e)))}`:`<b>${+e.date.slice(8)}</b>${esc(mon(e.date))}`;
 const img=v&&v.src?`<img src="${esc(v.src)}" alt="" loading="lazy" decoding="async" width="480" height="300">`:'<span class="pv-dibujo" aria-hidden="true"></span>';
 const src=srcOf(e);
 const source=e.sourceName?(src?`<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>`:esc(e.sourceName)):'';
 const credito=v&&v.src?(v.foto?(v.url?`<a href="${esc(v.url)}" rel="nofollow noopener">${esc(fill(TX.photoBy||'Foto: {c}',{c:v.credit}))}</a>`:esc(fill(TX.photoBy||'Foto: {c}',{c:v.credit}))):esc(TX.illustration||'Ilustración ONDA')):'';
 return `<li class="pv-card" data-zona="${z}" data-hasta="${end(e)}"><a class="pv-link" href="/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html">
<span class="pv-img">${img}<span class="pv-fecha">${fecha}</span>${hm?`<span class="pv-hora">${esc(hm)}</span>`:''}</span>
<span class="pv-cuerpo"><span class="pv-zona">${esc(ZONA_CORTA[z]||e.city||'')}</span><span class="pv-titulo">${esc(e.title)}</span><span class="pv-lugar">${esc(place(e))}</span>
<span class="pv-datos"><span class="pv-precio ${cls}">${esc(cost)}</span><span class="pv-cat">${esc(TX.categories[e.category]||e.category||'')}</span></span></span></a>
<p class="pv-fuente">${source?fill(esc(TX.source),{s:source}):''}${credito?` · ${credito}`:''}</p></li>`;
}
function renderBeach(list){
 const items=list.flatMap(s=>s.items);
 const zonas=[...new Set(items.map(e=>areaOf(e.city)))].filter(z=>ZONA_CORTA[z]);
 let html=zonas.length>1?`<div class="pv-zonas" id="pv-zonas" role="group" aria-label="${esc(TX.allAreas||'Zonas')}" hidden><button type="button" data-zona="" aria-pressed="true">${esc(TX.allAreas||'Todas las zonas')}</button>${zonas.map(z=>`<button type="button" data-zona="${z}" aria-pressed="false">${esc(ZONA_CORTA[z])}</button>`).join('')}</div>\n`:'';
 let group=null,open=false;
 for(const s of list){
  const g=s.group||s.title;
  if(g!==group){if(open)html+='</ul></section>\n';group=g;open=true;html+=`<section class="pv-mes"><h2>${esc(g)}</h2><ul class="pv-cards">\n`}
  html+=s.items.map(beachCard).join('\n')+'\n';
 }
 if(open)html+='</ul></section>\n';
 return html;
}
// Candlelight: cada concierto es una tarjeta clara con la fecha, el programa, la hora, el precio y el botón de Fever.
function candleCard(e){
 const d=toDate(e.date),ficha=`/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/e/${encodeURIComponent(e.id)}/index.html`,ticket=link(e.ticketUrl)||srcOf(e);
 const name=String(e.title||'').replace(CANDLE,'').replace(/^:\s*/,'');
 const hour=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?fill(TX.hour,{t:e.time}):'';
 const more=(/^(Funciones a las [^.]+)\./.exec(e.note||'')||[])[1];
 return `<li class="cl-card"><p class="cl-fecha"><b>${d.getUTCDate()}</b>${esc(DAYS[d.getUTCDay()].slice(0,3))} · ${esc(MONTHS[d.getUTCMonth()].slice(0,3))}</p>
<div class="cl-info"><a class="cl-titulo" href="${ficha}">${esc(name)}</a>
<p class="cl-meta">${esc(more||hour)}${more||hour?' · ':''}${esc(price(e))}</p>
<p class="cl-acciones">${ticket?`<a class="cl-entradas" href="${esc(ticket)}" rel="noopener" target="_blank" aria-label="${esc(fill(TX.ticketsLabelAt||'Entradas para {x} en {s}',{x:name,s:e.sourceName||'Fever'}))}">${esc(TX.tickets)}</a>`:''}<a class="cl-cal" href="${ficha}calendario.ics">${esc(TX.addCal)}</a></p></div></li>`;
}
function renderCandle(list){
 return list.map(s=>`<h2 class="cl-mes" id="mes-${s.month}">${esc(s.title)}</h2>\n<ul class="cl-lista">\n${s.items.map(candleCard).join('\n')}\n</ul>\n`).join('');
}
function render(kind,events,ref=today()){
 if(kind==='candlelight')return renderCandle(sections(kind,events,ref));
 if(kind==='playa')return renderBeach(sections(kind,events,ref));
 if(kind==='medio-y-medio')return renderFestival(sections(kind,events,ref));
 if(kind==='fin-de-ano')return renderNewYear(sections(kind,events,ref));
 if(kind==='agenda')return renderAgenda(sections(kind,events,ref));
 let html='',group=null;
 for(const s of sections(kind,events,ref)){
  if(s.group&&s.group!==group){group=s.group;html+=`<h2 class="weekend-title">${esc(group)}</h2>\n`}
  html+=`<section class="day"><h3>${esc(s.title)}</h3><ul class="plans">\n${s.items.map(item).join('\n')}\n</ul></section>\n`;
 }
 return html;
}
const count=(kind,events,ref=today())=>sections(kind,events,ref).reduce((n,s)=>n+s.items.length,0);
// Resumen en una frase, arriba de cada guía: la respuesta directa que buscan Google y los asistentes.
const plural=(n,[one,many])=>`${n} ${n===1?one:many}`;
function summary(kind,events,ref=today()){
 const list=current(events,ref);
 const free=l=>l.filter(e=>e.priceTier==='gratis').length;
 const withFree=l=>{const f=free(l);return f?fill(TX.withFree,{n:f}):''};
 const zone=TX.zone;
 if(kind==='hoy'){
  const now=list.filter(e=>e.date<=ref&&end(e)>=ref);
  const week=list.filter(e=>e.date<=addDays(ref,6));
  return fill(now.length?TX.hoyYes:TX.hoyNo,{Date:cap(longDate(ref)),n:plural(now.length,TX.plan),zone,free:withFree(now),week:plural(week.length,TX.plan)});
 }
 if(kind==='finde'){
  const fri=fridayOf(ref),sun=addDays(fri,2),from=fri<ref?ref:fri;
  const l=list.filter(e=>e.date<=sun&&end(e)>=from);
  return fill(l.length?TX.findeYes:TX.findeNo,{fri:longDate(fri),sun:longDate(sun),n:plural(l.length,TX.plan),zone,free:withFree(l)});
 }
 if(kind==='gratis'){
  const l=list.filter(e=>e.priceTier==='gratis');
  return fill(l.length?TX.gratisYes:TX.gratisNo,{n:plural(l.length,TX.freePlan),zone,date:longDate(ref)});
 }
 if(kind==='lluvia'){
  const l=list.filter(bajoTecho),now=l.filter(e=>e.date<=ref&&end(e)>=ref),week=l.filter(e=>e.date<=addDays(ref,13));
  return fill(now.length?TX.lluviaYes:TX.lluviaNo,{Date:cap(longDate(ref)),n:plural(now.length,TX.plan),zone,free:withFree(now),week:plural(week.length,TX.plan)});
 }
 if(kind==='fin-de-ano'){
  const w=newYear(ref),from=ref>w.from?ref:w.from;
  const all=sections(kind,events,ref).flatMap(s=>s.items);
  const eve=all.filter(e=>nightOf(e,w)&&end(e)<=w.first).length;
  if(!all.length)return `Todavía no hay planes cargados para recibir el ${w.year} ${zone}. La lista se completa a medida que salen las entradas.`;
  const range=from===w.to?`el ${longDate(w.to)}`:`del ${longDate(from)} al ${longDate(w.to)}`;
  return `Para ${ref<=w.eve?'recibir':'arrancar'} el ${w.year} hay ${plural(all.length,['plan cargado','planes cargados'])} ${zone} ${range}${eve?`, ${eve===1?'uno':eve} para la noche del 31`:''}.`;
 }
 if(kind==='medio-y-medio'){
  const shows=list.filter(e=>e.place===MYM);
  if(!shows.length)return TX.festNo;
  const nights=new Set(shows.map(e=>e.date)).size,first=shows[0].date,last=shows.reduce((m,e)=>e.date>m?e.date:m,first);
  return fill(TX.festYes,{n:plural(nights,TX.night),range:first===last?fill(TX.on,{a:longDate(first)}):fill(TX.fromTo,{a:longDate(first),b:longDate(last)}),year:last.slice(0,4)!==first.slice(0,4)?fill(TX.year,{y:last.slice(0,4)}):''});
 }
 if(kind==='candlelight'){
  const shows=list.filter(candle);
  if(!shows.length)return TX.candleNo;
  const first=shows[0].date,last=shows.reduce((m,e)=>e.date>m?e.date:m,first);
  return fill(TX.candleYes,{n:plural(shows.length,TX.concert),range:first===last?fill(TX.on,{a:longDate(first)}):fill(TX.fromTo,{a:longDate(first),b:longDate(last)}),year:last.slice(0,4)!==first.slice(0,4)?fill(TX.year,{y:last.slice(0,4)}):''});
 }
 if(kind==='playa'){
  const l=list.filter(beach);
  return l.length?fill(TX.playaYes,{n:plural(l.length,TX.plan),zone,date:longDate(ref)}):TX.playaNo;
 }
 if(kind==='agenda'){
  if(!list.length)return fill(TX.agendaNo,{zone});
  const last=list.reduce((m,e)=>end(e)>m?end(e):m,ref);
  const year=last.slice(0,4)!==ref.slice(0,4)?fill(TX.year,{y:last.slice(0,4)}):'';
  return fill(TX.agendaYes,{n:plural(list.length,TX.currentPlan),zone,free:withFree(list),date:longDate(ref),last:longDate(last),year});
 }
 return '';
}

// Atardeceres: hoy y los seis días que siguen.
function sun(ref=today()){
 const days=[0,1,2,3,4,5,6].map(i=>addDays(ref,i));
 return {today:fill(TX.sunToday,{t:sunset(ref)}),rise:fill(TX.riseToday,{t:sunrise(ref)}),
  html:days.slice(1).map(d=>{const x=toDate(d);return `<li><span>${esc(fill(TX.sunDay,{day:DAYS[x.getUTCDay()].slice(0,3),d:x.getUTCDate()}))}</span> <b>${sunset(d)}</b></li>`}).join('')};
}
const setVisuals=m=>{VIS=m&&typeof m==='object'?m:{}};
const api={setVisuals,setTecho,bajoTecho,when,place,price,sun,sunset,sunrise,beach,tools,AREAS,areaOf,ZONE,today,longDate,newYear,current,sections,render,count,summary,lineup};
root.ONDAGuias=Object.freeze(api);

// En el navegador: mostrar al instante la agenda guardada en el dispositivo y, por detrás,
// pedir la versión nueva; si cambió, la lista se rehace sola. También al volver a la pestaña.
if(typeof document!=='undefined'){
 // En el teléfono el menú de guías es una fila que se desliza: arranca mostrando la guía en la que estás.
 const here=document.querySelector('.g-header nav a[aria-current]');
 if(here&&here.parentElement&&here.parentElement.scrollWidth>here.parentElement.clientWidth)here.parentElement.scrollLeft=here.offsetLeft-16;
 // Páginas sin lista que se rehace sola (Fin de Año, Medio y Medio): los planes cuya última fecha ya pasó
 // se sacan al abrir, sin esperar la publicación diaria. Por día, así nunca se oculta algo en curso.
 {const hoy=today();for(const c of document.querySelectorAll('[data-hasta]'))if(c.dataset.hasta<hoy)c.remove();
  for(const g of document.querySelectorAll('.tramo,.pv-mes'))if(!g.querySelector('li'))g.remove();
  for(const u of document.querySelectorAll('ul.shows'))if(!u.querySelector('li')){const h=u.previousElementSibling;if(h&&h.matches('h2.mes'))h.remove();u.remove()}}
 // Fin de Año: elegir la zona deja a la vista solo los planes de ahí.
 let area='todas';
 const chips=document.getElementById('zonas');
 const filter=()=>{
  if(!chips)return;
  for(const c of document.querySelectorAll('.plan-card'))c.hidden=area!=='todas'&&c.dataset.zona!==area;
  for(const t of document.querySelectorAll('.tramo'))t.hidden=!t.querySelector('.plan-card:not([hidden])');
  for(const b of chips.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.zona===area));
 };
 if(chips){chips.hidden=false;chips.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){area=b.dataset.zona;filter()}})}
 // Agenda: buscar y filtrar sin salir de la página.
 const bar=document.getElementById('ag-tools'),pick={cat:'',zona:'',gratis:''};
 const sift=()=>{
  if(!bar)return;
  const q=fold(bar.querySelector('#ag-q').value).trim(),on=!!(q||pick.cat||pick.zona||pick.gratis);
  let n=0;
  for(const f of document.querySelectorAll('.fila')){
   const ok=matches(f.dataset.q,q)&&(!pick.cat||f.dataset.cat===pick.cat)&&(!pick.zona||f.dataset.zona===pick.zona)&&(!pick.gratis||f.dataset.gratis==='1');
   f.hidden=!ok;if(ok)n++;
  }
  for(const d of document.querySelectorAll('.dia,.varios'))d.hidden=!d.querySelector('.fila:not([hidden])');
  const many=document.querySelector('.varios');if(many&&on)many.open=true;
  for(const h of document.querySelectorAll('h2.mes')){let x=h.nextElementSibling,any=false;while(x&&x.tagName!=='H2'){if(!x.hidden)any=true;x=x.nextElementSibling}h.hidden=!any}
  const c=bar.querySelector('#ag-count');c.textContent=on?`${n} ${c.dataset[n===1?'uno':'muchos']}`:'';
  bar.querySelector('#ag-nada').hidden=n>0;
  for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(pick[b.dataset.g]===b.dataset.v));
 };
 if(bar){
  bar.querySelector('.ag-js').hidden=false;
  bar.querySelector('#ag-q').addEventListener('input',sift);
  bar.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const g=b.dataset.g;pick[g]=g==='gratis'&&pick[g]?'':b.dataset.v;sift()});
 }
 // Playa: la hora del atardecer se calcula en el teléfono con la fecha del día.
 const sol=document.getElementById('sol-hoy');
 if(sol){const x=sun();sol.textContent=sunset(today());const r=document.getElementById('sol-sale');if(r)r.textContent=sunrise(today());const cer=document.getElementById('sol-ceremonia');if(cer){const t=sunset(today()),m=+t.slice(0,2)*60+ +t.slice(3)-15;cer.textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}const l=document.getElementById('sol-dias');if(l)l.innerHTML=x.html}
 // Playa: los botones de perfil dejan a la vista solo las playas con esa etiqueta.
 const pf=document.getElementById('pl-filtro');
 if(pf){pf.hidden=false;pf.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const t=b.dataset.t;
  for(const x of pf.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));
  for(const c of document.querySelectorAll('.pl-card'))c.hidden=!!t&&!(' '+c.dataset.tags+' ').includes(' '+t+' ');
  for(const z of document.querySelectorAll('.pl-zona'))z.hidden=!z.querySelector('.pl-card:not([hidden])');
  // Arriba, las tres primeras que sirven para eso, con su pique y su botón a Cleach.
  const sug=document.getElementById('pl-sugeridas'),ul=document.getElementById('pl-sug-lista');
  if(sug&&ul){ul.innerHTML='';if(t)for(const c of [...document.querySelectorAll('#piques .pl-card:not([hidden])')].slice(0,3))ul.appendChild(c.cloneNode(true));sug.hidden=!t}})}
 // Playa: imágenes de los planes y filtro por zona.
 const techo=document.getElementById('lluvia-lugares');
 if(techo){try{setTecho(JSON.parse(techo.textContent))}catch{}}
 const vis=document.getElementById('pl-visuales');
 if(vis){try{setVisuals(JSON.parse(vis.textContent))}catch{}}
 let pz='';
 const pvz=()=>{const bar=document.getElementById('pv-zonas');if(!bar)return;bar.hidden=false;
  for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.zona===pz));
  for(const c of document.querySelectorAll('.pv-card'))c.hidden=!!pz&&c.dataset.zona!==pz;
  for(const m of document.querySelectorAll('.pv-mes'))m.hidden=!m.querySelector('.pv-card:not([hidden])')};
 document.addEventListener('click',ev=>{const b=ev.target.closest('#pv-zonas button');if(b){pz=b.dataset.zona;pvz()}});
 pvz();
 const box=document.getElementById('guia-lista');
 if(box&&box.dataset.kind&&typeof fetch==='function'){
  let shown='';
  const load=cache=>fetch('/Waltbron/Onda-/claude/project-thread-ei7pks/vista-previa-radio/data/events.json',{cache}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(events=>{
   const kind=box.dataset.kind,ref=today(),html=render(kind,events,ref);
   if(html===shown)return;
   shown=html;box.innerHTML=html;filter();sift();pvz();
   const empty=document.getElementById('guia-vacia');if(empty)empty.hidden=count(kind,events,ref)>0;
   const stamp=document.getElementById('guia-fecha');if(stamp)stamp.textContent=longDate(ref);
   const sum=document.getElementById('guia-resumen');if(sum)sum.textContent=summary(kind,events,ref);
  }).catch(()=>{/* Sin conexión: queda lo último que se mostró. */});
  load('default').then(()=>load('no-cache'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load('no-cache')});
 }
}
})(globalThis);
