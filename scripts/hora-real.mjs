// ONDA · 23:59 es la hora de relleno de las ticketeras, no la hora del plan.
// Corre al principio de cada deploy: en la agenda publicada esos planes quedan sin hora
// («Horario a confirmar» en fichas, playas, WhatsApp y calendario). La marca horaPorConfirmar
// mantiene hasta cuándo se muestra cada plan y en qué orden. El archivo del repositorio no cambia.
import fs from 'node:fs';
import path from 'node:path';

export const HORA_DE_RELLENO = '23:59';
export const sinHoraDeRelleno = events => events.map(e =>
  e.time === HORA_DE_RELLENO ? {...e, time: null, horaPorConfirmar: true} : e);

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const file = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../site/data/events.json');
  const events = JSON.parse(fs.readFileSync(file, 'utf8'));
  const clean = sinHoraDeRelleno(events);
  fs.writeFileSync(file, JSON.stringify(clean, null, 2) + '\n');
  console.log(`ONDA hora real: ${clean.filter(e => e.horaPorConfirmar).length} planes quedan con horario a confirmar`);
}
