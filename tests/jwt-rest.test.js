import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server/app.js';
import {jwtKey,issueJwt,verifyJwt,JWT_TTL_SECONDS} from '../server/jwt.js';
import {createHmac} from 'node:crypto';
import {digest} from '../server/security.js';
const secret='a1'.repeat(32);
const key=jwtKey(secret);
const wrongKey=jwtKey('b2'.repeat(32));
function changedPayload(token,update){
 const [h,p,s]=token.split('.');return [h,Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(p,'base64url')), ...update})).toString('base64url'),s].join('.');
}
test('JWT HS256 verifies valid claims and rejects tampering, wrong keys, expiry and algorithm substitution',()=>{
 const issued=issueJwt('student-123',key,{nowSeconds:1000,ttlSeconds:10});
 assert.equal(verifyJwt(issued.token,key,1005).sub,'student-123');
 assert.equal(verifyJwt(issued.token,key,1010),null);
 assert.equal(verifyJwt(issued.token,key,999),null);
 assert.equal(verifyJwt(issued.token,wrongKey,1005),null);
 assert.equal(verifyJwt(changedPayload(issued.token,{sub:'admin'}),key,1005),null);
 assert.equal(verifyJwt(changedPayload(issued.token,{exp:5000}),key,1005),null);
 const [_,p]=issued.token.split('.');
 const none=Buffer.from(JSON.stringify({alg:'none',typ:'JWT'})).toString('base64url');
 assert.equal(verifyJwt(none+'.'+p+'.',key,1005),null);
 const signedNone=none+'.'+p;
 assert.equal(verifyJwt(signedNone+'.'+createHmac('sha256',key).update(signedNone).digest('base64url'),key,1005),null);
 assert.equal(verifyJwt('old-opaque-session',key,1005),null);
 assert.throws(()=>jwtKey(undefined),/JWT_SECRET/);
 assert.throws(()=>jwtKey('short',true),/JWT_SECRET/);
});
test('JWT login uses HttpOnly cookie and revocable digest; reset/logout reject replay, wrong claims never authenticate',async t=>{
 const app=await createApp({demo:true,jwtSecret:secret,file:':memory:',schedulerInterval:0});
 await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port;
 async function request(path,{cookie='',method='GET',data,headers={}}={}){
  const res=await fetch(base+'/api'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(data!==undefined?{'Content-Type':'application/json'}:{}),...headers},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  return {status:res.status,data:await res.json(),setCookie:res.headers.get('set-cookie')};
 }
 const login=(email='student@demo.test',password='DemoPass123!')=>request('/login',{method:'POST',data:{email,password}});
 const res=await login();assert.equal(res.status,200);assert.match(res.setCookie,/HttpOnly/);assert.match(res.setCookie,/SameSite=Strict/);
 assert.equal(res.data.token,undefined);assert.equal(res.data.user.password,undefined);
 const cookie=res.setCookie.split(';')[0],raw=cookie.slice('session='.length),claims=verifyJwt(raw,key);
 assert.equal(claims.sub,res.data.user.id);assert.equal(claims.exp-claims.iat,JWT_TTL_SECONDS);
 const dbSession=await app.db.one('SELECT * FROM sessions WHERE token=?',digest(raw));assert.ok(dbSession);assert.equal(dbSession.user_id,claims.sub);
 assert.equal((await app.db.one('SELECT * FROM sessions WHERE token=?',raw)),undefined);
 assert.equal((await request('/tickets',{cookie})).status,200);
 assert.equal((await request('/tickets',{cookie:'session='+changedPayload(raw,{sub:'fake-admin'})})).status,401);
 const fake=issueJwt(claims.sub,key).token;assert.equal((await request('/tickets',{cookie:'session='+fake})).status,401,'valid signature alone is insufficient');
 const expired=issueJwt(claims.sub,key,{nowSeconds:Math.floor(Date.now()/1000)-10,ttlSeconds:1}).token;
 await app.db.query('INSERT INTO sessions VALUES (?,?,?)',digest(expired),claims.sub,new Date(Date.now()+86400_000).toISOString());
 assert.equal((await request('/tickets',{cookie:'session='+expired})).status,401,'JWT expiry enforced independently of server record');
 const wrongSubject=issueJwt('fake-admin',key);await app.db.query('INSERT INTO sessions VALUES (?,?,?)',digest(wrongSubject.token),claims.sub,wrongSubject.expires);
 assert.equal((await request('/tickets',{cookie:'session='+wrongSubject.token})).status,401,'JWT subject must equal session owner');
 assert.equal((await request('/logout',{cookie,method:'POST',data:{}})).status,200);
 assert.equal((await request('/tickets',{cookie})).status,401);
 const second=(await login()).setCookie.split(';')[0],third=(await login()).setCookie.split(';')[0];
 const reset=await request('/password/forgot',{method:'POST',data:{email:'student@demo.test'}});
 assert.equal((await request('/password/reset',{method:'POST',data:{email:'student@demo.test',code:reset.data.demoCode,password:'NewTestPass123!'}})).status,200);
 assert.equal((await request('/tickets',{cookie:second})).status,401);
 assert.equal((await request('/tickets',{cookie:third})).status,401);
 assert.equal((await login('student@demo.test','DemoPass123!')).status,401);
 assert.equal((await login('student@demo.test','NewTestPass123!')).status,200);
});
test('REST GET POST PUT DELETE: real resource changes, role restrictions, validation, idempotence and audit',async t=>{
 const app=await createApp({demo:true,file:':memory:',schedulerInterval:0});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port;
 function client(){let cookie='';return async(method,path,data,headers={})=>{
  const res=await fetch(base+'/api'+path,{method,headers:{Cookie:cookie,...(data===undefined?{}:{'Content-Type':'application/json'}),...headers},...(data===undefined?{}:{body:JSON.stringify(data)})});
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
  return{status:res.status,data:await res.json()};
 }}
 const student=client(),admin=client(),finance=client(),anon=client();
 for(const [c,email] of [[student,'student@demo.test'],[admin,'admin@demo.test'],[finance,'finance@demo.test']])assert.equal((await c('POST','/login',{email,password:'DemoPass123!'})).status,200);
 const created=await student('POST','/tickets',{title:'Registration error',description:'Course registration section is full',category:'registration',categoryConfirmed:true});
 assert.equal(created.status,200);const path='/ticket?id='+created.data.id;
 assert.equal((await student('GET',path)).data.status,'open');
 for(const [c,status] of [[student,403],[finance,404],[anon,401]])assert.equal((await c('PUT',path,{status:'closed'})).status,status);
 assert.equal((await admin('PUT',path,{status:'bogus'})).status,400);
 assert.equal((await admin('PUT',path)).status,415);
 assert.equal((await admin('PUT',path,{status:'closed'},{Origin:'https://untrusted.example'})).status,403);
 assert.equal((await admin('PUT',path,{status:'closed'})).status,200);
 const updated=(await student('GET',path)).data;assert.equal(updated.status,'closed');
 const count=(await app.db.query('SELECT id FROM ticket_events WHERE ticket_id=?',created.data.id)).length;
 assert.equal((await admin('PUT',path,{status:'closed'})).status,200);
 assert.equal((await app.db.query('SELECT id FROM ticket_events WHERE ticket_id=?',created.data.id)).length,count);
 const doc=(await admin('POST','/documents',{title:'Temporary synthetic source',source:'Demo only',content:'Demo test content',approved:true})).data;
 const docPath='/documents?id='+doc.id;
 assert.equal((await student('DELETE',docPath)).status,403);assert.equal((await anon('DELETE',docPath)).status,401);
 assert.equal((await admin('DELETE',docPath,undefined,{Origin:'https://untrusted.example'})).status,403);
 assert.equal((await admin('DELETE','/documents')).status,400);
 assert.equal((await admin('DELETE',docPath)).status,200);assert.equal((await admin('DELETE',docPath)).status,200);
 assert.equal((await student('GET','/documents')).data.some(d=>d.id===doc.id),false);
 assert.equal((await app.db.query("SELECT id FROM audit WHERE target=? AND action='knowledge.delete'",doc.id)).length,1);
 const faq=(await admin('POST','/faqs',{question:'Temporary synthetic test?',answer:'Demo only.',source:'https://www.just.edu.jo/',language:'en',approved:true})).data;
 const faqPath='/faqs?id='+faq.id;
 assert.equal((await student('DELETE',faqPath)).status,403);
 assert.equal((await admin('DELETE',faqPath)).status,200);assert.equal((await admin('DELETE',faqPath)).status,200);
 assert.equal((await student('GET','/faqs')).data.some(f=>f.id===faq.id),false);
 assert.equal((await app.db.one('SELECT approved FROM faqs WHERE id=?',faq.id)).approved,0);
});
