import test from 'node:test';
import assert from 'node:assert/strict';
import {assessPriority} from '../server/ollama-priority.js';
const mock=priority=>({ollamaModel:'test',fetcher:async()=>({ok:true,json:async()=>({message:{content:JSON.stringify({priority})}})})});
test('local model can recognize implied urgency in Jordanian Arabic',async()=>{
 const result=await assessPriority('السيستم مش راضي يرفع واجبي وبسكر التسليم عالليل','technical',mock('high'));
 assert.equal(result.priority,'high');assert.equal(result.prioritySource,'ollama');
});
test('bad response falls back safely',async()=>{
 const result=await assessPriority('general issue','general',mock('invalid'));
 assert.equal(result.priority,'medium');assert.equal(result.prioritySource,'rules');
});
test('critical exam rule cannot be downgraded',async()=>{
 const result=await assessPriority('exam in an hour','academic',mock('low'));
 assert.equal(result.priority,'critical');assert.equal(result.prioritySource,'rules');
});
test('protected human routing skips model',async()=>{
 const result=await assessPriority('private issue','medical',mock('low'));
 assert.ok(result.humanRequired);assert.equal(result.prioritySource,'rules');
});
test('registration problem with tomorrow deadline cannot be downgraded',async()=>{
 const description='عندي مشكله بالتسجيل لازم احلها لانه بكرا التسجيل';
 assert.equal((await assessPriority(description,'registration',mock('medium'))).priority,'high');
 assert.equal((await assessPriority(description,'registration')).priority,'high');
});
test('routine question about tomorrow is not automatically high',async()=>{
 assert.notEqual((await assessPriority('متى موعد التسجيل بكرا','registration')).priority,'high');
});
test('blocked registration in new screenshot stays high with and without local AI',async()=>{
 const description='التسجيل عندي مسكر ولازم بكرا اسجل وضروري';
 const down=await assessPriority(description,'registration',mock('medium'));
 assert.equal(down.priority,'high');
 assert.equal(down.ollamaStatus,'overridden');
 assert.equal((await assessPriority(description,'registration')).priority,'high');
 const offline=await assessPriority(description,'registration',{ollamaModel:'test',fetcher:async()=>{throw Error('offline')}});
 assert.equal(offline.priority,'high');assert.equal(offline.ollamaStatus,'unavailable');
});
test('related deadline phrases are handled without promoting routine inquiries',async()=>{
 for(const text of ['مقفل حسابي ولازم ادفع الرسوم اليوم','بدي الحق اسجل قبل بكرا','البوابة مغلقة وموعد التسجيل غدا','التسليم مش متاح الليلة']){
  assert.equal((await assessPriority(text,'registration')).priority,'high',text);
 }
 for(const text of ['وين بقدر اعرف موعد التسجيل بكرا','متى التسجيل اليوم','When is registration tomorrow?']){
  assert.notEqual((await assessPriority(text,'registration')).priority,'high',text);
 }
});
