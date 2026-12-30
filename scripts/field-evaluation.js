import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { loadClassifier, predict, detectPriority, ticketCategories, departmentFor, priorities, normalizeText } from '../server/intelligence.js';
const input = process.argv[2] || 'ml/evidence/student-field-evaluation.json';
const output = process.argv[3] || 'ml/evidence/student-field-results.json';
const raw = await readFile(input);
const data = JSON.parse(raw);
const modelPath = process.argv[4] || new URL('../ml/artifacts/model.json', import.meta.url);
const model = await loadClassifier(modelPath);
if (!model) throw Error('No valid deployed model');
const baseline = new URL('../ml/data/synthetic.csv', import.meta.url);
const baselineText = await readFile(baseline,'utf8');
const baselineRows = baselineText.split(/\r?\n/).slice(1).filter(Boolean);
// All the public seed descriptions are quoted/escaped CSV values or unquoted
// strings. Detect exact normalized overlap conservatively against each full row.
const known = baselineRows.map(r=>normalizeText(r));
const manifest = process.argv[5] ? JSON.parse(await readFile(process.argv[5], 'utf8')) : null;
const safe = manifest ? data.records.filter(r=>manifest.test.includes(r.id)) : data.records;
if (!safe.length) throw Error('No matching test records');
const seen = new Set();
for(const row of safe){
 if(seen.has(row.id)||!ticketCategories.includes(row.category)||!priorities.includes(row.priority)||row.department!==departmentFor(row.category)||row.source!=='student'||row.consent!=='yes'||row.language!=='ar')throw Error('Invalid evaluation record');
 if(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\b\d{7,}\b/.test(row.description))throw Error('Remove potential personal identifiers');
 seen.add(row.id);
}
const sha=b=>createHash('sha256').update(b).digest('hex');
const counts=(items,key)=>Object.fromEntries([...new Set(items.map(r=>r[key]))].sort().map(k=>[k,items.filter(r=>r[key]===k).length]));
const ratio=(n,d)=>d?n/d:null;
const rows=safe.map(r=>{
 const p=predict(r.description,model);
 const pr=detectPriority(r.description,p.category);
 return {id:r.id,expectedCategory:r.category,predictedCategory:p.category,expectedDepartment:r.department,suggestedDepartment:p.department,reviewRequired:p.reviewRequired,confidence:p.confidence,expectedPriority:r.priority,rulePriority:pr.priority,humanRequired:pr.humanRequired,exactCorpusTextOverlap:known.some(s=>(' '+s+' ').includes(' '+normalizeText(r.description)+' '))};
});
const labels=[...ticketCategories,...new Set(rows.map(r=>r.predictedCategory).filter(c=>!ticketCategories.includes(c)))];
const matrix=labels.map(a=>labels.map(b=>rows.filter(r=>r.expectedCategory===a&&r.predictedCategory===b).length));
const classes=labels.map(c=>{
 const actual=rows.filter(r=>r.expectedCategory===c).length,predicted=rows.filter(r=>r.predictedCategory===c).length,tp=rows.filter(r=>r.expectedCategory===c&&r.predictedCategory===c).length;
 const precision=ratio(tp,predicted),recall=ratio(tp,actual);
 return {category:c,support:actual,predicted,correct:tp,precision,recall,f1:actual?((precision||0)+(recall||0)?2*(precision||0)*(recall||0)/((precision||0)+(recall||0)):0):null};
});
const supported=classes.filter(c=>c.support);
const accepted=rows.filter(r=>!r.reviewRequired);
const acceptedCorrect=accepted.filter(r=>r.expectedCategory===r.predictedCategory).length;
const priorityMatrix=priorities.map(a=>priorities.map(b=>rows.filter(r=>r.expectedPriority===a&&r.rulePriority===b).length));
const categoryCorrect=rows.filter(r=>r.expectedCategory===r.predictedCategory).length;
const priorityCorrect=rows.filter(r=>r.expectedPriority===r.rulePriority).length;
const result={executedAt:new Date().toISOString(),model:model.name,trainingSource:model.trainingSource,modelSha256:sha(await readFile(modelPath)),inputSha256:sha(raw),node:process.version,records:rows.length,selection:manifest?'candidate grouped test partition only':'all 60 field examples',categoryCounts:counts(safe,'category'),priorityCounts:counts(safe,'priority'),languages:counts(safe,'language'),sameNormalizedTextFromCorpus:rows.filter(r=>r.exactCorpusTextOverlap).length,category:{correct:categoryCorrect,accuracy:ratio(categoryCorrect,rows.length),macroF1SupportedClasses:supported.reduce((s,r)=>s+r.f1,0)/supported.length,labels,confusionMatrix:matrix,perClass:classes},routing:{automaticallyRouted:accepted.length,coverage:ratio(accepted.length,rows.length),automaticallyRoutedCorrect:accepted.filter(r=>r.expectedDepartment===r.suggestedDepartment).length,acceptedCategoryAccuracy:ratio(acceptedCorrect,accepted.length),manualReview:rows.length-accepted.length},priorityRules:{correct:priorityCorrect,accuracy:ratio(priorityCorrect,rows.length),labels:priorities,confusionMatrix:priorityMatrix,predictedCounts:counts(rows,'rulePriority')},cases:rows,limitations:['Evaluation only; supplied classifier artifact is not modified.','Student provenance and permission are team-reported. Texts were de-identified and some details generalized.','Labels were mapped by one review; not an independently adjudicated gold standard.','Arabic-only, imbalanced, no general-class examples; not population-wide accuracy.','Priority score is agreement with supplied labels using rules only, not live Ollama or objective urgency.','Exact text overlap check does not establish independence of semantic scenarios.']};
await writeFile(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({records:result.records,category:result.category,priority:result.priorityRules,routing:result.routing,overlap:result.sameNormalizedTextFromCorpus},null,2));
