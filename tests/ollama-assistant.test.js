import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../server/ai.js';
test('local assistant supplements grounded replies without losing original content or routing',async()=>{
 const question='لا الجدول عندي مش راضي يفتح';
 const original=await answer(question,[],{lang:'ar'});
 const result=await answer(question,[],{lang:'ar',ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>Response.json({message:{content:JSON.stringify({answer:'احكيلي شو رسالة الخطأ اللي ظهرت عندك؟'})}})});
 assert.equal(result.mode,'local-ai');
 assert.equal(result.category,original.category);
 assert.ok(result.answer.includes(original.answer));
 assert.ok(result.answer.includes('رسالة الخطأ'));
});
test('student conflict gets a relevant clarification, not technical instructions',async()=>{
 const result=await answer('عندي مشكله مع طلاب',[],{lang:'ar',ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{throw Error('irrelevant model should not be called')}});
 assert.equal(result.category,'student_affairs');
 assert.equal(result.support.offerTicket,false);
 assert.match(result.answer,/خلاف شخصي/);
 assert.doesNotMatch(result.answer,/متصفح|صفحة جامعية|لم أفهم/);
});
test('follow-up about peer bullying retains the student affairs context',async()=>{
 const result=await answer('بتمسخروا علي',[],{lang:'ar',history:[{role:'user',content:'عندي مشكله مع طلاب'}]});
 assert.equal(result.category,'student_affairs');
 assert.equal(result.support.offerTicket,true);
 assert.match(result.answer,/شؤون الطلبة/);
});
test('generic Ollama apology is rejected instead of appended',async()=>{
 const question='لا الجدول عندي مش راضي يفتح';
 const original=await answer(question,[],{lang:'ar'});
 const result=await answer(question,[],{lang:'ar',ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>Response.json({message:{content:JSON.stringify({answer:'عذراً، لم أفهم ما تقول. هل يمكنك إعادة توضيح المشكلة؟'})}})});
 assert.equal(result.answer,original.answer);
});

test('novel student phrasing can retrieve related official source evidence',async()=>{
 const {searchExtendedKnowledge}=await import('../server/extended-knowledge.js');
 const results=searchExtendedKnowledge('How can I access Deep Knowledge library databases from my apartment?','en');
 assert.ok(results.some(r=>r.url==='https://www.just.edu.jo/library/Pages/faq.aspx'));
});
test('expanded bilingual question bank includes verified sources for new areas',async()=>{
 const {extendedQuestions}=await import('../server/extended-knowledge.js');
 assert.equal(extendedQuestions.length,96);
 const result=await answer('لقيت تلفون بالجامعة لمين اسلمه',[],{lang:'ar'});
 assert.equal(result.category,'student_affairs');
 assert.match(result.answer,/دائرة الخدمات الطلابية/);
 assert.ok(result.links.length);
});

test('failed answer never invokes Ollama a second time for the same message',async()=>{
 let calls=0;
 const result=await answer('Explain recursion in C++ with an example',[],{lang:'en',ollamaModel:'test',ollamaEnhance:true,fetcher:async()=>{calls++;return new Response('',{status:503})}});
 assert.equal(calls,1);
 assert.notEqual(result.mode,'local-ai');
});

