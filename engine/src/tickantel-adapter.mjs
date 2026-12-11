// ONDA Lab · Tickantel (tickantel.com.uy), lectura de metadatos públicos.
// robots.txt de Tickantel permite rastrear todo salvo /admin, /cms y /api (verificado 2026-12-11).
// Se lee solo el sitemap público de espectáculos y la meta descripción de cada ficha.
// No se copian textos promocionales: solo título, fecha, sala, precio desde y enlace.
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
export const decode=s=>String(s??'').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>k[0]==='#'?String.fromCodePoint(k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1))):(ENT[k.toLowerCase()]??m));
const fold=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

// Salas y lugares del departamento de Maldonado → ciudad publicada en ONDA.
// Cualquier sala que no esté acá se descarta (Tickantel es mayormente Montevideo).
export const VENUES=[
  [/cantegril/,'Punta del Este'],[/centro de convenciones/,'Punta del Este'],[/conrad|enjoy punta/,'Punta del Este'],
  [/narakan/,'Punta del Este'],[/open park/,'Punta del Este'],[/punta shopping/,'Punta del Este'],[/casa vilaro/,'Punta del Este'],
  [/punta del este/,'Punta del Este'],[/medio y medio|punta ballena|casapueblo/,'Punta Ballena'],
  [/argentino hotel|hotel argentino|piriapolis|espacio miramar/,'Piriápolis'],[/la barra/,'La Barra'],[/manantiales/,'Manantiales'],
  [/jose ignacio/,'José Ignacio'],[/garzon/,'Garzón'],[/san carlos/,'San Carlos'],[/pan de azucar/,'Pan de Azúcar'],[/aigua/,'Aiguá'],
  [/casa de la cultura de maldonado|teatro de maldonado|\bmaca\b|maldonado/,'Maldonado']];
export function venueCity(venue){const v=fold(venue);for(const [re,city] of VENUES)if(re.test(v))return city;return null}

export function parseSitemap(xml){
  return [...new Set([...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m=>decode(m[1])))]
    .filter(u=>{try{const x=new URL(u);return x.protocol==='https:'&&x.hostname==='tickantel.com.uy'&&/^\/ng\/espectaculo\/\d+\/[a-z0-9-]+\/?$/.test(x.pathname)}catch{return false}});
}
function meta(html,key){
  for(const m of String(html).matchAll(/<meta\b[^>]*>/gi)){
    const tag=m[0];const k=(tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)||[])[1];
    if(k&&k.toLowerCase()===key){const c=tag.match(/\bcontent\s*=\s*"([^"]*)"/i)||tag.match(/\bcontent\s*=\s*'([^']*)'/i);return c?decode(c[1]).trim():null}
  }
  return null;
}
const iso=d=>{const [dd,mm,yy]=d.split('/');return `${yy}-${mm}-${dd}`};
const SPORT=/\b(vs|lub|afe|rugby|marat[oó]n|torneo|copa|carrera|f[uú]tbol|b[aá]squet|sevens)\b/i;
const MUSIC=/\b(concierto|festival|banda|en vivo|tour|gira|orquesta|filarm[oó]nica|cantante|dj)\b/i;
const STAGE=/\b(teatro|obra|danza|ballet|comedia|stand.?up|muestra|museo|circo|magia)\b/i;
export function guessCategory(title){if(SPORT.test(title))return 'Deporte';if(STAGE.test(title))return 'Cultura';if(MUSIC.test(title))return 'Música';return 'Cultura'}

export function parseTickantelPage(html,url,ctx){
  const ogTitle=meta(html,'og:title')||(String(html).match(/<title>([^<]*)<\/title>/i)||[])[1]||'';
  const title=decode(ogTitle).replace(/\s*\|\s*Tickantel\s*$/i,'').trim();
  const desc=meta(html,'description')||meta(html,'og:description')||'';
  if(!title||!desc)return {skip:'sin metadatos'};
  let m=desc.match(/\bdel\s+(\d{2}\/\d{2}\/\d{4})\s+al\s+(\d{2}\/\d{2}\/\d{4})\s+en\s+(.+?)(?:\.\s+Entradas|\.\s|\.$|$)/i);
  let date,endDate,venue;
  if(m){date=iso(m[1]);endDate=iso(m[2]);venue=m[3]}
  else{m=desc.match(/(\d{2}\/\d{2}\/\d{4})\s+en\s+(.+?)(?:\.\s+Entradas|\.\s|\.$|$)/i);if(!m)return {skip:'sin fecha en la ficha'};date=endDate=iso(m[1]);venue=m[2]}
  venue=venue.trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||endDate<date)return {skip:'fecha inválida'};
  const city=venueCity(venue);
  if(!city)return {skip:'fuera de Maldonado',venue};
  const p=desc.match(/desde\s*\$\s*([\d.]+)/i);
  const amount=p?Number(p[1].replace(/\./g,'')):null;
  const id=(new URL(url).pathname.match(/\/espectaculo\/(\d+)\//)||[])[1];
  return {candidate:{sourceId:ctx.sourceId,sourceName:ctx.sourceName,sourceItemId:'tickantel-'+id,sourceUrl:url,title,
    date,endDate,time:null,endTime:null,place:venue,city,category:guessCategory(title),kind:'evento',
    tags:['tickantel'],ticketUrl:url,ticketera:'Tickantel',
    cost:amount?`Desde UYU ${amount.toLocaleString('es-UY')}`:'Consultar en Tickantel',priceTier:amount?'pago':'consultar',
    priceAmount:amount,priceCurrency:amount?'UYU':null,priceCheckedAt:ctx.now?.slice(0,10)??null,
    description:`Entradas en Tickantel para ${venue}.`,
    note:'Fecha, sala y precio según la ficha pública de Tickantel. Confirmá horario y disponibilidad al comprar.',
    confidence:'B',sourceVerification:'ticketera-meta-publica',
    evidence:[{field:'date',text:date,origin:'meta descripción de la ficha'},{field:'place',text:venue,origin:'meta descripción de la ficha'}]}};
}
