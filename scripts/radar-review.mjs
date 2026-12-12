#!/usr/bin/env node
// Convierte pistas de data/radar en un informe de revisión; no publica eventos.
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {evaluateRadarInboxes} from '../engine/src/radar-review.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>JSON.parse(readFileSync(path.join(root,p),'utf8'));
const dir=path.join(root,'data/radar');
const files=readdirSync(dir).filter(n=>/^inbox-\d{4}-\d{2}-\d{2}(-[a-z0-9-]+)?\.json$/.test(n)).sort();
const inboxes=files.map(file=>({file,data:read('data/radar/'+file)}));
const report=evaluateRadarInboxes({inboxes,manual:read('data/manual.json'),automatic:read('data/automatic.json')});
const out=path.join(root,'data/reports/radar-review.json');
mkdirSync(path.dirname(out),{recursive:true});
writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({mode:report.mode,published:report.published,sourceFiles:report.sourceFiles,total:report.total,pending:report.pending,expired:report.expired,possibleDuplicates:report.possibleDuplicates,invalid:report.invalid,reportPath:'data/reports/radar-review.json'},null,2));
if(report.invalid) process.exitCode=1;
// Tablero de revisión para mirar desde el celular (GitHub muestra este archivo con formato).
// Arriba lo que tiene dudas; abajo lo que espera revisión, por fecha. Lo vencido y lo que ya está en la agenda no aparece.
{
  const hoy=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const hora=new Intl.DateTimeFormat('es-UY',{timeZone:'America/Montevideo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  const fecha=d=>d.slice(8,10)+'/'+d.slice(5,7);
  const limpio=t=>String(t).replace(/[\[\]|*_`<>]/g,' ').replace(/\s+/g,' ').trim();
  const linea=x=>`- **${fecha(x.date)} · ${limpio(x.title)}** · ${limpio(x.venue||x.city)} · [ver fuente](${x.sourceUrl})${x.duda?` · _${limpio(x.duda)}_`:''}`;
  // Saca también lo que ya está en la agenda con otro título (mismo día y al menos dos palabras en común).
  const pal=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4);
  const agenda=[...read('data/manual.json'),...read('data/automatic.json')];
  const yaEsta=x=>{const a=new Set(pal(x.title));return agenda.some(e=>e.date===x.date&&pal(e.title).filter(w=>a.has(w)).length>=Math.min(2,a.size))};
  const proximos=report.leads.filter(x=>x.date>=hoy&&x.status==='pendiente-de-verificar'&&!yaEsta(x)).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
  const dudas=proximos.filter(x=>x.duda),resto=proximos.filter(x=>!x.duda);
  const md=[
    '# ONDA · Tablero de revisión','',
    `Actualizado: ${hora} (hora de Uruguay). Se rehace solo cada vez que corren los buscadores (07:10 y 19:10).`,'',
    'Nada de esta lista está publicado en enonda.app. Para cargar algo, decile a Claude cuál (por ejemplo: «cargá del tablero el 27/12 de Colyn»).','',
    `## Con dudas (${dudas.length})`,'',
    'Son del MACA, que se carga solo, pero algo no cerró (fecha rara, posible duplicado o sin hora). Por eso no salieron.','',
    ...(dudas.length?dudas.map(linea):['Nada con dudas por ahora.']),'',
    `## Para revisar (${resto.length})`,'',
    'Planes que encontraron los buscadores y el radar en otras fuentes. Esperan tu visto bueno.','',
    ...(resto.length?resto.map(linea):['Nada pendiente.']),''
  ].join('\n');
  writeFileSync(path.join(root,'REVISION.md'),md);
}
