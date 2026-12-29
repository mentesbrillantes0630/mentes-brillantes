// Validate historical positional reports against the exact original question bank.
// The banks are private unit configuration; no course-specific answers in this engine.
import {blank,bankFor} from './progress.js';
import {academicVersion} from './package.js';
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9\s']/g,' ').replace(/\s+/g,' ').trim();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fail=()=>{throw Error('Informe histórico inválido o sin banco original verificable. No se modificó el progreso.')};
const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const index=(k,n)=>/^\d+$/.test(k)&&String(Number(k))===k&&Number(k)<n;
const describe=q=>({id:q.id,kind:q.kind,skill:q.skill,answer:q.answer,...(q.options?{options:q.options}:{}),...(q.targets?{targets:q.targets}:{})});
export const historicalBank=d=>({pages:d.pages.map((p,i)=>bankFor(d,i).map(describe)),bbc:d.bbc.map(describe),mastery:d.final.map(describe)});
export function validateHistoricalReport(raw,d,student){
 const v=raw?.packageVersion, h=d.historyBanks?.[v], m=d.manifest;
 if(!h||!((m.packageVersion==='2.4.0'&&['2.2.0','2.3.2'].includes(v))||(academicVersion(d)==='2.4.1'&&['2.2.0','2.3.2','2.4.0'].includes(v)))||![2,3].includes(raw.version)||raw.unidad!==m.unitNumber||raw.unitId!==m.unitId||raw.estudiante!==student.label||raw.studentId!==student.id||(raw.courseId&&raw.courseId!==m.courseId))fail();
 const src=raw.detalle;
 if(!obj(src)||!obj(src.pages)||!obj(src.bbc)||!obj(src.mastery)||!obj(src.dates)||!Array.isArray(src.history)||!Number.isInteger(src.last)||src.last<0||src.last>=h.pages.length)fail();
 function grade(q,r,study){
  const valid=x=>q.kind==='pick'?Number.isInteger(x)&&x>=0&&x<q.options.length:q.kind==='fill'?typeof x==='string'&&x.length<=20000:['order','match'].includes(q.kind)&&Array.isArray(x)&&x.length===q.options.length&&x.every(i=>Number.isInteger(i)&&i>=0&&i<(q.kind==='match'?q.targets.length:q.options.length))&&(q.kind!=='order'||new Set(x).size===x.length);
  const correct=x=>q.kind==='fill'?q.answer.some(a=>norm(a)===norm(x)):q.kind==='order'?same(x.map(i=>q.options[i]),q.answer.map(i=>q.options[i])):same(q.answer,x);
  if(!obj(r)||!valid(r.response)||!date(r.at))fail();
  const ok=correct(r.response);
  if(!study)return {ok,first:ok,response:r.response,review:null,at:r.at};
  if(!Number.isInteger(r.attempts)||r.attempts<1||r.attempts>100000||!Array.isArray(r.errors)||r.errors.length>r.attempts||r.errors.some(x=>!valid(x)||correct(x)))fail();
  return {first:ok&&r.errors.length===0,attempts:r.attempts,solved:ok,response:r.response,review:null,errors:r.errors,at:r.at};
 }
 const read=(bank,entries,study)=>{if(!obj(entries))fail();const out={};for(const [k,r] of Object.entries(entries)){if(!index(k,bank.length))fail();out[k]=grade(bank[k],r,study);}return out;};
 const clean=blank();clean.last=src.last;
 for(const [k,p] of Object.entries(src.pages)){if(!index(k,h.pages.length)||!obj(p))fail();const bank=h.pages[k],items=read(bank,p.items,true);clean.pages[k]={items,done:bank.every((q,j)=>items[j]?.solved===true)};}
 for(const [k,v] of Object.entries(src.dates)){if(!index(k,h.pages.length)||!date(v))fail();if(clean.pages[k]?.done)clean.dates[k]=v;}
 for(const g of ['bbc','mastery'])clean[g]=read(h[g],src[g],false);
 for(const a of src.history){if(!obj(a)||!['bbc','mastery'].includes(a.test)||!date(a.date))fail();const bank=h[a.test],answers=read(bank,a.answers,false),n=Object.values(answers).filter(r=>r.ok===true).length;clean.history.push({test:a.test,date:a.date,answers,result:{n,t:bank.length,completed:Object.keys(answers).length===bank.length}});}
 return clean;
}

