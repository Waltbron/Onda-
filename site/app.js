'use strict';
// ONDA V2 — curaduría experimental basada en datos, nunca en experiencias inventadas.
const $ = id => document.getElementById(id);
const ET = globalThis.ONDAEventTime;
const TIX = globalThis.ONDATickets;
const FMT = globalThis.ONDAFormats;
const MEDIA_LAYOUT = globalThis.ONDAImageLayout;
if (!ET) throw new Error('ONDAEventTime no disponible: cargar event-time.js antes de app.js');
const ONDAShare = globalThis.ONDAShare;
if (!ONDAShare) throw new Error('ONDAShare no disponible: cargar share.js antes de app.js');
const state = {lastDataSync:null,events:[],imageIndex:{},when:'todos',mood:'todos',zone:'todos',category:'todos',free:false,saved:false,mapZone:'',query:'',shown:20,modal:null};
// Idiomas: /en/ y /pt/ traen su paquete de textos (site/i18n/en.js, pt.js) en ONDA_I18N. Sin paquete, todo queda en español.
const I18N=globalThis.ONDA_I18N||null;
const LOCALE=I18N?.locale||'es-UY';
const T=(s,v)=>{const r=I18N?.t?.[s]??s;return v?String(r).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m):r};
const escapeHtml = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DATOS=/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^?#]+\.(ya?ml|json)$/i;
// Fuente que es un archivo de datos abiertos: el enlace va a la publicación del organizador.
const srcOf=e=>DATOS.test(e.sourceUrl||'')?(e.organizerUrl||e.ticketUrl||''):e.sourceUrl;
const safeUrl = x=>{try{const u=new URL(x);return u.protocol==='https:'?escapeHtml(u.href):'#'}catch{return '#'}};
// El catálogo visual externo al JSON de eventos sobrevive a la ingesta diaria.
// La fecha en que revisamos la fuente es dato interno: no se muestra al público (pedido de Javier, 24/12/2026).
// Aviso útil para la gente: sin fechas de consulta ni de dónde sacamos cada dato (eso ya está en «Fuente»).
const PROCEDENCIA=/^(datos?|fecha|hora|horario|lugar|precios?|fecha y lugar|informaci[oó]n)\b[^.]{0,90}?\bseg[uú]n\b/i;
function publicNote(note){return String(note||'').replace(/\s*\((consultad[oa] el )?\d{1,2}\/\d{1,2}(\/\d{2,4})?\)/g,'').replace(/,\s*consultad[oa] el \d{1,2}\/\d{1,2}\/\d{4}/g,'').split(/(?<=\.)\s+/).filter(f=>!PROCEDENCIA.test(f)).join(' ').trim()}
function attachImages(events){
 return events.map(e=>{
  const media=state.imageIndex[e.id];
  return media&&!e.imageUrl?{...e,...media}:e;
 });
}
const uyToday=()=>ET.uyDate();
const plusDays=ET.addDays;
const current=e=>ET.isCurrent(e);
const spans=(e,a,b)=>ET.overlapsRange(e,a,b);
const fmtDate=s=>new Intl.DateTimeFormat(LOCALE,{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
const fmtCompact=s=>new Intl.DateTimeFormat(LOCALE,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z')).replace(/\./g,'');
const month=s=>new Intl.DateTimeFormat(LOCALE,{month:'short',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z')).replace('.','').toUpperCase();
function weekend(){const now=uyToday();const day=new Date(now+'T12:00:00Z').getUTCDay();const untilFriday=(5-day+7)%7;const first=(day===6||day===0)?plusDays(now,day===6?-1:-2):plusDays(now,untilFriday);return [first,plusDays(first,2)]}
function matchTime(e,when){const t=uyToday();if(when==='hoy')return ET.overlapsDate(e,t);if(when==='manana')return ET.overlapsDate(e,plusDays(t,1));if(when==='finde'){const [a,b]=weekend();return spans(e,a,b)}return true}
const COLORS={
  'Cultura':['#e6ddf1','#202a56','#b4a3d0'],'Música':['#cddfff','#152c62','#f66b5d'],
  'Gastronomía':['#fbd6ba','#472c2e','#f66b5d'],'Fiestas':['#17243c','#ffffff','#ed6054'],
  'Aire libre':['#d3e8df','#193d4a','#85b8cd'],'Deporte':['#d8e5fc','#142b51','#f2ab83'],
  'Bienestar':['#e5e1fb','#312961','#a39cc8'],'Encuentros':['#f5e2c3','#463325','#e1a362']
};
// Ícono de cada tipo: el mismo de la portada tipográfica, en tarjetas, filtro y ficha.
const CAT_SYMBOL={'Cultura':'✳','Música':'♫','Deporte':'◉','Gastronomía':'✺','Fiestas':'✹','Aire libre':'❋','Bienestar':'☀','Encuentros':'✦'};
const catVars=cat=>{const a=COLORS[cat]||['#eae3d8','#182436','#f86959'];return `--cat-bg:${a[0]};--cat-ink:${a[1]};--cat-line:${a[2]}`};
// Etiqueta de tipo con color e ícono: va en el texto de la tarjeta, así ninguna foto ni afiche la tapa.
function catTag(e,cls){return `<span class="cat-tag${cls?' '+cls:''}" style="${catVars(e.category)}"><span class="cat-icon" aria-hidden="true">${escapeHtml(CAT_SYMBOL[e.category]||'✦')}</span>${escapeHtml(T(e.category))}</span>`}
// Hoy / Empieza pronto, con la hora de Uruguay. Se actualiza sola cada minuto (updateSoon), sin rehacer las tarjetas.
function soonInfo(e,now=Date.now()){
 if(!e||!current(e)||e.date!==uyToday())return null;
 if(ET.validTime(e.time)){const ms=ET.uyInstant(e.date,e.time)-now;
  if(ms<=0)return {kind:'live',text:T('En curso')};
  if(ms<=3*36e5){const min=Math.ceil(ms/6e4);return {kind:'soon',text:min<60?T('Empieza en {n} min',{n:min}):T('Empieza en {n} h',{n:Math.round(min/60)})}}}
 return {kind:'today',text:T('Hoy')};
}
function soonBadge(e){const s=soonInfo(e);return `<span class="soon-badge${s?' is-'+s.kind:''}" data-soon="${escapeHtml(e.id)}"${s?'':' hidden'}>${s?escapeHtml(s.text):''}</span>`}
function updateSoon(){document.querySelectorAll('[data-soon]').forEach(el=>{const s=soonInfo(findEvent(el.dataset.soon));el.hidden=!s;el.className='soon-badge'+(s?' is-'+s.kind:'');el.textContent=s?s.text:''})}
// Guardar planes: quedan en este celular (localStorage), sin cuenta ni registro.
const SAVED_KEY='onda:guardados';
let savedIds=new Set();try{savedIds=new Set(JSON.parse(localStorage.getItem(SAVED_KEY)||'[]'))}catch(_){}
function saveBtn(e,big){const on=savedIds.has(e.id);return `<button type="button" class="save-btn${big?' save-big':''}${on?' on':''}" data-save="${escapeHtml(e.id)}" aria-pressed="${on}" aria-label="${escapeHtml(T(on?'Sacar {t} de guardados':'Guardar {t}',{t:e.title}))}"><span aria-hidden="true">${on?'♥':'♡'}</span>${big?escapeHtml(T(on?'Guardado':'Guardar')):''}</button>`}
function updateSavedCount(){const n=state.events.filter(e=>savedIds.has(e.id)&&current(e)).length;const c=$('savedCount');if(c)c.textContent=n?String(n):''}
function toggleSaved(id){const e=findEvent(id);if(!e)return;savedIds.has(id)?savedIds.delete(id):savedIds.add(id);try{localStorage.setItem(SAVED_KEY,JSON.stringify([...savedIds]))}catch(_){}
 document.querySelectorAll('[data-save]').forEach(b=>{if(b.dataset.save===id)b.outerHTML=saveBtn(e,b.classList.contains('save-big'))});updateSavedCount();renderAgenda()}
// Recursos aprobados en Drive: decorativos, no fotografías del evento.
// La variante depende de un ID estable, de modo que una actualización no reordena imágenes.
const VISUALS=globalThis.ONDAVisuals;
if (!VISUALS) throw new Error('ONDAVisuals no disponible: cargar visuals.js antes de app.js');
if (!MEDIA_LAYOUT) throw new Error('ONDAImageLayout no disponible: cargar image-layout.js antes de app.js');
const EDITORIAL_STORIES=VISUALS.catalog.map(({title,category,place,src})=>({title,category:category+' · '+place,src}));
function editorialArt(e){return VISUALS.forEvent(e).src}
function colors(e){const a=COLORS[e.category]||['#eae3d8','#182436','#f86959'];return `--poster-bg:${a[0]};--poster-ink:${a[1]};--poster-shape:${a[2]}`}
// Plan de varios días que ya empezó: se muestra hasta cuándo sigue, no el día que arrancó.
const runningMultiDay=e=>e.kind!=='exposicion'&&!!e.endDate&&e.endDate>e.date&&e.date<uyToday();
function dateLabel(e){return (e.kind==='exposicion'||runningMultiDay(e))&&e.endDate?T('Hasta el {d}',{d:fmtDate(e.endDate)}):!e.endDate||e.date===e.endDate?fmtCompact(e.date):T('{a} al {b}',{a:fmtCompact(e.date),b:fmtDate(e.endDate)})}
// Hora en la tarjeta. 23:59 es la hora de relleno de las ticketeras: no se muestra.
// Tampoco en exposiciones ni en planes de varios días que ya empezaron, porque sería la hora del primer día.
function cardTime(e){return ET.validTime(e.time)&&e.time!=='23:59'&&e.kind!=='exposicion'&&!runningMultiDay(e)?' · '+e.time:''}
// Grupo del día en la agenda: los que ya empezaron y siguen después de hoy van aparte; el resto, en su día (lo de anoche que sigue, en hoy).
function dayKey(e){const t=uyToday();return e.date>=t?e.date:e.endDate&&e.endDate>t?'':t}
// Lo que arrancó antes de hoy y dura una noche: va plegado en «Siguen de anoche» y no cuenta como plan de hoy.
const lastNight=e=>e.date<uyToday()&&!(e.endDate&&e.endDate>e.date);
function dayCounts(list){const counts=new Map();for(const e of list){const k=lastNight(e)?'':dayKey(e);if(k)counts.set(k,(counts.get(k)||0)+1)}return counts}
function dayTitle(key){const d=new Intl.DateTimeFormat(LOCALE,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(key+'T12:00:00Z')).replace(',','');return d.charAt(0).toLocaleUpperCase(LOCALE)+d.slice(1)}
function dayHead(key,n){return '<h3 class="day-head" data-day="'+key+'"><span>'+escapeHtml(dayTitle(key))+'</span><small>'+escapeHtml(plansLabel(n))+'</small></h3>'}
function whereLabel(e){return `${e.place} · ${e.city}`}
function priceLabel(e){return e.priceTier==='gratis'?T('Gratis / con reserva si corresponde'):e.cost||T('Precio a consultar')}
function ticketLabel(e){return e.ticketera||e.ticketingPlatform||e.sourceName||T('Fuente original')}
const moodCategories={cultura:['Cultura','Encuentros'],musica:['Música'],gastro:['Gastronomía'],aire:['Aire libre','Deporte','Bienestar'],noche:['Fiestas','Música']};
// Gratis: el mismo criterio que el filtro Gratis de la agenda. Si llueve: planes bajo techo (la marca la pone la publicación, desde data/lugares-techo.json).
function matchMood(e){return state.mood==='todos'||(state.mood==='gratis'?e.priceTier==='gratis':state.mood==='techo'?e.techo===true:(moodCategories[state.mood]||[]).includes(e.category))}
function relevant(){return state.events.filter(e=>current(e)&&!lastNight(e)&&matchTime(e,state.when)&&(state.zone==='todos'||e.city===state.zone)&&matchMood(e))}
function reason(e){
  const p={Cultura:'Una pausa cultural para salir de lo de siempre.',Música:'Para salir a escuchar algo, en vez de seguir buscando qué hacer.',Gastronomía:'Si el plan empieza por algo rico, mirá esta propuesta.',Fiestas:'Para cuando te pinta una salida con más movimiento.',Deporte:'Si preferís una actividad para moverte y hacer algo distinto.',Bienestar:'Una alternativa para cambiar de ritmo.',Encuentros:'Una buena excusa para encontrarte con algo nuevo.','Aire libre':'Si querés cambiar pantallas por aire libre.'};
  return `${T(p[e.category]||'Una idea distinta para salir.')} ${e.city} · ${dateLabel(e)}.`;
}
function rankedRecs(){
 const list=relevant();const timeNow=uyToday();
 const scored=list.map(e=>({e,score:(e.kind==='exposicion'?0:5)+(e.date<=timeNow?4:0)+(e.ticketUrl?2:0)+(e.confidence==='A'?2:0)+(e.imageUrl?3:0)+Math.max(0,14-Math.max(0,(new Date(e.date+'T12:00:00Z')-new Date(timeNow+'T12:00:00Z'))/86400000))}));
 scored.sort((a,b)=>b.score-a.score||a.e.date.localeCompare(b.e.date)||a.e.title.localeCompare(b.e.title));
 return scored;
}
function diverseRecs(scored){
 const seen=new Set(),out=[];
 for(const item of scored){if(!seen.has(item.e.category)){out.push(item.e);seen.add(item.e.category);if(out.length===3)break}}
 if(out.length<3)for(const item of scored){if(!out.some(e=>e.id===item.e.id)){out.push(item.e);if(out.length===3)break}}
 // Tirame una onda: si hay algo para comer en la lista, una de las tres ideas es de comer.
 if(state.mood==='todos'&&out.length===3&&!out.some(e=>e.category==='Gastronomía')){const g=scored.find(x=>x.e.category==='Gastronomía');if(g)out[2]=g.e}
 return out;
}
const selectedByFilters=new Map();
const recFilterKey=()=>JSON.stringify([state.when,state.mood,state.zone]);
function shufflePool(pool){
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return pool;
}
function selectRecs(){
 const ranked=rankedRecs(),key=recFilterKey(),ids=selectedByFilters.get(key)||[];
 const selected=ids.map(id=>ranked.find(x=>x.e.id===id)?.e);
 if(selected.length===Math.min(3,ranked.length)&&selected.every(Boolean))return selected;
 // Sorteo acotado entre opciones relevantes; se conserva por filtros mientras la pestaña está abierta.
 const pool=ranked.filter(x=>x.score>=ranked[0].score-4).slice(0,10);
 const out=diverseRecs([...shufflePool(pool),...ranked.filter(x=>!pool.includes(x))]);
 selectedByFilters.set(key,out.map(e=>e.id));
 return out;
}
function anotherGroup(){
 const ranked=rankedRecs(),previous=new Set(selectRecs().map(e=>e.id));
 if(ranked.length<=previous.size)return;
 const candidates=ranked.filter(x=>!previous.has(x.e.id)).slice(0,12);
 const fresh=diverseRecs(shufflePool(candidates));
 const fill=ranked.filter(x=>previous.has(x.e.id)).map(x=>x.e);
 selectedByFilters.set(recFilterKey(),[...fresh,...fill].slice(0,3).map(e=>e.id));
 renderRecs();
}
function activeVisualPlan(section,recommendationItems){
 const mobile=window.innerWidth<=720;
 const columns=section==='recommendations'?(mobile?1:3):(mobile?1:window.innerWidth<=1050?2:3);
 const cards=section==='recommendations'?(recommendationItems||selectRecs()):agendaItems().slice(0,state.shown);
 return VISUALS.allocate(cards,{columns});
}
function visualBackups(e,visual){
 const options=globalThis.ONDAVisual.candidates(e).filter(x=>x.id!==visual.id);
 const seen=new Set([visual.id]);
 const next=()=>{const x=options.find(v=>!seen.has(v.id))||globalThis.ONDAVisual.fallback(e,seen);seen.add(x.id);return x};
 const curated=next(),alternate=next(),final=globalThis.ONDAVisual.fallback(e,seen);
 return {curated,alternate,final};
}
function visualLabel(visual){
 return T(visual.scope==='foto'?(visual.imageType==='poster'?'Afiche completo del organizador':visual.imageType==='reference'?'Imagen de referencia':'Imagen del evento'):visual.scope==='identidad'?'Portada ONDA · no es el afiche oficial':'Imagen ilustrativa · no es fotografía del evento');
}
function mediaClasses(visual){
 const isPhoto=visual.scope==='foto',poster=isPhoto&&visual.imageType==='poster';
 const layout=MEDIA_LAYOUT.decide(visual);
 return {layout,poster,extra:isPhoto?(' has-photo'+(poster?' has-poster':'')+' media-'+layout):''};
}
// Ilustraciones propias: miniatura de 480 px en las tarjetas y la de 1000 px en la ficha. Las fotos externas quedan como vienen.
const CARD_SIZES={rec:'(max-width:720px) 83vw, 31vw',agenda:'(max-width:720px) 76vw, 360px'};
function artSrcset(src){const m=/^\.\/assets\/editorial\/([\w.-]+\.webp)$/.exec(src||'');return m?'./assets/editorial/480/'+m[1]+' 480w, '+src+' 840w':''}
function artSizesAttr(src,sizes){const set=artSrcset(src);return set&&sizes?' srcset="'+escapeHtml(set)+'" sizes="'+escapeHtml(sizes)+'"':''}
function creditText(visual){return visual&&visual.credit&&(visual.scope==='foto'||visual.freePhoto)?T(visual.imageType==='poster'?'Imagen: {c}':'Foto: {c}',{c:visual.credit}):''}
function cardCredit(visual){const c=creditText(visual);return c?'<span class="card-credit">'+escapeHtml(c)+'</span>':''}
function editorialCover(e,visual,sizes){
 const {curated,alternate,final}=visualBackups(e,visual);
 // Fotos y afiches del evento van sin etiqueta sobre la imagen (pedido de Javier, 11/12/2026).
 // Crédito chico al pie de toda foto, de la fuente o genérica de uso libre (pedido de Javier, 23/12/2026).
 const label='';
 const badge=(label?'<span class="visual-disclaimer'+(visual.scope==='foto'?' photo-label':'')+'">'+label+'</span>':'')+cardCredit(visual);
 if(visual.src){
  const typeClass=visual.scope==='foto'?' onda-photo':visual.scope==='identidad'?' brand-fallback':'';
  return '<img class="editorial-art event-art-img'+typeClass+'" src="'+escapeHtml(visual.src)+'" data-fallback-src="'+escapeHtml(curated.src)+'" data-fallback-kind="'+escapeHtml(curated.scope)+'" data-fallback-caption="'+escapeHtml(visualLabel(curated))+'" data-fallback-credit="'+escapeHtml(creditText(curated))+'" data-image-type="'+escapeHtml(visual.imageType||'')+'" data-image-layout="'+escapeHtml(visual.imageLayout||'auto')+'" data-second-src="'+escapeHtml(alternate.src)+'" data-second-kind="'+escapeHtml(alternate.scope)+'" data-second-caption="'+escapeHtml(visualLabel(alternate))+'" data-second-credit="'+escapeHtml(creditText(alternate))+'" data-final-src="'+escapeHtml(final.src)+'"'+artSizesAttr(visual.src,sizes)+' data-sizes="'+escapeHtml(sizes||'')+'" alt="'+escapeHtml(visual.caption)+'" loading="lazy" decoding="async">'+badge;
 }
 if(visual.scope==='identidad')return '<span class="editorial-cover brand-cover '+escapeHtml(visual.variant)+'" role="img" aria-label="'+escapeHtml(T('Portada gráfica ONDA; no representa al evento'))+'"><span class="brand-echo" aria-hidden="true">ONDA ONDA ONDA</span><span class="brand-lettering" aria-hidden="true">ONDA</span><span class="brand-signature" aria-hidden="true">EL ESTE TE LLAMA</span></span>';
 const symbol=CAT_SYMBOL[e.category]||'✦';
 return '<span class="editorial-cover" role="img" aria-label="'+escapeHtml(T('Portada tipográfica editorial del evento: {t}',{t:e.title}))+'"><span class="editorial-symbol" aria-hidden="true">'+escapeHtml(symbol)+'</span><span class="editorial-word">ONDA / '+escapeHtml(T(e.category))+'</span></span>';
}
function formatChip(e){
 const fmt=FMT?.classify(e);
 return fmt?'<span class="format-chip">'+escapeHtml(T(fmt.label))+'</span>':'';
}
function ticketAction(e){
 const link=TIX.access(e);
 return link.hasDirectTicket?'<a class="card-action ticket-cta" target="_blank" rel="noopener noreferrer" href="'+safeUrl(link.url)+'" aria-label="'+escapeHtml(link.label+' para '+e.title)+'">'+escapeHtml(link.label)+'</a>':'';
}
function recCard(e,i,visualOverride){const title=escapeHtml(e.title);const index=String(i+1).padStart(2,'0');const visual=visualOverride||VISUALS.forEvent(e);const cover=editorialCover(e,visual,CARD_SIZES.rec);const classes=mediaClasses(visual);const visualClass=visual.src?('rec-poster has-art'+(visual.scope==='identidad'?' has-brand':classes.extra)):'rec-poster has-editorial';return `<article class="rec-card">
  <div class="${visualClass}" style="${colors(e)}">${cover}<span class="poster-head">${escapeHtml(e.city)}</span><span class="poster-index">ONDA / ${index}</span></div>
  <div class="rec-body"><div class="card-top"><div class="rec-overline">${escapeHtml(T('SELECCIÓN {n}',{n:index}))} · ${escapeHtml(dateLabel(e))}${cardTime(e)}</div>${saveBtn(e)}</div><span class="card-badges">${catTag(e)}${soonBadge(e)}</span><h3>${title}</h3><div class="rec-meta">⌖ ${escapeHtml(whereLabel(e))} ${formatChip(e)}</div>
  <div class="editor-note"><strong>${escapeHtml(T('LA MIRADA DE ONDA'))}</strong>${escapeHtml(reason(e))}</div>
  <div class="rec-buttons">${ticketAction(e)}<button class="card-action detail-btn" data-id="${escapeHtml(e.id)}" type="button">${escapeHtml(T('Ver el plan →'))}</button><a class="card-action wa-cta" target="_blank" rel="noopener noreferrer" href="${safeUrl(ONDAShare.whatsapp(e,window.location.href))}" aria-label="${escapeHtml(T('Compartir {t} por WhatsApp',{t:e.title}))}">${escapeHtml(T('Compartir por WhatsApp ↗'))}</a>${srcOf(e)?`<a class="card-action link" target="_blank" rel="noopener noreferrer" href="${safeUrl(srcOf(e))}">${escapeHtml(T('Fuente ↗'))}</a>`:''}</div></div>
  </article>`}
function groupWhen(e){
 const time=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?' · '+e.time+' h':'';
 return dateLabel(e)+time;
}
function groupPrice(e){
 return e.priceTier==='gratis' && e.checkedAt===uyToday() ? T('Gratis · confirmá si requiere reserva') : '';
}
function groupShareRows(items){
 return items.map(e=>({id:e.id,title:e.title,where:whereLabel(e),when:groupWhen(e),price:groupPrice(e)}));
}
function updateGroupLink(items){
 const panel=$('share-recommendations'),a=$('share-group-whatsapp'),other=$('another-recommendations');
 if(other)other.hidden=relevant().length<=items.length;
 if(!panel||!a)return;
 panel.hidden=items.length===0;
 if(!items.length){a.removeAttribute('href');return}
 a.href=ONDAShare.shortlistWhatsApp(window.location.href,groupShareRows(items));
 a.textContent=T(items.length===3?'Mandá tres al grupo ↗':'Mandá al grupo ↗');
}
function renderSharedPlans(){
 const section=$('plan-del-grupo'),list=$('shared-plan-items');
 if(!section||!list)return;
 const ids=ONDAShare.shortlistFromUrl(window.location.href);
 const hint=$('shared-plans-hint');if(hint)hint.textContent=T(ids.length>1?'Elegí una opción y respondé con su número en el chat.':'Podés responder en el chat si te prendés.');
 section.hidden=!ids.length;
 if(!ids.length)return;
 list.replaceChildren(...ids.map(id=>{
  const li=document.createElement('li'),name=document.createElement('strong'),meta=document.createElement('span');
  const e=findEvent(id),available=e&&current(e);
  name.textContent=e?.title||T('Plan no disponible');
  meta.textContent=available?[groupWhen(e),whereLabel(e),groupPrice(e)].filter(Boolean).join(' · '):
   T('Este plan ya no está disponible en la agenda.');
  li.append(name,meta);
  if(available){
   const a=document.createElement('a');
   a.href=ONDAShare.permalink(window.location.href,id);
   a.textContent=T('Ver el plan →');
   li.append(a);
  }
  return li;
 }));
}
function renderRecs(){const x=selectRecs();const area=$('recommendations');if(!area)return;
 updateGroupLink(x);
 $('recs-summary').textContent=x.length?T(x.length===1?'{n} idea real para tu búsqueda. Elegida por fecha, zona y categoría.':'{n} ideas reales para tu búsqueda. Elegidas por fecha, zona y categoría.',{n:x.length}):T('No encontramos propuestas confirmadas con estos filtros.');
 const assigned=activeVisualPlan('recommendations',x);
 area.innerHTML=x.length?x.map((e,i)=>recCard(e,i,assigned.get(e.id))).join(''):`<div class="loading"><strong>${escapeHtml(T('No encontramos una opción adecuada ahora.'))}</strong><p>${escapeHtml(T('Probá «Próximos días» o «Tirame una onda». Nunca inventamos eventos para completar las tres recomendaciones.'))}</p></div>`;
}
// Agenda compacta: hora, título, lugar, tipo y precio. Todo lo demás (entradas, compartir, guardar, fuente) vive en la ficha.
// En la lista: el precio entero si es corto, «Desde X» si la fuente trae varios, y si no hay dato, «Ver detalle» (pedido de Javier, 29/12/2026). El texto completo queda en la ficha.
function priceShort(e){if(e.priceTier==='gratis')return T('Gratis');const c=String(e.cost||'').replace(/\s*\((?:consultado|publicado)\)/i,'').trim();if(/agotad/i.test(c))return '';const found=[...c.matchAll(/(UYU|USD|U\$S|\$)\s?(\d[\d.]*)/g)];if(!found.length)return /^(gratis|entrada (libre|gratuita))/i.test(c)?T('Gratis'):'';if(c.length<=30&&!/consultar|confirmar/i.test(c))return c;if(/gratis|libre/i.test(c))return '';const money=found[0][1];const low=Math.min(...found.filter(m=>m[1]===money).map(m=>Number(m[2].replace(/\./g,''))));return low>0?T('Desde {p}',{p:money+' '+low.toLocaleString('es-UY')}):''}
function rowPrice(e){const p=priceShort(e);return '<span class="plan-price'+(e.priceTier==='gratis'?' is-free':p?'':' is-detail')+'">'+escapeHtml(p||T('Ver detalle'))+(p?'':' <span aria-hidden="true">→</span>')+'</span>'}
function rowWhere(e){const place=String(e.place||''),city=String(e.city||'');return place.includes(city)?place:[place,city].filter(Boolean).join(' · ')}
function rowTime(e){if(runningMultiDay(e))return '<span class="plan-until">'+escapeHtml(T('Hasta'))+'<br>'+escapeHtml(fmtDate(e.endDate).replace(/ de /,' '))+'</span>';const t=cardTime(e).replace(' · ',''),ayer=e.date<uyToday()&&!(e.endDate&&e.endDate>e.date)?'<span class="plan-until">'+escapeHtml(T('Ayer'))+'</span>':'';return ayer+(t?escapeHtml(t):ayer?'':'<span class="plan-until" title="'+escapeHtml(T('Horario a confirmar'))+'">'+escapeHtml(T('a conf.'))+'</span>')}
function planRow(e,visualOverride){const visual=visualOverride||VISUALS.forEvent(e);const photo=visual.scope==='foto'&&visual.src;const id=escapeHtml(e.id);
 return '<article class="plan-row'+'" style="'+catVars(e.category)+'"><div class="plan-time">'+rowTime(e)+'</div><div class="plan-main"><h4><button type="button" class="plan-link detail-btn" data-id="'+id+'">'+escapeHtml(e.title)+'</button></h4><p class="plan-where">'+escapeHtml(rowWhere(e))+'</p><p class="plan-facts"><span class="plan-cat"><span aria-hidden="true">'+escapeHtml(CAT_SYMBOL[e.category]||'✦')+'</span> '+escapeHtml(T(e.category))+'</span>'+rowPrice(e)+''+(savedIds.has(e.id)?'<span class="plan-saved" role="img" aria-label="'+escapeHtml(T('Guardado'))+'">♥</span>':'')+soonBadge(e)+'</p>'+(photo?'<div class="plan-thumb has-photo">'+editorialCover(e,visual,CARD_SIZES.agenda)+'</div>':'')+'</div></article>'}
function agendaItems(anyZone){return state.events.filter(e=>current(e)&&(state.category==='todos'||state.category===e.category)&&(!state.free||e.priceTier==='gratis')&&(!state.saved||savedIds.has(e.id))&&(anyZone||!state.mapZone||e.city===state.mapZone)&&(!state.query||[e.title,e.city,e.place,e.description,e.category,T(e.category),e.sourceName,e.ticketera,e.cost,FMT?.classify(e)?.label||'',...(Array.isArray(e.tags)?e.tags:[])].join(' ').toLocaleLowerCase('es-UY').includes(state.query.toLocaleLowerCase('es-UY')))).sort((a,b)=>dayKey(a).localeCompare(dayKey(b))||a.date.localeCompare(b.date)||String(a.time||(a.horaPorConfirmar?'23:59':'')).localeCompare(String(b.time||(b.horaPorConfirmar?'23:59':''))))}
const running=e=>!dayKey(e);
function rowsHtml(all,from,to,assigned){const counts=dayCounts(all);let html='';
 for(let i=from;i<Math.min(to,all.length);i++){const e=all[i],k=dayKey(e);if(!k||lastNight(e))continue;const previous=all.slice(0,i).reverse().find(x=>dayKey(x)&&!lastNight(x));if(!previous||dayKey(previous)!==k)html+=dayHead(k,counts.get(k));html+=planRow(e,assigned.get(e.id))}
 return html}
// Planes que ya empezaron y siguen: una sola línea plegada, debajo del primer día, para que no tapen lo de hoy.
function runningHtml(all,assigned){const list=all.filter(running);return list.length?'<details class="running"><summary>'+escapeHtml(T('Siguen estos días ({n})',{n:list.length}))+'</summary>'+list.map(e=>planRow(e,assigned.get(e.id))).join('')+'</details>':''}
function lastNightHtml(all,assigned){const list=all.filter(lastNight);return list.length?'<details class="running last-night"><summary>'+escapeHtml(T('Siguen de anoche ({n})',{n:list.length}))+'</summary>'+list.map(e=>planRow(e,assigned.get(e.id))).join('')+'</details>':''}
let tuner=null;
function renderAgenda(){const all=agendaItems(),ongoing=all.filter(e=>running(e)||lastNight(e)).length;state.shown=Math.max(state.shown,ongoing+PAGE);renderZoneSelect();renderZoneChip();renderFilterState(all.length);if(state.mapOpen)drawMap();
 const grid=$('eventGrid'),assigned=activeVisualPlan('agenda'),open=grid.querySelector('.running:not(.last-night)')?.open,openNight=grid.querySelector('.last-night')?.open;grid.innerHTML=rowsHtml(all,0,state.shown,assigned);
 const extra=runningHtml(all,assigned),second=grid.querySelectorAll('.day-head')[1];
 if(extra){if(second)second.insertAdjacentHTML('beforebegin',extra);else grid.insertAdjacentHTML('beforeend',extra);if(open)grid.querySelector('.running:not(.last-night)').open=true}
 const night=lastNightHtml(all,assigned),todayHead=grid.querySelector('.day-head[data-day="'+uyToday()+'"]');
 if(night){if(todayHead)todayHead.insertAdjacentHTML('afterend',night);else grid.insertAdjacentHTML('afterbegin',night);if(openNight)grid.querySelector('.last-night').open=true}
 renderedIds=idsKey(all.slice(0,state.shown));$('empty').classList.toggle('hidden',all.length!==0);$('loadMore').classList.toggle('hidden',all.length<=state.shown);tuner?.update(dayCounts(all))}
// Qué está filtrado, dicho en una línea; el botón de filtrar lleva la cuenta.
function activeFilters(){return [state.category!=='todos'?T(state.category):'',state.free?T('Gratis'):'',state.saved?T('Guardados'):'',state.mapZone,state.query?'«'+state.query+'»':''].filter(Boolean)}
function renderFilterState(total){const active=activeFilters(),line=$('resultCount');
 line.hidden=!active.length;line.textContent=!active.length?'':state.saved&&!total?T('Todavía no guardaste planes. Tocá el ♡ de un plan para tenerlo acá.'):active.join(' · ')+' · '+plansLabel(total);
 $('filterClear').hidden=!active.length;$('filterCount').textContent=active.length?String(active.length):'';$('filterDone').textContent=T('Ver {n}',{n:plansLabel(total)})}
// Lleva la agenda a un día: lo dibuja si todavía no estaba y deja su encabezado justo debajo del sintonizador.
function revealDay(day){const all=agendaItems(),index=all.findIndex(e=>dayKey(e)===day);if(index<0)return;
 if(state.shown<index+PAGE){state.shown=index+PAGE;renderAgenda()}
 autoPauseUntil=Date.now()+600;
 const head=$('eventGrid').querySelector('.day-head[data-day="'+day+'"]');if(!head)return;
 // Mientras cargan las fotos de arriba, el navegador sujeta el encabezado del día y no una tarjeta anterior.
 $('eventGrid').classList.add('jumping');clearTimeout(revealDay.timer);revealDay.timer=setTimeout(()=>$('eventGrid').classList.remove('jumping'),2500);
 const headTop=head.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:headTop-tuner.heightFor(headTop)-2,behavior:'instant'})}
function findEvent(id){return state.events.find(e=>e.id===id)}
let focusBefore=null;
// Agenda continua: al acercarse al final se suman tarjetas sin rehacer las que ya están. Después de varias tandas
// queda el botón, para que se pueda llegar al pie de la página; al tocarlo sigue solo.
const PAGE=20,AUTO_PAGES=4;
let autoPages=0,renderedIds='',autoPauseUntil=0;
const idsKey=list=>list.map(e=>e.id).join('|');
function moreAgenda(){const all=agendaItems(),from=state.shown;if(from>=all.length)return;
 if(idsKey(all.slice(0,from))!==renderedIds){state.shown=from+PAGE;renderAgenda();return}
 state.shown=from+PAGE;const assigned=activeVisualPlan('agenda');
 $('eventGrid').insertAdjacentHTML('beforeend',rowsHtml(all,from,state.shown,assigned));
 renderedIds=idsKey(all.slice(0,state.shown));$('loadMore').classList.toggle('hidden',all.length<=state.shown)}
function watchAgendaEnd(){const end=$('loadMore');if(!end||!('IntersectionObserver' in window))return;
 const io=new IntersectionObserver(([x])=>{if(!x.isIntersecting||x.boundingClientRect.bottom<0||autoPages>=AUTO_PAGES||Date.now()<autoPauseUntil||end.classList.contains('hidden'))return;
  autoPages++;moreAgenda();io.unobserve(end);requestAnimationFrame(()=>io.observe(end))},{rootMargin:'0px 0px 1200px 0px'});
 io.observe(end);
 // Un enlace a otra parte de la página (menú) no carga tandas mientras se desplaza hasta ahí.
 document.addEventListener('click',ev=>{if(ev.target.closest('a[href^="#"]'))autoPauseUntil=Date.now()+1500},true)}
// Volver atrás desde otra página: se rearma la agenda hasta donde estabas.
const RETURN_KEY='onda:vuelta';
window.addEventListener('pagehide',()=>{try{sessionStorage.setItem(RETURN_KEY,JSON.stringify({shown:state.shown,y:window.scrollY}))}catch(_){}});
function returnPoint(){try{return performance.getEntriesByType('navigation')[0]?.type==='back_forward'?JSON.parse(sessionStorage.getItem(RETURN_KEY)):null}catch(_){return null}}
// Tarjeta del plan en línea fina (como las de La playa hoy): cada dato con su acción al lado.
const DIBUJO='<svg class="fl-dibujo" viewBox="0 0 72 48" aria-hidden="true"><g fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path class="fl-coral" d="M24 30a12 12 0 0 1 24 0M36 10v-5M20 16l-3-3M52 16l3-3"/><path class="fl-azul" d="M4 36c8-4 16 4 24 0s16-4 24 0 12 2 16 0M14 43c7-3 14 3 22 0s14-3 22 0"/></g></svg>';
const OLAS='<svg class="fl-olas" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true"><path class="fl-coral" fill="none" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M0 9c40-6 80 6 120 0s80-6 120 0 80 6 120 0 30-3 40-3"/><path class="fl-azul" fill="none" stroke-width="1" vector-effect="non-scaling-stroke" d="M0 14c40-5 80 5 120 0s80-5 120 0 80 5 120 0 30-3 40-3"/></svg>';
function fechaTarjeta(e){if(e.endDate&&e.endDate!==e.date)return '<span class="fl-rango">'+escapeHtml(dateLabel(e))+'</span>';
 const d=new Date(e.date+'T12:00:00Z'),f=o=>new Intl.DateTimeFormat(I18N?.locale||'es-UY',{...o,timeZone:'UTC'}).format(d).replace(/\./g,'');
 return '<b>'+d.getUTCDate()+'</b> <span>'+escapeHtml(f({weekday:'short'})+' · '+f({month:'short'}))+'</span>'}
function planCard(e){
 const enlace=(href,label,cls,data)=>'<a'+(cls?' class="'+cls+'"':'')+(data||'')+' target="_blank" rel="noopener noreferrer" href="'+safeUrl(href)+'">'+escapeHtml(label)+'</a>';
 let gcal='';try{gcal=enlace(ONDAShare.calendarGoogle(e,window.location.href),'Google Calendar ↗','cal-cta',' data-id="'+escapeHtml(e.id)+'" data-cal="google"')}catch(_){}
 const bus=ONDAShare.bus?ONDAShare.bus(e):'';
 const mapa=enlace(ONDAShare.directions(e),T('Cómo llegar ↗'))+(bus?enlace(bus,T('En ómnibus con AhiVoy ↗'),'bus-link',' data-id="'+escapeHtml(e.id)+'"'):'');
 const unDia=!e.endDate||e.endDate===e.date,puesta=unDia&&e.weatherSensitive&&window.ONDAClima?.puesta?.(e.date);
 const sol=puesta?'<span>'+escapeHtml(T('El sol se pone {t}',{t:puesta}))+'</span>':'';
 const dato=(k,v,extra,cls)=>'<div'+(cls?' class="'+cls+'"':'')+'><dt>'+escapeHtml(T(k))+'</dt><dd class="fl-dato">'+v+'</dd>'+(extra?'<dd class="fl-accion">'+extra+'</dd>':'')+'</div>';
 const hora=e.time?e.time+' h'+(e.endTime?' — '+e.endTime+' h':''):T('Horario a confirmar');
 return '<section class="fl">'+DIBUJO+'<dl>'+dato('FECHA',fechaTarjeta(e),gcal,'fl-fecha')+dato('HORA',escapeHtml(hora))+dato('LUGAR',escapeHtml(whereLabel(e)),mapa)+dato('PRECIO',escapeHtml(priceLabel(e)))
  +(unDia?'<div class="fl-dia" data-clima-fila'+(sol?'':' hidden')+'><dt>'+escapeHtml(T('Ese día'))+'</dt><dd><span class="fl-clima" id="fichaClima" hidden></span>'+sol+'</dd></div>':'')+'</dl>'+OLAS+'</section>'}
function openDetail(id){const e=findEvent(id);if(!e)return;focusBefore=document.activeElement;state.modal=id;const ticket=TIX.access(e);const t=ticket.hasDirectTicket?`<a href="${safeUrl(ticket.url)}" class="primary" target="_blank" rel="noopener noreferrer">${escapeHtml(ticket.label)}</a>`:'';
 const visual=activeVisualPlan('recommendations').get(e.id)||activeVisualPlan('agenda').get(e.id)||VISUALS.forEvent(e);
 const {curated,alternate,final}=visualBackups(e,visual);
 const photoCredit=visual.freePhoto?(visual.sourceUrl?'<a href="'+safeUrl(visual.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(T('Foto ilustrativa de uso libre · {c}',{c:visual.credit}))+'</a>':escapeHtml(T('Foto ilustrativa de uso libre · {c}',{c:visual.credit}))):visual.scope==='foto'?(visual.sourceUrl?'<a href="'+safeUrl(visual.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(T('Imagen: {c}',{c:visual.credit}))+'</a>':escapeHtml(T('Imagen: {c}',{c:visual.credit}))):escapeHtml(visualLabel(visual));
 const modalCover=visual.src
  ?'<figure class="modal-visual'+(visual.scope==='foto'?(visual.imageType==='poster'?' has-photo has-poster':' has-photo'):'')+'"><img class="event-art-img'+(visual.scope==='foto'?' onda-photo':'')+'" src="'+escapeHtml(visual.src)+'" data-fallback-src="'+escapeHtml(curated.src)+'" data-fallback-kind="'+escapeHtml(curated.scope)+'" data-fallback-caption="'+escapeHtml(visualLabel(curated))+'" data-image-type="'+escapeHtml(visual.imageType||'')+'" data-image-layout="'+escapeHtml(visual.imageLayout||'auto')+'" data-second-src="'+escapeHtml(alternate.src)+'" data-second-kind="'+escapeHtml(alternate.scope)+'" data-second-caption="'+escapeHtml(visualLabel(alternate))+'" data-final-src="'+escapeHtml(final.src)+'" alt="'+escapeHtml(visual.caption)+'" decoding="async"><figcaption>'+photoCredit+'</figcaption></figure>'
  :'<div class="modal-visual modal-editorial" style="'+colors(e)+'"><span>ONDA / '+escapeHtml(T(e.category))+'</span><strong>'+escapeHtml(e.title)+'</strong><small>'+escapeHtml(T('Portada editorial · no es el afiche oficial'))+'</small></div>';
 const startedNote=ET.timingNote(e);
 $('modalBody').innerHTML=`${modalCover}<div class="overline modal-overline">${catTag(e)}${soonBadge(e)}<span>${escapeHtml(e.city)}</span></div><h2 id="modalTitle">${escapeHtml(e.title)}</h2>${planCard(e)}
 <div class="modal-main">${t}${saveBtn(e,true)}</div>
 <div class="modal-links"><a class="wa-share-link" target="_blank" rel="noopener noreferrer" href="${safeUrl(ONDAShare.whatsapp(e,window.location.href))}">${escapeHtml(T('Compartir por WhatsApp ↗'))}</a>${srcOf(e)?`<a target="_blank" rel="noopener noreferrer" href="${safeUrl(srcOf(e))}">${escapeHtml(T('Fuente original ↗'))}</a>`:''}</div>
 <p class="modal-desc">${escapeHtml(e.description)}</p>
 ${startedNote?`<div class="modal-note"><strong>${escapeHtml(T('Horario:'))}</strong> ${escapeHtml(startedNote)}</div>`:''}<div class="modal-note"><strong>${escapeHtml(T('Antes de salir:'))}</strong> ${escapeHtml(publicNote(e.note)||T('Comprobá posibles cambios de horario y disponibilidad en la fuente.'))}${e.weatherSensitive?escapeHtml(T(' · Si es al aire libre, consultá el pronóstico.')):''}</div>
 <p><small>${escapeHtml((e.ticketera||e.ticketingPlatform)?T('Fuente: {s} · Entradas: {t}. ONDA no vende entradas.',{s:e.sourceName,t:e.ticketera||e.ticketingPlatform}):T('Fuente: {s}. ONDA no vende entradas.',{s:e.sourceName}))}</small></p>`;
 const clima=$('fichaClima');if(clima)window.ONDAClima?.micro?.(clima,e.date);
 const overlay=$('overlay');overlay.classList.remove('hidden');overlay.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';$('closeModal').focus();
 if(!window.history.state?.ondaPlan)try{window.history.pushState({ondaPlan:true},'')}catch(_){}
}
function closeDetail(){if(state.modal===null)return;if(window.history.state?.ondaPlan){window.history.back();return}hideDetail()}
window.addEventListener('popstate',()=>hideDetail());
function hideDetail(){if(state.modal===null)return;state.modal=null;$('overlay').classList.add('hidden');$('overlay').setAttribute('aria-hidden','true');document.body.style.overflow='';if(focusBefore?.focus)focusBefore.focus()}
// Tirame una onda: el botón gira y una ola se mueve un momento, como si ONDA pensara, y después salen las ideas.
function pensarOnda(done){const area=$('recommendations'),chip=document.querySelector('#moodChoices [data-mood="todos"]');if(!area||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){done();return}
 area.innerHTML=`<div class="onda-pensando" role="status"><svg viewBox="0 0 120 24" aria-hidden="true"><path d="M2 12 Q12 2 22 12 T42 12 T62 12 T82 12 T102 12 T118 12"/></svg><span>${escapeHtml(T('Buscando tu onda…'))}</span></div>`;
 chip?.classList.remove('pensando');void chip?.offsetWidth;chip?.classList.add('pensando');clearTimeout(pensarOnda.t);pensarOnda.t=setTimeout(()=>{chip?.classList.remove('pensando');done()},950)}
// Filtro de tipo con botones (como el de Gratis): «Todos» está en la página, los tipos salen de la agenda.
function renderCategoryChips(cats){const box=$('categoryChoices');if(!box)return;if(!cats.includes(state.category))state.category='todos';
 box.querySelectorAll('[data-cat]:not([data-cat="todos"])').forEach(b=>b.remove());
 box.insertAdjacentHTML('beforeend',cats.map(c=>`<button type="button" class="type-chip" data-cat="${escapeHtml(c)}" aria-pressed="false" style="${catVars(c)}"><span class="cat-icon" aria-hidden="true">${escapeHtml(CAT_SYMBOL[c]||'✦')}</span>${escapeHtml(T(c))}</button>`).join(''));
 setCategory(state.category)}
function setCategory(cat){state.category=cat;document.querySelectorAll('#categoryChoices [data-cat]').forEach(b=>{const on=b.dataset.cat===cat;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))})}
// Mapa por zona: Leaflet (guardado en /vendor/leaflet/) y mapa.js se bajan recién al tocar «Mapa», así la portada no pesa más.
let mapLoading=null;
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.append(s)})}
function loadMap(){if(globalThis.ONDAMapa)return Promise.resolve();if(!mapLoading){const css=document.createElement('link');css.rel='stylesheet';css.href='./vendor/leaflet/leaflet.css';document.head.append(css);mapLoading=loadScript('./vendor/leaflet/leaflet.js').then(()=>loadScript('./mapa.js'));mapLoading.catch(()=>{mapLoading=null})}return mapLoading}
function zoneCounts(){const c=new Map();for(const e of agendaItems(true))if(e.city)c.set(e.city,(c.get(e.city)||0)+1);return [...c].sort((a,b)=>b[1]-a[1])}
const plansLabel=n=>T(n===1?'{n} plan':'{n} planes',{n});
function drawMap(){if(!globalThis.ONDAMapa)return;$('mapNote').hidden=true;ONDAMapa.show($('mapCanvas'),$('mapZones'),zoneCounts(),{label:(z,n)=>z+' · '+plansLabel(n),onPick:zone=>{state.mapZone=zone;state.shown=PAGE,autoPages=0;renderAgenda();$('filterSheet').close()}})}
function toggleMap(){const panel=$('mapPanel'),btn=$('mapToggle');state.mapOpen=panel.hidden;panel.hidden=!state.mapOpen;btn.setAttribute('aria-expanded',String(state.mapOpen));btn.classList.toggle('active',state.mapOpen);
 if(!state.mapOpen)return;$('mapNote').hidden=false;$('mapNote').textContent=T('Cargando el mapa…');
 loadMap().then(drawMap).catch(()=>{$('mapNote').textContent=T('No pudimos cargar el mapa. Revisá la conexión y probá de nuevo.')})}
