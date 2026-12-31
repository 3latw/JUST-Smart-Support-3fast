// Replay of the inspected development batch, NOT independent accuracy.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadClassifier,predict,predictTicket,detectPriority} from '../server/intelligence.js';
import {answer} from '../server/ai.js';
const raw=await readFile('ml/evidence/field-b-evaluation.json'),data=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
const paths=['ml/artifacts/model.json','server/intelligence.js','server/ticket-intent.js','server/field-support.js','server/ai.js','server/ollama-priority.js'];
const files=Object.fromEntries(await Promise.all(paths.map(async path=>[path,sha(await readFile(path))])));
if(files['ml/artifacts/model.json']!==data.frozenFiles['ml/artifacts/model.json'])throw Error('Model weights changed');
const model=await loadClassifier();const cases=[];
for(const r of data.records){
 const p=predictTicket(r.description,model),a=await answer(r.description,[],{lang:'ar'});
 cases.push({id:r.id,expectedCategory:r.category,expectedDepartment:r.department,expectedPriority:r.priority,category:p.category,department:p.department,reviewRequired:p.reviewRequired,priority:detectPriority(r.description,p.category).priority,assistant:{category:a.category,mode:a.mode,answerSource:a.answerSource??null,answer:a.answer,nonempty:!!a.answer?.trim()}});
}
const routes=cases.filter(c=>!c.reviewRequired);
const summary={records:cases.length,categoryCorrect:cases.filter(c=>c.category===c.expectedCategory).length,autoRouted:routes.length,autoCorrect:routes.filter(c=>c.department===c.expectedDepartment).length,autoIncorrect:routes.filter(c=>c.department!==c.expectedDepartment).length,manualReview:cases.length-routes.length,priorityAgreement:cases.filter(c=>c.priority===c.expectedPriority).length,assistantNonempty:cases.filter(c=>c.assistant.nonempty).length,studentInformedGuide:cases.filter(c=>c.assistant.answerSource==='student-informed-service-guide').length};
const result={evaluationKind:'same-case-development-regression',datasetSha256:sha(raw),baselineCommit:data.frozenCommit,files,summary,cases,limitations:['The 50 descriptions and labels were inspected before service rules and guides were refined. This is same-case regression, NOT a new holdout.','SVM and Ollama weights unchanged. Answers here run offline, without generative AI. A nonempty guide does not establish factual correctness or user satisfaction.','Conditional automatic route correctness is not overall accuracy. New independently collected and independently labelled examples are required.']};
await writeFile(process.argv[2]||'ml/evidence/field-b-refinement-results.json',JSON.stringify(result,null,2)+'\n');
console.log(summary);
