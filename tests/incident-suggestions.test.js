import test from 'node:test';
import assert from 'node:assert/strict';
import {incidentSuggestions,incidentReview} from '../server/intelligence.js';
import {createApp} from '../server/app.js';

const descriptions=['مش قادر أسجل مادة بسبب الشعبة مسكرة','ما بقدر أسجل المادة لأن الشعبة مغلقة','بدي استفسر عن الرسوم وعدد الساعات'];
const title='طلب دعم التسجيل';
test('suggestions use approximate descriptions instead of generic titles and do not chain unrelated tickets',()=>{
 const ticket=(id,description,department_id='registration')=>({id,description,title,department_id,category:'registration',status:'open'});
 const rows=[...descriptions.map((d,i)=>ticket(String(i),d)),ticket('foreign',descriptions[0],'finance')];
 const groups=incidentSuggestions(rows);
 assert.equal(groups.length,1);
 assert.deepEqual(groups[0].tickets.map(t=>t.id).sort(),['0','1']);
 assert.ok(groups[0].minScore>=0.4&&groups[0].minScore<=1);
 assert.ok(groups[0].tickets.every(t=>t.score>=0.4));
});

test('incident review catches three paraphrases across categories and returns full descriptions of unmatched requests',()=>{
 const texts=[descriptions[0],descriptions[1],'كل الشعب فل ومش ملاقي سكشن مفتوح','مش قادر أدفع رسوم الجامعة ولا رابط الدفع بفتح'];
 const rows=texts.map((description,i)=>({id:String(i),title,description,department_id:'registration',category:i===2?'academic':'registration',status:'open'}));
 rows[3].description+=' '+('تفاصيل إضافية عن عملية الدفع. '.repeat(30));
 const result=incidentReview(rows);
 assert.equal(result.groups.length,1);
 assert.deepEqual(result.groups[0].tickets.map(t=>t.id).sort(),['0','1','2']);
 assert.equal(result.groups[0].categories.length,2);
 assert.equal(result.tickets.length,4);
 assert.equal(result.tickets.find(t=>t.id==='3').description,rows[3].description);
 assert.ok(result.tickets.filter(t=>t.id!=='3').every(t=>t.nearest.score>=0.4));
});

test('incident groups and shared replies are scoped, exclude protected and closed requests, and resolve atomically',async t=>{
 const app=await createApp({demo:true,file:':memory:',schedulerInterval:0});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port+'/api';
 function client(){let cookie='';return async(path,data)=>{
  const r=await fetch(base+path,data===undefined?{headers:{Cookie:cookie}}:{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
  return {status:r.status,data:await r.json()};
 }}
 const student=client(),other=client(),staff=client(),finance=client(),admin=client();
 for(const [c,email] of [[student,'student@demo.test'],[staff,'registration@demo.test'],[finance,'finance@demo.test'],[admin,'admin@demo.test']])assert.equal((await c('/login',{email,password:'DemoPass123!'})).status,200);
 const registration=await other('/register',{name:'Other demo student',email:'incident-other@test.example',universityId:'202699923',password:'StrongPass123!'});
 await other('/verify',{email:'incident-other@test.example',code:registration.data.demoCode});
 await other('/login',{email:'incident-other@test.example',password:'StrongPass123!'});
 const create=async(c,description,category='registration')=>{
  const r=await c('/tickets',{title,description,category,categoryConfirmed:true});assert.equal(r.status,200);return r.data;
 };
 const a=await create(student,descriptions[0]),b=await create(other,descriptions[1]),different=await create(student,descriptions[2]),closed=await create(student,descriptions[0]),protectedTicket=await create(student,'Private medical assistance', 'medical');
 assert.equal((await staff('/status',{ticketId:closed.id,status:'closed'})).status,200);
 assert.equal((await student('/incidents/suggestions')).status,403);
 const financeReview=await finance('/incidents/suggestions');assert.equal(financeReview.data.groups.length,0);assert.equal(financeReview.data.tickets.length,0);
 const suggestions=await staff('/incidents/suggestions');
 assert.equal(suggestions.status,200);assert.equal(suggestions.data.groups.length,1);
 assert.deepEqual(suggestions.data.groups[0].tickets.map(t=>t.id).sort(),[a.id,b.id].sort());
 assert.deepEqual(suggestions.data.tickets.map(t=>t.id).sort(),[a.id,b.id,different.id].sort());
 assert.equal(suggestions.data.tickets.find(t=>t.id===different.id).description,descriptions[2]);
 const global=await admin('/incidents/suggestions');
 assert.ok(!global.data.tickets.some(t=>[closed.id,protectedTicket.id].includes(t.id)));
 assert.ok(!global.data.groups.flatMap(g=>g.tickets).some(t=>[closed.id,protectedTicket.id,different.id].includes(t.id)));
 const incident=await staff('/incidents',{title:'مشكلة الشعبة المغلقة',ticketIds:[a.id,b.id]});assert.equal(incident.status,200);
 const incidentId=incident.data.id;
 const remaining=await staff('/incidents/suggestions');assert.equal(remaining.data.groups.length,0);assert.deepEqual(remaining.data.tickets.map(t=>t.id),[different.id]);
 const recorded=await staff('/incidents');assert.equal(recorded.data.find(i=>i.id===incidentId).tickets.find(t=>t.id===a.id).description,descriptions[0]);
 assert.equal((await finance('/incidents/reply',{incidentId,message:'Forbidden',resolve:true})).status,404);
 assert.equal((await student('/incidents/reply',{incidentId,message:'Forbidden',resolve:true})).status,403);
 assert.equal((await staff('/incidents/reply',{incidentId,message:'',resolve:true})).status,400);
 const shared='تم حل المشكلة المشتركة، يرجى تجربة التسجيل الآن.';
 const reply=await staff('/incidents/reply',{incidentId,message:shared,resolve:true});
 assert.deepEqual(reply,{status:200,data:{sent:2,resolved:true}});
 for(const [client,ticket] of [[student,a],[other,b]]){
  const result=await client('/ticket?id='+ticket.id);
  assert.equal(result.data.status,'closed');
  assert.equal(result.data.replies.length,1);
  assert.equal(result.data.replies[0].message,shared);
  assert.ok(result.data.first_response_at);
  assert.ok(result.data.history.some(e=>e.kind==='reply'&&e.detail.incidentId===incidentId));
  assert.ok((await client('/notifications')).data.some(n=>n.message?.includes('رد جديد')));
 }
 assert.equal((await staff('/incidents/reply',{incidentId,message:shared})).status,409);
 assert.equal((await student('/ticket?id='+different.id)).data.status,'open');
 assert.equal((await student('/ticket?id='+different.id)).data.replies.length,0);
});
