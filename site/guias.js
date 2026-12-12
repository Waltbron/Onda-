// ONDA · guías (hoy, este finde, gratis): un solo filtro para el armado estático y para el navegador.
// En el deploy, scripts/seo-pages.mjs lo usa para escribir el HTML que lee Google.
// En el teléfono, la misma función rehace la lista con la fecha del día y los datos ya guardados en el dispositivo.
(function(root){
'use strict';
// Departamento de Maldonado. La Paloma (Rocha) sigue en la agenda, no en estas guías.
const ZONE=new Set(['Punta del Este','Maldonado','Punta Ballena','Piriápolis','La Barra','José Ignacio','Manantiales',
 'San Carlos','Pan de Azúcar','Garzón','Pueblo Garzón','Aiguá','Solís','Portezuelo','Punta Negra','Las Flores']);
const CLOSED=new Set(['cancelado','finalizado','retirado']);
const DAYS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'];

const toDate=ymd=>new Date(ymd+'T12:00:00Z');
const addDays=(ymd,n)=>{const d=toDate(ymd);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const longDate=ymd=>{const d=toDate(ymd);return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]}`};
const shortDate=ymd=>{const d=toDate(ymd);return `${DAYS[d.getUTCDay()].slice(0,3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0,3)}`};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=u=>typeof u==='string'&&/^https?:\/\/[^\s<>"']+$/i.test(u)?u:null;
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo'}).format(new Date());
const end=e=>e.endDate&&e.endDate>e.date?e.endDate:e.date;
const multiDay=e=>end(e)>e.date;

function price(e){
 if(e.priceTier==='gratis')return 'Gratis';
 if((e.priceTier==='pago'||e.priceTier==='mixto')&&e.cost&&!/a confirmar|consultar/i.test(e.cost))return e.cost;
 return e.priceTier==='pago'?'Con entrada':'Precio a confirmar';
}
function when(e){
 if(multiDay(e))return `Del ${shortDate(e.date)} al ${shortDate(end(e))}`;
 return shortDate(e.date)+(/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?` · ${e.time} h`:'');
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
 return day===ref?'Hoy, '+label:day===addDays(ref,1)?'Mañana, '+label:cap(label);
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
  if(many.length)out.push({title:'Muestras y planes de varios días',items:many});
 }else if(kind==='finde'){
  const friday=fridayOf(ref);
  [friday,addDays(friday,7)].forEach((fri,i)=>{
   const sun=addDays(fri,2),from=fri<ref?ref:fri;
   const group=`${i===0?'Este finde':'El finde siguiente'}: ${shortDate(fri)} al ${shortDate(sun)}`;
   days(from,sun,group);
   const many=ongoing(list,from,sun);
   if(many.length)out.push({title:'Durante todo el finde',items:many,group});
  });
 }else if(kind==='agenda'){
  const many=list.filter(multiDay);
  if(many.length)out.push({title:'Muestras y planes de varios días',items:many});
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
<p class="plan-meta"><span>${esc(when(e))}</span><span>${esc(place(e))}</span><span>${esc(e.category||'')}</span><span>${esc(price(e))}</span></p>
${source?`<p class="plan-source">Fuente: ${source}${e.checkedAt?` · revisado el ${esc(shortDate(e.checkedAt))}`:''}</p>`:''}</li>`;
}
// HTML de la lista. El mismo texto sale en el deploy y en el teléfono.
function render(kind,events,ref=today()){
 let html='',group=null;
 for(const s of sections(kind,events,ref)){
  if(s.group&&s.group!==group){group=s.group;html+=`<h2 class="weekend-title">${esc(group)}</h2>\n`}
  html+=`<section class="day"><h3>${esc(s.title)}</h3><ul class="plans">\n${s.items.map(item).join('\n')}\n</ul></section>\n`;
 }
 return html;
}
const count=(kind,events,ref=today())=>sections(kind,events,ref).reduce((n,s)=>n+s.items.length,0);
// Resumen en una frase, arriba de cada guía: la respuesta directa que buscan Google y los asistentes.
const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
function summary(kind,events,ref=today()){
 const list=current(events,ref);
 const free=l=>l.filter(e=>e.priceTier==='gratis').length;
 const withFree=l=>{const f=free(l);return f?` (${f} gratis)`:''};
 const zone='en Maldonado, Punta del Este y alrededores';
 if(kind==='hoy'){
  const now=list.filter(e=>e.date<=ref&&end(e)>=ref);
  const week=list.filter(e=>e.date<=addDays(ref,6));
  return `${cap(longDate(ref))}: ${now.length?`hay ${plural(now.length,'plan','planes')} para hoy ${zone}${withFree(now)}`:`no hay planes cargados para hoy ${zone}`}. En los próximos 7 días hay ${plural(week.length,'plan','planes')}.`;
 }
 if(kind==='finde'){
  const fri=fridayOf(ref),sun=addDays(fri,2),from=fri<ref?ref:fri;
  const l=list.filter(e=>e.date<=sun&&end(e)>=from);
  return `Este finde, del ${longDate(fri)} al ${longDate(sun)}, ${l.length?`hay ${plural(l.length,'plan','planes')} ${zone}${withFree(l)}`:`todavía no hay planes cargados ${zone}`}.`;
 }
 if(kind==='gratis'){
  const l=list.filter(e=>e.priceTier==='gratis');
  return l.length?`Hay ${plural(l.length,'plan gratis','planes gratis')} ${zone}, desde el ${longDate(ref)}. Algunos piden reserva previa.`:`Por ahora no hay planes gratis cargados ${zone}.`;
 }
 if(kind==='fin-de-ano'){
  const w=newYear(ref),from=ref>w.from?ref:w.from;
  const all=sections(kind,events,ref).flatMap(s=>s.items);
  const eve=all.filter(e=>nightOf(e,w)&&end(e)<=w.first).length;
  if(!all.length)return `Todavía no hay planes cargados para recibir el ${w.year} ${zone}. La lista se completa a medida que salen las entradas.`;
  const range=from===w.to?`el ${longDate(w.to)}`:`del ${longDate(from)} al ${longDate(w.to)}`;
  return `Para ${ref<=w.eve?'recibir':'arrancar'} el ${w.year} hay ${plural(all.length,'plan cargado','planes cargados')} ${zone} ${range}${eve?`, ${eve===1?'uno':eve} para la noche del 31`:''}.`;
 }
 if(kind==='agenda'){
  if(!list.length)return `Por ahora no hay planes cargados ${zone}.`;
  const last=list.reduce((m,e)=>end(e)>m?end(e):m,ref);
  const year=last.slice(0,4)!==ref.slice(0,4)?' de '+last.slice(0,4):'';
  return `La agenda tiene ${plural(list.length,'plan vigente','planes vigentes')} ${zone}${withFree(list)}, desde el ${longDate(ref)} hasta el ${longDate(last)}${year}.`;
 }
 return '';
}

const api={ZONE,today,longDate,newYear,current,sections,render,count,summary};
root.ONDAGuias=Object.freeze(api);

// En el navegador: mostrar al instante la agenda guardada en el dispositivo y, por detrás,
// pedir la versión nueva; si cambió, la lista se rehace sola. También al volver a la pestaña.
if(typeof document!=='undefined'){
 const box=document.getElementById('guia-lista');
 if(box&&box.dataset.kind&&typeof fetch==='function'){
  let shown='';
  const load=cache=>fetch('/data/events.json',{cache}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(events=>{
   const kind=box.dataset.kind,ref=today(),html=render(kind,events,ref);
   if(html===shown)return;
   shown=html;box.innerHTML=html;
   const empty=document.getElementById('guia-vacia');if(empty)empty.hidden=count(kind,events,ref)>0;
   const stamp=document.getElementById('guia-fecha');if(stamp)stamp.textContent=longDate(ref);
   const sum=document.getElementById('guia-resumen');if(sum)sum.textContent=summary(kind,events,ref);
  }).catch(()=>{/* Sin conexión: queda lo último que se mostró. */});
  load('default').then(()=>load('no-cache'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load('no-cache')});
 }
}
})(globalThis);
