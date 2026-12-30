import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {APP_BUILD} from '../server/build-info.js';

test('launcher starts the current build and recognizes that same running instance', {timeout:35_000}, async t=>{
 const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');
 const port=server.address().port;await new Promise(r=>server.close(r));
 const env={...process.env,PORT:String(port),HOST:'127.0.0.1',DEMO_MODE:'true',NODE_ENV:'development',SQLITE_FILE:':memory:',DATABASE_URL:'',COOKIE_SECURE:'false',JWT_SECRET:'',OLLAMA_MODEL:'off',OLLAMA_WARMUP:'false',OPENAI_API_KEY:'',OPENAI_CHAT_ENABLED:'false',RESEND_API_KEY:'',EMAIL_FROM:''};
 const args=['server/start-local.js','--no-browser'];
 const child=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',c=>log+=String(c));
 t.after(async()=>{if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),delay(3000)]);if(child.exitCode===null)child.kill('SIGKILL')}});
 const deadline=Date.now()+20_000;
 while(!log.includes('Keep this window open')&&child.exitCode===null&&Date.now()<deadline)await delay(100);
 assert.match(log,/Keep this window open/,log);
 const response=await fetch('http://127.0.0.1:'+port+'/api/config');
 assert.equal(response.status,200);const config=await response.json();
 assert.equal(config.build,APP_BUILD);assert.equal(config.ollamaEnabled,false);
 const again=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});let second='';
 for(const stream of [again.stdout,again.stderr])stream.on('data',c=>second+=String(c));
 const [code]=await once(again,'exit');
 assert.equal(code,0,second);assert.match(second,/already running/);
});