// «¿Por dónde?» en Filtrar y buscar: la misma zona que elige el mapa, sin tener que abrirlo.
function renderZoneSelect(){const select=$('agendaZone');if(!select)return;const zones=zoneCounts();if(state.mapZone&&!zones.some(([z])=>z===state.mapZone))zones.push([state.mapZone,0]);
 const html='<option value="">'+escapeHtml(T('Todo el Este'))+'</option>'+zones.map(([z,n])=>'<option value="'+escapeHtml(z)+'">'+escapeHtml(z+' · '+plansLabel(n))+'</option>').join('');
 if(select.dataset.html!==html){select.innerHTML=html;select.dataset.html=html}select.value=state.mapZone}
function renderZoneChip(){const box=$('zoneActive');if(!box)return;box.hidden=!state.mapZone;box.innerHTML=state.mapZone?`<span>${escapeHtml(T('Planes en {z}',{z:state.mapZone}))}</span><button type="button" data-zone-clear aria-label="${escapeHtml(T('Quitar la zona {z}',{z:state.mapZone}))}">${escapeHtml(T('Ver todas las zonas'))} ✕</button>`:''}
function initChoices(wrapper,attr,key,callback){$(wrapper).addEventListener('click',ev=>{const b=ev.target.closest(`[${attr}]`);if(!b)return;state[key]=b.dataset[attr==='data-time'?'time':'mood'];$(wrapper).querySelectorAll(`[${attr}]`).forEach(el=>{const a=el===b;el.classList.toggle('active',a);el.setAttribute('aria-pressed',String(a))});callback()})}
function initTuner(){
 tuner=ONDATuner({T,locale:LOCALE,today:uyToday,addDays:plusDays,reveal:revealDay});
 const sheet=$('filterSheet');let before='',beforeDay='';
 $('filterBtn').addEventListener('click',()=>{before=activeFilters().join('|');beforeDay=tuner.day;sheet.showModal();if(state.mapOpen)drawMap()});
 $('filterDone').addEventListener('click',()=>sheet.close());
 sheet.addEventListener('click',ev=>{if(ev.target===sheet)sheet.close()});
 // Al cerrar con filtros nuevos, la agenda vuelve al día que estaba en sintonía.
 sheet.addEventListener('close',()=>{if(activeFilters().join('|')!==before&&beforeDay)requestAnimationFrame(()=>tuner.tuneNear(beforeDay))});
 $('filterClear').addEventListener('click',()=>{const day=tuner.day;$('resetFilters').click();if(day)tuner.tuneNear(day)});
}
function init(){
 initTuner();
 $('another-recommendations')?.addEventListener('click',anotherGroup);
 initChoices('whenChoices','data-time','when',renderRecs);initChoices('moodChoices','data-mood','mood',()=>state.mood==='todos'?pensarOnda(renderRecs):renderRecs());
 $('zoneSelect').addEventListener('change',ev=>{state.zone=ev.target.value;renderRecs()});$('agendaZone')?.addEventListener('change',ev=>{state.mapZone=ev.target.value;globalThis.ONDAMapa?.clear();state.shown=PAGE,autoPages=0;renderAgenda()});$('categoryChoices').addEventListener('click',ev=>{const b=ev.target.closest('[data-cat]');if(!b)return;setCategory(b.dataset.cat);state.shown=PAGE,autoPages=0;renderAgenda()});$('savedOnly').addEventListener('click',()=>{state.saved=!state.saved;$('savedOnly').setAttribute('aria-pressed',String(state.saved));state.shown=PAGE,autoPages=0;renderAgenda()});$('mapToggle').addEventListener('click',toggleMap);$('zoneActive').addEventListener('click',ev=>{if(ev.target.closest('[data-zone-clear]')){state.mapZone='';globalThis.ONDAMapa?.clear();state.shown=PAGE,autoPages=0;renderAgenda()}});$('freeOnly').addEventListener('change',ev=>{state.free=ev.target.checked;state.shown=PAGE,autoPages=0;renderAgenda()});$('searchInput').addEventListener('input',ev=>{state.query=ev.target.value.trim();state.shown=PAGE,autoPages=0;renderAgenda()});$('loadMore').addEventListener('click',()=>{autoPages=0;moreAgenda()});watchAgendaEnd();$('recommendBtn').addEventListener('click',()=>{$('recomendaciones').scrollIntoView({behavior:'smooth',block:'start'});state.mood==='todos'?pensarOnda(renderRecs):renderRecs()});$('resetFilters').addEventListener('click',()=>{setCategory('todos');state.free=false;state.saved=false;state.mapZone='';globalThis.ONDAMapa?.clear();state.query='';state.shown=PAGE,autoPages=0;$('savedOnly').setAttribute('aria-pressed','false');$('freeOnly').checked=false;$('searchInput').value='';renderAgenda()});
 document.addEventListener('click',ev=>{const sv=ev.target.closest('[data-save]');if(sv){toggleSaved(sv.dataset.save);return}const btn=ev.target.closest('.detail-btn');if(btn)openDetail(btn.dataset.id)});setInterval(updateSoon,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateSoon()});$('closeModal').addEventListener('click',closeDetail);$('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))closeDetail()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDetail()});lastLayout=layoutKey();window.addEventListener('resize',refreshLayout)}
let lastLayout='';
function layoutKey(){return window.innerWidth<=720?'movil':window.innerWidth<=1050?'tablet':'escritorio'}
function refreshLayout(){const k=layoutKey();if(k===lastLayout)return;lastLayout=k;if(state.events.length){renderRecs();renderAgenda()}}
let lastClockSignature = '';
// Especiales con foto: cuántas fechas quedan, dónde y desde qué precio, con los datos verificados de la agenda.
function fillEspecialDatos(){document.querySelectorAll('[data-datos]').forEach(el=>{const re=new RegExp(el.dataset.datos,'i'),campo=el.dataset.campo||'title',show=el.dataset.unidad==='shows';const list=state.events.filter(e=>re.test(e[campo]||'')&&current(e));if(!list.length){el.textContent='';return}const places=[...new Set(list.map(e=>e.place).filter(Boolean))];const prices=list.map(e=>+(((/(?:UYU|\$)\s?([\d.]+)/.exec(e.cost||''))||[])[1]||'').replace(/\./g,'')).filter(n=>n>0);const min=prices.length?Math.min(...prices):0;const n=list.length;el.textContent=[T(show?(n===1?'1 show':'{n} shows'):(n===1?'1 función':'{n} funciones'),{n}),'lugar' in el.dataset&&places.length===1?places[0]:'',min?T('desde UYU {p}',{p:min.toLocaleString('es-UY')}):''].filter(Boolean).join(' · ')})}
function refreshTimeSensitiveUI(){
 if (!state.events.length) return;
 const signature=uyToday()+'|'+state.events.filter(current).map(e=>e.id).join('|');
 if (signature===lastClockSignature) return;
 lastClockSignature=signature;
 renderRecs();renderAgenda();renderSharedPlans();
 if (state.modal && !current(findEvent(state.modal))) closeDetail();
}
function showDataStatus(meta) {
 const label=$('dataStatus');if(!label)return;
 if(!meta?.automaticIngestionEnabled || !meta?.activeConnectors) {
  label.textContent='Catálogo de prueba · sin fuentes automáticas activas · confirmá en la fuente original.';
  return;
 }
 const date=meta.lastSuccessfulRunAt?new Intl.DateTimeFormat('es-UY',{dateStyle:'short',timeStyle:'short',timeZone:'America/Montevideo'}).format(new Date(meta.lastSuccessfulRunAt)):'sin fecha';
 label.textContent=`${meta.activeConnectors} ${meta.activeConnectors===1?'fuente automatizada':'fuentes automatizadas'} · última actualización: ${date} · confirmá cambios en la fuente`;
}
async function refreshCatalog() {
 if(document.getElementById('embedded-events'))return;
 try {
  const [feed,meta,media]=await Promise.all([fetch('./data/events.json',{cache:'no-cache'}),fetch('./data/meta.json',{cache:'no-cache'}),fetch('./data/event-images.json',{cache:'no-cache'})]);
  if(!feed.ok||!meta.ok)return;
  const [items,info,index]=await Promise.all([feed.json(),meta.json(),media.ok?media.json():Promise.resolve(state.imageIndex)]);
  if(index&&typeof index==='object'&&!Array.isArray(index))state.imageIndex=index;
  if(!Array.isArray(items)||items.some(e=>!e.id||!e.date||!e.sourceUrl))return;
  showDataStatus(info);
  const signature=JSON.stringify([items,state.imageIndex]);
  if(signature===state.lastDataSync)return;
  state.lastDataSync=signature;
  const back=state.events.length?null:returnPoint();
  if(back?.shown>state.shown)state.shown=back.shown;
  state.events=attachImages(items);
  const refreshOptions=(selectId,values)=>{
   const el=$(selectId),selected=el.value;
   [...el.options].slice(1).forEach(o=>o.remove());
   for(const val of values){const opt=document.createElement('option');opt.value=val;opt.textContent=val;el.append(opt)}
   el.value=values.includes(selected)?selected:'todos';
  };
  refreshOptions('zoneSelect',[...new Set(items.map(e=>e.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')));
  renderCategoryChips([...new Set(items.map(e=>e.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')));
  state.zone=$('zoneSelect').value;updateSavedCount();
  lastClockSignature='';refreshTimeSensitiveUI();
  if(back?.y)requestAnimationFrame(()=>window.scrollTo({top:back.y,behavior:'instant'}));
 }catch(error){console.warn('ONDA: no fue posible comprobar actualizaciones; se conserva el último catálogo válido',error)}
}
// Primera visita: la agenda recién bajó, así que el chequeo de novedades espera 4 s para no competir con fotos y tipografías en 4G lenta.
// Visitas siguientes (agenda guardada en el celular): se chequea enseguida.
async function start(){
 init();
 // Fotos y agenda se piden a la vez: en el celular es una espera menos antes de ver los planes.
 const mediaRequest=fetch('./data/event-images.json');mediaRequest.catch(()=>{});
 const feedRequest=document.getElementById('embedded-events')?null:fetch('./data/events.json');feedRequest?.catch(()=>{});
 try{
  const mediaResponse=await mediaRequest;
  if(mediaResponse.ok){
   const media=await mediaResponse.json();
   if(media&&typeof media==='object'&&!Array.isArray(media))state.imageIndex=media;
  }
 }catch(error){console.warn('ONDA: sin catálogo extra de fotos, se usa biblioteca visual',error)}
 try{const embedded=document.getElementById('embedded-events');let data;if(embedded){data=JSON.parse(embedded.textContent)}else{const res=await feedRequest;if(!res.ok)throw Error('HTTP '+res.status);data=await res.json()};if(!Array.isArray(data))throw Error('Formato inesperado');state.events=attachImages(data);const cities=[...new Set(data.map(e=>e.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));for(const city of cities){const o=document.createElement('option');o.value=city;o.textContent=city;$('zoneSelect').append(o)}renderCategoryChips([...new Set(data.map(e=>e.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')));updateSavedCount();refreshTimeSensitiveUI();renderSharedPlans();fillEspecialDatos();if(window.location.hash==='#plan-del-grupo'&&!$('plan-del-grupo')?.hidden)$('plan-del-grupo').scrollIntoView();const linkedPlan=new URLSearchParams(window.location.search).get('plan');if(linkedPlan&&findEvent(linkedPlan))openDetail(linkedPlan);if(embedded){showDataStatus({automaticIngestionEnabled:false})}else{setTimeout(refreshCatalog,navigator.serviceWorker?.controller?0:4000)}}catch(err){renderSharedPlans();$('recommendations').innerHTML='<div class="loading">'+escapeHtml(T('No pudimos cargar la agenda. Revisá la conexión e intentá de nuevo.'))+'</div>';$('eventGrid').innerHTML='';$('resultCount').textContent=T('Agenda no disponible');console.error('ONDA: error cargando agenda',err)}}
// Recorte móvil/escritorio: si cambia la cantidad de columnas, se recalculan vecinos.
let visualLayout=window.innerWidth<=720?1:window.innerWidth<=1050?2:3;
window.addEventListener('resize',()=>{
 const layout=window.innerWidth<=720?1:window.innerWidth<=1050?2:3;
 if(layout===visualLayout)return;
 visualLayout=layout;
 if(state.events.length){renderRecs();renderAgenda()}
});
// Cero servicios extra: dimensiones nativas ajustan el modo de la tarjeta una vez cargada.
document.addEventListener('load',ev=>{
 const img=ev.target;
 if(!img?.classList?.contains('event-art-img')||!img.naturalWidth||!img.naturalHeight)return;
 const surface=img.parentElement;
 if(!surface?.classList?.contains('has-photo')||!surface.classList.contains('media-banner')&&!surface.classList.contains('media-side'))return;
 const layout=MEDIA_LAYOUT.decide({scope:'foto',imageType:img.dataset.imageType,
  imageLayout:img.dataset.imageLayout,aspectRatio:img.naturalWidth/img.naturalHeight});
 surface.classList.toggle('media-banner',layout==='banner');
 surface.classList.toggle('media-side',layout==='side');
 const card=img.closest('.event-card');
 if(card){card.classList.toggle('media-banner',layout==='banner');card.classList.toggle('media-side',layout==='side')}
},true);
// Foto rota: ilustración compatible -> serigrafía ONDA -> tarjeta tipográfica.
// Respaldo automático: si una foto no carga, o carga como un cuadrito vacío, la tarjeta pasa sola
// a la genérica del tipo, después a la de ONDA y al final a un mosaico ONDA hecho con CSS. Nunca queda en blanco.
document.addEventListener('load',ev=>{
 const img=ev.target;
 if(img?.classList?.contains('event-art-img')&&img.naturalWidth>0&&img.naturalWidth<40&&img.naturalHeight<40)img.dispatchEvent(new Event('error'));
},true);
document.addEventListener('error',ev=>{
 const img=ev.target;
 if(!img?.classList?.contains('event-art-img'))return;
 const choices=[
  {src:img.dataset.fallbackSrc,kind:img.dataset.fallbackKind,caption:img.dataset.fallbackCaption,credit:img.dataset.fallbackCredit},
  {src:img.dataset.secondSrc,kind:img.dataset.secondKind,caption:img.dataset.secondCaption,credit:img.dataset.secondCredit},
  {src:img.dataset.finalSrc,kind:'identidad',caption:T('Portada ONDA · no es el afiche oficial')}
 ];
 let step=Number(img.dataset.backupStage||0);
 while(step<choices.length){
  const next=choices[step++];
  if(!next.src||next.src===img.getAttribute('src'))continue;
  img.dataset.backupStage=String(step);
  img.classList.remove('onda-photo');
  img.parentElement?.classList.remove('has-photo','has-poster','media-banner','media-side');
  img.closest('.event-card')?.classList.remove('has-poster','media-banner','media-side');
  const set=img.dataset.sizes?artSrcset(next.src):'';
  if(set){img.srcset=set;img.sizes=img.dataset.sizes}else{img.removeAttribute('srcset');img.removeAttribute('sizes')}
  img.src=next.src;
  img.alt=T(next.kind==='identidad'?'Identidad ONDA; no representa el evento.':'Imagen ilustrativa, no fotografía del evento.');
  const badge=img.parentElement?.querySelector('.visual-disclaimer');
  if(badge)badge.remove();
  const credit=img.parentElement?.querySelector('.card-credit');
  if(credit){if(next.credit)credit.textContent=next.credit;else credit.remove()}
  const caption=img.parentElement?.querySelector('figcaption');
  if(caption)caption.textContent=next.caption||'Portada ONDA';
  return;
 }
 const tile=document.createElement('span');
 tile.className='editorial-cover brand-cover fb-01';
 tile.setAttribute('role','img');tile.setAttribute('aria-label',T('Identidad ONDA; no representa el evento'));
 tile.innerHTML='<span class="brand-lettering" aria-hidden="true">ONDA</span>';
 img.replaceWith(tile);
},true);
start();
// Mantener vigente la vista aunque el usuario deje ONDA abierta toda la noche.
setInterval(refreshTimeSensitiveUI, 60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshTimeSensitiveUI()});
window.addEventListener('pageshow',refreshTimeSensitiveUI);
window.addEventListener('focus',refreshTimeSensitiveUI);

// Actualizar cambios en fichas sin recargar HTML; no repetir solicitudes excesivas.
setInterval(refreshCatalog,15*60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCatalog()});

/* Medición (Google Tag Manager): eventos propios en dataLayer. No se envían datos personales. */
document.addEventListener('click',ev=>{
 const t=ev.target instanceof Element?ev.target:null;if(!t)return;
 const push=o=>{try{const n=o.event;delete o.event;if(typeof gtag==='function')gtag('event',n,o)}catch(_){}};
 const idOf=el=>{const h=el.closest('[data-id]');return h?h.getAttribute('data-id'):''};
 const detail=t.closest('.detail-btn');if(detail){push({event:'onda_ficha_abierta',event_id:idOf(detail)});return}
 const ticket=t.closest('.ticket-cta');if(ticket){let host='';try{host=new URL(ticket.href).hostname}catch(_){}push({event:'onda_clic_entrada',event_id:idOf(ticket),destino:host});return}
 const wa=t.closest('.wa-cta');if(wa){push({event:'onda_whatsapp_compartir',event_id:idOf(wa)});return}
 const cal=t.closest('.cal-cta');if(cal){push({event:'onda_agregar_calendario',event_id:idOf(cal),destino:cal.dataset.cal||''})}
});
// En la vista previa (githack) las guías y especiales no existen: esos accesos abren las páginas publicadas.
if(/(^|\.)githack\.com$/.test(location.hostname))document.querySelectorAll('a[href^="/"]').forEach(a=>{a.href='https://enonda.app'+a.getAttribute('href')});
// Día o noche: sigue la hora de Uruguay; el botón permite cambiarlo a mano y se recuerda en el teléfono.
(()=>{const b=document.getElementById('modoBtn'),root=document.documentElement;if(!b||!window.ondaModoHora)return;
 const pintar=()=>{const noche=root.dataset.radio==='noche',label=T(noche?'Modo día':'Modo noche');b.setAttribute('aria-label',label);b.title=label;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',noche?'#101a2d':'#FAF7EF')};
 b.addEventListener('click',()=>{const nuevo=root.dataset.radio==='noche'?'dia':'noche';root.dataset.radio=nuevo;try{nuevo===ondaModoHora()?localStorage.removeItem('onda-modo'):localStorage.setItem('onda-modo',nuevo)}catch(e){}pintar()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;let m;try{m=localStorage.getItem('onda-modo')}catch(e){}root.dataset.radio=m==='dia'||m==='noche'?m:ondaModoHora();pintar()});
 pintar()})();
// Las teclas se hunden como las de una radio y abren su página en el mismo toque; la rayita late mientras carga.
(()=>{const teclas=document.querySelector('.teclas');if(!teclas)return;
 let soltar=0;const arriba=()=>{clearTimeout(soltar);teclas.querySelectorAll('.hundida').forEach(k=>k.classList.remove('hundida'))};
 teclas.addEventListener('click',ev=>{const a=ev.target.closest('a');if(!a||ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;arriba();a.classList.add('hundida');soltar=setTimeout(arriba,8000)});
 // Se adelantan las páginas de las teclas cuando el teléfono está libre (pesan poco), salvo con ahorro de datos.
 if(!navigator.connection?.saveData)(window.requestIdleCallback||(f=>setTimeout(f,2000)))(()=>teclas.querySelectorAll('a[href^="/"]').forEach(a=>{const l=document.createElement('link');l.rel='prefetch';l.href=a.getAttribute('href');document.head.append(l)}));
 // Al volver atrás la tecla vuelve a su lugar.
 addEventListener('pageshow',arriba)})();
// Especiales de temporada en la portada: cada acceso se oculta solo después de su fecha (data-hasta, hora de Uruguay).
(function(){const hoy=uyToday();let quedan=0;document.querySelectorAll('.especial[data-hasta]').forEach(a=>{if(a.dataset.hasta<hoy)a.hidden=true;else quedan++});document.querySelectorAll('.mobile-menu-especial[data-hasta]').forEach(a=>{if(a.dataset.hasta<hoy)a.hidden=true});const s=$('especiales');if(s&&!quedan)s.hidden=true;
// Menú del celular: se cierra al elegir una opción o al tocar fuera.
const m=document.querySelector('.mobile-menu');if(m){m.addEventListener('click',e=>{if(e.target.closest('a'))m.open=false});document.addEventListener('click',e=>{if(m.open&&!m.contains(e.target))m.open=false})}})();