test('streaming preserves JSON escapes, Arabic and the final response',async()=>{
 const {partialAnswer}=await import('../server/ai.js');
 assert.equal(partialAnswer('{"answer":"مرحبا \\u06'),'مرحبا ');
 assert.equal(partialAnswer('{"answer":"مرحبا \\nworld'), 'مرحبا \nworld');
 const parts=['{"answer":"A base case ', 'stops recursion. ', 'Example: if (n == 0) return 1;","category":"general","outcome":"answered"}'];
 const previews=[];
 let calls=0;
 const result=await answer('Explain recursion in C++ with an example',[],{lang:'en',ollamaModel:'test',ollamaEnhance:true,onAnswerPreview:value=>previews.push(value),fetcher:async(_url,options)=>{
  calls++;
  const body=JSON.parse(options.body);
  assert.equal(body.stream,true);assert.equal(body.keep_alive,'2m');assert.equal(body.options.num_thread,3);assert.equal(body.options.num_predict,320);
  const rows=parts.map(content=>JSON.stringify({message:{content},done:false})).concat(JSON.stringify({done:true})).join('\n')+'\n';
  const bytes=new TextEncoder().encode(rows);
  return new Response(new ReadableStream({start(controller){for(let i=0;i<bytes.length;i+=13)controller.enqueue(bytes.slice(i,i+13));controller.close()}}),{headers:{'Content-Type':'application/x-ndjson'}});
 }});
 assert.equal(calls,1);
 assert.equal(result.mode,'local-ai');
 assert.ok(previews.length>=2);
 assert.equal(previews[0],'A base case ');
 assert.equal(previews.at(-1),result.answer);
});

test('HTTP stream respects authentication and emits previews before final while JSON remains compatible',async t=>{
 const {createApp}=await import('../server/app.js');
 let release;
 const gate=new Promise(resolve=>{release=resolve});
 const data={answer:'A base case stops recursive calls.',category:'general',outcome:'answered'};
 const app=await createApp({demo:true,file:':memory:',schedulerInterval:0,ollamaModel:'test',ollamaEnhance:true,fetcher:async(_url,opts)=>{
  if(!JSON.parse(opts.body).stream)return Response.json({message:{content:JSON.stringify(data)}});
  const encoder=new TextEncoder();
  const row=(message,done=false)=>encoder.encode(JSON.stringify({message:{content:message},done})+'\n');
  return new Response(new ReadableStream({async start(controller){
   controller.enqueue(row('{"answer":"A base case '));
   await gate;
   controller.enqueue(row('stops recursive calls.","category":"general","outcome":"answered"}'));
   controller.enqueue(row('',true));controller.close();
  }}),{headers:{'Content-Type':'application/x-ndjson'}});
 }});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{release();await app.close()});
 const base='http://127.0.0.1:'+app.server.address().port;
 const question={question:'Explain recursion in C++ with an example',lang:'en'};
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const anonymous=await post('/api/assistant',question,{Accept:'application/x-ndjson'});
 assert.equal(anonymous.status,401);
 const login=await post('/api/login',{email:'student@demo.test',password:'DemoPass123!'});
 const Cookie=login.headers.get('set-cookie').split(';')[0];
 const res=await post('/api/assistant',question,{Accept:'application/x-ndjson',Cookie});
 assert.match(res.headers.get('content-type'),/ndjson/);
 const reader=res.body.getReader();
 try {
  const first=await reader.read();
  assert.match(new TextDecoder().decode(first.value),/"type":"preview"/);
  release();
  let tail='';
  for(;;){const next=await reader.read();if(next.done)break;tail+=new TextDecoder().decode(next.value)}
  assert.match(tail,/"type":"final"/);
  assert.match(tail,/"mode":"local-ai"/);
 }finally{release();await reader.cancel()}
 const plain=await post('/api/assistant',question,{Cookie});
 assert.equal((await plain.json()).answer,data.answer);
});

test('CPU friendly settings allow explicit performance overrides without changing the model',async()=>{
 const {requestOllama}=await import('../server/ai.js');
 let sent;
 await requestOllama('generate',{prompt:'hello',options:{num_predict:40}},{ollamaModel:'qwen2.5-coder:3b',ollamaNumThread:4,ollamaKeepAlive:'5m',fetcher:async(_url,opts)=>{
  sent=JSON.parse(opts.body);return Response.json({response:'hello'});
 }});
 assert.equal(sent.model,'qwen2.5-coder:3b');
 assert.equal(sent.keep_alive,'5m');
 assert.equal(sent.options.num_thread,4);
 assert.equal(sent.options.num_predict,40);
});
