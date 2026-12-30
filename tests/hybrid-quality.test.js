import test from 'node:test';
import assert from 'node:assert/strict';
import {loadClassifier,predictTicket} from '../server/intelligence.js';
import {programmingLesson} from '../server/programming-lessons.js';
import {answer} from '../server/ai.js';
const model=await loadClassifier();
const examples=[
 ['I want to withdraw from a course before the deadline','registration'],
 ['My account locked after a password reset','technical'],
 ['أريد رفع سقف الساعات للفصل المقبل','registration'],
 ['عندي غرامة رسوم مش مفهومة','financial'],
 ['The lab computer shuts down repeatedly','facilities'],
 ['Need an official transcript for scholarship application','student_affairs'],
 ['Can someone change my exam room?','scheduling'],
 ['There is a water leak near the cafeteria','facilities'],
 ['التطبيق بعلق لما افتح علاماتي','technical'],
 ['المودل ما بيفتح من البيت','technical'],
 ['My grade is incorrect','academic'],
 ['The projector is broken','facilities'],
 ['I am trying to change my major','registration'],
 ['I need my student ID card replaced','student_affairs'],
 ['I have a tuition payment problem','financial']
];
for(const [input,expected] of examples)test('hybrid routing: '+input,()=>{
 const r=predictTicket(input,model);
 assert.equal(r.category,expected);
 assert.equal(r.reviewRequired,false);
 if(r.classificationSource==='domain-rules')assert.equal(r.confidenceKind,'not-calibrated');
});
test('protected health and ambiguous requests still require review',()=>{
 for(const [input,category] of [['محتاج موعد في العيادة','medical'],['عندي اكتئاب','mental_health']]){
  const r=predictTicket(input,model);assert.equal(r.category,category);assert.equal(r.reviewRequired,true);
 }
 for(const input of ['ممكن حدا يساعدني','I have a password problem and want a grade appeal']){
  const r=predictTicket(input,model);assert.equal(r.department,'general');assert.equal(r.reviewRequired,true);
 }
 assert.equal(predictTicket('مشكلة تسجيل',null).reviewRequired,true);
});
test('verified programming guide shows executable code and is not labeled Ollama',async()=>{
 const r=await answer('اشرحلي الفرق بين stack و queue في C++ مع مثال مختصر.',[],{lang:'ar',ollamaModel:'test',fetcher:()=>{throw Error('Should not generate a verified guide')}});
 assert.equal(r.mode,'learning-guide');assert.equal(r.support.offerTicket,false);
 assert.match(r.answer,/LIFO[\s\S]*FIFO/);assert.match(r.code,/s\.top\(\)[\s\S]*q\.front\(\)/);
 assert.deepEqual(r.links,[]);
});
test('programming guide does not replace detailed code, other languages or multiple topics',()=>{
 for(const input of ['Explain pointer arithmetic in C++','Explain pointers and arrays in C++','Explain arrays in Python','اشرح C++ int a[2];','Explain recursion in C++']){
  assert.equal(programmingLesson(input,'en'),null,input);
 }
});
