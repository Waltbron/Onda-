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
 agendaYes:'La agenda tiene {n} {zone}{free}, desde el {date} hasta el {last}{year}.',
 agendaNo:'Por ahora no hay planes cargados {zone}.',year:' de {y}',
 // Festival Medio y Medio: tarjeta de cada noche y su resumen.
 festYes:'El Festival Medio y Medio tiene {n} de shows en Punta Ballena {range}{year}.',
 festNo:'Por ahora no hay shows del Festival Medio y Medio cargados. La grilla se completa a medida que salen las fechas.',
 night:['noche','noches'],on:'el {a}',fromTo:'del {a} al {b}',
 opens:'Abre: {x}',tickets:'Entradas',addCal:'Agendar',gcal:'Google Calendar',whatsapp:'Compartir por WhatsApp',
 addCalLabel:'Agregar {x} al calendario (iPhone, Android, Outlook)',gcalLabel:'Agregar {x} a Google Calendar',
 whatsappLabel:'Compartir {x} por WhatsApp',ticketsLabel:'Entradas para {x} en RedTickets',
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
 if(kind==='hoy'){
  const to=addDays(ref,6);
  days(ref,to);
  const many=ongoing(list,ref,to);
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
 const src=link(e.sourceUrl);
 const source=e.sourceName?(src?`<a href="${esc(src)}" rel="nofollow noopener">${esc(e.sourceName)}</a>`:esc(e.sourceName)):'';
 return `<li class="plan"><a class="plan-title" href="/e/${encodeURIComponent(e.id)}/">${esc(e.title)}</a>
<p class="plan-meta"><span>${esc(when(e))}</span><span>${esc(place(e))}</span><span>${esc(TX.categories[e.category]||e.category||'')}</span><span>${esc(price(e))}</span></p>
${source?`<p class="plan-source">${fill(esc(TX.source),{s:source})}${e.checkedAt?esc(fill(TX.checked,{d:shortDate(e.checkedAt)})):''}</p>`:''}</li>`;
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
 const d=toDate(e.date),{head,opener}=lineup(e),ficha=`/e/${encodeURIComponent(e.id)}/`;
 const S=root.ONDAShare,ticket=link(e.ticketUrl)||link(e.sourceUrl);
 const safe=f=>{try{return S?f():null}catch{return null}};
 const gcal=safe(()=>S.calendarGoogle(e,ORIGIN)),wa=safe(()=>S.whatsapp(e,ORIGIN));
 const x=esc(head),hour=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?fill(TX.hour,{t:e.time}):'';
 const btn=(href,cls,label,aria,ext)=>`<a class="${cls}" href="${esc(href)}" aria-label="${esc(fill(aria,{x:head}))}"${ext?' rel="noopener" target="_blank"':''}>${esc(label)}</a>`;
 return `<li class="show"><p class="show-fecha"><span class="show-dia">${d.getUTCDate()}</span><span class="show-mes">${esc(DAYS[d.getUTCDay()].slice(0,3))} · ${esc(MONTHS[d.getUTCMonth()].slice(0,3))}</span></p>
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
  return `<tr><th scope="row"><a href="/e/${encodeURIComponent(e.id)}/">${esc(e.title)}</a><small>${esc(e.city||'')}${bar?' · barra libre':''}</small></th><td>${esc(e.time||'—')}</td><td>${age}</td><td>${cost===TX.tbc?'—':esc(cost)}</td></tr>`;
 }).join('');
 return `<details class="tabla31"><summary>Comparar las ${l.length} fiestas del 31</summary><div class="tabla-caja"><table><thead><tr><th>Fiesta</th><th>Hora</th><th>Edad</th><th>Precio</th></tr></thead><tbody>${rows}</tbody></table></div><p>«—» significa que todavía no está confirmado. Chequealo en la fuente.</p></details>\n`;
}
function party(e){
 const ficha=`/e/${encodeURIComponent(e.id)}/`,S=root.ONDAShare,ticket=link(e.ticketUrl)||link(e.sourceUrl),src=link(e.sourceUrl);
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
 return `<li class="plan-card" data-zona="${areaOf(e.city)}"><p class="card-hora">${esc(hour)}</p>
<a class="card-titulo" href="${ficha}">${x}</a>
<p class="card-lugar">${esc(place(e))}</p>
${desc?`<p class="card-desc">${esc(desc)}</p>\n`:''}<p class="card-datos"><span class="dato-precio${known?'':' sin-precio'}">${esc(cost)}</span>${age?`<span>${age}</span>`:''}${bar?'<span>Barra libre</span>':''}</p>
<p class="card-acciones">${ticket?btn(ticket,'b-entradas',e.category==='Deporte'?'Ver info':TX.tickets,e.category==='Deporte'?'Información de {x}':'Entradas para {x}',true):''}${btn(ficha+'calendario.ics','b-cal',TX.addCal,TX.addCalLabel)}${gcal?btn(gcal,'b-cal',TX.gcal,TX.gcalLabel,true):''}${wa?btn(wa,'b-wa',TX.whatsapp,TX.whatsappLabel,true):''}</p>${ride(e)}
${source?`<p class="card-fuente">${fill(esc(TX.source),{s:source})}${e.checkedAt?esc(fill(TX.checked,{d:shortDate(e.checkedAt)})):''}</p>`:''}</li>`;
}
function renderNewYear(list){
 return compare(list)+list.map(s=>`<section class="tramo"><h2>${esc(s.title)}</h2>\n<ul class="cards">\n${s.items.map(party).join('\n')}\n</ul></section>\n`).join('');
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
function render(kind,events,ref=today()){
 if(kind==='medio-y-medio')return renderFestival(sections(kind,events,ref));
 if(kind==='fin-de-ano')return renderNewYear(sections(kind,events,ref));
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
 if(kind==='agenda'){
  if(!list.length)return fill(TX.agendaNo,{zone});
  const last=list.reduce((m,e)=>end(e)>m?end(e):m,ref);
  const year=last.slice(0,4)!==ref.slice(0,4)?fill(TX.year,{y:last.slice(0,4)}):'';
  return fill(TX.agendaYes,{n:plural(list.length,TX.currentPlan),zone,free:withFree(list),date:longDate(ref),last:longDate(last),year});
 }
 return '';
}

const api={AREAS,areaOf,ZONE,today,longDate,newYear,current,sections,render,count,summary,lineup};
root.ONDAGuias=Object.freeze(api);

// En el navegador: mostrar al instante la agenda guardada en el dispositivo y, por detrás,
// pedir la versión nueva; si cambió, la lista se rehace sola. También al volver a la pestaña.
if(typeof document!=='undefined'){
 // En el teléfono el menú de guías es una fila que se desliza: arranca mostrando la guía en la que estás.
 const here=document.querySelector('.g-header nav a[aria-current]');
 if(here&&here.parentElement&&here.parentElement.scrollWidth>here.parentElement.clientWidth)here.parentElement.scrollLeft=here.offsetLeft-16;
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
 const box=document.getElementById('guia-lista');
 if(box&&box.dataset.kind&&typeof fetch==='function'){
  let shown='';
  const load=cache=>fetch('/data/events.json',{cache}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(events=>{
   const kind=box.dataset.kind,ref=today(),html=render(kind,events,ref);
   if(html===shown)return;
   shown=html;box.innerHTML=html;filter();
   const empty=document.getElementById('guia-vacia');if(empty)empty.hidden=count(kind,events,ref)>0;
   const stamp=document.getElementById('guia-fecha');if(stamp)stamp.textContent=longDate(ref);
   const sum=document.getElementById('guia-resumen');if(sum)sum.textContent=summary(kind,events,ref);
  }).catch(()=>{/* Sin conexión: queda lo último que se mostró. */});
  load('default').then(()=>load('no-cache'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load('no-cache')});
 }
}
})(globalThis);
