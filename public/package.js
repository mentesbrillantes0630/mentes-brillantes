export const GUIDED_MODE='guided-choice-v2';
export const LEARNING_REFRESH='guided-learning-refresh-v1';
export const MIXED_REFRESH='guided-mixed-v1';
export const COVERAGE_REFRESH='guided-coverage-v1';
export const isGuided=d=>d?.manifest?.learningMode===GUIDED_MODE;
export const academicVersion=d=>d?.manifest?.packageVersion==='2.4.2'&&d.manifest.academicVersion==='2.4.1'&&d.manifest.learningRevision===COVERAGE_REFRESH?'2.4.1':d?.manifest?.packageVersion;
const audioRevision=d=>academicVersion(d)!==d?.manifest?.packageVersion;
const objective=q=>['pick','match','order','fill'].includes(q?.kind);
export const versionGreater=(a,b)=>{if(!a||!b)return false;const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;};
const fail=m=>{throw Error(m)};const id=/^[a-z0-9][a-z0-9-]{0,79}$/;const version=/^[0-9]+\.[0-9]+\.[0-9]+$/;const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);const media=(s,p)=>typeof s==='string'&&s.startsWith(p)&&/^[A-Za-z0-9+/=]+$/.test(s.slice(p.length));
export function validate(d){if(!obj(d)||!obj(d.manifest))fail('No hay manifiesto de unidad.');let m=d.manifest;if(!id.test(m.unitId)||!id.test(m.courseId)||!version.test(m.packageVersion)||!Number.isInteger(m.unitNumber)||m.unitNumber<1||typeof m.title!=='string'||m.title.length>180||typeof m.courseName!=='string'||m.theme!=='nordic-flow'||(m.schemaVersion!==2&&!(m.schemaVersion===3&&m.learningRevision===COVERAGE_REFRESH)))fail('Manifiesto incompatible.');if(!Array.isArray(d.pages)||!d.pages.length||d.pages.length>150||!Number.isInteger(m.requiredPages)||m.requiredPages<1||m.requiredPages>d.pages.length||(d.pages.length-m.requiredPages>1&&m.optionalExtension!==true))fail('Páginas obligatorias inválidas.');if(m.optionalExtension===true&&(!d.pages.slice(m.requiredPages).every(p=>p?.optional===true)||new Set(d.pages.map(p=>p?.page)).size!==d.pages.length||d.pages.slice(0,m.requiredPages).some(p=>p?.optional===true)))fail('Extensión opcional inválida.');if(!Array.isArray(m.sections)||!m.sections.length)fail('Ruta temática ausente.');let next=0;for(const s of m.sections){if(s.a!==next||!Number.isInteger(s.b)||s.b<s.a||s.b>=d.pages.length||typeof s.name!=='string')fail('Ruta temática incompleta.');next=s.b+1;}if(next!==d.pages.length)fail('Faltan páginas en la ruta.');if(!media(d.audio,'data:audio/mpeg;base64,')||!(media(d.testImage,'data:image/jpeg;base64,')||media(d.testImage,'data:image/webp;base64,'))||!Number.isFinite(m.audioDuration)||m.audioDuration<=0)fail('Medios ausentes.');if(d.sourcePdf&&!media(d.sourcePdf,'data:application/pdf;base64,'))fail('PDF inválido.');if(!obj(d.segments))fail('Segmentos inválidos.');for(const [k,v] of Object.entries(d.segments))if(!id.test(k)||!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||v[0]<0||v[1]<=v[0]||v[1]>m.audioDuration)fail('Corte inválido: '+k);
 if((m.academicVersion!=null||m.packageVersion==='2.4.2'&&m.learningRevision===COVERAGE_REFRESH)&&!audioRevision(d))fail('Revisión de audio incompatible.');if(m.learningRevision===COVERAGE_REFRESH&&(m.schemaVersion!==3||!isGuided(d)||!migrationShape(d)||!historicalShape(d)))fail('Migración de cobertura inválida.');if(m.learningMode!=null&&!isGuided(d))fail('Modo de aprendizaje desconocido.');if(isGuided(d)&&m.assessment?.adultValidationRequired!==false)fail('El modo guiado no requiere validación adulta.');const seen=new Set();function check(q){if(!obj(q)||!(typeof q.id==='string'&&/^[A-Za-z0-9][A-Za-z0-9 -]{0,100}$/.test(q.id))||seen.has(q.id)||typeof q.prompt!=='string'||typeof q.explain!=='string'||typeof q.source!=='string'||typeof q.skill!=='string'||!['pick','fill','order','match','open'].includes(q.kind))fail('Actividad inválida o repetida: '+q?.id);seen.add(q.id);if(isGuided(d)&&!objective(q))fail('El modo guiado solo admite actividades objetivas.');if(q.pronounce!=null&&(typeof q.pronounce!=='string'||q.pronounce.length<1||q.pronounce.length>120))fail('Frase oral inválida');if(q.legacyId!=null&&(typeof q.legacyId!=='string'||q.legacyId===q.id||seen.has(q.legacyId)))fail('Identidad anterior inválida');if(q.legacyId)seen.add(q.legacyId);if(q.presentation!=null){if(q.presentation!=='choiceRows'||q.kind!=='match'||!Array.isArray(q.options)||!Array.isArray(q.targets)||!Array.isArray(q.answer)||!Array.isArray(q.choiceRows)||q.choiceRows.length!==q.options.length||!q.choiceRows.every((r,i)=>Array.isArray(r)&&r.length>=2&&r.length<=4&&new Set(r).size===r.length&&r.every(j=>Number.isInteger(j)&&j>=0&&j<q.targets.length)&&r.includes(q.answer[i])))fail('Selección agrupada inválida.');}if(q.audio&&!d.segments[q.audio])fail('Segmento no existe');if(q.pronounceAudio&&(!q.pronounce||!d.segments[q.pronounceAudio]))fail('Modelo oral inválido');if(q.kind==='pick'&&(!Array.isArray(q.options)||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length))fail('Opción inválida');if(q.kind==='fill'&&(!Array.isArray(q.answer)||!q.answer.length||q.answer.some(x=>typeof x!=='string')))fail('Respuesta inválida');if(['match','order'].includes(q.kind)&&(!Array.isArray(q.options)||!Array.isArray(q.answer)||q.answer.length!==q.options.length||q.answer.some(x=>!Number.isInteger(x)||x<0||x>=(q.kind==='match'?(q.targets?.length||0):q.options.length))))fail('Orden/relación inválido');for(const a of [q.options,q.targets])if(a&&(!Array.isArray(a)||a.some(x=>typeof x!=='string')))fail('Opciones inválidas');}
 for(const p of d.pages){if(typeof p.page!=='string'||typeof p.title!=='string'||typeof p.guide!=='string'||typeof p.oral!=='string'||!media(p.image,'data:image/jpeg;base64,')||!Array.isArray(p.original)||!Array.isArray(p.tasks)||!p.transfer||(p.audio&&!d.segments[p.audio]))fail('Lectura inválida');[...p.original,...p.tasks,p.transfer,...(p.refuerzo?[p.refuerzo]:[])].forEach(check);if(isGuided(d)){if(p.oral!==''||typeof p.oralId!=='string'||seen.has(p.oralId))fail('Práctica oral incompatible con modo guiado.');seen.add(p.oralId);}else check({id:p.oralId,kind:'open',prompt:p.oral,explain:'oral',source:'oral',skill:'oral'});}
 for(const a of [d.bbc,d.final]){if(!Array.isArray(a)||!a.length)fail('Falta un test.');a.forEach(check)}if(m.learningRevision===COVERAGE_REFRESH&&academicVersion(d)==='2.4.1'&&(!writingRefresh(d)||!writingRefreshShape(d)))fail('Actualización de escritura incompatible.');if(d.preGuidedHistory&&!preGuidedShape(d,true))fail('Historial anterior incompatible.');return d;
}
export async function decode(file){if(file.size>55*1024*1024)fail('Paquete mayor de 55 MiB.');let stream=file.stream().pipeThrough(new DecompressionStream('gzip')),r=stream.getReader(),chunks=[],n=0;while(true){let {value,done}=await r.read();if(done)break;n+=value.length;if(n>100*1024*1024){await r.cancel();fail('Paquete descomprimido demasiado grande.')}chunks.push(value)}let raw=JSON.parse(await new Blob(chunks).text());if(raw.format!=='mbunit'||raw.version!==1)fail('Formato .mbunit desconocido.');return validate(raw.data);}
export const meta=d=>({id:d.manifest.unitId,courseId:d.manifest.courseId,course:d.manifest.courseName,title:d.manifest.title,number:d.manifest.unitNumber,version:d.manifest.packageVersion,required:d.manifest.requiredPages,bbcCount:d.bbc.length,masteryCount:d.final.length});
export function catalogConflict(m,catalog){const name=x=>String(x||'').trim().toLowerCase();return catalog.find(x=>x.id!==m.id&&x.number===m.number&&((x.courseId&&m.courseId&&x.courseId===m.courseId)||name(x.course)===name(m.course)))||null;}
const bank=p=>[...p.original,...p.tasks,p.transfer,...(p.refuerzo?[p.refuerzo]:[])];
function migrationShape(d){let m=d.manifest;return Number.isInteger(m.previousBBCCount)&&m.previousBBCCount>0&&m.previousBBCCount<=d.bbc?.length&&Array.isArray(m.previousPageIds)&&m.previousPageIds.length===d.pages.length&&m.previousPageIds.every((ids,i)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&bank(d.pages[i]).some(q=>q.id===id||q.legacyId===id)));}
const historicalDesc=q=>({id:q.id,kind:q.kind,skill:q.skill,answer:q.answer,...(q.options?{options:q.options}:{}),...(q.targets?{targets:q.targets}:{})});
const historicalBank=d=>({pages:d.pages.map(p=>bank(p).map(historicalDesc)),bbc:d.bbc.map(historicalDesc),mastery:d.final.map(historicalDesc)});
function historicalShape(d){
 const m=d.manifest,h=d.historyBanks;if(!obj(h))return false;
 const valid=q=>obj(q)&&objective(q)&&typeof q.id==='string'&&typeof q.skill==='string'&&(q.kind==='fill'?Array.isArray(q.answer)&&q.answer.length>0&&q.answer.every(x=>typeof x==='string'):Array.isArray(q.options)&&q.options.every(x=>typeof x==='string')&&(q.kind==='pick'?Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length:Array.isArray(q.answer)&&q.answer.length===q.options.length&&q.answer.every(x=>Number.isInteger(x)&&x>=0&&x<(q.kind==='match'?(q.targets?.length||0):q.options.length))&&(q.kind!=='match'||Array.isArray(q.targets)&&q.targets.every(x=>typeof x==='string'))));
 for(const v of ['2.2.0','2.3.2']){
  const b=h[v];if(!obj(b)||!Array.isArray(b.pages)||b.pages.length!==d.pages.length||!Array.isArray(b.bbc)||b.bbc.length!==m.previousBBCCount||!Array.isArray(b.mastery)||b.mastery.length!==d.final.length)return false;
  if(!b.pages.every((qs,i)=>Array.isArray(qs)&&qs.length===m.previousPageIds[i].length&&qs.every((q,j)=>{const n=bank(d.pages[i]).find(r=>r.id===m.previousPageIds[i][j]||r.legacyId===m.previousPageIds[i][j]);return valid(q)&&n&&(v==='2.2.0'?q.id===(n.legacyId||n.id):q.id===m.previousPageIds[i][j])})))return false;
  if(!b.bbc.every((q,i)=>valid(q)&&q.id===(d.bbc[i].legacyId||d.bbc[i].id))||!b.mastery.every((q,i)=>valid(q)&&q.id===(d.final[i].legacyId||d.final[i].id)))return false;
 }
 return true;
}

