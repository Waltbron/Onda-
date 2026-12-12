// ONDA Lab · compartir cada plan por WhatsApp con link permanente a su ficha.
(function(root){
  'use strict';
  function permalink(pageUrl,id){
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/.test(String(id||'')))throw Error('ID de plan inválido');
    const u=new URL(pageUrl);
    if(!['https:','http:'].includes(u.protocol))throw Error('URL base inválida');
    // Cada plan tiene su propia página /e/<id>/ con vista previa (imagen y texto) para WhatsApp y redes.
    return new URL('/e/'+id+'/',u.origin).href;
  }
  function directions(e){
    const base=[e.address||e.place||'',e.address?'':(e.city||'')].filter(Boolean).join(', ');
    const place=/uruguay\s*$/i.test(base)?base:[base,'Uruguay'].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place);
  }
  function message(e,pageUrl){
    const date=String(e.date||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Evento sin fecha concreta');
    const [year,month,day]=date.split('-');
    const time=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?' a las '+e.time+' h':'';
    const place=[e.place||e.city||'',e.city&&e.place!==e.city?e.city:''].filter(Boolean).join(' · ');
    return [
      '✨ Mirá este plan en ONDA',
      '*'+String(e.title||'Plan en el Este').trim()+'*',
      '📅 '+day+'/'+month+'/'+year+time,
      '📍 '+place,
      e.cost?'🎟️ '+String(e.cost).trim():'',
      // El enlace a ONDA va primero: WhatsApp arma la vista previa con el primer enlace del mensaje.
      '🔗 '+permalink(pageUrl,e.id),
      '🗺️ Cómo llegar: '+directions(e),
      'Confirmá horarios, entradas y cambios con el organizador.'
    ].filter(Boolean).join('\n');
  }
  // api.whatsapp.com y no wa.me: al redirigir, wa.me rompe los emojis y en Android llegan como signos de pregunta.
  const WA_SEND='https://api.whatsapp.com/send?text=';
  function whatsapp(e,pageUrl){
    return WA_SEND+encodeURIComponent(message(e,pageUrl));
  }
  const PLAN_ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,159}$/;
  function shortlistIds(values){
    return [...new Set(values.filter(v=>PLAN_ID.test(v)))].slice(0,3);
  }
  function shortlistFromUrl(pageUrl){
    return shortlistIds((new URL(pageUrl).searchParams.get('planes')||'').slice(0,483).split(','));
  }
  function shortlistUrl(pageUrl,ids){
    const base=new URL(pageUrl);
    if(!['https:','http:'].includes(base.protocol))throw Error('URL base inválida');
    const plans=shortlistIds(ids);
    if(!plans.length)throw Error('La selección necesita al menos un plan');
    const u=new URL('/',base.origin);
    u.searchParams.set('planes',plans.join(','));
    u.hash='plan-del-grupo';
    return u.href;
  }
  function shortlistWhatsApp(pageUrl,rows){
    const ids=shortlistIds(rows.map(row=>row.id));
    const safeLine=x=>String(x??'').replace(/\s+/g,' ').trim();
    const lines=ids.map((id,i)=>{
      const row=rows.find(e=>e.id===id);
      const title=(i+1)+'. '+safeLine(row.title||'Plan en el Este');
      const details=[row.when,row.where,row.price].map(safeLine).filter(Boolean).join(' · ');
      return [title,details,permalink(pageUrl,id)].filter(Boolean).join('\n');
    });
    const title=ids.length===1?'Un plan para compartir · ONDA':'Ideas para salir · ONDA';
    const finish=ids.length===1?'¿Te prendés?':'Respondan '+ids.map((_,i)=>i+1).join(' o ')+' en el grupo.';
    return WA_SEND+encodeURIComponent([title,...lines,finish].join('\n\n'));
  }
  root.ONDAShare=Object.freeze({permalink,directions,message,whatsapp,shortlistFromUrl,shortlistUrl,shortlistWhatsApp});
})(globalThis);
