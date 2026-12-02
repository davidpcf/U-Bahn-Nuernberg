// Fasst die Tagesdateien der letzten WINDOW Betriebstage zu data/dwell.json zusammen:
// je Schlüssel „Haltestelle | Linie | nächster Halt | Stunde“ die Verteilung der Haltezeiten (h, Sekunde -> Anzahl)
// und der Abfahrtsverspätung (p, 5-s-Klassen -> Anzahl).
import fs from 'node:fs/promises';
import {readRuns,hourDone} from './cover.mjs';
// Nur Stunden eines Tages, die lückenlos erfasst sind, gehen in die Auswertung ein; hc[h] zählt diese Tage je Stunde.
const WINDOW=56; // acht Wochen, damit Fahrplanwechsel nach einiger Zeit durchschlagen
export async function build(today,R){R=R||await readRuns();const files=(await fs.readdir('data/daily').catch(()=>[])).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(-WINDOW);
 const out={v:3,first:R.length?new Date(R[0]*1000).toISOString():null,hc:Array(24).fill(0),gen:new Date().toISOString(),genDay:today||new Date().toISOString().slice(0,10),window:WINDOW,from:null,to:null,days:0,n:0,np:0,trips:0,h:{},p:{}};
 for(const f of files){const d=JSON.parse(await fs.readFile('data/daily/'+f,'utf8'));if(!d.n)continue;const bt=f.slice(0,10);
  const ok=Array.from({length:24},(_,h)=>hourDone(R,bt,h));if(!ok.some(Boolean))continue;ok.forEach((v,h)=>{if(v)out.hc[h]++});
  out.days++;out.trips+=d.trips;if(!out.from)out.from=bt;out.to=bt;
  for(const [src,dst,nk] of [[d.h,out.h,'n'],[d.p||{},out.p,'np']])for(const k in src){if(!ok[+k.split('|')[3]])continue;const t=dst[k]||(dst[k]={});for(const s in src[k]){t[s]=(t[s]||0)+src[k][s];out[nk]+=src[k][s]}}}
 await fs.writeFile('data/dwell.json',JSON.stringify(out));return `dwell.json: ${out.days} Tage, vollständige Stunden ${out.hc.join(',')}, ${out.n} Halte, ${out.np} Abfahrten, ${Object.keys(out.h).length} Schlüssel`}
if(import.meta.url===`file://${process.argv[1]}`)console.log(await build());
