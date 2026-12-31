import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../server/ai.js';
import {matchSiteKnowledge,siteKnowledgeManifest,siteKnowledgeQuestions,siteKnowledgeCoverage} from '../server/site-knowledge.js';

const options=(lang='ar')=>{const stats={calls:0};return {stats,config:{lang,ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{stats.calls++;throw Error('unexpected Ollama request')}}}};
const language=q=>/^[A-Za-z]/.test(q)?'en':'ar';
const user=content=>({role:'user',content});

test('all 78 official topics and 156 bilingual examples return the correct reviewed source offline',async()=>{
 assert.deepEqual(siteKnowledgeCoverage,{topics:78,sources:25,questions:156});
 assert.equal(new Set(siteKnowledgeManifest.map(x=>x.id)).size,78);
 for(const x of siteKnowledgeManifest){const url=new URL(x.url);assert.equal(url.protocol,'https:');assert.match(url.hostname,/(^|\.)just\.edu\.jo$/);assert.equal(x.checkedAt,'2027-01-01')}
 for(const x of siteKnowledgeQuestions){
  const {stats,config}=options(language(x.question));
  assert.equal(matchSiteKnowledge(x.question,config.lang)?.id,x.topic,x.question);
  const result=await answer(x.question,[],config);
  assert.equal(result.answerSource,'verified-site-knowledge',x.question);
  assert.ok(result.links.some(l=>l.url===x.url),x.question);
  assert.ok(result.sources.some(s=>s.source===x.url&&s.checkedAt==='2027-01-01'),x.question);
  assert.equal(stats.calls,0,x.question);
 }
});

test('colloquial Arabic and alternate English phrasings use the matching verified topic',async()=>{
 const cases=[
 ['طالب مستجد كيف بحجز امتحانات المستوى من البوابة','placement-book'],
 ['دخلت الشعبة بالغلط وبدي اغير الشعبة اللي سجلتها','registration-section-change'],
 ['بدي اشوف شو ضايل علي من المساقات للتخرج','registration-remaining'],
 ['ابي اطلع وثيقة كشف علامات رسمي','registration-documents'],
 ['البرنتر بالمختبر ما بطبع ورق','it-printer'],
 ['Projector in the classroom displays no signal','it-projector'],
 ['كيف اطلع عنوان بريدي الجامعي من البورتال','learning-email-location'],
 ['I need to change my student ID photo, it was rejected','id-photo-rejected'],
 ['I would like to renew my borrowed library book','library-renew'],
 ['Where are library databases for my research?','library-electronic-list'],
 ['وين بنشوف خطة الذكاء الاصطناعي بكالوريوس','cs-ai-plan'],
 ['How do I apply to an incoming student exchange?','exchange-incoming'],
 ['بدي اطبع كشف علامات رسمي','registration-documents'],
 ['ممكن اطبع اشعار هويتي مؤقت','id-temporary'],
 ['الماوس بالمختبر بطل يشتغل','it-keyboard'],
 ['My student identification photo was rejected','id-photo-rejected']
 ];
 for(const [q,id] of cases){
  const {stats,config}=options(language(q));
  const hit=matchSiteKnowledge(q,config.lang);
  assert.equal(hit?.id,'site-'+id,q);
  const result=await answer(q,[],config);
  assert.equal(result.answerSource,'verified-site-knowledge',q);
  assert.ok(result.links.some(l=>l.url===hit.link.url),q);
  assert.equal(stats.calls,0,q);
 }
});

test('new retrieval does not claim access to personal records or intercept unrelated requests',()=>{
 for(const q of ['اشرح recursion في بايثون','كم معدلي الشخصي؟','كم كرسي فاضي بالشعبة هسا؟','بدي باسورد الدكتور','متى موعد امتحاني؟','لون الشاشه بالصور','تهديد في الجامعة بدي موعد مع المسجل','ما هي عاصمة البرازيل'])assert.equal(matchSiteKnowledge(q),null,q);
});

test('source follow-ups keep context; updated approved documents retain precedence',async()=>{
 const {stats,config}=options();
 const initial='كيف احجز موعد امتحان المستوى';
 const history=[user(initial),{role:'assistant',content:'راجع هذا الرابط'}];
 for(const q of ['شو الرابط؟','اعطيني الرابط']){
  const result=await answer(q,[],{...config,history});
  assert.equal(result.answerSource,'verified-site-knowledge');
  assert.ok(result.links.some(l=>l.url===matchSiteKnowledge(initial).link.url));
  history.push(user(q),{role:'assistant',content:result.answer});
 }
 const updated=await answer(initial,[{title:'تحديث حجز امتحان المستوى',source:'approved-test-guide',content:'لحجز موعد امتحان المستوى استخدم صفحة مواعيد المستوى في بوابة الطالب.'}],config);
 assert.equal(updated.mode,'retrieval');
 assert.equal(updated.sources[0].source,'approved-test-guide');
 assert.equal(stats.calls,0);
});

test('authenticated assistant HTTP stream sends reviewed knowledge without calling Ollama',async t=>{
 const {createApp}=await import('../server/app.js');
 const {stats,config}=options();
 const app=await createApp({demo:true,file:':memory:',schedulerInterval:0,...config});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{await app.close()});
 const base='http://127.0.0.1:'+app.server.address().port;
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const login=await post('/api/login',{email:'student@demo.test',password:'DemoPass123!'});
 assert.equal(login.status,200);
 const Cookie=login.headers.get('set-cookie').split(';')[0];
 const res=await post('/api/assistant',{question:'كيف احجز موعد امتحان المستوى',lang:'ar'},{Cookie,Accept:'application/x-ndjson'});
 assert.equal(res.status,200);
 const events=(await res.text()).trim().split('\n').map(JSON.parse);
 assert.equal(events.length,1);
 assert.equal(events[0].type,'final');
 assert.equal(events[0].result.answerSource,'verified-site-knowledge');
 assert.ok(events[0].result.links.some(l=>l.url===matchSiteKnowledge('كيف احجز موعد امتحان المستوى').link.url));
 assert.equal(stats.calls,0);
});
