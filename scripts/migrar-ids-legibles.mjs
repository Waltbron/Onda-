// ONDA · una sola vez (se puede repetir sin efecto): pasa las fichas con dirección en código
// (/e/onda-<código>/) a una dirección con nombre y fecha, y anota la vieja en data/ids-anteriores.json
// para que share-pages.mjs arme la redirección 301 en cada deploy.
//   node scripts/migrar-ids-legibles.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {eventId, LEGACY_ID} from '../engine/src/pipeline.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const P = f => path.join(ROOT, f);
const read = f => JSON.parse(fs.readFileSync(P(f), 'utf8'));
const write = (f, x, indent = 2) => fs.writeFileSync(P(f), JSON.stringify(x, null, indent) + '\n');

const manual = read('data/manual.json'), automatic = read('data/automatic.json');
const taken = new Set([...manual, ...automatic].map(e => e.id));
const map = fs.existsSync(P('data/ids-anteriores.json')) ? read('data/ids-anteriores.json') : {};
let n = 0;
for (const e of automatic) {
  if (!LEGACY_ID.test(e.id)) continue;
  let id = eventId(e);
  if (taken.has(id)) id = `${id}-${e.id.slice(5, 11)}`;
  if (taken.has(id)) throw Error('Colisión de ID: ' + id);
  taken.add(id); map[e.id] = id; n++;
}
const ren = id => map[id] ?? id;
const renameKeys = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [ren(k), v]));

write('data/automatic.json', automatic.map(e => ({...e, id: ren(e.id)})));
const pub = read('site/data/events.json');
write('site/data/events.json', pub.map(e => ({...e, id: ren(e.id)})));
const ov = read('data/overrides.json');
fs.writeFileSync(P('data/overrides.json'), JSON.stringify({...ov, hide: (ov.hide || []).map(ren), correct: renameKeys(ov.correct || {})}) + '\n');
write('site/data/event-images.json', renameKeys(read('site/data/event-images.json')));
write('data/share-cards.json', renameKeys(read('data/share-cards.json')), 1);
for (const [old, id] of Object.entries(map)) {
  const from = P(`site/e/${old}`), to = P(`site/e/${id}`);
  if (fs.existsSync(from) && !fs.existsSync(to)) execFileSync('git', ['mv', from, to], {cwd: ROOT});
}
write('data/ids-anteriores.json', map);
console.log(`ONDA: ${n} fichas pasadas a dirección con nombre; ${Object.keys(map).length} redirecciones en data/ids-anteriores.json`);
