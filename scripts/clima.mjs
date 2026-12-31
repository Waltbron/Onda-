// ONDA · clima: arma site/data/clima.json con el pronóstico de MET Norway para Punta del Este.
// Corre en cada deploy (también el diario), del lado del servidor: los visitantes nunca le piden nada a MET.
// Condiciones de MET Norway (api.met.no/doc/TermsOfService): User-Agent que identifica al sitio,
// coordenadas con pocos decimales, respetar Last-Modified / If-Modified-Since y nombrar la fuente.
// Si MET no responde, se conserva el último clima.json publicado; la página decide sola si todavía sirve
// (si ya no cubre la hora que viene, no muestra nada). Nunca rompe el build.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'site', 'data', 'clima.json');
export const LUGAR = {nombre: 'Punta del Este', lat: -34.96, lon: -54.95};
const URL_MET = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${LUGAR.lat}&lon=${LUGAR.lon}`;
const PUBLICADO = 'https://enonda.app/data/clima.json';
const AGENTE = 'enonda.app/1.0 +https://enonda.app';
const HORAS = 96; // lo que se guarda: unos cuatro días de pronóstico

// Deja solo lo que la página usa: hora (UTC), temperatura, símbolo y cuántas horas cubre el símbolo.
// Las horas sin temperatura o sin símbolo se descartan: nunca se inventa un dato.
export function reducir(met, {ahora = Date.now(), lastModified = null, expires = null} = {}) {
  const serie = met?.properties?.timeseries;
  if (!Array.isArray(serie)) return null;
  const hasta = ahora + HORAS * 3600e3;
  const pasos = [];
  for (const p of serie) {
    const t = Date.parse(p?.time);
    if (!Number.isFinite(t) || t > hasta || t < ahora - 2 * 3600e3) continue;
    const temp = p?.data?.instant?.details?.air_temperature;
    const uno = p?.data?.next_1_hours?.summary?.symbol_code, seis = p?.data?.next_6_hours?.summary?.symbol_code;
    if (typeof temp !== 'number' || !(uno || seis)) continue;
    pasos.push([new Date(t).toISOString().replace('.000Z', 'Z'), Math.round(temp * 10) / 10, uno || seis, uno ? 1 : 6]);
  }
  if (!pasos.length) return null;
  return {v: 1, fuente: 'MET Norway', lugar: LUGAR.nombre, lat: LUGAR.lat, lon: LUGAR.lon,
    actualizado: met.properties.meta?.updated_at || null, generado: new Date(ahora).toISOString(), lastModified, expires, pasos};
}

async function pedir(url, opciones = {}) {
  const control = new AbortController(), reloj = setTimeout(() => control.abort(), 12000);
  try { return await fetch(url, {...opciones, signal: control.signal}); } finally { clearTimeout(reloj); }
}

async function main() {
  let previo = null;
  try { const r = await pedir(PUBLICADO, {headers: {'User-Agent': AGENTE}}); if (r.ok) previo = await r.json(); } catch {}
  if (previo && !Array.isArray(previo.pasos)) previo = null;
  let nuevo = null;
  try {
    const headers = {'User-Agent': AGENTE, 'Accept': 'application/json'};
    if (previo?.lastModified) headers['If-Modified-Since'] = previo.lastModified;
    const r = await pedir(URL_MET, {headers});
    if (r.status === 304 && previo) nuevo = previo;
    else if (r.ok) nuevo = reducir(await r.json(), {lastModified: r.headers.get('last-modified'), expires: r.headers.get('expires')});
    else console.log(`ONDA clima: MET Norway respondió ${r.status}`);
  } catch (e) { console.log(`ONDA clima: MET Norway no respondió (${e.name})`); }
  const dato = nuevo || previo;
  if (!dato) { fs.rmSync(OUT, {force: true}); console.log('ONDA clima: sin pronóstico, la página no muestra el clima'); return; }
  fs.mkdirSync(path.dirname(OUT), {recursive: true});
  fs.writeFileSync(OUT, JSON.stringify(dato));
  console.log(`ONDA clima: ${nuevo === previo ? 'se conserva el último pronóstico' : 'pronóstico nuevo'} de MET Norway (${dato.actualizado}), ${dato.pasos.length} horas`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => console.log('ONDA clima:', e.message));
