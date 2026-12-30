import {createApp} from '../server/app.js';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
const output=resolve(process.argv[2]||'work/postman-results.json');
const dir=await mkdtemp(join(tmpdir(),'just-newman-'));
let app;
try{
 app=await createApp({demo:true,file:join(dir,'test.sqlite'),schedulerInterval:0});
 await new Promise((r,j)=>{app.server.once('error',j);app.server.listen(0,'127.0.0.1',r)});
 const raw=join(dir,'report.json');
 const base='http://127.0.0.1:'+app.server.address().port;
 const args=['exec','--yes','--package=newman@6.2.1','--','newman','run','docs/postman/JUST-Smart-Support.postman_collection.json','--env-var','baseUrl='+base,'--reporters','cli,json','--reporter-json-export',raw,'--timeout-request','10000'];
 const windows=process.platform==='win32';
 const npmCli=join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');
 const code=await new Promise((r,j)=>{const proc=spawn(windows?process.execPath:'npm',windows?[npmCli,...args]:args,{stdio:'inherit'});proc.once('error',j);proc.once('exit',r)});
 const report=JSON.parse(await readFile(raw,'utf8'));
 // Only save redacted summary; never copy raw request headers, cookies, response bodies or tokens.
 const sanitized={executedDate:new Date().toISOString().slice(0,10),runner:'Newman 6.2.1',requests:report.run.stats.requests,assertions:report.run.stats.assertions,failed:report.run.failures.length,
  cases:report.run.executions.map(e=>({name:e.item.name,method:e.request.method,status:e.response?.code??null,assertions:(e.assertions||[]).map(a=>({name:a.assertion,passed:!a.error&&!a.skipped}))}))};
 await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(sanitized,null,2)+'\n');if(code!==0||sanitized.failed)process.exitCode=1;
}finally{if(app)await app.close();await rm(dir,{recursive:true,force:true})}
