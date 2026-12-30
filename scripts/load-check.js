import {createApp} from '../server/app.js';
import {id,digest,now,token} from '../server/security.js';
import {issueJwt,jwtKey} from '../server/jwt.js';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir,cpus,availableParallelism,platform,arch} from 'node:os';
import {performance} from 'node:perf_hooks';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const output=process.argv[2]||'work/load-results.json';
const profiles=[{users:1,cycles:20},{users:10,cycles:4},{users:25,cycles:4},{users:50,cycles:4}];
const thresholdMs=2000;
const results=[];
const round=n=>Math.round(n*100)/100;
const percentile=(a,q)=>a[Math.max(0,Math.ceil(a.length*q)-1)];
for(const {users,cycles} of profiles){
 const folder=await mkdtemp(join(tmpdir(),'just-load-'));
 const secret=randomBytes(32).toString('hex'),key=jwtKey(secret,true);
 let app;
 try{
  app=await createApp({demo:true,jwtSecret:secret,file:join(folder,'load.sqlite'),schedulerInterval:0});
  await new Promise((resolve,reject)=>{app.server.once('error',reject);app.server.listen(0,'127.0.0.1',resolve)});
  const base='http://127.0.0.1:'+app.server.address().port;
  const clients=[];
  for(let v=0;v<users;v++){
   const uid=id(),signed=issueJwt(uid,key);
   // Synthetic isolated users and already authenticated sessions; no passwords are usable.
   await app.db.query('INSERT INTO users VALUES (?,?,?,?,?,?,?,?,?)',uid,'Synthetic load user '+v,'load'+v+'@example.test',String(309900000+v),'not-a-password','student',null,1,now());
   await app.db.query('INSERT INTO sessions VALUES (?,?,?)',digest(signed.token),uid,signed.expires);
   clients.push({uid,cookie:'session='+signed.token});
  }
  const latencies=[];let failures=0,requests=0;
  const call=async(client,method,path,data)=>{
   const begin=performance.now();requests++;
   try{
    const r=await fetch(base+'/api'+path,{method,headers:{Cookie:client.cookie,...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(10000)});
    const json=await r.json();if(!r.ok)throw Error('HTTP '+r.status);
    return json;
   }catch(e){failures++;throw e}finally{latencies.push(performance.now()-begin)}
  };
  // Warm up one read outside the measured window.
  await fetch(base+'/api/me',{headers:{Cookie:clients[0].cookie}}).then(r=>r.json());
  const start=performance.now();
  await Promise.all(clients.map(async(c,v)=>{
   for(let i=0;i<cycles;i++){
    try{
     const profile=await call(c,'GET','/me');assert.equal(profile.user.id,c.uid);
     const ticket=await call(c,'POST','/tickets',{title:'Load test '+v+'-'+i,description:'I cannot register a course because the section is full',category:'registration',categoryConfirmed:true});
     const detail=await call(c,'GET','/ticket?id='+encodeURIComponent(ticket.id));assert.equal(detail.user_id,c.uid);
     const list=await call(c,'GET','/tickets?limit=50');assert.ok(list.some(t=>t.id===ticket.id));assert.ok(list.every(t=>t.user_id===c.uid));
    }catch(e){if(e.name==='AssertionError')failures++;console.error('Synthetic workflow failed:',e.message)}
   }
  }));
  const elapsed=(performance.now()-start)/1000;latencies.sort((a,b)=>a-b);
  const expected=users*cycles*4;
  const result={concurrentUsers:users,cyclesPerUser:cycles,requests,expected,failures,elapsedSeconds:round(elapsed),requestsPerSecond:round(requests/elapsed),p50Ms:round(percentile(latencies,.5)),p95Ms:round(percentile(latencies,.95)),maxMs:round(latencies.at(-1)),passed:requests===expected&&failures===0&&percentile(latencies,.95)<=thresholdMs};
  results.push(result);console.log(result);
 }finally{if(app)await app.close();await rm(folder,{recursive:true,force:true})}
}
const evidence={executedDate:new Date().toISOString().slice(0,10),environment:{node:process.version,platform:platform(),architecture:arch(),cpu:cpus()[0]?.model,availableParallelism:availableParallelism()},method:'Loopback HTTP, isolated on-disk SQLite demo database, distinct seeded JWT-authenticated synthetic users, 4 requests per cycle (profile, create ticket, fetch ticket, list own tickets). Login/registration and live Ollama/email excluded.',criterion:'Zero failed requests and p95 no more than 2000 ms at each measured concurrency. This is a proposed prototype test criterion, not a university SLA.',thresholdMs,results,limitations:'Local benchmark only, not production throughput, no institutional traffic, internet latency, login cost, GPU/CPU inference or real email. Concurrency above 50 and stability over long periods unmeasured.'};
await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(evidence,null,2)+'\n');if(results.some(r=>!r.passed))process.exitCode=1;