// Exact older curriculum snapshots, no pupil records or media. These are only
// used for historical projection; old question IDs never award new scores.
export function preGuidedSnapshot(d){
 const m=d.manifest,q=x=>({...historicalDesc(x),prompt:x.prompt,explain:x.explain,source:x.source});
 return {manifest:{unitId:m.unitId,courseId:m.courseId,unitNumber:m.unitNumber,packageVersion:m.packageVersion,requiredPages:m.requiredPages,...(m.optionalExtension===true?{optionalExtension:true}:{})},pages:d.pages.map(p=>({page:p.page,title:p.title,original:p.original.map(q),tasks:p.tasks.map(q),transfer:q(p.transfer),oralId:p.oralId,oral:p.oral,...(p.refuerzo?{refuerzo:q(p.refuerzo)}:{}),...(p.optional===true?{optional:true}:{})})),bbc:d.bbc.map(q),final:d.final.map(q)};
}
function preGuidedIndex(d){
 const q=x=>({id:x.id,kind:x.kind,skill:x.skill});
 return {manifest:d.manifest,pages:d.pages.map(p=>({page:p.page,original:p.original.map(q),tasks:p.tasks.map(q),transfer:q(p.transfer),oralId:p.oralId,...(p.refuerzo?{refuerzo:q(p.refuerzo)}:{}),...(p.optional===true?{optional:true}:{})})),bbc:d.bbc.map(q),final:d.final.map(q)};
}
function preGuidedShape(d,full){
 const h=d.preGuidedHistory,m=d.manifest;if(!obj(h)||!isGuided(d)||m.learningRevision!==COVERAGE_REFRESH||academicVersion(d)!=='2.4.1'||!Object.keys(h).length||Object.keys(h).length>8||!id.test(m.unitId)||!id.test(m.courseId)||!Number.isInteger(m.unitNumber))return false;
 const active=new Set([...d.pages.flatMap(bank),...d.bbc,...d.final].flatMap(q=>[q.id,q.legacyId]));
 let before=null;for(const v of Object.keys(h).sort((a,b)=>versionGreater(a,b)?1:-1)){
   let a=h[v],am=a?.manifest;if(!/^1\.[0-9]+\.[0-9]+$/.test(v)||!am||am.packageVersion!==v||am.unitId!==m.unitId||am.courseId!==m.courseId||am.unitNumber!==m.unitNumber||am.learningMode!=null||a.preGuidedHistory||!Array.isArray(a.pages)||!Array.isArray(a.bbc)||!a.bbc.length||!Array.isArray(a.final)||!a.final.length)return false;
   try{validateIndex(a)}catch{return false}
   if(new Set(a.pages.map(p=>p.page)).size!==a.pages.length||a.pages.length>150||a.pages.length>am.requiredPages&&a.pages.slice(am.requiredPages).length>1&&am.optionalExtension!==true)return false;
   if([...a.pages.flatMap(p=>[...bank(p),{id:p.oralId}]),...a.bbc,...a.final].some(q=>active.has(q.id)))return false;
   if(full&&(!a.pages.every(p=>typeof p.title==='string'&&typeof p.oral==='string')||[...a.pages.flatMap(bank),...a.bbc,...a.final].some(q=>typeof q.prompt!=='string'||typeof q.explain!=='string'||typeof q.source!=='string')))return false;
   // The only multi-version archive is append-only: prior IDs/positions and exact answers stay intact.
   if(before){if(full&&!compatible(before,a))return false;if(!full){const x=preGuidedIndex(before),y=preGuidedIndex(a);if(x.manifest.requiredPages!==y.manifest.requiredPages||JSON.stringify(x.pages)!==JSON.stringify(y.pages.slice(0,x.pages.length))||JSON.stringify(x.bbc)!==JSON.stringify(y.bbc)||JSON.stringify(x.final)!==JSON.stringify(y.final))return false;}}
   before=a;
 }
 return true;
}
export function latestPreGuided(d){let h=d.preGuidedHistory;if(!h)return null;let k=Object.keys(h).sort((a,b)=>versionGreater(a,b)?1:-1).at(-1);return h[k]||null;}

