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
  const dow=toDate(ref).getUTCDay();
  const friday=dow===0?addDays(ref,-2):dow===6?addDays(ref,-1):addDays(ref,5-dow);
  [friday,addDays(friday,7)].forEach((fri,i)=>{
   const sun=addDays(fri,2),from=fri<ref?ref:fri;
   const group=`${i===0?'Este finde':'El finde siguiente'}: ${shortDate(fri)} al ${shortDate(sun)}`;
   days(from,sun,group);
   const many=ongoing(list,from,sun);
   if(many.length)out.push({title:'Durante todo el finde',items:many,group});
  });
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

const api={ZONE,today,longDate,current,sections,render,count};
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
  }).catch(()=>{/* Sin conexión: queda lo último que se mostró. */});
  load('default').then(()=>load('no-cache'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load('no-cache')});
 }
}
})(globalThis);
