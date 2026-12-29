import {isGuided,GUIDED_MODE,LEARNING_REFRESH,MIXED_REFRESH,COVERAGE_REFRESH,versionGreater,latestPreGuided,academicVersion} from './package.js';
// Pure progress journal. Every change is immutable; repeated delivery is idempotent.
export const blank=()=>({pages:{},bbc:{},mastery:{},last:0,view:'study',dates:{},history:[],rounds:{bbc:'initial',mastery:'initial'}});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clone=x=>structuredClone(x);
const at=e=>e.at||'';
const sort=(a,b)=>at(a).localeCompare(at(b))||a.id.localeCompare(b.id);
export function bankFor(d,i){const p=d.pages[i];return [...p.original,...p.tasks,p.transfer,...(isGuided(d)?[]:[{id:p.oralId,kind:'open'}]),...(p.refuerzo?[p.refuerzo]:[])];}
export function diff(before,after,d,make){let out=[];const add=(kind,payload)=>out.push(make(kind,isGuided(d)?{...payload,learningMode:GUIDED_MODE,packageVersion:academicVersion(d)}:payload));
 if(before.last!==after.last||(before.view||'study')!==(after.view||'study'))add('nav',{last:after.last,view:after.view||'study'});
 for(const [i,p] of Object.entries(after.pages||{})){const old=before.pages?.[i]||{items:{}};for(const [j,r] of Object.entries(p.items||{})){const q=bankFor(d,+i)[+j],o=old.items?.[j];if(!q)continue;let n=Math.max(0,(r.attempts||1)-(o?.attempts||0));if(n)add('attempt',{activity:q.id,group:'study',record:{first:r.first,solved:r.solved,response:r.response,at:r.at,attempts:n,errors:(r.errors||[]).slice((o?.errors||[]).length)}});if(r.review!==null&&r.review!==undefined&&r.review!==o?.review)add('review',{activity:q.id,group:'study',review:r.review});}if(p.done&&!old.done)add('complete',{page:d.pages[i].page,date:after.dates?.[i]});}
 for(const g of ['bbc','mastery']){const round=after.rounds?.[g]||'initial',oldRound=before.rounds?.[g]||'initial';if(round!==oldRound)add(isGuided(d)?'attempt':'reset',{group:g,round,...(isGuided(d)?{action:'retry'}:{})});const bank=g==='bbc'?d.bbc:d.final;for(const [j,r] of Object.entries(after[g]||{})){const o=round===oldRound?before[g]?.[j]:null,q=bank[j];if(!q)continue;if(!o)add('attempt',{activity:q.id,group:g,round,record:{ok:r.ok,first:r.first,response:r.response,at:r.at}});if(r.review!==null&&r.review!==undefined&&r.review!==o?.review)add('review',{activity:q.id,group:g,round,review:r.review});}}
 return out;
}
export const activeBBC=(d,s)=>s.legacyBBC===true&&d.manifest.learningRevision===COVERAGE_REFRESH?d.bbc.slice(0,d.manifest.previousBBCCount):d.bbc;
export function reduce(events,d){
 // The catalogue version changes for download/cache; the academic journal does not.
 const av=academicVersion(d),pv=d.manifest.packageVersion;
 if(av!==pv){d={...d,manifest:{...d.manifest,packageVersion:av}};events=events.map(e=>e.payload?.packageVersion===pv?{...e,payload:{...e.payload,packageVersion:av}}:e);}
 const s=blank(),uniq=new Map(events.map(e=>[e.id,e])),list=[...uniq.values()].sort(sort),study=new Map(),exams={bbc:new Map(),mastery:new Map()},done=new Map(),legacyDone=new Map(),resets={bbc:[],mastery:[]},reviews=[];
 // 2.4.1 retains all 2.4.0 activity IDs and positions. Old answer formats
 // remain historical evidence, not new option indices.
 const writingUpdate=d.manifest.learningRevision===COVERAGE_REFRESH&&d.manifest.packageVersion==='2.4.1';
 const oldQuestions=new Map();
 if(writingUpdate&&d.historyBanks?.['2.4.0']){
  const h=d.historyBanks['2.4.0'];for(const q of [...h.pages.flat(),...h.bbc,...h.mastery])oldQuestions.set(q.id,q);
 }
 const olderThanCoverage=v=>typeof v==='string'&&versionGreater(writingUpdate?'2.4.0':d.manifest.packageVersion,v);
 const ids=new Map();d.pages.forEach((p,i)=>bankFor(d,i).forEach((q,j)=>{ids.set(q.id,{i,j,q,group:'study'});if(q.legacyId)ids.set(q.legacyId,{i,j,q,group:'study',legacy:true})}));for(const g of ['bbc','mastery'])(g==='bbc'?d.bbc:d.final).forEach((q,j)=>{ids.set(q.id,{j,q,group:g});if(q.legacyId)ids.set(q.legacyId,{j,q,group:g,legacy:true})});
 function apply(e){let p=e.payload||{},k=e.kind;if(k==='nav'){if(isGuided(d)&&p.learningMode!==GUIDED_MODE)return;if(Number.isInteger(p.last)&&p.last>=0&&p.last<d.pages.length)s.last=p.last;if(['study','bbc','mastery','report'].includes(p.view))s.view=p.view;return}if(k==='complete'){if(isGuided(d)&&(p.learningMode!==GUIDED_MODE||([LEARNING_REFRESH,MIXED_REFRESH,COVERAGE_REFRESH].includes(d.manifest.learningRevision)&&typeof p.packageVersion==='string'&&versionGreater(d.manifest.packageVersion,p.packageVersion))))legacyDone.set(String(p.page),p.date||e.at);else done.set(String(p.page),p.date||e.at);return}if((k==='reset'||(k==='attempt'&&isGuided(d)&&p.action==='retry'&&p.learningMode===GUIDED_MODE))&&exams[p.group]&&typeof p.round==='string'){if(isGuided(d)&&(p.learningMode!==GUIDED_MODE||(((d.manifest.learningRevision===LEARNING_REFRESH&&typeof p.packageVersion==='string'&&versionGreater(d.manifest.packageVersion,p.packageVersion))||([MIXED_REFRESH,COVERAGE_REFRESH].includes(d.manifest.learningRevision)&&typeof p.packageVersion==='string'&&versionGreater('2.2.0',p.packageVersion))))))return;resets[p.group].push({round:p.round,at:e.at});s.rounds[p.group]=p.round;return}if(k==='review'){reviews.push(e);return}if(k!=='attempt')return;const loc=ids.get(p.activity);if(!loc||loc.group!==p.group||!p.record)return;const changedFormat=writingUpdate&&p.packageVersion==='2.4.0'&&oldQuestions.get(loc.q.id)?.kind==='fill'&&loc.q.kind==='pick';
 const historicalValue=value=>value?.legacy===true?value:{legacy:true,value,...(changedFormat&&!loc.legacy?{sourceVersion:'2.4.0'}:{})};
 const r=loc.legacy||changedFormat?{...p.record,response:historicalValue(p.record.response),errors:(p.record.errors||[]).map(historicalValue)}:p.record;const activity=loc.q.id;
 if(p.group==='study'){const o=study.get(activity);const legacySolved=!!r.solved&&d.manifest.learningRevision===COVERAGE_REFRESH&&olderThanCoverage(p.packageVersion);let errors=Array.isArray(r.errors)?r.errors:[];if(!o){study.set(activity,{first:r.first??null,attempts:Math.max(1,r.attempts||1),solved:!!r.solved,...(d.manifest.learningRevision===COVERAGE_REFRESH?{legacySolved}:{}),response:r.response,review:null,errors:[...errors],at:r.at||e.at});}else{const use=!!r.solved||!o.solved;study.set(activity,{...o,attempts:o.attempts+Math.max(1,r.attempts||1),solved:o.solved||!!r.solved,...(d.manifest.learningRevision===COVERAGE_REFRESH?{legacySolved:o.legacySolved||legacySolved}:{}),response:use?r.response:o.response,errors:[...o.errors,...errors],at:use?(r.at||e.at):o.at});}}
 else {const round=p.round||'initial',m=exams[p.group];if(!m.has(round))m.set(round,new Map());const bank=m.get(round);if(!bank.has(activity))bank.set(activity,{ok:r.ok??null,first:r.first??null,response:r.response,review:null,at:r.at||e.at,packageVersion:p.packageVersion});}
 }
 for(const e of list){if(e.kind==='import'){// Legacy import is accepted only as seed, never overwrites existing evidence.
  const base=e.payload?.state;if(!base)continue;
  if(d.manifest.learningRevision===COVERAGE_REFRESH&&['2.2.0','2.3.2'].includes(e.payload.packageVersion)){
   // A legacy backup is positional. Resolve its old indices to stable IDs, never to the new positions.
   let prior={...d,manifest:{...d.manifest,packageVersion:e.payload.packageVersion},pages:d.pages.map((p,i)=>{const old=d.manifest.previousPageIds[i].map(id=>{const q=bankFor(d,i).find(r=>r.id===id||r.legacyId===id);return e.payload.packageVersion==='2.2.0'?(q.legacyId||q.id):id});return {...p,original:old.slice(0,-1).map(id=>({id})),tasks:[],transfer:{id:old.at(-1)},refuerzo:undefined}}),bbc:d.bbc.slice(0,d.manifest.previousBBCCount).map(q=>({...q,id:q.legacyId||q.id})),final:d.final.map(q=>({...q,id:q.legacyId||q.id}))};
   for(const sub of diff(blank(),base,prior,(kind,payload)=>({id:e.id,kind,payload,at:e.at})))apply(sub);for(const h of base.history||[])s.history.push(clone(h));continue;
  }
  if(writingUpdate&&e.payload.packageVersion==='2.4.0'){
   const prior={...d,manifest:{...d.manifest,packageVersion:'2.4.0'}};
   for(const sub of diff(blank(),base,prior,(kind,payload)=>({id:e.id,kind,payload,at:e.at})))apply(sub);for(const h of base.history||[])s.history.push(clone(h));continue;
  }
  if(isGuided(d)&&e.payload.packageVersion!==d.manifest.packageVersion)continue;for(const sub of diff(blank(),base,d,(kind,payload)=>({id:e.id,kind,payload,at:e.at})))apply(sub);for(const h of base.history||[])s.history.push(clone(h));
 }else apply(e);}
 for(const e of reviews){const p=e.payload,loc=ids.get(p.activity);if(!loc||loc.group!==p.group||typeof p.review!=='boolean')continue;const r=p.group==='study'?study.get(loc.q.id):exams[p.group]?.get(p.round||'initial')?.get(loc.q.id);if(r)r.review=p.review;}
 // Earlier non-guided journals have no version tag. The latest archived index
 // is append-only over earlier editions, so it resolves their positions and IDs.
 // Keep those records separate from the new assessment, including incorrect
 // attempts and validated open answers. Never write synthetic cloud events.
 const old=latestPreGuided(d);
 if(old){
  const oldEvents=list.filter(e=>{const p=e.payload||{};return p.learningMode!==GUIDED_MODE&&(!p.packageVersion||!!d.preGuidedHistory[p.packageVersion]);});
  if(oldEvents.length){
   const previous=reduce(oldEvents,old),status=learningStatus(previous,old);
   s.preGuided={version:old.manifest.packageVersion,state:previous,status,eventCount:oldEvents.length};
   for(const [i,p] of Object.entries(previous.pages))if(p.done&&old.pages[+i])legacyDone.set(String(old.pages[+i].page),previous.dates[i]||'');
  }
 }
 d.pages.forEach((p,i)=>{const bank=bankFor(d,i),items={};bank.forEach((q,j)=>{if(study.has(q.id))items[j]=study.get(q.id)});const needs=Object.values(items).some(r=>r.first===false),required=bank.length-(p.refuerzo&&!needs?1:0),complete=required>0&&bank.slice(0,required).every((q,j)=>items[j]?.solved);const legacy=isGuided(d)&&(legacyDone.has(String(p.page))||(d.manifest.learningRevision===COVERAGE_REFRESH&&d.manifest.previousPageIds[i].every(id=>{const q=bank.find(r=>r.id===id||r.legacyId===id);return q&&study.get(q.id)?.legacySolved})));if(Object.keys(items).length||done.has(String(p.page))||legacy)s.pages[i]={items,done:complete||legacy,...(legacy&&!complete?{legacyDone:true}:{})};if(complete||legacy)s.dates[i]=done.get(String(p.page))||legacyDone.get(String(p.page))||Object.values(items).map(r=>r.at).sort().at(-1)||'';});
 for(const g of ['bbc','mastery']){const bank=g==='bbc'?d.bbc:d.final;for(const [round,answers] of exams[g]){const indexed={};bank.forEach((q,j)=>{if(answers.has(q.id))indexed[j]=answers.get(q.id)});if(round===s.rounds[g])s[g]=indexed;else s.history.push({test:g,date:resets[g].find(x=>x.round===round)?.at||Object.values(indexed).map(r=>r.at).sort().at(-1),answers:indexed,round});}}
 if(d.manifest.learningRevision===COVERAGE_REFRESH){
  const previous=d.bbc.slice(0,d.manifest.previousBBCCount),records=previous.map((q,i)=>s.bbc[i]);
  if(records.length&&records.every(r=>r&&olderThanCoverage(r.packageVersion))&&records.filter(r=>r.ok===true).length/records.length>=.9)s.legacyBBC=true;
 }
 if(s.preGuided&&!list.some(e=>e.kind==='nav'&&e.payload?.learningMode===GUIDED_MODE)){
  const p=old.pages[s.preGuided.state.last]?.page,i=d.pages.findIndex(x=>String(x.page)===String(p));
  const first=d.pages.findIndex((x,j)=>j<d.manifest.requiredPages&&!s.pages[j]?.done);if(i>=0)s.last=first<0?Math.min(i,d.manifest.requiredPages-1):Math.min(i,first);
 }
 return s;
}
export function summary(state,d){const done=Object.entries(state.pages).filter(([i,p])=>+i<d.manifest.requiredPages&&p.done).length;const score=(bank,rec)=>({total:bank.length,answered:bank.filter((q,i)=>!!rec[i]).length,correct:bank.filter((q,i)=>q.kind==='open'?rec[i]?.review===true:rec[i]?.ok).length,pending:bank.filter((q,i)=>q.kind==='open'&&rec[i]&&rec[i].review!==true).length});return {done,total:d.manifest.requiredPages,bbc:score(activeBBC(d,state),state.bbc),mastery:score(d.final,state.mastery)};}

