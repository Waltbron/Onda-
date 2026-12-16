import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fetchPartnerTicketera,normalizeTicketeraFeed} from '../src/ticketera-feed.mjs';

const sources=JSON.parse(readFileSync(new URL('../../data/sources.json',import.meta.url),'utf8'));
const rt=sources.find(s=>s.id==='redtickets-uy');

test('RedTickets está registrada y apagada hasta tener autorización escrita',()=>{
 assert.ok(rt);
 assert.equal(rt.enabled,false);
 assert.equal(rt.permission,'pending');
 assert.equal(rt.permissionEvidence,null);
 assert.equal(rt.adapter,'partner-ticket-feed-json');
});

test('Apagada, no hace ninguna petición de red',async()=>{
 let calls=0;
 const r=await fetchPartnerTicketera(rt,{},async()=>{calls++;throw Error('no debía llamar');});
 assert.equal(r.ok,false);
 assert.equal(calls,0);
});

test('Aun activada a mano sin evidencia, el normalizador la rechaza',()=>{
 const forced={...rt,enabled:true,permission:'approved'};
 assert.throws(()=>normalizeTicketeraFeed({version:1,partner:'RedTickets',events:[]},forced),/autorizaci/i);
});

test('Con autorización documentada, acepta un evento y solo enlaces de redtickets.uy',()=>{
 const ok={...rt,enabled:true,permission:'approved',permissionEvidence:'acuerdo-de-prueba'};
 const ev={id:'rt-001',title:'Jam de prueba en Maldonado',date:'2027-01-10',time:'21:00',city:'Maldonado',venue:'Sala de prueba',category:'Música',status:'confirmed',eventUrl:'https://www.redtickets.uy/evento/jam-de-prueba'};
 const out=normalizeTicketeraFeed({version:1,partner:'RedTickets',events:[ev]},ok,'2026-11-30T12:00:00Z');
 assert.equal(out.length,1);
 assert.equal(out[0].ticketera,'RedTickets');
 assert.throws(()=>normalizeTicketeraFeed({version:1,partner:'RedTickets',events:[{...ev,eventUrl:'https://otro-sitio.example/x'}]},ok,'2026-11-30T12:00:00Z'),/dominios autorizados/);
});