const writingRefresh=d=>d?.manifest?.learningRevision===COVERAGE_REFRESH&&academicVersion(d)==='2.4.1'&&obj(d.historyBanks?.['2.4.0']);
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
function writingRefreshShape(d){
 const h=d.historyBanks?.['2.4.0'];
 if(!h||!Array.isArray(h.pages)||h.pages.length!==d.pages.length||!Array.isArray(h.bbc)||!Array.isArray(h.mastery)||h.bbc.length!==d.bbc.length||h.mastery.length!==d.final.length)return false;
 let changed=0;
 const bankOK=(old,now)=>Array.isArray(old)&&old.length===now.length&&old.every((q,i)=>{
  const r=now[i];if(!obj(q)||q.id!==r.id||q.skill!==r.skill||!objective(q))return false;
  if(equal(q,historicalDesc(r)))return q.kind!=='fill'||(Array.isArray(q.answer)&&q.answer.every(a=>typeof a==='string'&&a.trim().split(/\s+/).length===1));
  if(q.kind!=='fill'||r.kind!=='pick'||!Array.isArray(q.answer)||!q.answer.length||q.answer.some(a=>typeof a!=='string')||!Array.isArray(r.options)||r.options.length<2||new Set(r.options).size!==r.options.length||!q.answer.includes(r.options[r.answer]))return false;
  changed++;return true;
 });
 return d.pages.every((p,i)=>bankOK(h.pages[i],bank(p)))&&bankOK(h.bbc,d.bbc)&&bankOK(h.mastery,d.final)&&changed>0;
}
function previousWritingBank(d){
 const h=d.historyBanks['2.4.0'];
 const restore=(q,old)=>{const n={...q,...old};for(const k of ['options','targets'])if(!(k in old))delete n[k];return n};
 return {...d,manifest:{...d.manifest,packageVersion:'2.4.0'},pages:d.pages.map((p,i)=>{
   let j=0;const take=q=>restore(q,h.pages[i][j++]);
   return {...p,original:p.original.map(take),tasks:p.tasks.map(take),transfer:take(p.transfer),...(p.refuerzo?{refuerzo:take(p.refuerzo)}:{})};
 }),bbc:d.bbc.map((q,i)=>restore(q,h.bbc[i])),final:d.final.map((q,i)=>restore(q,h.mastery[i]))};
}