export function learningStatus(state,d){const z=summary(state,d),n=d.manifest.requiredPages;const exam=(bank,rec)=>{let skills={},correct=0,answered=0,pending=0;bank.forEach((q,i)=>{let r=rec[i],ok=q.kind==='open'?r?.review===true:r?.ok===true,k=skills[q.skill]??={n:0,t:0};k.t++;k.n+=Number(ok);correct+=Number(ok);answered+=Number(!!r);pending+=Number(q.kind==='open'&&!!r&&r.review==null)});return {correct,answered,pending,total:bank.length,pass:bank.length>0&&answered===bank.length&&!pending&&correct/bank.length>=.9,skills}};const b=exam(activeBBC(d,state),state.bbc),m=exam(d.final,state.mastery);let oralPending=0,oralIncorrect=0;for(let i=0;i<n;i++){let bank=bankFor(d,i),items=state.pages[i]?.items||{};bank.forEach((q,j)=>{if(q.kind!=='open'||!items[j])return;let r=items[j];if(r.review===false)oralIncorrect++;else if(r.review!==true)oralPending++})}const finished=z.done===n&&b.answered===b.total&&m.answered===m.total,mastered=(finished&&b.pass&&m.pass&&Object.values(m.skills).every(x=>x.n/x.t>=.8)&&!oralPending&&!oralIncorrect)||state.preGuided?.status?.mastered===true,started=(state.preGuided?.status?.stage&&state.preGuided.status.stage!=='ready')||z.done>0||b.answered>0||m.answered>0||Object.entries(state.pages).some(([i,v])=>+i<n&&Object.keys(v.items||{}).length);const practiced=[];for(let i=0;i<n;i++){const bank=bankFor(d,i);for(const [j,r] of Object.entries(state.pages[i]?.items||{})){if(bank[+j]&&bank[+j].kind!=='open')practiced.push(r)}}const practice={answered:practiced.length,firstCorrect:practiced.filter(r=>r.first===true).length,retries:practiced.reduce((sum,r)=>sum+Math.max(0,(r.attempts||1)-1),0)};return {...z,practice,...(state.preGuided?{previous:{version:state.preGuided.version,eventCount:state.preGuided.eventCount,practice:state.preGuided.status.practice,done:state.preGuided.status.done,total:state.preGuided.status.total,bbc:state.preGuided.status.bbc,mastery:state.preGuided.status.mastery,mastered:state.preGuided.status.mastered}}:{}),legacyReadings:Object.entries(state.pages).filter(([i,p])=>+i<n&&p.legacyDone).length,mastered,stage:mastered?'completed':finished&&(oralPending+b.pending+m.pending)>0?'validation':finished?'review':started?'progress':'ready',oralPending,oralIncorrect}}
export function previousBlocker(unit,assigned,statuses){return assigned.filter(x=>x.course===unit.course&&x.number<unit.number).sort((a,b)=>a.number-b.number||a.id.localeCompare(b.id)).find(x=>!statuses.get(x.id)?.mastered)||null}



