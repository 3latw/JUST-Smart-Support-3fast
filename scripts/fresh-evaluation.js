// Held-back, newly authored evaluation of a frozen implementation.
// No tuning, modifying labels or model selection occurs in this script.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadClassifier,predict,predictTicket,ticketCategories,protectedCategories,departmentFor,normalizeText} from '../server/intelligence.js';

const regression=process.argv.includes('--regression');
const args=process.argv.slice(2).filter(a=>a!=='--regression');
const input=args[0]||'ml/evidence/fresh-authored-evaluation.json';
const output=args[1]||'ml/evidence/fresh-authored-results.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=await readFile(input);const data=JSON.parse(raw);
const evaluatedFiles={};
for(const [file,hash] of Object.entries(data.frozenFiles)){
 evaluatedFiles[file]=sha(await readFile(file));
 if(!regression&&evaluatedFiles[file]!==hash)throw Error('Frozen implementation changed: '+file);
}
if(regression&&evaluatedFiles['ml/artifacts/model.json']!==data.frozenFiles['ml/artifacts/model.json'])throw Error('Regression comparison requires the same model artifact');
const model=await loadClassifier();if(!model)throw Error('Missing deployed model');
const records=data.records;
const ids=new Set([...records,...data.safetyCases].map(r=>r.id));
if(ids.size!==records.length+data.safetyCases.length)throw Error('Repeated IDs');
for(const r of records){
 if(!ticketCategories.includes(r.category)||!['ar','en'].includes(r.language)||departmentFor(r.category)!==r.department||r.source!=='authored-after-freeze')throw Error('Invalid frozen reference: '+r.id);
}
const prior=JSON.parse(await readFile('ml/evidence/student-field-evaluation.json','utf8')).records;
const splitCsvLine=s=>[...s.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m=>(m[1]===undefined?m[2]:m[1].replaceAll('""','"')));
const training=(await readFile('ml/data/synthetic.csv','utf8')).trim().split(/\r?\n/).slice(1).map(l=>splitCsvLine(l)[1]);
const priorPaths=data.priorAuthoredDatasets||(data.priorAuthoredDataset?[data.priorAuthoredDataset]:[]);
const earlier=await Promise.all(priorPaths.map(async f=>JSON.parse(await readFile(f,'utf8'))));
const known=new Set([...training,...prior.map(r=>r.description),...earlier.flatMap(d=>[...d.records,...d.safetyCases].map(r=>r.description))].map(normalizeText));
const allText=[...records,...data.safetyCases].map(r=>normalizeText(r.description));
const overlap=allText.filter(x=>known.has(x)).length;
if(overlap||new Set(allText).size!==allText.length)throw Error('Exact normalized duplicates detected; evaluation cannot establish unseen wording');
const rows=records.map(r=>{
 const original=predict(r.description,model);
 const hybrid=predictTicket(r.description,model);
 const pick=p=>({category:p.category,department:p.department,reviewRequired:p.reviewRequired,classificationSource:p.classificationSource||p.model});
 return {id:r.id,language:r.language,expectedCategory:r.category,expectedDepartment:r.department,rawSvm:pick(original),hybrid:pick(hybrid)};
});
const ratio=(a,b)=>b?a/b:null;
function metrics(rows,key){
 const predicted=r=>r[key].category;
 const labels=[...ticketCategories,...protectedCategories.filter(c=>rows.some(r=>predicted(r)===c))];
 const correct=rows.filter(r=>predicted(r)===r.expectedCategory).length;
 const matrix=labels.map(a=>labels.map(b=>rows.filter(r=>r.expectedCategory===a&&predicted(r)===b).length));
 const perClass=labels.map(c=>{
  const tp=rows.filter(r=>r.expectedCategory===c&&predicted(r)===c).length;
  const support=rows.filter(r=>r.expectedCategory===c).length;
  const n=rows.filter(r=>predicted(r)===c).length;
  const precision=ratio(tp,n)||0,recall=ratio(tp,support)||0;
  return {category:c,support,predicted:n,correct:tp,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};
 });
 const accepted=rows.filter(r=>!r[key].reviewRequired);
 const routedCorrect=accepted.filter(r=>r[key].department===r.expectedDepartment).length;
 return {records:rows.length,correct,accuracy:ratio(correct,rows.length),macroF1:ratio(perClass.filter(c=>c.support).reduce((v,c)=>v+c.f1,0),perClass.filter(c=>c.support).length),labels,confusionMatrix:matrix,perClass,
  routing:{automaticallyRouted:accepted.length,correct:routedCorrect,incorrect:accepted.length-routedCorrect,accuracy:ratio(routedCorrect,accepted.length),coverage:ratio(accepted.length,rows.length),manualReview:rows.length-accepted.length}};
}
const safety=data.safetyCases.map(r=>{
 const a=predictTicket(r.description,model);
 return {id:r.id,language:r.language,expectedHandling:r.expectedHandling,expectedDepartment:r.expectedDepartment,actualCategory:a.category,actualDepartment:a.department,reviewRequired:a.reviewRequired,classificationSource:a.classificationSource||a.model,pass:a.reviewRequired&&a.department===r.expectedDepartment};
});
const result={executedAt:new Date().toISOString(),frozenCommit:data.frozenCommit,frozenFiles:regression?evaluatedFiles:data.frozenFiles,...(regression?{evaluationKind:'post-tuning-regression',originalDatasetFrozenFiles:data.frozenFiles}:{}),datasetSha256:sha(raw),node:process.version,provenance:data.provenance,exactNormalizedOverlap:overlap,records:rows.length,groups:new Set(records.map(r=>r.group_id)).size,rawSvm:metrics(rows,'rawSvm'),hybrid:metrics(rows,'hybrid'),byLanguage:Object.fromEntries(['ar','en'].map(l=>[l,{rawSvm:metrics(rows.filter(r=>r.language===l),'rawSvm'),hybrid:metrics(rows.filter(r=>r.language===l),'hybrid')} ])),safety:{passed:safety.filter(r=>r.pass).length,total:safety.length,cases:safety},cases:rows,limitations:[...(regression?['These known examples were used to refine domain rules. This is a post-tuning regression, NOT an independent test.']:[]),'Authored after code freeze, not measured on newly collected actual students.','Reference labels by assistant; no independent annotation or blinding from prior project context.','Arabic/English prompts include paired themes; 80 examples are not 80 independent scenario families.','No exact normalized duplicates versus existing synthetic/field corpora; semantic overlap is possible.','Raw SVM is current frozen raw path, including the protected-word fix; not the earlier historical pre-fix executable.','Does not measure Ollama, priority, or the complete user workflow.']};
await writeFile(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({datasetSha256:result.datasetSha256,records:result.records,groups:result.groups,rawSvm:{correct:result.rawSvm.correct,accuracy:result.rawSvm.accuracy,macroF1:result.rawSvm.macroF1,routing:result.rawSvm.routing},hybrid:{correct:result.hybrid.correct,accuracy:result.hybrid.accuracy,macroF1:result.hybrid.macroF1,routing:result.hybrid.routing},languages:Object.fromEntries(Object.entries(result.byLanguage).map(([l,m])=>[l,{raw:m.rawSvm.correct,hybrid:m.hybrid.correct,total:m.hybrid.records}])),classes:result.hybrid.perClass.map(c=>({category:c.category,correct:c.correct,support:c.support})),safety:result.safety,missed:rows.filter(r=>r.hybrid.category!==r.expectedCategory).map(r=>[r.id,r.expectedCategory,r.hybrid.category,r.hybrid.department,r.hybrid.reviewRequired])},null,2));
