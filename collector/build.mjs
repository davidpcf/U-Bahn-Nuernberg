// Fasst die Tagesdateien der letzten WINDOW Betriebstage zu data/dwell.json zusammen:
// je Schlüssel „Haltestelle | Linie | nächster Halt | Stunde“ die Verteilung der Haltezeiten (h, Sekunde -> Anzahl)
// und der Abfahrtsverspätung (p, 5-s-Klassen -> Anzahl).
import fs from 'node:fs/promises';
const WINDOW=56; // acht Wochen, damit Fahrplanwechsel nach einiger Zeit durchschlagen
export async function build(today){const files=(await fs.readdir('data/daily').catch(()=>[])).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(-WINDOW);
 const out={v:2,gen:new Date().toISOString(),genDay:today||new Date().toISOString().slice(0,10),window:WINDOW,from:null,to:null,days:0,n:0,np:0,trips:0,h:{},p:{}};
 for(const f of files){const d=JSON.parse(await fs.readFile('data/daily/'+f,'utf8'));if(!d.n)continue;out.days++;out.n+=d.n;out.trips+=d.trips;const bt=f.slice(0,10);if(!out.from)out.from=bt;out.to=bt;
  out.np+=d.np||0;for(const [src,dst] of [[d.h,out.h],[d.p||{},out.p]])for(const k in src){const t=dst[k]||(dst[k]={});for(const s in src[k])t[s]=(t[s]||0)+src[k][s]}}
 await fs.writeFile('data/dwell.json',JSON.stringify(out));return `dwell.json: ${out.days} Tage, ${out.n} Halte, ${out.np} Abfahrten, ${Object.keys(out.h).length} Schlüssel`}
if(import.meta.url===`file://${process.argv[1]}`)console.log(await build());
