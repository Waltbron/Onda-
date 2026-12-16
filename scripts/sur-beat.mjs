#!/usr/bin/env node
// Escribe site/surbeat/data/fiestas.json con las fiestas electrónicas de la agenda de ONDA.
// Va en el build de Netlify antes de aligerar.mjs. Uso: node scripts/sur-beat.mjs [--base=https://enonda.app] [--salida=ruta]
import fs from 'node:fs';
import path from 'node:path';
import {fiestasSurBeat} from '../engine/src/sur-beat.mjs';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const arg=k=>(process.argv.find(a=>a.startsWith(`--${k}=`))||'').split('=').slice(1).join('=');
const leer=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const ayer=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Montevideo'}).format(Date.now()-864e5);
const fiestas=fiestasSurBeat(leer('site/data/events.json'),{curado:leer('data/sur-beat-curado.json'),desde:ayer,base:arg('base')});
const salida=arg('salida')||path.join(root,'site/surbeat/data/fiestas.json');
fs.mkdirSync(path.dirname(salida),{recursive:true});
fs.writeFileSync(salida,JSON.stringify({generatedAt:new Date().toISOString(),source:'Catálogo de ONDA',fiestas},null,1)+'\n');
console.log(`Sur Beat: ${fiestas.length} fiestas electrónicas tomadas de ONDA`);
