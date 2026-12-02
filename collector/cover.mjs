// Vollständigkeit: Wann hat der Sammeldienst lückenlos gesammelt?
// Eine Abfahrt wird erfasst, wenn ein Lauf sie vorher auf einer Abfahrtstafel sieht (die Tafeln reichen 90 Minuten voraus).
// Ein Zeitraum [S, E] gilt daher als vollständig, wenn es vor S einen Lauf gab, zwischen zwei Läufen nie mehr als
// 80 Minuten lagen und mindestens eine Stunde nach E noch ein Lauf kam, der die beendeten Fahrten abholt.
import fs from 'node:fs/promises';
export const RUNS='data/runs.json';
const LAG=80*60,AFTER=60*60;
// Läufe vor Einführung von runs.json (aus dem Verlauf der GitHub-Läufe), Sekunden seit 1970 (UTC)
const SEED=['2026-12-02T10:20:30Z','2026-12-02T10:49:35Z','2026-12-02T10:55:25Z','2026-12-02T11:08:58Z','2026-12-02T12:42:45Z','2026-12-02T12:46:40Z','2026-12-02T12:52:10Z','2026-12-02T13:07:10Z'].map(s=>Date.parse(s)/1000);
export async function readRuns(){try{const o=JSON.parse(await fs.readFile(RUNS,'utf8'));return o.r||[]}catch(_){return SEED.slice()}}
export async function addRun(sec){const r=await readRuns();r.push(Math.round(sec));r.sort((a,b)=>a-b);const lim=sec-70*86400;await fs.writeFile(RUNS,JSON.stringify({v:1,r:r.filter(x=>x>=lim)}));return r}
const P=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
// Berliner Ortszeit (Datum + Stunde) -> Sekunden UTC
export function berlinSec(ymd,h){const [y,m,d]=ymd.split('-').map(Number);let t=Date.UTC(y,m-1,d,h);
 for(let k=0;k<3;k++){const p={};for(const x of P.formatToParts(new Date(t)))p[x.type]=x.value;const loc=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);const diff=loc-Date.UTC(y,m-1,d,h);if(!diff)break;t-=diff}return t/1000}
const addDay=(ymd,n)=>new Date(Date.parse(ymd+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
export function covered(R,S,E){const rs=R.filter(r=>r>=S-LAG&&r<=E);if(!rs.length||rs[0]>S)return false;
 for(let i=1;i<rs.length;i++)if(rs[i]-rs[i-1]>LAG)return false;if(rs[rs.length-1]+LAG<E)return false;return R.some(r=>r>=E+AFTER)}
// Stunde h (Soll-Abfahrt, Berliner Zeit) eines Betriebstags; 0 bis 3 Uhr liegen am Kalendertag danach
export const hourDone=(R,bt,h)=>{const s=berlinSec(h<4?addDay(bt,1):bt,h);return covered(R,s,s+3600)};
// ganzer Betriebstag: 3 Uhr bis 3 Uhr am Folgetag
export const dayDone=(R,bt)=>covered(R,berlinSec(bt,3),berlinSec(addDay(bt,1),3));
