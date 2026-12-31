// Las tres «estaciones» de la portada (Medio y Medio, Candlelight y La playa hoy) comparten con ella la
// cabecera, las teclas y el modo día/noche («Sintonía editorial»). Cada una conserva su color y su portada.
export const ESTACIONES = [
  {id: 'pl', kind: 'playa', slug: 'playas-punta-del-este', label: {es: 'La playa hoy', en: 'The beach today', pt: 'A praia hoje'}},
  {id: 'mm', kind: 'medio-y-medio', slug: 'festival-medio-y-medio-punta-ballena', label: {es: 'Medio y Medio', en: 'Medio y Medio', pt: 'Medio y Medio'}},
  {id: 'cl', kind: 'candlelight', slug: 'candlelight-punta-del-este', label: {es: 'Candlelight', en: 'Candlelight', pt: 'Candlelight'}},
];
export const estacionDe = kind => ESTACIONES.find(x => x.kind === kind);
const TX = {es: {accesos: 'Accesos', agenda: 'Agenda', dia: 'Modo día', noche: 'Modo noche'},
  en: {accesos: 'Shortcuts', agenda: 'Calendar', dia: 'Day mode', noche: 'Night mode'},
  pt: {accesos: 'Atalhos', agenda: 'Agenda', dia: 'Modo dia', noche: 'Modo noite'}};

// Modo antes de pintar (sin parpadeo), con la misma preferencia guardada que la portada: 'onda-modo'.
const MODO = `<script>window.ondaModoHora=function(){var h=+new Intl.DateTimeFormat('en-US',{timeZone:'America/Montevideo',hour:'2-digit',hourCycle:'h23'}).format(new Date());return h>=7&&h<20?'dia':'noche'};(function(){var r=document.documentElement;function guardado(){var m;try{m=localStorage.getItem('onda-modo')}catch(e){}return m==='dia'||m==='noche'?m:ondaModoHora()}r.dataset.radio=guardado();document.addEventListener('DOMContentLoaded',function(){var b=document.getElementById('modoBtn'),t=document.querySelector('meta[name="theme-color"]');function p(){var n=r.dataset.radio==='noche',l=b.getAttribute(n?'data-dia':'data-noche');b.setAttribute('aria-label',l);b.title=l;if(t)t.content=n?'#101a2d':'#FAF7EF'}if(!b)return;b.addEventListener('click',function(){var n=r.dataset.radio==='noche'?'dia':'noche';r.dataset.radio=n;try{n===ondaModoHora()?localStorage.removeItem('onda-modo'):localStorage.setItem('onda-modo',n)}catch(e){}p()});document.addEventListener('visibilitychange',function(){if(!document.hidden){r.dataset.radio=guardado();p()}});p()})})()</script>`;

export const estacionHead = () => `${MODO}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700;9..40,800&display=swap">
<link rel="stylesheet" href="/radio-temas.css?v=se1">
<link rel="stylesheet" href="/estaciones.css?v=se1">
`;

// hrefDe(x) da la dirección de cada estación en el idioma de la página (Candlelight existe solo en español).
export function estacionHeader({lang, L, homeLabel, langNav, switchLabel, actual, hrefDe, esPagina = true}) {
  const T = TX[lang];
  return `<header class="g-header">
<a class="wordmark" href="${L.home}" aria-label="${homeLabel}"><img src="/favicon.svg" alt="" width="34" height="34"><span aria-hidden="true">NDA</span></a>
<a class="est-agenda" href="${L.home}#agenda"><span aria-hidden="true">‹</span> ${T.agenda}</a>
<nav class="lang-switch" aria-label="${switchLabel}">${langNav}</nav>
<button type="button" class="modo" id="modoBtn" aria-label="${T.noche}" data-dia="${T.dia}" data-noche="${T.noche}"><svg class="luna" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg><svg class="sol" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg></button>
</header>
<nav class="est-teclas" aria-label="${T.accesos}">${ESTACIONES.map(x => `<a href="${hrefDe(x)}" data-est="${x.id}"${x.kind === actual ? ` aria-current="${esPagina ? 'page' : 'true'}"` : ''}>${x.label[lang]}</a>`).join('')}</nav>
`;
}
