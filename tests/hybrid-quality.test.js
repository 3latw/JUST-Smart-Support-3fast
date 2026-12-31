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

test('Arabic counseling prefixes and bilingual protected selection take priority over ordinary issues',()=>{
 for(const input of ['بدي أطلب موعد مع مرشد للدعم النفسي.','محتاج استشارة بالإرشاد النفسي','لو سمحت دلني على مركز الصحة النفسية','بدي دعم نفسي وكمان مشكلة في كلمة المرور','I would like confidential psychological support and have a registration problem']){
  const result=predictTicket(input,model);assert.equal(result.department,'mental_health',input);assert.equal(result.reviewRequired,true);
 }
 for(const input of ['نفسي أسجل مادة','I need academic counseling about my study plan','التطبيق بعلق لما افتح علاماتي']){
  const result=predictTicket(input,model);assert.ok(!['mental_health','medical'].includes(result.category),input);
 }
});
test('separate issues use General Review and expose both candidate categories; related context stays one issue',()=>{
 for(const [input,categories] of [
 ['مش قادر أوصل للنظام وبنفس الوقت بدي أعترض على علامة المشروع.',['technical','academic']],
 ['محتاج أسترد رسوم الفصل وكمان ما بقدر ادخل بحسابي لأن نسيت كلمة المرور',['financial','technical']],
 ['My password is locked; I need a tuition refund.',['technical','financial']],
 ['The WiFi is down and I also want to appeal my grade.',['technical','academic']],
 ['ما بيفتح حسابي وبدي كمان أراجع غرامة الرسوم.',['technical','financial']],
 ['The campus network disconnects; I also need to appeal my exam mark.',['technical','academic']]
 ]){
  const r=predictTicket(input,model);assert.equal(r.category,'general',input);assert.equal(r.department,'general');assert.equal(r.reviewRequired,true);assert.deepEqual(new Set(r.possibleCategories),new Set(categories));
 }
 for(const [input,category] of [['انخصموا مني رسوم سحب مادة','financial'],['The password reset email never arrived for my registration portal','technical'],['The lecture hall door will not close','facilities']]){
  const r=predictTicket(input,model);assert.equal(r.category,category,input);assert.equal(r.reviewRequired,false,input);
 }
});
