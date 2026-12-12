import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const scope={URL,encodeURIComponent};
scope.globalThis=scope;
runInNewContext(readFileSync(new URL('../../site/share.js',import.meta.url),'utf8'),scope);
const share=scope.ONDAShare;
const base='https://enonda.app/';
const e={id:'onda-abc123',title:'Jam del bosque, en vivo',date:'2026-12-26',endDate:'2026-12-26',time:'21:30',place:'Parque El Jagüel',city:'Maldonado',cost:'UYU 250',description:'Música; baile y algo más',checkedAt:'2026-12-10'};
const lines=ics=>ics.replace(/\r\n /g,'').split('\r\n');

test('plan con hora: se agenda en hora de Uruguay (UTC-3) y dura 2 horas si no hay hora de fin',()=>{
 const l=lines(share.calendarIcs(e,base));
 assert.ok(l.includes('DTSTART:20261227T003000Z'));
 assert.ok(l.includes('DTEND:20261227T023000Z'));
 assert.ok(l.includes('UID:onda-abc123@enonda.app'));
 assert.ok(l.includes('URL:https://enonda.app/e/onda-abc123/'));
});
test('fiesta que termina de madrugada termina al día siguiente',()=>{
 const r=share.calendarRange({...e,date:'2026-12-31',endDate:'2027-01-01',time:'23:30',endTime:'05:00'});
 assert.equal(r.allDay,false);assert.equal((r.end-r.start)/3600000,5.5);
});
test('plan sin hora o de varios días: días completos, con el último día incluido',()=>{
 const l=lines(share.calendarIcs({...e,time:null,date:'2026-12-30',endDate:'2027-01-02'},base));
 assert.ok(l.includes('DTSTART;VALUE=DATE:20261230'));
 assert.ok(l.includes('DTEND;VALUE=DATE:20270103'));
 const r=share.calendarRange({...e,time:'10:00',endTime:'18:00',endDate:'2026-12-28'});
 assert.equal(r.allDay,true);
});
test('el archivo .ics es válido: CRLF, líneas de hasta 75 bytes y texto escapado',()=>{
 const ics=share.calendarIcs({...e,description:'Á'.repeat(120)},base);
 assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
 for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75,line);
 const l=lines(share.calendarIcs(e,base));
 assert.ok(l.includes('SUMMARY:Jam del bosque\\, en vivo'));
 assert.ok(l.some(x=>x.startsWith('DESCRIPTION:Música\; baile')));
});
test('Google Calendar recibe título, fechas, lugar y el enlace a la ficha',()=>{
 const u=new URL(share.calendarGoogle(e,base));
 assert.equal(u.hostname,'calendar.google.com');
 assert.equal(u.searchParams.get('action'),'TEMPLATE');
 assert.equal(u.searchParams.get('dates'),'20261227T003000Z/20261227T023000Z');
 assert.equal(u.searchParams.get('text'),'Jam del bosque, en vivo');
 assert.ok(u.searchParams.get('location').includes('Parque El Jagüel'));
 assert.ok(u.searchParams.get('details').includes('https://enonda.app/e/onda-abc123/'));
});
test('el .ics vive junto a la ficha y no acepta identificadores maliciosos',()=>{
 assert.equal(share.calendarFile(base,e.id),'https://enonda.app/e/onda-abc123/calendario.ics');
 assert.throws(()=>share.calendarIcs({...e,id:'<x>'},base));
 assert.throws(()=>share.calendarIcs({...e,date:'pronto'},base));
});
test('todos los planes del catálogo generan un calendario válido',()=>{
 const events=JSON.parse(readFileSync(new URL('../../site/data/events.json',import.meta.url),'utf8'));
 for(const ev of events){const r=share.calendarRange(ev);assert.ok(r.end>r.start,ev.id);share.calendarIcs(ev,base);share.calendarGoogle(ev,base)}
});
