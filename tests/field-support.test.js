import test from 'node:test';
import assert from 'node:assert/strict';
import {loadClassifier,predictTicket,detectPriority} from '../server/intelligence.js';
import {answer} from '../server/ai.js';
import {assessPriority} from '../server/ollama-priority.js';
const model=await loadClassifier();
const probes=[
 ['طلعت عندي قائمة الانتظار لحالها وما بعرف كيف أتابع حالة المقعد','registration','انتظار'],
 ['My internship registration is blocked because department approval is missing','registration','approval'],
 ['عندي انذار غياب بالمادة رغم أني كنت موجود بالمحاضرات كلها','academic','الغياب'],
 ['The exam browser fails before launching and my instructor said to test it first','technical','exam-browser'],
 ['كل مرة بفتح البوابة بطلع رقم الدفع غير موجود وما بقدر ادفع القسط','financial','الدفع'],
 ['I need a financial clearance because my graduation documents are pending','financial','clearance'],
 ['The building elevator is broken and some students cannot access the classroom','facilities','Facilities'],
 ['الكراسي مكسورة في أكثر من قاعة ومحتاجين تبديلها قبل المحاضرة','facilities','المرافق'],
 ['My dorm room has constant noise and I need help with quiet hours','student_affairs','housing'],
 ['بدنا حجز قاعة بالكلية عشان ورشة للطلاب عن البرمجة','student_affairs','القاعة'],
 ['عالمودل موعد الامتحان بوقت مختلف عن الجدول الرسمي ومش متأكد شو اعمل','scheduling','الجدول'],
 ['I am seeing unauthorized emails sent from my account and need help','technical','password'],
];
test('student-informed support handles authored paraphrases in both languages without generic or generated advice',async()=>{
 for(const [description,expected,word] of probes){
  const r=predictTicket(description,model);
  assert.equal(r.category,expected,description);
  const a=await answer(description,[],{ollamaModel:'mock',ollamaEnhance:true,fetcher:()=>{throw Error('Specific guide must not call Ollama')}});
  assert.equal(a.answerSource,'student-informed-service-guide',description);
  assert.equal(a.category,expected,description);
  assert.ok(a.answer.toLowerCase().includes(word.toLowerCase()),description);
  assert.ok(a.support.offerTicket);assert.ok(a.links.length);
 }
});
test('specific service evidence cannot bypass sensitive and multi-request review',()=>{
 for(const description of ['بدي دعم نفسي وكمان مشكلة رصيد الطباعة','I need confidential psychological support and my locker is stuck']){
  const r=predictTicket(description,model);assert.equal(r.department,'mental_health');assert.equal(r.reviewRequired,true);
 }
 const r=predictTicket('رصيد الطباعة مش ظاهر وكمان بدي أعترض على علامة المشروع',model);
 assert.equal(r.department,'general');assert.equal(r.reviewRequired,true);
 assert.equal(detectPriority('لاحظت رسائل سبام من حسابي الجامعي','technical').priority,'high');
 assert.equal(detectPriority('مصعد المبنى خربان والطلاب مش قادرين يطلعوا','facilities').priority,'high');
 assert.notEqual(predictTicket('الكافتيريا ما فيها خيارات صحية مناسبة',model).category,'medical');
});

test('specific service priority stays with rules rather than unpredictable model labels',async()=>{
 const r=await assessPriority('The building elevator is broken and some students cannot access the classroom','facilities',{ollamaModel:'mock',fetcher:()=>{throw Error('Do not invoke model for recognized service')}});
 assert.equal(r.priority,'high');assert.equal(r.prioritySource,'rules');assert.equal(r.ollamaStatus,'not-needed');
});
