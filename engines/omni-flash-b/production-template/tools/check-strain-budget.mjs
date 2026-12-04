// Full-field body-strain budget (contract: <=1 tic kind per segment, none repeated across cuts), over every shot text field of the plan.
import { readdirSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const SK=resolve(dirname(fileURLToPath(import.meta.url)),'..','..','production','seedance','shuohao-skills','skills','seedance-production','scripts','protocol.mjs');
const { STRAIN_TERMS_V4 } = await import(pathToFileURL(SK).href);
import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'); const only=process.argv.slice(2).map(x=>x.replace(/^.*[\/]/,''));
const D=root+'/planning/full-plan/';
const test=(t)=>Object.entries(STRAIN_TERMS_V4).filter(([k,re])=>new RegExp(re.source,'i').test(t)).map(([k])=>k);
const out=[]; let total=0;
for (const f of readdirSync(D).filter(f=>f.endsWith('.mjs')&&(!only.length||only.includes(f)))) for (const s of (await import(pathToFileURL(D+f).href+'?'+Date.now())).default) {
  total++;
  const kinds=new Map(); const where=[];
  const seg=new Set(); for (const k of ['blocking','startState','endState']) test(s[k]||'').forEach(x=>{seg.add(x); where.push(k+':'+x);});
  const cutKinds=s.cuts.map((c)=>{ const set=new Set(); for (const k of ['composition','action','eyeline','focus','sfx','lighting','cameraPosition']) test(c[k]||'').forEach(x=>{set.add(x); where.push(k+':'+x);}); for (const e of c.performance||[]) test(['stimulus','reaction','shift','response'].map(q=>e[q]||'').join(' . ')).forEach(x=>{set.add(x); where.push('perf:'+x);}); if (c.endHold?.state) test(c.endHold.state).forEach(x=>{set.add(x); where.push('endHold:'+x);}); return set; });
  const all=new Set(seg); const cnt=new Map(); cutKinds.forEach(st=>st.forEach(x=>{all.add(x); cnt.set(x,(cnt.get(x)||0)+1);}));
  const rep=[...cnt.values()].some(v=>v>1);
  if (all.size>1||rep) out.push({id:s.seedId,file:f,kinds:[...all],rep,where:[...new Set(where)]});
}
console.log('segments',total,'over budget',out.length); if(!only.length) writeFileSync(root+'/planning/OVER-BUDGET.json',JSON.stringify(out,null,1)); else out.forEach(o=>console.log(o.id,o.kinds.join('+'),o.rep?'REPEATED':'',o.where.join(' ')));
const byFile={}; out.forEach(o=>byFile[o.file]=(byFile[o.file]||0)+1); console.log(byFile);
