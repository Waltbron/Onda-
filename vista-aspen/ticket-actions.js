// ONDA · Acceso directo sin simular disponibilidad ni reservar por el usuario.
// Fuente de verdad: URL oficial documentada en la ficha. No consulta ticketera ni cuenta personal.
(function(root){
 'use strict';
 const T=(s,v)=>{const d=root.ONDA_I18N&&root.ONDA_I18N.t;const r=d&&d[s]!=null?d[s]:s;return v?String(r).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m):r};
 const generic=new Set(['','/','/evento','/eventos','/inscripciones','/inscripcion','/register','/registro','/reservas','/tickets','/entradas','/checkout','/comprar']);
 const parse=raw=>{
  try{const u=new URL(String(raw||''));if(u.protocol!=='https:'||u.username||u.password||!u.hostname)return null;
   return u;}catch{return null}
 };
 function access(e){
  const source=parse(e?.sourceUrl),ticket=parse(e?.ticketUrl);
  // Una portada de ticketera NO es un enlace de compra a la ficha.
  const path=ticket?.pathname.replace(/\/+$/,'').toLowerCase()||'';
  // Dos excepciones constatadas en fuentes oficiales: el sitio identifica de forma unívoca
  // a GFNY Punta del Este y la página de Recorre inscribe a toda la serie, no a una etapa.
  const dedicatedGFNY=ticket?.hostname==='puntadeleste.gfny.com'&&path==='/register'&&/\bgfny\b/i.test(e.title||'');
  const seriesRegistration=ticket?.hostname==='recorremaldonado.com'&&path==='/inscripciones'&&/recorre maldonado/i.test(e.title||'');
  const direct=!!ticket&&(seriesRegistration||dedicatedGFNY||(!generic.has(path)&&path.length>1));
  const url=direct?ticket.href:source?.href||null;
  const ticketSource=direct ? (ticket.hostname.includes('redtickets')?'RedTickets':ticket.hostname.includes('passline')?'Passline':ticket.hostname==='entradas.macamuseo.org'?'MACA':ticket.hostname.includes('lolograste')?'Lo Lograste':e.ticketera||e.ticketingPlatform||T('Sitio oficial')) : null;
  const action=T(seriesRegistration?'Inscribirme a la serie':direct ? (e.priceTier==='gratis'?'Reservar':e.category==='Deporte'?'Inscribirme':'Ver entradas') : 'Fuente oficial');
  return Object.freeze({url,hasDirectTicket:direct,scope:seriesRegistration?'serie':direct?'evento':'fuente',label:action+' ↗',ticketSource,sourceUrl:source?.href||null});
 }
 root.ONDATickets=Object.freeze({access,parse});
})(globalThis);
