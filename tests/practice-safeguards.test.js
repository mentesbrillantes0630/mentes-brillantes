import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/engine.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/engine.html',import.meta.url),'utf8');
// Minimal DOM exercising the actual handlers from engine.js, not a copy of their algorithm.
class Element{
 constructor(tag='div'){this.tagName=tag;this.id='';this.className='';this.disabled=false;this.attributes={};this.children=[];this.parent=null;this._text='';this._html='';this.classList={add:(...c)=>this.className=[...new Set([...this.className.split(' ').filter(Boolean),...c])].join(' '),contains:c=>this.className.split(' ').includes(c)}}
 get isConnected(){return !!this.parent}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}
 append(...els){for(const e of els){e.parent=this;this.children.push(e)}}
 before(el){const p=this.parent;el.parent=p;p.children.splice(p.children.indexOf(this),0,el)}
 set innerHTML(v){this._html=String(v);this.children=[];this._text='';for(const m of v.matchAll(/<(div|button|select|input|textarea|p|label)\b([^>]*?)\bid="([^"]+)"([^>]*)>/g)){const e=new Element(m[1]);e.id=m[3];const attr=m[2]+m[4];e.disabled=/\bdisabled\b/.test(attr);e.className=attr.match(/class="([^"]*)"/)?.[1]||'';this.append(e)}}
 get innerHTML(){return this._html}
 set textContent(v){this.children=[];this._html='';this._text=String(v)}
 get textContent(){return this._text+(this._html.replace(/<[^>]+>/g,''))+this.children.map(e=>e.textContent).join(' ')}
 descendants(){return this.children.flatMap(e=>[e,...e.descendants()])}
 matches(sel){if(sel[0]==='#')return this.id===sel.slice(1);if(sel[0]==='.'){const cls=sel.match(/^\.([\w-]+)/)[1],a=sel.match(/\[([\w-]+)="([^"]+)"\]/);return this.classList.contains(cls)&&(!a||this.attributes[a[1]]===a[2])}return this.tagName===sel}
 querySelectorAll(sel){return this.descendants().filter(e=>sel.split(',').some(q=>e.matches(q.trim())))}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 click(){if(!this.disabled)this.onclick?.()}
}
function harness(){
 const root=new Element(), document={createElement:tag=>new Element(tag)}, element=id=>root.querySelector('#'+id);
 const attempts={items:{}},records=[];let read=0,played=0,advances=0;
 const context=vm.createContext({document,$:element,Math,JSON,structuredClone,console,esc:s=>String(s??''),norm:s=>String(s).trim().toLowerCase(),same:(a,b)=>JSON.stringify(a)===JSON.stringify(b),audit:false,pageIndex:0,P:()=>attempts,D:{pages:[{image:'SYNTHETIC',page:'1',audio:'listen'}],segments:{listen:[0,1]}},oralCleanup:()=>{},oralPanel:()=>{},openReader:()=>read++,play:async()=>{played++;return true}});
 const helpers=source.slice(source.indexOf('const shownChoices='),source.indexOf('function renderStudy()'));
 const coach=source.slice(source.indexOf('function showCoach('),source.indexOf('// Speech practice remains optional.'));
 const task=source.slice(source.indexOf('function renderTask('),source.indexOf('function renderExam('));
 vm.runInContext(helpers+coach+task,context);
 const render=(q,isExam=false)=>context.renderTask(root,q,1,1,isExam,(ok,value)=>{records.push({ok,value});attempts.items[0]={attempts:records.length,solved:ok}},()=>{advances++});
 return{root,element,attempts,records,context,render,get read(){return read},get played(){return played},get advances(){return advances}};
}
const q={id:'synthetic-pick',kind:'pick',skill:'gramática',prompt:'Elige la opción',source:'Práctica',options:['OPTION-A','OPTION-B','OPTION-C'],answer:1,explain:'EXPLANATION_SENTINEL'};
const choice=(h,t)=>h.root.querySelectorAll('.choice').find(e=>e.textContent.includes(t));
const select=(h,t)=>choice(h,t).click(),confirm=h=>h.element('verify').click();
test('multiple choices are neutral, require confirmation, and preserve canonical index despite shuffled positions',()=>{
 const h=harness();h.render(q);assert(h.element('verify').disabled);
 select(h,'OPTION-A');select(h,'OPTION-C');select(h,'OPTION-B');assert.equal(h.records.length,0);assert(!choice(h,'OPTION-B').classList.contains('correct'));
 confirm(h);confirm(h);assert.equal(h.records.length,1);assert.equal(h.records[0].value,1);assert.equal(h.records[0].ok,true);
});
test('wrong answer offers no solution, second error gates review, retry reorders, and reloaded failed task is gated',()=>{
 const h=harness();h.render(q);const before=h.root.querySelectorAll('.choice').map(b=>b.textContent);
 select(h,'OPTION-A');confirm(h);assert(!h.element('feedback').textContent.includes(q.explain));assert(!h.element('feedback').textContent.includes('OPTION-B'));assert(!h.element('continueTask').disabled);
 h.element('continueTask').click();assert.equal(h.advances,1);h.render(q);const after=h.root.querySelectorAll('.choice').map(b=>b.textContent);assert.notDeepEqual(before,after);
 select(h,'OPTION-C');confirm(h);assert(h.element('continueTask').disabled);h.element('continueTask').click();assert.equal(h.advances,1);
 assert(vm.runInContext('needsReadingReview({kind:"pick"},{attempts:2,solved:false})',h.context));
 h.element('coachRead').click();assert.equal(h.read,1);assert(!h.element('continueTask').disabled);h.element('continueTask').click();assert.equal(h.advances,2);
});
test('review by listening enables another attempt only after audio starts; reading remains alternative',async()=>{
 const h=harness();h.render(q);select(h,'OPTION-A');confirm(h);h.render(q);select(h,'OPTION-C');confirm(h);
 assert(h.element('continueTask').disabled);h.element('coachListen').click();await new Promise(setImmediate);assert.equal(h.played,1);assert(!h.element('continueTask').disabled);
});
test('exams do not show correctness or hints after confirmation, and register only one canonical answer',()=>{
 const h=harness();h.render(q,true);select(h,'OPTION-A');confirm(h);
 assert.equal(h.records.length,1);assert.equal(h.records[0].value,0);assert.equal(h.records[0].ok,false);
 assert(!h.element('feedback').textContent.includes(q.explain));assert(!h.root.querySelectorAll('.choice').some(b=>b.classList.contains('correct')||b.classList.contains('wrong')));assert.equal(h.element('coachRead'),null);
});
test('grouped matching retains original target indices and withholds the answer key',()=>{
 const h=harness(),m={...q,id:'synthetic-match',kind:'match',presentation:'choiceRows',options:['one','two'],targets:['RED','BLUE','GREEN'],choiceRows:[[0,1,2],[0,1,2]],answer:[1,2]};
 h.render(m);let rows=h.root.querySelectorAll('.group-options');for(const [i,t] of ['RED','RED'].entries())rows[i].children.find(b=>b.textContent===t).click();confirm(h);
 assert.deepEqual(Array.from(h.records[0].value),[0,0]);assert.equal(h.records[0].ok,false);assert(!h.element('feedback').textContent.includes('BLUE'));assert(!h.element('feedback').textContent.includes('GREEN'));
 h.render(m);rows=h.root.querySelectorAll('.group-options');for(const [i,t] of ['BLUE','GREEN'].entries())rows[i].children.find(b=>b.textContent===t).click();confirm(h);assert.deepEqual(Array.from(h.records[1].value),[1,2]);assert(h.records[1].ok);
});
test('ordering tiles preserves original indices and waits for confirmation',()=>{
 const h=harness(),o={...q,id:'synthetic-order',kind:'order',options:['cats','like','I'],answer:[2,1,0]};
 h.render(o);for(const t of ['I','like','cats'])h.element('tiles').children.find(b=>b.textContent===t).click();
 assert.equal(h.records.length,0);confirm(h);assert.deepEqual(Array.from(h.records[0].value),[2,1,0]);assert(h.records[0].ok);
});
test('report conceals the explanation for pending study questions; reader and offline oral controls retained',()=>{
 assert(source.includes("x.group==='study'&&!x.r.solved?practiceHint(x.q):x.q.explain"));
 for(const marker of ['function oralPanel(','processLocally=true','function renderPage(','function closeReader(','function validateBackup(','reviewPermit=null;oralCleanup()'])assert(source.includes(marker),marker);
 for(const id of ['task','readingOverlay','closeReading','audio','reportBody'])assert(html.includes('id="'+id+'"'),id);
});
