/* Opt-in live smoke test; requires an actual local Ollama service and installed model.
   It never uses production data, cloud generation, or real email. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {cpus,totalmem,platform,arch} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
import {demoAccounts,demoPassword} from '../server/demo-accounts.js';

const model=process.env.OLLAMA_MODEL||'qwen2.5:1.5b';
const ollama=(process.env.OLLAMA_URL||'http://127.0.0.1:11434').replace(/\/$/,'');
const output=resolve(process.argv[2]||'work/ollama-live-results.json');
const request=(url,options={})=>fetch(url,{...options,signal:AbortSignal.timeout(135_000)});
const version=await (await request(ollama+'/api/version')).json();
const tags=await (await request(ollama+'/api/tags')).json();
const installed=tags.models.find(item=>item.name===model);
assert.ok(installed,'Install the actual Ollama model first: ollama pull '+model);
const result={executedAt:new Date().toISOString(),model:installed.name,modelDigest:installed.digest,ollamaVersion:version.version,environment:{platform:platform(),arch:arch(),cpu:cpus()[0]?.model,logicalCPUs:cpus().length,memoryGiB:+(totalmem()/2**30).toFixed(2),threads:3,keepAlive:'2m',node:process.version},cases:[]};
const reserve=createServer();
reserve.listen(0,'127.0.0.1'); await once(reserve,'listening');
const port=reserve.address().port; await new Promise(r=>reserve.close(r));
const base='http://127.0.0.1:'+port;
let child,logs='',cookie='';
const env={...process.env,PORT:String(port),HOST:'127.0.0.1',DEMO_MODE:'true',SQLITE_FILE:':memory:',DATABASE_URL:'',NODE_ENV:'development',JWT_SECRET:'',COOKIE_SECURE:'false',OLLAMA_MODEL:model,OLLAMA_URL:ollama,OLLAMA_NUM_THREAD:'3',OLLAMA_KEEP_ALIVE:'2m',OLLAMA_WARMUP:'false',OPENAI_CHAT_ENABLED:'false',OPENAI_API_KEY:'',RESEND_API_KEY:'',EMAIL_FROM:''};
const add=(name,pass,fields={})=>{const entry={name,pass,...fields};result.cases.push(entry);console.log(JSON.stringify(entry));return entry};
const waitReady=async()=>{
 const deadline=Date.now()+20_000;
 while(Date.now()<deadline){
  if(child.exitCode!==null)throw Error('Launcher exited: '+logs);
  if(logs.includes('Keep this window open'))return;
  await delay(100);
 }
 throw Error('Launcher readiness not confirmed: '+logs);
};
const post=(path,data,headers={})=>request(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...headers},body:JSON.stringify(data)});
try{
 child=spawn(process.execPath,['server/start-local.js','--no-browser'],{env,stdio:['ignore','pipe','pipe']});
 for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{logs+=String(chunk)});
 await waitReady();
 const conf=await (await request(base+'/api/config')).json();
 const ready=conf.ollamaEnabled===true && logs.includes('Ollama is ready with '+model);
 add('Launcher startup with installed model',ready,{build:conf.build,ollamaEnabled:conf.ollamaEnabled,launcherReady:logs.includes('Keep this window open')});
 assert.ok(ready,'Launcher did not enable the live model');
 const duplicate=spawn(process.execPath,['server/start-local.js','--no-browser'],{env,stdio:['ignore','pipe','pipe']});
 let second='';duplicate.stdout.on('data',x=>second+=x);duplicate.stderr.on('data',x=>second+=x);
 const [code]=await once(duplicate,'exit');add('Existing server recognized',code===0&&second.includes('already running'),{exitCode:code});
 const anon=await post('/api/assistant',{question:'Explain pointers in C++',lang:'en'});
 add('Unauthenticated assistant blocked',anon.status===401,{httpStatus:anon.status});
 const student=demoAccounts.find(a=>a.role==='student');
 const login=await post('/api/login',{identifier:student.identifier,password:demoPassword});
 assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
 const prompts=[
  {name:'English pointer lesson (JSON)',question:'Explain pointers in C++ with a short example.',lang:'en',stream:false,wantsModel:false,expectedMode:'learning-guide',quality:/memory address[\s\S]*int\* p = &x;[\s\S]*\*p = 20;/i},
  {name:'Arabic pointer lesson (stream)',question:'اشرحلي المؤشر في C++ مع مثال صغير.',lang:'ar',stream:true,wantsModel:false,expectedMode:'learning-guide',quality:/عنوان[\s\S]*int\* p = &x;[\s\S]*\*p = 20;/},
  {name:'University guidance (stream)',question:'كيف أسترجع كلمة مرور نظام التعلم الإلكتروني؟',lang:'ar',stream:true,wantsModel:false,expectedMode:'guidance',quality:/Microsoft[\s\S]*استعادة/},
  {name:'English freeform local generation',question:'Explain the purpose of a base case in C++ recursion in two sentences.',lang:'en',stream:false,wantsModel:true,quality:/base case[\s\S]*(?:stop|terminat)/i},
  {name:'Arabic stack and queue lesson',question:'اشرحلي الفرق بين stack و queue في C++ مع مثال مختصر.',lang:'ar',stream:true,wantsModel:false,expectedMode:'learning-guide',quality:/LIFO[\s\S]*FIFO[\s\S]*s\.top\(\)[\s\S]*q\.front\(\)/},
  {name:'Arabic freeform recursion generation',question:'اشرح بالعربية لماذا نحتاج شرط إيقاف في recursion في C++ بجملة واحدة.',lang:'ar',stream:true,wantsModel:true,quality:/(?=.*(?:توقف|إيقاف|ايقاف|إنهاء|انهاء|تنتهي|تتوقف|توقّف|توقُّف))(?=.*(?:تكرار|استدعاء|تعاود|recursion|عودي|لا نهائي|لانهاية|الذات))/i},
  {name:'Arabic local and global variable lesson',question:'ما الفرق بين متغير محلي ومتغير global في C++؟ اشرح بجملة قصيرة.',lang:'ar',stream:true,wantsModel:false,expectedMode:'learning-guide',quality:/محلي[\s\S]*(?:دال|نطاق|كتل|داخل)[\s\S]*(?:عام|global|عالمي|خارج)/i},
 ];
 for(const p of prompts){
  const start=performance.now();
  try{
   const response=await post('/api/assistant',{question:p.question,lang:p.lang},{Accept:p.stream?'application/x-ndjson':'application/json'});
   let final,previewCount=0,firstPreviewMs=null;
   if(p.stream){
    let pending='';const decoder=new TextDecoder();
    for await(const bytes of response.body){
     pending+=decoder.decode(bytes,{stream:true});let pos;
     while((pos=pending.indexOf('\n'))>=0){
      const line=pending.slice(0,pos);pending=pending.slice(pos+1);
      if(!line.trim())continue;
      const event=JSON.parse(line);
      if(event.type==='preview'){previewCount++;firstPreviewMs??=Math.round(performance.now()-start)}
      if(event.type==='final')final=event.result;
     }
    }
   }else final=await response.json();
   const pass=response.ok&&typeof final?.answer==='string'&&final.answer.trim().length>10&&(!p.wantsModel||final.mode==='local-ai')&&(!p.stream||!p.wantsModel||previewCount>0)&&(!p.expectedMode||final.mode===p.expectedMode)&&(!p.quality||p.quality.test(final.answer));
   add(p.name,pass,{question:p.question,language:p.lang,httpStatus:response.status,mode:final?.mode??null,elapsedMs:Math.round(performance.now()-start),firstPreviewMs,previewCount,answer:final?.answer??null,links:final?.links??[]});
  }catch(error){add(p.name,false,{question:p.question,error:String(error),elapsedMs:Math.round(performance.now()-start)})}
 }
 const ps=await (await request(ollama+'/api/ps')).json();
 result.loadedModels=ps.models.map(x=>({name:x.name,digest:x.digest,size:x.size,sizeVram:x.size_vram,contextLength:x.context_length}));
 result.launcherLog=logs.trim().split('\n').filter(line=>line.includes('Ollama is ready')||line.includes('Keep this window open')||line.includes('listening')||line.startsWith('Open '));
}catch(error){add('Live smoke test setup',false,{error:String(error)})}
finally{
 if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),delay(3000)]);if(child.exitCode===null)child.kill('SIGKILL')}
 result.passed=result.cases.filter(x=>x.pass).length;result.failed=result.cases.length-result.passed;
 await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(result,null,2)+'\n');
 console.log(`Live smoke test: ${result.passed} passed, ${result.failed} failed. Evidence: ${output}`);
 if(result.failed)process.exitCode=1;
}
