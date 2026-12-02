// Sammelt die Haltezeiten der U-Bahn Nürnberg aus der Echtzeit-Schnittstelle der VAG.
// Läuft alle 15 Minuten (GitHub Actions). Ablauf:
//  1. Abfahrtstafeln aller Bahnhöfe (nächste 90 Minuten) lesen und Fahrtnummern vormerken.
//  2. Vorgemerkte Fahrten, die beendet sein müssten, einmal abrufen. Der Fahrtverlauf enthält auch nach dem Ende
//     die Ist-Ankunft und Ist-Abfahrt jedes Halts (sekundengenau).
//  3. Haltezeit = Ist-Abfahrt minus Ist-Ankunft an jedem Zwischenhalt und Abfahrtsverspätung (Ist ab minus Soll ab), abgelegt als Häufigkeitsverteilung je
//     Haltestelle | Linie | nächster Halt | Stunde der Soll-Abfahrt in data/daily/<Betriebstag>.json.
//  4. Nach jedem Lauf entsteht daraus data/dwell.json, das die Seite beim Öffnen lädt (siehe build.mjs).
import fs from 'node:fs/promises';
import {build} from './build.mjs';
const API='https://start.vag.de/dm/api/v1/';
const STATIONS=[2390,2180,2130,2164,2110,2171,1101,1102,1103,701,702,703,704,101,511,510,534,503,561,1701,1550,1502,1503,1504,1567,1506,1507,1970,1902,601,602,710,505,333,332,340,341,1335,1324,1320,1391,1180,654,1120,331,250,232,258,275];
const STATE='data/state.json',DAILY='data/daily/';
const now=Date.now(),MIN=60e3;
const berlinHour=ms=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'}).format(new Date(ms));
const pd=s=>s?Date.parse(s):null;
async function get(path){for(let k=0;k<3;k++){try{const r=await fetch(API+path,{headers:{'User-Agent':'ubahn-haltezeiten (GitHub Actions)'}});if(r.ok)return await r.json();if(r.status===404)return null}catch(e){}await new Promise(r=>setTimeout(r,2000*(k+1)))}throw new Error('VAG nicht erreichbar: '+path)}
async function pool(items,n,fn){const out=[];let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]).catch(e=>(console.warn(String(e)),null))}}));return out}
const readJ=async(f,d)=>{try{return JSON.parse(await fs.readFile(f,'utf8'))}catch(_){return d}};

const st=await readJ(STATE,{pending:{},done:{}});
// 1. Fahrten vormerken
let seen=0,boards=0;
await pool(STATIONS,6,async v=>{const j=await get(`abfahrten/VGN/${v}?product=ubahn&timespan=90&limitcount=100`);if(!j)return;boards++;
 for(const d of j.Abfahrten||[]){if(!d.Betriebstag||!d.Fahrtnummer)continue;const k=d.Betriebstag+'|'+d.Fahrtnummer;if(st.done[k])continue;
  const t=pd(d.AbfahrtszeitIst)||pd(d.AbfahrtszeitSoll)||now;const p=st.pending[k]||(st.pending[k]={bt:d.Betriebstag,nr:d.Fahrtnummer,last:0});p.last=Math.max(p.last,t);seen++}});
if(!boards)throw new Error('Keine Abfahrtstafel erreichbar');
// 2. beendete Fahrten abrufen
const due=Object.entries(st.pending).filter(([k,p])=>now-p.last>5*MIN);
const days={};let trips=0,stops=0;
async function day(bt){if(!days[bt])days[bt]=await readJ(DAILY+bt+'.json',{v:1,bt,trips:0,n:0,h:{}});if(!days[bt].p){days[bt].p={};days[bt].np=0}return days[bt]}
await pool(due,6,async([k,p])=>{const j=await get(`fahrten/ubahn/${p.bt}/${p.nr}`);
 if(!j||!j.Fahrtverlauf){if(now-p.last>6*60*MIN){delete st.pending[k];st.done[k]=p.bt}return}
 const F=j.Fahrtverlauf,ts=pd(j.Metadata&&j.Metadata.Timestamp)||now,L=F.length;const lastA=pd(F[L-1]&&F[L-1].AnkunftszeitIst);
 const complete=lastA!=null&&lastA<=ts;if(!complete&&now-p.last<3*60*MIN)return; // später noch einmal
 delete st.pending[k];st.done[k]=p.bt;const line=String(j.Linienname||'').slice(0,2);const D=await day(p.bt);let add=0;
 for(let i=1;i<L-1;i++){const h=F[i];const a=pd(h.AnkunftszeitIst),d=pd(h.AbfahrtszeitIst),s=pd(h.AbfahrtszeitSoll);if(a==null||d==null||s==null||d>ts)continue;
  const w=Math.round((d-a)/1000);if(w<3||w>600)continue;const key=`${h.VGNKennung}|${line}|${F[i+1].VGNKennung}|${berlinHour(s)}`;const hh=D.h[key]||(D.h[key]={});hh[w]=(hh[w]||0)+1;D.n++;add++}
 // Pünktlichkeit: Abfahrtsverspätung (Ist ab minus Soll ab) an jedem Halt außer dem Ziel, in 5-s-Klassen
 for(let i=0;i<L-1;i++){const h=F[i];const d=pd(h.AbfahrtszeitIst),s=pd(h.AbfahrtszeitSoll);if(d==null||s==null||d>ts)continue;
  const v=Math.round((d-s)/5000)*5;if(v<-600||v>7200)continue;const key=`${h.VGNKennung}|${line}|${F[i+1].VGNKennung}|${berlinHour(s)}`;const hh=D.p[key]||(D.p[key]={});hh[v]=(hh[v]||0)+1;D.np++;add++}
 if(add){D.trips++;trips++;stops+=add}});
for(const bt in days){await fs.mkdir(DAILY,{recursive:true});await fs.writeFile(DAILY+bt+'.json',JSON.stringify(days[bt]))}
// alte Einträge entfernen
const lim=new Date(now-3*864e5).toISOString().slice(0,10);for(const k in st.done)if(st.done[k]<lim)delete st.done[k];
for(const k in st.pending)if(now-st.pending[k].last>12*60*MIN)delete st.pending[k];
await fs.writeFile(STATE,JSON.stringify(st));
console.log(`Tafeln ${boards}/${STATIONS.length}, gesehen ${seen}, abgerufen ${due.length}, ausgewertet ${trips} Fahrten / ${stops} Halte, offen ${Object.keys(st.pending).length}`);
// 3. Auswertung: nach jedem Lauf neu, damit die Seite immer den neuesten Stand lädt
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin'}).format(new Date(now));
console.log(await build(today));