export function compatible(a,b){if(a.manifest.unitId!==b.manifest.unitId||a.manifest.courseId!==b.manifest.courseId||a.manifest.unitNumber!==b.manifest.unitNumber)return false;
 if(a.preGuidedHistory&&!equal(a.preGuidedHistory,b.preGuidedHistory))return false;
 // Audio-only releases retain every academic identifier, question, answer and archive.
 if(audioRevision(b)&&academicVersion(a)===academicVersion(b)){
   if(a.manifest.packageVersion!==b.manifest.packageVersion&&!versionGreater(b.manifest.packageVersion,a.manifest.packageVersion))return false;
   const stripPage=p=>{const {audio,...rest}=p;return rest;};
   return equal(a.pages.map(stripPage),b.pages.map(stripPage))&&equal(a.bbc,b.bbc)&&equal(a.final,b.final)&&equal(a.historyBanks,b.historyBanks)&&equal(a.preGuidedHistory,b.preGuidedHistory)&&a.manifest.requiredPages===b.manifest.requiredPages&&equal(a.manifest.previousPageIds,b.manifest.previousPageIds)&&a.manifest.previousBBCCount===b.manifest.previousBBCCount;
 }
 if(writingRefresh(b)){
  if(!writingRefreshShape(b))return false;
  if(!isGuided(a)&&b.preGuidedHistory?.[a.manifest.packageVersion])return preGuidedShape(b,true)&&equal(preGuidedSnapshot(a),b.preGuidedHistory[a.manifest.packageVersion]);
  const previous=previousWritingBank(b);
  if(a.manifest.packageVersion==='2.4.0'){
   if(a.manifest.learningRevision!==COVERAGE_REFRESH||!equal(historicalBank(a),b.historyBanks['2.4.0'])||!equal(a.historyBanks['2.2.0'],b.historyBanks['2.2.0'])||!equal(a.historyBanks['2.3.2'],b.historyBanks['2.3.2'])||!equal(a.manifest.previousPageIds,b.manifest.previousPageIds)||a.manifest.previousBBCCount!==b.manifest.previousBBCCount)return false;
   return compatible(a,previous);
  }
  // Keep the existing migration rules for devices that have not downloaded 2.4.0 yet.
  if(versionGreater('2.4.0',a.manifest.packageVersion))return compatible(a,previous);
 }
 if(b.manifest.learningRevision===COVERAGE_REFRESH&&a.manifest.learningRevision!==COVERAGE_REFRESH){
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),sig=q=>[q.id,q.kind,q.answer,q.options,q.targets,q.skill,q.legacyId], equivalent=(q,r)=>same(sig(q),sig(r))||(!q.legacyId&&r.legacyId===q.id&&r.id!==q.id&&q.skill===r.skill&&objective(r));
 if(!isGuided(a)||!isGuided(b)||!((a.manifest.learningRevision===MIXED_REFRESH&&['2.3.0','2.3.1','2.3.2'].includes(a.manifest.packageVersion))||(a.manifest.learningRevision===LEARNING_REFRESH&&a.manifest.packageVersion==='2.2.0'))||!versionGreater(b.manifest.packageVersion,a.manifest.packageVersion)||!migrationShape(b)||a.manifest.requiredPages!==b.manifest.requiredPages||a.pages.length!==b.pages.length||b.manifest.previousBBCCount!==a.bbc.length||b.final.length!==a.final.length)return false;
 if(!historicalShape(b)|| (b.historyBanks[a.manifest.packageVersion]&&JSON.stringify(historicalBank(a))!==JSON.stringify(b.historyBanks[a.manifest.packageVersion])))return false;
 const prior=new Set([...a.pages.flatMap(bank),...a.bbc,...a.final].flatMap(q=>[q.id,...(q.legacyId?[q.legacyId]:[])]));
 const matchBank=(x,y)=>x.every(q=>y.some(r=>equivalent(q,r)))&&y.every(r=>x.some(q=>equivalent(q,r))||(!prior.has(r.id)&&!r.legacyId));
 return a.pages.every((p,i)=>{let n=b.pages[i];return p.page===n.page&&p.oralId===n.oralId&&same(bank(p).map(q=>q.id),b.manifest.previousPageIds[i].map(id=>{const q=bank(n).find(r=>r.id===id||r.legacyId===id);return a.manifest.learningRevision===LEARNING_REFRESH?(q.legacyId||q.id):id}))&&matchBank(bank(p),bank(n))})&&a.bbc.every((q,i)=>equivalent(q,b.bbc[i]))&&b.bbc.slice(a.bbc.length).every(q=>!prior.has(q.id)&&!q.legacyId)&&a.final.every((q,i)=>equivalent(q,b.final[i]));
 }if(isGuided(a)&&isGuided(b)&&b.manifest.learningRevision===MIXED_REFRESH&&a.manifest.learningRevision===LEARNING_REFRESH){
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y), sig=q=>[q.id,q.kind,q.answer,q.options,q.targets,q.skill], bank=p=>[...p.original,...p.tasks,p.transfer,...(p.refuerzo?[p.refuerzo]:[])];
 if(!versionGreater(b.manifest.packageVersion,a.manifest.packageVersion)||a.manifest.requiredPages!==b.manifest.requiredPages||a.pages.length!==b.pages.length||!same(a.bbc.map(sig),b.bbc.map(sig))||!same(a.final.map(sig),b.final.map(sig)))return false;
 const oldIds=new Set([...a.pages.flatMap(bank),...a.bbc,...a.final].map(q=>q.id));
 return a.pages.every((p,i)=>{const n=b.pages[i],x=bank(p),y=bank(n);return p.page===n.page&&p.oralId===n.oralId&&x.length===y.length&&x.every((q,j)=>(same(sig(q),sig(y[j]))&&!y[j].legacyId)||(y[j].legacyId===q.id&&!oldIds.has(y[j].id)&&objective(y[j])))});
 }const refresh=isGuided(b)&&b.manifest.learningRevision===LEARNING_REFRESH&&a.manifest.learningRevision!==LEARNING_REFRESH;if(isGuided(a)!==isGuided(b)||refresh){if((isGuided(a)&&!refresh)||!isGuided(b)||!versionGreater(b.manifest.packageVersion,a.manifest.packageVersion))return false;const ids=d=>new Set([...d.pages.flatMap(p=>[...p.original,...p.tasks,p.transfer,...(p.refuerzo?[p.refuerzo]:[]),{id:p.oralId}]),...d.bbc,...d.final].map(q=>q.id));const before=ids(a);return [...ids(b)].every(x=>!before.has(x));}if(a.manifest.packageVersion!==b.manifest.packageVersion&&!versionGreater(b.manifest.packageVersion,a.manifest.packageVersion))return false;const q=x=>[x.id,x.kind,x.answer,x.options,x.targets,x.legacyId],p=x=>[x.page,...[...x.original,...x.tasks,x.transfer,...(x.refuerzo?[x.refuerzo]:[])].map(q),x.oralId],same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);if(a.manifest.unitId!==b.manifest.unitId||a.manifest.courseId!==b.manifest.courseId||a.manifest.unitNumber!==b.manifest.unitNumber||a.manifest.requiredPages!==b.manifest.requiredPages||a.pages.length>b.pages.length||!same(a.pages.map(p),b.pages.slice(0,a.pages.length).map(p))||!same(a.bbc.map(q),b.bbc.map(q))||!same(a.final.map(q),b.final.map(q)))return false;if(a.pages.length===b.pages.length)return true;return b.manifest.optionalExtension===true&&b.pages.slice(b.manifest.requiredPages).every(x=>x.optional===true)&&new Set(b.pages.map(x=>x.page)).size===b.pages.length;}
