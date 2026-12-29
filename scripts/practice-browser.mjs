import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {chromium} from 'playwright';
import {historicalBank} from '../public/backup.js';
import {preGuidedSnapshot} from '../public/package.js';
import {spawn} from 'node:child_process';
const q=(id,kind='pick')=>({id,kind,prompt:id==='study-1'?'Synthetic main question':'Synthetic follow-up',skill:'english',source:'practice',explain:'EXPLANATION_SENTINEL',...(kind==='fill'?{answer:['yes']}:{options:['yes','no','maybe'],answer:0})});
const pixel='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAB4AKADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD0GiiikIKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP/9k='; // The review route is tested without any copyrighted or private materials.
const v232={manifest:{schemaVersion:2,unitId:'synthetic-en-u001',courseId:'synthetic-en',unitNumber:1,courseName:'Synthetic course',title:'Synthetic practice',theme:'nordic-flow',packageVersion:'2.3.2',requiredPages:1,learningMode:'guided-choice-v2',learningRevision:'guided-mixed-v1',assessment:{adultValidationRequired:false},sections:[{a:0,b:0,name:'Part'}],audioDuration:1},pages:[{page:'1',title:'Part',guide:'Read',original:[],tasks:[q('study-1','fill')],transfer:q('transfer'),oral:'',oralId:'oral',image:pixel,audio:'cassette'}],bbc:[q('bbc','fill')],final:[q('final','fill')],audio:'data:audio/mpeg;base64,AA==',testImage:pixel,segments:{cassette:[0,1]}};
const a=structuredClone(v232);Object.assign(a.manifest,{schemaVersion:3,packageVersion:'2.4.0',learningRevision:'guided-coverage-v1',previousBBCCount:1,previousPageIds:[['study-1','transfer']]});a.pages[0].tasks.push(q('extra'));a.bbc.push(q('bbc-extra'));a.historyBanks={'2.2.0':historicalBank(v232),'2.3.2':historicalBank(v232)};
const b=structuredClone(a);b.manifest.packageVersion='2.4.1';b.historyBanks['2.4.0']=historicalBank(a);for(const x of [b.pages[0].tasks[0],b.bbc[0],b.final[0]])Object.assign(x,{kind:'pick',options:['no','yes','maybe'],answer:1});
const file=d=>({name:'synthetic-'+d.manifest.packageVersion+'.mbunit',mimeType:'application/octet-stream',buffer:gzipSync(JSON.stringify({format:'mbunit',version:1,data:d}))});
const server=spawn(process.execPath,['scripts/preview.mjs'],{stdio:'inherit'});const origin='http://127.0.0.1:8787';
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(origin+'/?local=1');await page.locator('#parentPanel').waitFor();await page.locator('#profile').selectOption('jacobo');
  async function install(d){
   await page.locator('#packageFile').setInputFiles(file(d));
   await page.locator('#assignmentDialog[open]').waitFor();await page.locator('input[name=assignedStudent][value=jacobo]').check();await page.locator('#assignmentConfirm').click();
   await page.locator('#importUnit:not([disabled])').waitFor();
   await page.locator('.unit').waitFor();assert.equal(await page.locator('.unit').count(),1);
  }
  const frame=page.frameLocator('#engine');
  async function open(){await page.getByRole('button',{name:'Abrir unidad / informe'}).click();await frame.locator('#task').waitFor();}
  async function close(){await page.locator('#backLibrary').click();await page.locator('#library').waitFor();}
  await install(a);await open();
  await frame.locator('#fillAnswer').fill('wrong');await frame.locator('#verify').click();
  assert(!(await frame.locator('#feedback').innerText()).includes('EXPLANATION_SENTINEL'));await frame.locator('#continueTask').click();
  await frame.locator('#fillAnswer').fill('wrong-again');await frame.locator('#verify').click();assert(!(await frame.locator('#continueTask').isEnabled()));
  await close();await install(b);await open();
  // Migration must keep the unresolved attempts and enforce review after reopening.
  await frame.locator('#coachRead').waitFor();assert(!(await frame.locator('#continueTask').isEnabled()));assert.equal(await frame.locator('#task .choice').count(),0);
  await frame.locator('#coachRead').click();await frame.locator('#readingOverlay:not(.hidden)').waitFor();
  // The reader starts with controls hidden; reveal controls by tapping the page.
  if(!(await frame.locator('#closeReading').isVisible()))await frame.locator('#readingFull').click();
  await frame.locator('#closeReading').click();await frame.locator('#continueTask').click();
  const firstOrder=await frame.locator('#task .choice').allTextContents();
  await frame.locator('#task .choice').filter({hasText:'no'}).click();await frame.locator('#task .choice').filter({hasText:'maybe'}).click();assert.equal(await frame.locator('#feedback').innerText(),'');
  await frame.locator('#verify').click();assert(!(await frame.locator('#continueTask').isEnabled()));assert(!(await frame.locator('#feedback').innerText()).includes('EXPLANATION_SENTINEL'));
  await frame.locator('#coachRead').click();await frame.locator('#readingOverlay:not(.hidden)').waitFor();if(!(await frame.locator('#closeReading').isVisible()))await frame.locator('#readingFull').click();await frame.locator('#closeReading').click();await frame.locator('#continueTask').click();
  const secondOrder=await frame.locator('#task .choice').allTextContents();assert.notDeepEqual(firstOrder,secondOrder);
  await frame.locator('#task .choice').filter({hasText:'yes'}).click();await frame.locator('#verify').click();assert.match(await frame.locator('#feedback').innerText(),/Good job/);await frame.locator('#continueTask').click();
  await close();await page.getByText('Práctica · aciertos al primer intento: 0/1 · reintentos: 3',{exact:true}).waitFor();assert.deepEqual(errors,[]);
  await context.close();console.log('Browser smoke test passed:',viewport.width,'px');
  // Older non-guided content uses different activity IDs. Verify real import UI,
  // exact historical record, display and an active new bank without a duplicate unit.
  const legacy=structuredClone(v232);delete legacy.manifest.learningMode;delete legacy.manifest.learningRevision;legacy.manifest.packageVersion='1.0.0';legacy.manifest.assessment.adultValidationRequired=true;
  legacy.pages[0].tasks=[q('old-written','fill')];legacy.pages[0].transfer=q('old-transfer');legacy.pages[0].oralId='old-oral';legacy.pages[0].oral='Speak';legacy.bbc=[q('old-bbc')];legacy.final=[q('old-final')];
  const updated=structuredClone(b);updated.preGuidedHistory={'1.0.0':preGuidedSnapshot(legacy)};
  const ctx=await browser.newContext({viewport,serviceWorkers:'block'}), pg=await ctx.newPage(),problems=[];pg.on('pageerror',e=>problems.push(e.message));pg.on('dialog',d=>d.accept());
  await pg.goto(origin+'/?local=1');await pg.locator('#parentPanel').waitFor();await pg.locator('#profile').selectOption('jacobo');
  async function addHistory(d){await pg.locator('#packageFile').setInputFiles(file(d));await pg.locator('#assignmentDialog[open]').waitFor();await pg.locator('input[name=assignedStudent][value=jacobo]').check();await pg.locator('#assignmentConfirm').click();await pg.locator('#importUnit:not([disabled])').waitFor();await pg.locator('.unit').waitFor();assert.equal(await pg.locator('.unit').count(),1);}
  const fr=pg.frameLocator('#engine');await addHistory(legacy);await pg.getByRole('button',{name:'Abrir unidad / informe'}).click();await fr.locator('#fillAnswer').fill('wrong');await fr.locator('#verify').click();await fr.locator('#continueTask').click();await fr.locator('#fillAnswer').fill('yes');await fr.locator('#verify').click();await pg.locator('#backLibrary').click();await pg.locator('#library').waitFor();await pg.getByText('Práctica · aciertos al primer intento: 0/1 · reintentos: 1',{exact:true}).waitFor();
  await addHistory(updated);await pg.getByText(/Historial anterior 1.0.0.*aciertos al primer intento: 0\/1.*reintentos: 1/).waitFor();await pg.getByText(/Asignada a: Jacobo · Versión 2.4.1/).waitFor();await pg.getByRole('button',{name:'Abrir unidad / informe'}).click();await fr.locator('#reportBtn').click();await fr.getByText('Historial de la edición anterior',{exact:true}).waitFor();await fr.getByText('Consultar 1 respuestas históricas',{exact:true}).click();await fr.getByText(/Respuestas anteriores: wrong/).waitFor();assert.deepEqual(problems,[]);await ctx.close();console.log('Legacy migration browser test passed:',viewport.width,'px');
 }
}finally{await browser?.close();server.kill()}
