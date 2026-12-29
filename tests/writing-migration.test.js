import test from 'node:test';
import assert from 'node:assert/strict';
import {compatible,compactIndex,validateIndex,validate,GUIDED_MODE,COVERAGE_REFRESH,MIXED_REFRESH} from '../public/package.js';
import {blank,diff,reduce,learningStatus} from '../public/progress.js';
import {historicalBank,validateHistoricalReport} from '../public/backup.js';
const q=(id,kind='pick')=>({id,kind,prompt:'Synthetic practice',skill:'english',source:'practice',explain:'Synthetic answer',...(kind==='fill'?{answer:['yes']}:{options:['yes','no'],answer:0})});
const date='2026-01-01T00:00:00.000Z';
function fixtures(){
 let old={manifest:{schemaVersion:2,unitId:'test-en-u001',courseId:'test-en',unitNumber:1,courseName:'Test course',title:'Synthetic',theme:'nordic-flow',packageVersion:'2.3.2',requiredPages:1,learningMode:GUIDED_MODE,learningRevision:MIXED_REFRESH,assessment:{adultValidationRequired:false},sections:[{a:0,b:0,name:'Part'}],audioDuration:1},pages:[{page:'1',title:'Part',guide:'Read',original:[],tasks:[q('study-1','fill')],transfer:q('transfer'),oral:'',oralId:'oral',image:'data:image/jpeg;base64,AA==',audio:'cassette'}],bbc:[q('bbc','fill')],final:[q('final','fill')],audio:'data:audio/mpeg;base64,AA==',testImage:'data:image/jpeg;base64,AA==',segments:{cassette:[0,1]}};
 const a=structuredClone(old);Object.assign(a.manifest,{schemaVersion:3,packageVersion:'2.4.0',learningRevision:COVERAGE_REFRESH,previousBBCCount:1,previousPageIds:[['study-1','transfer']]});a.pages[0].tasks.push(q('extra'));a.bbc.push(q('bbc-extra'));a.historyBanks={'2.2.0':historicalBank(old),'2.3.2':historicalBank(old)};
 const b=structuredClone(a);b.manifest.packageVersion='2.4.1';b.historyBanks['2.4.0']=historicalBank(a);
 for(const x of [b.pages[0].tasks[0],b.bbc[0],b.final[0]])Object.assign(x,{kind:'pick',options:['no','yes'],answer:1});
 return {old,a,b};
}
let n=0;
const event=(kind,payload)=>({kind,payload,id:String(++n).padStart(6,'0'),at:date});
const correct=q=>({first:true,solved:true,ok:true,response:q.kind==='fill'?q.answer[0]:q.answer,errors:[],attempts:1,at:date});
test('writing refresh checks archived previous version and prohibits silent answer edits and downgrades',()=>{
 const {old,a,b}=fixtures();validate(a);validate(b);assert(compatible(a,b));assert(compatible(old,b));assert(compatible(b,b));assert(!compatible(b,a));
 let forged=structuredClone(b);forged.bbc[0].answer=0;assert(!compatible(a,forged));assert.throws(()=>validate(forged));
 forged=structuredClone(b);forged.historyBanks['2.4.0'].bbc[0].answer=['no'];assert(!compatible(a,forged));
 forged=structuredClone(b);forged.pages[0].tasks.reverse();assert(!compatible(a,forged));
});
test('old answer remains historical content; partial new test cannot become an old approved test; parent metrics match',()=>{
 const {a,b}=fixtures();const s=blank();s.pages[0]={done:false,items:{0:{...correct(a.pages[0].tasks[0]),first:false,attempts:2,errors:['wrong']}}};s.bbc[0]=correct(a.bbc[0]);let e=diff(blank(),s,a,event);
 for(const d of [b,validateIndex(compactIndex(b))]){const st=reduce([...e,...e],d),z=learningStatus(st,d);assert(!st.pages[0].done);assert(!st.legacyBBC);assert.equal(z.bbc.total,2);assert(!z.mastered);assert.deepEqual(z.practice,{answered:1,firstCorrect:0,retries:1});}
 const st=reduce(e,b);assert.deepEqual(st.pages[0].items[0].response,{legacy:true,value:'yes',sourceVersion:'2.4.0'});assert.deepEqual(st.pages[0].items[0].errors[0],{legacy:true,value:'wrong',sourceVersion:'2.4.0'});
});
test('full approved 2.4.0 record and positional report retain full marks without touching assignments',()=>{
 const {a,b}=fixtures(),s=blank();s.pages[0]={done:true,items:{0:correct(a.pages[0].tasks[0]),1:correct(a.pages[0].tasks[1]),2:correct(a.pages[0].transfer)}};s.bbc={0:correct(a.bbc[0]),1:correct(a.bbc[1])};s.mastery={0:correct(a.final[0])};s.dates[0]=date;
 const ev=diff(blank(),s,a,event);for(const d of [b,validateIndex(compactIndex(b))]){const status=learningStatus(reduce(ev,d),d);assert(status.mastered);assert.equal(status.bbc.total,2);}
 const raw={version:3,packageVersion:'2.4.0',unitId:b.manifest.unitId,courseId:b.manifest.courseId,unidad:1,studentId:'synthetic',estudiante:'Synthetic',detalle:s};
 const state=validateHistoricalReport(raw,b,{id:'synthetic',label:'Synthetic'});assert(learningStatus(reduce([event('import',{packageVersion:'2.4.0',state})],b),b).mastered);assert.throws(()=>validateHistoricalReport({...raw,studentId:'other'},b,{id:'synthetic',label:'Synthetic'}));
});
