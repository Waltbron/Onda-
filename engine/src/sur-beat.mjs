// Sur Beat se alimenta de ONDA: de la agenda publicada toma las fiestas electrónicas del Este.
// Corre en cada deploy (también el diario de las 00:10), así Sur Beat se actualiza solo, sin Claude y sin costo.
// Para sumar o sacar una fiesta a mano: data/sur-beat-curado.json (ids, marcas y artistas).
export const fold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const SI=/\b(dj|djs|b2b|techno|tech house|house|afro house|melodic|electronica|electronic|rave|open air|minimal|progressive|trance)\b/;
const NO=/\b(cumbia|cuarteto|reggaeton|karaoke|k onga|plena|murga|tango|folclore|tributo|matine|infantil|ninos|candombe)\b/;
export function esElectronica(e,curado={}){
  if((curado.excluir||[]).includes(e.id))return false;
  if((curado.incluir||[]).includes(e.id))return true;
  if(!['Fiestas','Música'].includes(e.category))return false;
  const t=' '+fold([e.title,e.description,(e.tags||[]).join(' '),e.place].join(' '))+' ';
  if(NO.test(t))return false;
  if(SI.test(t))return true;
  return (curado.marcas||[]).some(m=>t.includes(' '+fold(m)+' '));
}
// sunset: de 12 a 20 h; after: de 5 a 12 h; noche: el resto. Sin hora, sin momento.
export function parteDe(time){
  if(!/^\d{2}:\d{2}$/.test(time||''))return null;
  const h=Number(time.slice(0,2));
  return h>=5&&h<12?'after':h>=12&&h<20?'sunset':'noche';
}
// Sur Beat conserva su criterio para la hora de relleno de las ticketeras.
const horaDe=e=>e.time||(e.horaPorConfirmar?'23:59':null);
export function fiestasSurBeat(eventos,{curado={},desde,base=''}={}){
  return eventos
    .filter(e=>(e.endDate||e.date)>=desde&&esElectronica(e,curado))
    .sort((a,b)=>(a.date+(horaDe(a)||'99')).localeCompare(b.date+(horaDe(b)||'99')))
    .map(e=>({id:e.id,title:e.title,date:e.date,time:horaDe(e),parte:parteDe(horaDe(e)),city:e.city,
      place:e.place||null,
      description:e.description||null,cost:e.cost||null,ticketUrl:e.ticketUrl||null,sourceName:e.sourceName||null,
      sourceUrl:e.sourceUrl||null,checkedAt:e.checkedAt||null,note:e.note||null,ondaUrl:`${base}/e/${encodeURIComponent(e.id)}/`}));
}
