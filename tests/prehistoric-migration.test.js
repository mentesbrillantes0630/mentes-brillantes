import test from 'node:test';
import assert from 'node:assert/strict';
import {compatible,compactIndex,validateIndex,validate,preGuidedSnapshot,GUIDED_MODE,COVERAGE_REFRESH,MIXED_REFRESH} from '../public/package.js';
import {blank,diff,reduce,learningStatus,previousBlocker} from '../public/progress.js';
import {historicalBank} from '../public/backup.js';
const q=(id,kind='pick')=>({id,kind,prompt:'Synthetic practice '+id,skill:'english',source:'practice',explain:'Synthetic answer',...(kind==='fill'?{answer:['yes']}:{options:['yes','no'],answer:0})});
const date='2026-01-01T00:00:00.000Z';
function fixtures(){
 const v232={manifest:{schemaVersion:2,unitId:'test-en-u001',courseId:'test-en',unitNumber:1,courseName:'Test course',title:'Synthetic',theme:'nordic-flow',packageVersion:'2.3.2',requiredPages:1,learningMode:GUIDED_MODE,learningRevision:MIXED_REFRESH,assessment:{adultValidationRequired:false},sections:[{a:0,b:0,name:'Part'}],audioDuration:1},pages:[{page:'1',title:'Part',guide:'Read',original:[],tasks:[q('study-1','fill')],transfer:q('transfer'),oral:'',oralId:'oral',image:'data:image/jpeg;base64,AA==',audio:'cassette'}],bbc:[q('bbc','fill')],final:[q('final','fill')],audio:'data:audio/mpeg;base64,AA==',testImage:'data:image/jpeg;base64,AA==',segments:{cassette:[0,1]}};
 const prev=structuredClone(v232);Object.assign(prev.manifest,{schemaVersion:3,packageVersion:'2.4.0',learningRevision:COVERAGE_REFRESH,previousBBCCount:1,previousPageIds:[['study-1','transfer']]});prev.pages[0].tasks.push(q('extra'));prev.bbc.push(q('bbc-extra'));prev.historyBanks={'2.2.0':historicalBank(v232),'2.3.2':historicalBank(v232)};
 const next=structuredClone(prev);next.manifest.packageVersion='2.4.1';next.historyBanks['2.4.0']=historicalBank(prev);for(const x of [next.pages[0].tasks[0],next.bbc[0],next.final[0]])Object.assign(x,{kind:'pick',options:['no','yes'],answer:1});
 const old=structuredClone(v232);delete old.manifest.learningMode;delete old.manifest.learningRevision;old.manifest.packageVersion='1.0.0';old.manifest.assessment.adultValidationRequired=true;old.pages[0].tasks=[q('old-q','fill')];old.pages[0].transfer=q('old-transfer');old.pages[0].oralId='old-oral';old.pages[0].oral='Read aloud';old.bbc=[q('old-bbc')];old.final=[q('old-final')];
 next.preGuidedHistory={'1.0.0':preGuidedSnapshot(old)};return {old,prev,next};
}
let n=0;const ev=(kind,payload)=>({kind,payload,id:String(++n).padStart(6,'0'),at:date});
const r=(response,extra={})=>({first:true,solved:true,ok:true,response,errors:[],attempts:1,at:date,...extra});
const project=(d,events)=>learningStatus(reduce(events,d),d);
test('migrate only the exact original archive, retain archive thereafter, do not accept fabricated or duplicate ids',()=>{
 const {old,prev,next}=fixtures();validate(old);validate(next);validateIndex(compactIndex(next));assert(compatible(old,next));assert(compatible(prev,next));assert(!compatible(next,old));const missing=structuredClone(next);delete missing.preGuidedHistory;assert(!compatible(old,missing));assert(!compatible(next,missing));
 let tampered=structuredClone(next);tampered.preGuidedHistory['1.0.0'].pages[0].tasks[0].answer=['different'];assert(!compatible(old,tampered));
 tampered=structuredClone(next);tampered.preGuidedHistory['1.0.0'].pages[0].tasks[0].id='study-1';assert.throws(()=>validate(tampered));assert.throws(()=>validateIndex(compactIndex(tampered)));
});
test('late events and repeats preserve exact prior records without assigning them to new questions',()=>{
 const {old,next}=fixtures();let s=blank();s.pages[0]={done:true,items:{0:r('yes',{first:false,attempts:2,errors:['wrong']}),1:r(0),2:r('spoken',{review:true})}};s.dates[0]=date;s.bbc[0]=r(0);const events=diff(blank(),s,old,ev);
 const idx=validateIndex(compactIndex(next)),prior=project(old,events);
 for(const d of [next,idx]){let state=reduce([...events,...events],d),z=learningStatus(state,d);assert.equal(z.done,1);assert.equal(z.legacyReadings,1);assert.deepEqual(z.previous.practice,prior.practice);assert.equal(z.previous.bbc.correct,1);assert.equal(z.bbc.answered,0);assert.equal(z.practice.answered,0);assert.equal(z.mastered,false);assert.deepEqual(state.preGuided.state.pages[0].items[0].errors,['wrong']);}
 s.mastery[0]=r(0);const late=diff(blank(),s,old,ev).filter(e=>e.payload?.group==='mastery');assert(project(idx,[...events,...late]).mastered);assert.equal(project(idx,[...events,...late]).mastery.answered,0);
 const unit={id:'next',course:'test',number:2};assert.equal(previousBlocker(unit,[{id:'old',course:'test',number:1},unit],new Map([['old',project(next,[...events,...late])]])),null);
});
test('partial older evidence is preserved but cannot unlock; new attempts stay separate and count after migration',()=>{
 const {old,next}=fixtures();let s=blank();s.pages[0]={done:false,items:{0:r('no',{first:false,solved:false,errors:['no']})}};const oldEv=diff(blank(),s,old,ev);let current=blank();current.pages[0]={done:false,items:{0:r(1)}};const newEv=diff(blank(),current,next,ev);let z=project(next,[...newEv,...oldEv]);assert.equal(z.done,0);assert.equal(z.previous.practice.answered,1);assert.equal(z.previous.practice.firstCorrect,0);assert.equal(z.practice.answered,1);assert.equal(z.practice.firstCorrect,1);assert(!z.mastered);assert.equal(z.stage,'progress');
});
