// ONDA Lab · compartir cada plan por WhatsApp con link permanente a su ficha.
(function(root){
  'use strict';
  const T=(s,v)=>{const d=root.ONDA_I18N&&root.ONDA_I18N.t;const r=d&&d[s]!=null?d[s]:s;return v?String(r).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m):r};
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
  // Cómo llegar en ómnibus con AhiVoy (formato que pasó Estéfano, de AhiVoy, el 19/12/2026):
  // https://ahivoy.uy/s/ir?d=<lat,lng>&dn=<nombre>&via=onda. Abre la app y calcula el viaje.
  // Solo para lugares con coordenadas revisadas a mano (código plus del lugar en Google Maps, 20/12/2026).
  // Sin coordenadas no hay botón: mejor nada que mandar a alguien a otro lado.
  const LUGARES=[
    {test:/cantegril/,ciudad:/punta del este/,lat:-34.92469,lng:-54.94564,nombre:'Cine Teatro Cantegril'},
    {test:/jean clevers/,ciudad:/punta del este/,lat:-34.93969,lng:-54.93681,nombre:'Jean Clevers Parque Hotel'},
    {test:/centro de convenciones/,ciudad:/punta del este/,lat:-34.91944,lng:-54.92156,nombre:'Centro de Convenciones de Punta del Este'},
    {test:/^medio y medio$/,ciudad:/punta ballena/,lat:-34.88819,lng:-55.04181,nombre:'Medio y Medio'},
    {test:/argentino hotel|hotel argentino/,ciudad:/piriapolis/,lat:-34.86344,lng:-55.27906,nombre:'Argentino Hotel'}
  ];
  const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function busPlace(e){
    const place=plain(e&&e.place),city=plain(e&&e.city);
    if(!place)return null;
    return LUGARES.find(l=>l.test.test(place)&&l.ciudad.test(city))||null;
  }
  function bus(e){
    const l=busPlace(e);if(!l)return '';
    return 'https://ahivoy.uy/s/ir?d='+l.lat.toFixed(5)+','+l.lng.toFixed(5)+'&dn='+encodeURIComponent(l.nombre)+'&via=onda';
  }
  function message(e,pageUrl){
    const date=String(e.date||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Evento sin fecha concreta');
    const [year,month,day]=date.split('-');
    const time=/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')?T(' a las {t} h',{t:e.time}):'';
    const place=[e.place||e.city||'',e.city&&e.place!==e.city?e.city:''].filter(Boolean).join(' · ');
    return [
      T('✨ Mirá este plan en ONDA'),
      '*'+String(e.title||T('Plan en el Este')).trim()+'*',
      '📅 '+(/^\d{4}-\d{2}-\d{2}$/.test(e.endDate||'')&&e.endDate>date&&(!time||Date.parse(e.endDate)-Date.parse(date)>86400000)?T('del {a} al {b}',{a:day+'/'+month,b:e.endDate.slice(8,10)+'/'+e.endDate.slice(5,7)+'/'+e.endDate.slice(0,4)}):day+'/'+month+'/'+year+time),
      '📍 '+place,
      e.cost?'🎟️ '+String(e.cost).trim():'',
      // El enlace a ONDA va primero: WhatsApp arma la vista previa con el primer enlace del mensaje.
      '🔗 '+permalink(pageUrl,e.id),
      T('🗺️ Cómo llegar: ')+directions(e),
      T('Confirmá horarios, entradas y cambios con el organizador.')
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
    // La selección vuelve a la portada en el idioma en que se armó (/en/, /pt/ o la de español).
    const u=new URL((/^\/(en|pt)\//.exec(base.pathname)||['/'])[0],base.origin);
    u.searchParams.set('planes',plans.join(','));
    u.hash='plan-del-grupo';
    return u.href;
  }
  function shortlistWhatsApp(pageUrl,rows){
    const ids=shortlistIds(rows.map(row=>row.id));
    const safeLine=x=>String(x??'').replace(/\s+/g,' ').trim();
    const lines=ids.map((id,i)=>{
      const row=rows.find(e=>e.id===id);
      const title=(i+1)+'. '+safeLine(row.title||T('Plan en el Este'));
      const details=[row.when,row.where,row.price].map(safeLine).filter(Boolean).join(' · ');
      return [title,details,permalink(pageUrl,id)].filter(Boolean).join('\n');
    });
    const title=T(ids.length===1?'Un plan para compartir · ONDA':'Ideas para salir · ONDA');
    const finish=ids.length===1?T('¿Te prendés?'):T('Respondan {n} en el grupo.',{n:ids.map((_,i)=>i+1).join(T(' o '))});
    return WA_SEND+encodeURIComponent([title,...lines,finish].join('\n\n'));
  }

  // Agregar al calendario: archivo .ics (iPhone, Mac, Outlook, Samsung) y enlace de Google Calendar.
  // Sin cuentas ni servidores. Uruguay usa UTC-3 todo el año: las horas se guardan en UTC.
  const HHMM=/^([01]\d|2[0-3]):[0-5]\d$/;
  function calendarRange(e){
    const date=String(e.date||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Evento sin fecha concreta');
    const last=/^\d{4}-\d{2}-\d{2}$/.test(e.endDate||'')&&e.endDate>date?e.endDate:date;
    const ymd=s=>s.split('-').map(Number);
    const at=(d,t)=>{const [y,m,dd]=ymd(d),[h,mi]=(t||'00:00').split(':').map(Number);return Date.UTC(y,m-1,dd,h+3,mi)};
    const allDay=()=>{const [y,m,d]=ymd(date),[y2,m2,d2]=ymd(last);return {allDay:true,start:Date.UTC(y,m-1,d),end:Date.UTC(y2,m2-1,d2+1)}};
    if(!HHMM.test(e.time||''))return allDay();
    const start=at(date,e.time);
    let end=null;
    if(HHMM.test(e.endTime||'')){end=at(last,e.endTime);if(end<=start)end+=86400000}
    else if(last===date)end=start+2*3600000;
    // Varios días (feria, festival, exposición): se agenda como días completos, con el horario en la nota.
    if(end===null||end-start>86400000)return allDay();
    return {allDay:false,start,end};
  }
  const pad=n=>String(n).padStart(2,'0');
  const stampDay=ms=>{const d=new Date(ms);return d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())};
  const stampUtc=ms=>{const d=new Date(ms);return stampDay(ms)+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+'00Z'};
  function calendarPlace(e){
    const place=String(e.place||'').trim(),address=String(e.address||'').trim();
    if(address)return address.toLowerCase().includes(place.toLowerCase())?address:[place,address].filter(Boolean).join(', ');
    return [place,e.city&&e.city!==place?e.city:'','Uruguay'].filter(Boolean).join(', ');
  }
  function calendarNotes(e,pageUrl,range){
    const hours=HHMM.test(e.time||'')?'Horario: '+e.time+(HHMM.test(e.endTime||'')?' a '+e.endTime:'')+' h':'Horario a confirmar';
    return [
      String(e.description||'').replace(/\s+/g,' ').trim(),
      range.allDay?hours:'',
      e.cost?'Precio: '+String(e.cost).trim():'',
      'Ficha en ONDA: '+permalink(pageUrl,e.id),
      'Confirmá horario y entradas con el organizador antes de salir.'
    ].filter(Boolean).join('\n');
  }
  function calendarGoogle(e,pageUrl){
    const r=calendarRange(e);
    const dates=r.allDay?stampDay(r.start)+'/'+stampDay(r.end):stampUtc(r.start)+'/'+stampUtc(r.end);
    const u=new URL('https://calendar.google.com/calendar/render');
    u.searchParams.set('action','TEMPLATE');
    u.searchParams.set('text',String(e.title||'Plan en el Este').trim());
    u.searchParams.set('dates',dates);
    u.searchParams.set('details',calendarNotes(e,pageUrl,r));
    u.searchParams.set('location',calendarPlace(e));
    u.searchParams.set('ctz','America/Montevideo');
    return u.href;
  }
  // Texto iCalendar (RFC 5545): líneas CRLF de hasta 75 bytes, comas, punto y coma y saltos escapados.
  function icsText(v){return String(v??'').replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
  function fold(line){
    const out=[];let cur='',bytes=0;
    for(const ch of line){
      const c=ch.codePointAt(0),n=c<0x80?1:c<0x800?2:c<0x10000?3:4;
      if(bytes+n>(out.length?74:75)){out.push(cur);cur='';bytes=0}
      cur+=ch;bytes+=n;
    }
    out.push(cur);return out.join('\r\n ');
  }
  function calendarEvent(e,pageUrl){
    const r=calendarRange(e),url=permalink(pageUrl,e.id);
    const checked=/^\d{4}-\d{2}-\d{2}$/.test(e.checkedAt||'')?e.checkedAt:e.date;
    return [
      'BEGIN:VEVENT',
      'UID:'+e.id+'@enonda.app',
      'DTSTAMP:'+checked.replace(/-/g,'')+'T120000Z',
      r.allDay?'DTSTART;VALUE=DATE:'+stampDay(r.start):'DTSTART:'+stampUtc(r.start),
      r.allDay?'DTEND;VALUE=DATE:'+stampDay(r.end):'DTEND:'+stampUtc(r.end),
      'SUMMARY:'+icsText(String(e.title||'Plan en el Este').trim()),
      'LOCATION:'+icsText(calendarPlace(e)),
      'DESCRIPTION:'+icsText(calendarNotes(e,pageUrl,r)),
      'URL:'+url,
      e.status==='cancelado'?'STATUS:CANCELLED':'STATUS:CONFIRMED',
      'END:VEVENT'
    ];
  }
  const ICS_HEAD=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ONDA//Agenda del Este//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  const icsFile=lines=>lines.map(fold).join('\r\n')+'\r\n';
  function calendarIcs(e,pageUrl){return icsFile([...ICS_HEAD,...calendarEvent(e,pageUrl),'END:VCALENDAR'])}
  // El .ics de cada plan se publica junto a su ficha: /e/<id>/calendario.ics
  function calendarFile(pageUrl,id){return permalink(pageUrl,id)+'calendario.ics'}

  // Seguir este lugar: un calendario suscripto por lugar (/lugar/<slug>.ics) con todos sus planes próximos.
  // El celular lo vuelve a leer solo, así los planes nuevos del lugar aparecen sin hacer nada. Sin cuentas ni servidores.
  // Solo lugares fijos que se repiten en la agenda; el texto del lugar en cada plan varía, por eso cada uno tiene su patrón.
  const VENUES=[
    ['medio-y-medio','Medio y Medio',/^medio y medio\b/i],
    ['cantegril','Cine Teatro Cantegril',/cantegril/i],
    ['maca','MACA',/\bmaca\b|atchugarry/i],
    ['centro-de-convenciones','Centro de Convenciones de Punta del Este',/centro de convenciones/i],
    ['pueblo-narakan','Pueblo Narakan',/narakan/i],
    ['open-park','Open Park',/^open park\b/i],
    ['narbona','Narbona',/^narbona\b/i],
    ['sala-maldonado','Sala Maldonado',/^sala maldonado\b/i],
    ['jean-clevers','Jean Clevers Parque Hotel',/jean clevers/i],
    ['argentino-hotel','Argentino Hotel',/^argentino hotel\b/i],
    ['medellin-polo-club','Medellín Polo Club',/medell[ií]n polo/i],
    ['liga-de-fomento','Liga de Fomento de Punta del Este',/liga de fomento/i],
    ['puerto-punta-del-este','Puerto de Punta del Este',/^puerto de punta del este\b/i],
    ['casa-trompo','Casa Trompo Club de Teatro',/casa trompo/i],
    ['roll-and-rock','Roll and Rock Beach House',/roll (and|&) rock/i],
    ['pueblo-gaucho','Pueblo Gaucho',/pueblo gaucho/i],
    ['sala-benito-stern','Sala Benito Stern',/benito stern/i],
    ['cedemcar','CEDEMCAR',/cedemcar|ce\.de\.m\.car/i],
    ['museo-ralli','Museo Ralli',/museo ralli/i],
    ['museo-mazzoni','Museo Regional Francisco Mazzoni',/mazzoni/i],
    ['sala-waldemar-bonilla','Sala Waldemar Bonilla',/waldemar bonilla/i],
    ['azotea-de-haedo','Azotea de Haedo',/azotea de haedo/i],
    ['cipriani','Cipriani',/^cipriani\b/i],
    ['vik','VIK',/\bvik\b/i],
    ['lotus-club','Lotus Club',/^lotus\b/i],
    ['amici','Amici Punta Ballena',/^amici\b/i],
    ['big-bang','Big Bang Nature Stays',/big bang nature/i],
    ['ferona','Ferona',/^ferona\b/i],
    ['huma-rooftop','HUMA Rooftop',/^huma rooftop\b/i],
    ['aguaverde','Aguaverde Wine Lodge',/aguaverde/i],
    ['soho','Soho',/^soho\b/i],
    ['104','104',/^104\b/i]
  ];
  function venueOf(e){
    const place=String(e&&e.place||'');
    const v=place&&VENUES.find(x=>x[2].test(place));
    return v?{slug:v[0],name:v[1]}:null;
  }
  function venues(){return VENUES.map(([slug,name])=>({slug,name}))}
  function venueFeed(pageUrl,slug){
    if(!VENUES.some(v=>v[0]===slug))throw Error('Lugar desconocido');
    return new URL('/lugar/'+slug+'.ics',new URL(pageUrl).origin).href;
  }
  // webcal:// abre la suscripción en iPhone, Mac y Outlook; Google la recibe en su página de "Agregar calendario".
  function venueWebcal(pageUrl,slug){return venueFeed(pageUrl,slug).replace(/^https?:/,'webcal:')}
  function venueGoogle(pageUrl,slug){return 'https://calendar.google.com/calendar/render?cid='+encodeURIComponent(venueWebcal(pageUrl,slug))}
  function venueIcs(slug,events,pageUrl){
    const v=VENUES.find(x=>x[0]===slug);
    if(!v)throw Error('Lugar desconocido');
    const name='ONDA · '+v[1];
    return icsFile([...ICS_HEAD,
      'X-WR-CALNAME:'+icsText(name),
      'X-WR-CALDESC:'+icsText('Planes de '+v[1]+' en ONDA, la agenda del Este. Se actualiza solo.'),
      'X-WR-TIMEZONE:America/Montevideo',
      'REFRESH-INTERVAL;VALUE=DURATION:PT12H','X-PUBLISHED-TTL:PT12H',
      ...events.flatMap(e=>calendarEvent(e,pageUrl)),
      'END:VCALENDAR']);
  }
  root.ONDAShare=Object.freeze({permalink,directions,bus,message,whatsapp,shortlistFromUrl,shortlistUrl,shortlistWhatsApp,calendarRange,calendarGoogle,calendarIcs,calendarFile,venueOf,venues,venueFeed,venueWebcal,venueGoogle,venueIcs});
})(globalThis);
