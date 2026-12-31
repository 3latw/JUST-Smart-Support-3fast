/* Opt-in integration test against the running Docker Compose demo.
   Does not use real student accounts, cloud APIs or production data. */
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

const base=(process.env.DOCKER_DEMO_URL || 'http://127.0.0.1:3001').replace(/\/$/,'');
assert.equal(new URL(base).hostname,'127.0.0.1','Only run on a local demo');
const output=resolve(process.argv[2]||'work/docker-ollama-results.json');
const result={executedAt:new Date().toISOString(),model:'qwen2.5:1.5b',base,cases:[]};
const fetchLocal=(path,options={})=>fetch(base+path,{...options,signal:AbortSignal.timeout(150000)});
const post=(path,data,cookie)=>fetchLocal(path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
const record=(name,pass,extra={})=>{const entry={name,pass,...extra};result.cases.push(entry);console.log(JSON.stringify(entry));assert.ok(pass,name)};
try {
  const page=await fetchLocal('/');
  record('App page served from Docker',page.ok,{status:page.status});
  const response=await fetchLocal('/api/config');
  assert.ok(response.ok);
  const config=await response.json();
  assert.ok(config.demo===true,'Refusing to test a non-demo application');
  record('Demo configuration enables Ollama, not cloud generation',config.ollamaEnabled===true&&config.cloudChatAvailable===false,{build:config.build});
  const anonymous=await post('/api/assistant',{question:'Explain recursion.',lang:'en'});
  record('Unauthenticated assistant request rejected',anonymous.status===401,{status:anonymous.status});
  const student=config.demoAccounts?.find(a=>a.role==='student');
  assert.ok(student?.identifier&&config.demoPassword,'Synthetic demonstration account unavailable');
  const login=await post('/api/login',{identifier:student.identifier,password:config.demoPassword});
  const cookie=login.headers.get('set-cookie')?.split(';')[0];
  record('Demo student authenticated',login.ok&&!!cookie,{status:login.status});
  const question='Explain the purpose of a base case in C++ recursion in two sentences.';
  const begin=performance.now();
  const answerResponse=await post('/api/assistant',{question,lang:'en',allowCloudChat:false},cookie);
  const answer=await answerResponse.json();
  record('Real local model generated a reply (not a fallback or guide)',answerResponse.ok&&answer.mode==='local-ai'&&typeof answer.answer==='string'&&answer.answer.trim().length>10,{status:answerResponse.status,mode:answer.mode,elapsedMs:Math.round(performance.now()-begin),answer:answer.answer});
} catch(error) {
  console.error(error.message);
  if (!result.cases.some(x=>!x.pass))result.cases.push({name:'Integration setup',pass:false,error:String(error)});
  process.exitCode=1;
} finally {
  result.passed=result.cases.filter(x=>x.pass).length;
  result.failed=result.cases.filter(x=>!x.pass).length;
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify(result,null,2)+'\n');
  console.log('Evidence: '+output);
}
