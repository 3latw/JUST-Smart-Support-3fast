// Independent, evaluation-only intake B. Labels and the implementation were frozen before inference.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadClassifier,predict,predictTicket,detectPriority,ticketCategories,priorities,departmentFor,normalizeText} from '../server/intelligence.js';
const input=process.argv[2]||'ml/evidence/field-b-evaluation.json';
const output=process.argv[3]||'ml/evidence/field-b-results.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const buf=await readFile(input),data=JSON.parse(buf);
for(const [file,hash] of Object.entries(data.frozenFiles))if(sha(await readFile(file))!==hash)throw Error('Frozen implementation changed: '+file);
const model=await loadClassifier();if(!model)throw Error('Missing released model');
const rows=data.records;
if(rows.length!==50||new Set(rows.map(r=>r.id)).size!==50)throw Error('Expected 50 distinct anonymous record IDs');
for(const r of rows)if(r.source!=='student'||r.consent!=='yes'||r.language!=='ar'||!ticketCategories.includes(r.category)||departmentFor(r.category)!==r.department||!priorities.includes(r.priority)||/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\b\d{7,}\b/.test(r.description))throw Error('Invalid reference or identifier: '+r.id);
const csvLine=s=>[...s.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m=>m[1]===undefined?m[2]:m[1].replaceAll('""','"'));
const training=(await readFile('ml/data/synthetic.csv','utf8')).trim().split(/\r?\n/).slice(1).map(l=>csvLine(l)[1]);
const priorFiles=['student-field-evaluation.json','fresh-authored-evaluation.json','routing-v2-fresh-evaluation.json','routing-v2-final-evaluation.json'];
const prior=await Promise.all(priorFiles.map(async f=>JSON.parse(await readFile('ml/evidence/'+f,'utf8'))));
const known=new Set([...training,...prior.flatMap(d=>[...d.records,...(d.safetyCases||[])].map(r=>r.description))].map(normalizeText));
const texts=rows.map(r=>normalizeText(r.description));
const exactOverlap=texts.filter(x=>known.has(x)).length;
if(exactOverlap||new Set(texts).size!==texts.length)throw Error('Exact normalized duplicate detected; do not treat as independent');
const cases=rows.map(r=>{
 const pick=p=>({category:p.category,department:p.department,reviewRequired:p.reviewRequired,classificationSource:p.classificationSource||p.model,confidence:p.confidence,rulePriority:detectPriority(r.description,p.category).priority});
 return {id:r.id,expectedCategory:r.category,expectedDepartment:r.department,expectedPriority:r.priority,rawSvm:pick(predict(r.description,model)),hybrid:pick(predictTicket(r.description,model))};
});
const ratio=(n,d)=>d?n/d:null;
function evaluate(key){
 const labels=[...ticketCategories,...new Set(cases.map(r=>r[key].category).filter(x=>!ticketCategories.includes(x)))];
 const matrix=labels.map(a=>labels.map(b=>cases.filter(r=>r.expectedCategory===a&&r[key].category===b).length));
 const perClass=labels.map(category=>{const support=cases.filter(r=>r.expectedCategory===category).length,predicted=cases.filter(r=>r[key].category===category).length,correct=cases.filter(r=>r.expectedCategory===category&&r[key].category===category).length,precision=ratio(correct,predicted)||0,recall=ratio(correct,support)||0;return {category,support,predicted,correct,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};});
 const supported=perClass.filter(c=>c.support),correct=cases.filter(r=>r[key].category===r.expectedCategory).length;
 const routed=cases.filter(r=>!r[key].reviewRequired),routedCorrect=routed.filter(r=>r[key].department===r.expectedDepartment).length;
 const pc=cases.filter(r=>r[key].rulePriority===r.expectedPriority).length;
 return {correct,accuracy:ratio(correct,cases.length),macroF1SupportedClasses:ratio(supported.reduce((s,r)=>s+r.f1,0),supported.length),labels,confusionMatrix:matrix,perClass,routing:{automaticallyRouted:routed.length,correct:routedCorrect,incorrect:routed.length-routedCorrect,accuracy:ratio(routedCorrect,routed.length),coverage:ratio(routed.length,cases.length),manualReview:cases.length-routed.length},priorityRules:{correct:pc,accuracy:ratio(pc,cases.length),labels:priorities,confusionMatrix:priorities.map(a=>priorities.map(b=>cases.filter(r=>r.expectedPriority===a&&r[key].rulePriority===b).length))}};
}
const counts=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].sort().map(k=>[k,rows.filter(r=>r[key]===k).length]));
const result={executedAt:new Date().toISOString(),evaluationKind:'frozen-student-origin-evaluation',frozenCommit:data.frozenCommit,frozenFiles:data.frozenFiles,datasetSha256:sha(buf),node:process.version,records:cases.length,categoryCounts:counts('category'),priorityCounts:counts('priority'),exactNormalizedOverlap:exactOverlap,rawSvm:evaluate('rawSvm'),hybrid:evaluate('hybrid'),cases,limitations:['Evaluation only; no training or rule tuning; independently collected wording according to the team, with no exact overlap with prior corpora. Semantic overlap and repeated participants cannot be excluded.','All descriptions are Arabic and selectively generalized; source and consent are team-reported, not independently audited.','Primary labels are mapped once before inference; academic/registration/technical boundaries and multi-issue cases can be ambiguous.','Priority scores measure agreement with supplied labels, not urgency ground truth or Ollama.','Automatic routing accuracy is conditional on accepted cases, not all 50. No general or critical-priority cases.']};
await writeFile(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({records:result.records,overlap:exactOverlap,raw:result.rawSvm,hybrid:result.hybrid},null,2));
