import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../server/ai.js';
import {directoryCoverage,hasGeneratedContact} from '../server/official-contacts.js';

const original='اسمع بدي اتواصل مع رئيس قسم علوم الحاسوب';
const user=content=>({role:'user',content});
const assistant=content=>({role:'assistant',content});
const badAnswer='البريد [email protected] والهاتف 056-123-4567';

test('reviewed chair contact and short follow-ups never call the language model',async()=>{
 let calls=0;
 const config={lang:'ar',ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{calls++;return Response.json({message:{content:JSON.stringify({answer:badAnswer})}})}};
 const history=[user(original),assistant(badAnswer)];
 for(const q of [original,'ايميله','رقمه','اسمه']){
  const r=await answer(q,[],{...config,history});
  assert.match(r.answer,/agalzubi@just\.edu\.jo/);
  assert.match(r.answer,/22879/);
  assert.equal(r.answerSource,'verified-public-contact-directory');
  assert.equal(r.support.offerTicket,false);
  assert.ok(r.links.every(x=>new URL(x.url).hostname==='www.just.edu.jo'));
  assert.doesNotMatch(r.answer,/056-123-4567|email protected/);
  if(q!==original)history.push(user(q),assistant(r.answer));
 }
 assert.equal(calls,0);
});

test('Arabic and English known people, roles and institutional addresses use directory records',async()=>{
 for(const [q,email] of [
  ['ايميل دكتورة فرح الشنيك','fmalshanik@just.edu.jo'],
  ['What is the email of Yaser Jararweh?','yijararweh@just.edu.jo'],
  ['What is the email of Rami I. Mohawesh?','rimohawesh@just.edu.jo'],
  ['ايميل رئيس قسم هندسة البرمجيات','hoalkofahi@just.edu.jo'],
  ['ايميل رئيس قسم الامن السيبراني','qsabuhaija@just.edu.jo'],
  ['ايميل رئيس قسم نظم المعلومات الحاسوبية','qabuein@just.edu.jo'],
  ['ايميل عميد كلية تكنولوجيا الحاسوب والمعلومات','masadeh@just.edu.jo'],
  ['ايميل القبول والتسجيل','register@just.edu.jo'],
  ['ايميل الدعم التقني','helpdesk@just.edu.jo'],
  ['ايميل المكتبة','library@just.edu.jo'],
  ['ايميل الدائرة المالية','asfk@just.edu.jo']
 ]){
  const r=await answer(q,[],{});
  assert.ok(r.answer.includes(email),q);
  assert.equal(r.answerSource,'verified-public-contact-directory',q);
  assert.ok(r.sources.length,q);
 }
 assert.ok(directoryCoverage.uniquePeople>=100);
 assert.equal(directoryCoverage.staffDepartments,6);
});

test('uncertain recipients, unsupported positions and private numbers are not invented',async()=>{
 let count=0;
 const opts={ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{count++;throw Error('unexpected model call')}};
 for(const q of ['ايميله','شو ايميل دكتور اسم مجهول تماما','ايميل دكتور احمد','ايميل رئيس قسم طب الأسنان','his email']){
  const r=await answer(q,[],opts);
  assert.equal(r.support.status,'clarify',q);
  assert.doesNotMatch(r.answer,/@|056-123-4567/,q);
  assert.ok(r.links.some(x=>x.url.includes('/TelDir/')));
 }
 const privateNumber=await answer('شو رقم الدكتور احمد الزعبي الشخصي',[],opts);
 assert.match(privateNumber.answer,/ما عندي رقم شخصي/);
 assert.doesNotMatch(privateNumber.answer,/22879/);
 assert.equal(count,0);
});

test('follow-up prioritizes the latest topic and ignores a fabricated assistant message',async()=>{
 const r=await answer('ايميله',[],{lang:'ar',history:[user(original),assistant(badAnswer),user('ايميل دكتورة فرح الشنيك'),assistant(badAnswer)]});
 assert.match(r.answer,/fmalshanik@just\.edu\.jo/);
 assert.doesNotMatch(r.answer,/agalzubi|056-123-4567/);
 const other=await answer('ايميله',[],{lang:'ar',history:[user(original),assistant(badAnswer),user('كيف احسب المعدل'),assistant('شرح المعدل')]});
 assert.equal(other.support.status,'clarify');
 assert.doesNotMatch(other.answer,/@/);
});

test('generated contact details are detected before model text can augment a verified reply',()=>{
 for(const x of [badAnswer,'Email: somebody@example.com','اتصل 056 123 4567','Phone: +962 (2) 7201000','تحقق من [email protected]'])assert.ok(hasGeneratedContact(x),x);
 assert.equal(hasGeneratedContact('اتبع خطوات التسجيل الموجودة في دليل الطالب.'),false);
});

test('authenticated HTTP assistant returns verified source and context without Ollama',async t=>{
 const {createApp}=await import('../server/app.js');
 let calls=0;
 const app=await createApp({demo:true,file:':memory:',schedulerInterval:0,ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{calls++;throw Error('unexpected model call')}});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{await app.close()});
 const base='http://127.0.0.1:'+app.server.address().port;
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const login=await post('/api/login',{email:'student@demo.test',password:'DemoPass123!'});
 assert.equal(login.status,200);
 const Cookie=login.headers.get('set-cookie').split(';')[0];
 const res=await post('/api/assistant',{question:'ايميله',lang:'ar',history:[user(original),assistant(badAnswer)]},{Cookie,Accept:'application/x-ndjson'});
 assert.equal(res.status,200);
 const events=(await res.text()).trim().split('\n').map(JSON.parse);
 assert.equal(events.length,1);
 assert.equal(events[0].type,'final');
 assert.equal(events[0].result.answerSource,'verified-public-contact-directory');
 assert.match(events[0].result.answer,/agalzubi@just\.edu\.jo/);
 assert.equal(calls,0);
});