// Compact, non-media learning index for dashboards on devices without downloads.
export function compactIndex(d){const q=x=>({id:x.id,kind:x.kind,skill:x.skill,...(x.legacyId?{legacyId:x.legacyId}:{})});return {manifest:{requiredPages:d.manifest.requiredPages,...(d.preGuidedHistory?{unitId:d.manifest.unitId,courseId:d.manifest.courseId,unitNumber:d.manifest.unitNumber}:{}),...(d.manifest.learningRevision===COVERAGE_REFRESH?{schemaVersion:3,previousBBCCount:d.manifest.previousBBCCount,previousPageIds:d.manifest.previousPageIds}:{}),...(isGuided(d)?{learningMode:GUIDED_MODE,packageVersion:d.manifest.packageVersion,...(audioRevision(d)?{academicVersion:academicVersion(d)}:{}),...(d.manifest.learningRevision?{learningRevision:d.manifest.learningRevision}:{})}:{})},pages:d.pages.map(p=>({page:p.page,original:p.original.map(q),tasks:p.tasks.map(q),transfer:q(p.transfer),oralId:p.oralId,...(p.refuerzo?{refuerzo:q(p.refuerzo)}:{})})),bbc:d.bbc.map(q),final:d.final.map(q),...(d.preGuidedHistory?{preGuidedHistory:Object.fromEntries(Object.entries(d.preGuidedHistory).map(([v,a])=>[v,preGuidedIndex(a)]))}:{})};}
export function validateIndex(x){if(!obj(x)||!obj(x.manifest)||!Array.isArray(x.pages)||x.pages.length<1||x.pages.length>150||!Number.isInteger(x.manifest.requiredPages)||x.manifest.requiredPages<1||x.manifest.requiredPages>x.pages.length||!Array.isArray(x.bbc)||!Array.isArray(x.final))fail('Índice académico inválido');if((x.manifest.academicVersion!=null||x.manifest.packageVersion==='2.4.2'&&x.manifest.learningRevision===COVERAGE_REFRESH)&&!audioRevision(x))fail('Revisión de audio inválida.');if(x.manifest.learningMode!=null&&(!isGuided(x)||!version.test(x.manifest.packageVersion)))fail('Modo de índice inválido');let seen=new Set();function q(y){if(!obj(y)||typeof y.id!=='string'||seen.has(y.id)||!['pick','fill','order','match','open'].includes(y.kind)||typeof y.skill!=='string')fail('Índice académico inválido');if(isGuided(x)&&!objective(y))fail('Actividad no objetiva en índice guiado');seen.add(y.id);if(y.legacyId!=null){if(typeof y.legacyId!=='string'||seen.has(y.legacyId))fail('Identidad anterior inválida');seen.add(y.legacyId);}}for(let p of x.pages){if(!obj(p)||typeof p.page!=='string'||!Array.isArray(p.original)||!Array.isArray(p.tasks))fail('Lectura del índice inválida');[...p.original,...p.tasks,p.transfer,...(isGuided(x)?[]:[{id:p.oralId,kind:'open',skill:'oral'}]),...(p.refuerzo?[p.refuerzo]:[])].forEach(q);}x.bbc.forEach(q);x.final.forEach(q);if(x.manifest.learningRevision===COVERAGE_REFRESH&&(!isGuided(x)||!migrationShape(x)))fail('Índice de migración inválido');if(x.preGuidedHistory&&!preGuidedShape(x,false))fail('Índice de historial anterior inválido');return x;}



