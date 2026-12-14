// ONDA · último paso del deploy: saca de la agenda publicada los planes que terminaron hace más de 7 días.
// Solo achica lo que descarga el celular; el archivo del repositorio y las fichas compartidas quedan como están.
// Correrlo en Netlify después de share-pages, seo-pages e idiomas (que necesitan la lista completa).
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../site/data/events.json');
const events = JSON.parse(fs.readFileSync(file, 'utf8'));
const limit = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Montevideo'}).format(Date.now() - 7 * 864e5);
const kept = events.filter(e => (e.endDate || e.date) >= limit);
fs.writeFileSync(file, JSON.stringify(kept));
console.log(`ONDA aligerar: ${kept.length} de ${events.length} planes en la agenda publicada`);
