// Opt-in real local model test; only anonymized records, synthetic login, ephemeral DB.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';
import {cpus,platform} from 'node:os';
import {createApp} from '../server/app.js';
import {demoAccounts,demoPassword} from '../server/demo-accounts.js';
import {assessPriority} from '../server/ollama-priority.js';
import {loadClassifier,predictTicket,detectPriority} from '../server/intelligence.js';
const input='ml/evidence/field-b-evaluation.json',raw=await readFile(input),data=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
const refined=JSON.parse(await readFile("ml/evidence/field-b-refinement-results.json"));
for(const [path,hash] of Object.entries(refined.files))if(sha(await readFile(path))!==hash)throw Error('Frozen implementation changed: '+path);
const modelName='qwen2.5:1.5b',url=process.env.OLLAMA_URL||'http://127.0.0.1:11434';
if(!/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/.test(url))throw Error('Only loopback Ollama allowed');
const tags=await (await fetch(url+'/api/tags')).json(),v=await (await fetch(url+'/api/version')).json();
const installed=tags.models.find(x=>x.name===modelName);if(!installed)throw Error('Install '+modelName+' first');
const config={demo:true,file:':memory:',ollamaModel:modelName,ollamaUrl:url,ollamaNumThread:3,ollamaKeepAlive:'2m',ollamaEnhance:true,cloudChatEnabled:false};
const app=await createApp(config);app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
const base='http://127.0.0.1:'+app.server.address().port;
const student=demoAccounts.find(x=>x.role==='student');
const model=await loadClassifier();
const result={executedAt:new Date().toISOString(),evaluationKind:'same-case-development-live-replay',baselineCommit:data.frozenCommit,files:refined.files,datasetSha256:sha(raw),ollamaVersion:v.version,model:modelName,modelDigest:installed.digest,environment:{platform:platform(),cpu:cpus()[0]?.model,threads:3,node:process.version},cases:[]};
try{
 const login=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:student.identifier,password:demoPassword})});if(!login.ok)throw Error('Demo login failed '+login.status);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 for(const id of data.assistantSubset){
  const r=data.records.find(x=>x.id===id);const p=predictTicket(r.description,model);const start=performance.now();
  const entry={id,referencePriority:r.priority,classification:p.category,rulePriority:detectPriority(r.description,p.category).priority};
  try{const a=await assessPriority(r.description,p.category,config);entry.priority={label:a.priority,source:a.prioritySource,status:a.ollamaStatus,elapsedMs:Math.round(performance.now()-start)}}catch(e){entry.priorityError=String(e)}
  const begin=performance.now();
  try{const response=await fetch(base+'/api/assistant',{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({question:r.description,lang:'ar'}),signal:AbortSignal.timeout(135000)});const a=await response.json();entry.assistant={httpStatus:response.status,mode:a.mode??null,category:a.category??null,answerSource:a.answerSource??null,answer:a.answer??null,links:a.links??[],elapsedMs:Math.round(performance.now()-begin),nonEmpty:typeof a.answer==='string'&&a.answer.trim().length>10}}catch(e){entry.assistantError=String(e)}
  result.cases.push(entry);await writeFile(process.argv[2]||'ml/evidence/field-b-refinement-live-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({id,priority:entry.priority,assistant:entry.assistant&&{mode:entry.assistant.mode,elapsedMs:entry.assistant.elapsedMs,nonEmpty:entry.assistant.nonEmpty}}));
 }
}finally{await app.close()}
result.summary={sampleSize:result.cases.length,nonEmptyHttp200:result.cases.filter(x=>x.assistant?.httpStatus===200&&x.assistant.nonEmpty).length,localAiReplies:result.cases.filter(x=>x.assistant?.mode==='local-ai').length,otherReplies:result.cases.filter(x=>x.assistant?.nonEmpty&&x.assistant.mode!=='local-ai').length,priorityModelUsed:result.cases.filter(x=>x.priority?.source==='ollama').length,priorityAgreement:result.cases.filter(x=>x.priority?.label===x.referencePriority).length,rulePriorityAgreement:result.cases.filter(x=>x.rulePriority===x.referencePriority).length};
result.summary.studentInformedGuides=result.cases.filter(x=>x.assistant?.answerSource==='student-informed-service-guide').length;
result.limitations=['Same inspected subset after refinement; not independent.','Nonempty HTTP responses and relevant guide selection do not prove factual correctness or student satisfaction.','Latency measured on this host, not Windows. Guide answers are not local-AI generation; priority may still call Ollama.'];
await writeFile(process.argv[2]||'ml/evidence/field-b-refinement-live-results.json',JSON.stringify(result,null,2)+'\n');console.log(result.summary);
