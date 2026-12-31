import {readFile} from 'node:fs/promises';
import {matchJustCases,supportConcepts} from './just-cases.js';
import {domainIntent,protectedIntent,multipleIntents} from './ticket-intent.js';
import {fieldService} from './field-support.js';

export const ticketCategories=['registration','academic','technical','financial','scheduling','student_affairs','facilities','general'];
export const protectedCategories=['medical','mental_health'];
export const priorities=['critical','high','medium','low'];
export const departmentDefinitions=[
 ['registration','القبول والتسجيل','Admission and Registration'],['academic','القسم الأكاديمي','Academic Department'],
 ['it','مركز الحاسوب والمعلومات','Computer and Information Center'],['finance','الدائرة المالية','Financial Department'],
 ['scheduling','تنسيق الجداول','Scheduling'],['student_affairs','شؤون الطلبة','Student Affairs'],
 ['facilities','المرافق والخدمات','Facilities and Services'],['general','المراجعة العامة','General Review'],
 ['medical','المركز الصحي','Medical'],['mental_health','الإرشاد النفسي','Counseling']
];
export const categoryAliases={course:'academic',account:'technical',schedule:'scheduling'};
export const departmentFor=category=>({technical:'it',financial:'finance',...categoryAliases}[category]||category);
export const canonicalCategory=category=>categoryAliases[category]||category;
export const canonicalDepartment=department=>departmentFor(canonicalCategory(department));
export function normalizeText(text){return String(text).normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim()}
export function characterCounts(text){
 const chars=Array.from(normalizeText(text)),counts=new Map();
 for(let n=3;n<=5;n++)for(let i=0;i+n<=chars.length;i++){const key=chars.slice(i,i+n).join('');counts.set(key,(counts.get(key)||0)+1)}
 return counts;
}
export function detectPriority(text,category='general'){
 const s=normalizeText(text);const humanRequired=protectedCategories.includes(category)||!!protectedIntent(text);
 // Assess impact, deadline and necessity independently, rather than requiring an exact phrase.
 const issue=/cannot|can t|unable|error|wrong|failed|blocked|locked|closed|unavailable|not working|مش قادر|ما بقدر|ما بشتغل|مش راضي|خطا|مشكله|مشكلة|عطل|مش زابط|ما بزبط|ما بفتح|مسكر|مغلق|مقفل|محظور|بسكر|بسّكر|علق|عالق|رافض|مش فاتح|ما بيفتح|مش متاح|ما قدرت|مش قادره|ما زبط|انمنعت|وقف|ممنوع/.test(s);
 const necessity=/لازم|ضروري|مضطر|بدي الحق|بدّي الحق|قبل ما|ما معي وقت|رح يروح علي|رح يفوتني|must|need to|have to|before|will miss/.test(s);
 const urgentTime=/اليوم|today|tomorrow|بكر[اةه]|غدا|هالليل|هالليله|الليله|الليلة|ع الصبح|عالليل|بعد يوم|خلال يوم|tonight|within 24 hours|بعد شوي|بعد شوى|خلال ساعات|بكره الصبح/.test(s);
 const timeBoundTask=/تسجيل|اسجل|سجل|تسليم|اسلم|امتحان|اختبار|دفع|ادفع|انسحاب|سحب|اضافه|اضافة|موعد|registration|enroll|submit|submission|payment|exam|deadline/.test(s);
 const exam=/exam|examination|امتحان|اختبار/.test(s);
 const immediate=/one hour|1 hour|within an hour|in an hour|60 minutes|after an hour|بعد ساعة|خلال ساعة|بعد ساعه|هسا|الان|now|minutes|دقائق/.test(s);
 if(exam&&immediate)return {priority:'critical',reason:'Immediate exam issue in the description / مشكلة امتحان قريبة بحسب الوصف',humanRequired};
 if(/urgent|deadline|عاجل|فوري/.test(s)||(issue&&(urgentTime||necessity))||(urgentTime&&necessity&&timeBoundTask))return {priority:'high',reason:'Urgency expressed in the description / استعجال مذكور في الوصف',humanRequired};
 const service=fieldService(text);
 // Wording that indicates a material disruption, even without an explicit
 // time word. Routine queries about the same service remain non-urgent.
 if(service&&(['compromised-account','attendance-appeal','exam-appeal','schedule-discrepancy'].includes(service.id)||
  (service.id==='maintenance'&&/مش قادر|ما بقدر|cannot access|accessib/.test(s))||
  (['training-registration','registration-portal-failure','payment-service'].includes(service.id)&&/مش راضي|غير موجود|خطا|رفض|blocked|not found|error/.test(s))))return {priority:'high',reason:'Specific material disruption / تعطل أو أثر مهم محدد في الوصف',humanRequired};
 if(service&&['printing','student-events','transport-and-food','grading-option','documents','advisor'].includes(service.id)&&!urgentTime&&!necessity&&!/خطر|danger|تهديد|threat/.test(s))return {priority:'low',reason:'Routine service or non-blocking issue / خدمة اعتيادية أو مشكلة غير مانعة',humanRequired};
 if(!issue&&/when|where|what are|متي|وين|اين|شو موعد|next semester|الفصل القادم/.test(s))return {priority:'low',reason:'Routine information request / استفسار غير عاجل',humanRequired};
 return {priority:'medium',reason:'Standard support request / طلب دعم اعتيادي',humanRequired};
}
function similarityText(text){return normalizeText(text).replace(/e learning|learning platform|الايليرننغ|ايليرننغ|مودل|منصة التعلم/g,'moodle')}
function similarityVectors(texts,count=characterCounts){
 const corpus=texts.map(t=>count(t));
 const df=new Map();for(const row of corpus)for(const key of row.keys())df.set(key,(df.get(key)||0)+1);
 return corpus.map(row=>{let norm=0;const v=new Map();for(const [key,count] of row){const w=(1+Math.log(count))*(1+Math.log((corpus.length+1)/((df.get(key)||0)+1)));v.set(key,w);norm+=w*w}const length=Math.sqrt(norm)||1;for(const [key,w] of v)v.set(key,w/length);return v});
}
function cosineScore(a,b){
 if(a.size>b.size)[a,b]=[b,a];
 let score=0;for(const [key,w] of a)score+=w*(b.get(key)||0);return Math.min(1,score);
}
export function cosineMatches(question,documents,threshold=0.4){
 if(!documents.length)return [];
 const vectors=similarityVectors([question,...documents.map(d=>d.text)].map(similarityText));
 return documents.map((doc,index)=>({...doc,score:cosineScore(vectors[0],vectors[index+1])})).filter(d=>d.score>=threshold).sort((a,b)=>b.score-a.score);
}
// Normalize a few common equivalent support phrases; use the description alone
// so a generic title such as "Support request — Registration" cannot form a group.
function incidentText(text){
 return similarityText(text).replace(/ة/g,'ه').replace(/(?:الشعبه|الشعب|الشعبات) (?:مسكره|مغلقه|مقفله|ممتلئه|فل)/g,'الشعبه مغلقه')
  .replace(/(?:مش قادر|ما بقدر|ما قدرت|غير قادر)/g,'تعذر')
  .replace(/(?:اسجل|اسجلها|تسجيل)/g,'تسجيل')
  .replace(/(?:الباسورد|باسورد|كلمه السر|كلمه المرور)/g,'كلمه المرور')
  .replace(/(?:مش شغال|ما بشتغل|مش راضي يفتح|ما بيفتح|غير متاح|مش شغاله|ما بفتح|لا يعمل|مش فاتح|معلق|عطلان|ما يفتح)/g,'تعطل')
  .replace(/(?:الموقع|موقع|البوابه|بوابه|النظام|السيستم|سيستم)/g,'نظام')
  .replace(/(?:رافض يسجل|مش راضي يسجل|لا يمكن التسجيل|مش راضي اسجل)/g,'تعذر تسجيل')
  .replace(/(?:ممتلئه|مسكره|مقفله|مغلقه|فل)/g,'مغلقه')
  .slice(0,1500);
}
const genericIncidentTerms=new Set(['مشكله','مش','تعذر','طالب','جامعي','نظام','problem','issue','error','cant','cannot','help','support']);
function conceptCounts(text){
 return new Map(supportConcepts(text).filter(term=>!genericIncidentTerms.has(term)&&term.length>=2).map(term=>[term,1]));
}
// Specific service + symptom combinations catch common paraphrases that
// share little literal wording. Broad subjects alone never trigger a signal.
const incidentSignals=[
 ['section-full',/شعب|سكشن|section|seats/,/مسكر|مغلق|ممتل|مقفل|(?:^| )فل(?: |$)|مش ملاقي|ما في|full|no seats|closed/],
 ['registration-unavailable',/تسجيل|اسجل|registration|enroll/,/موقع|بواب|سيستم|نظام|portal|website|system/,/لا يعمل|مش شغال|ما بيفتح|مش راضي يفتح|معلق|تعطل|عطلان|ما بشتغل|error|unavailable|down|not working|not open/],
 ['moodle-unavailable',/مودل|ايلير|اي لير|تعلم الكتروني|moodle|lms|e learning/,/معلق|ما بيفتح|مش راضي يفتح|لا يعمل|مش شغال|عطل|تعطل|ما بشتغل|not working|unavailable|down/],
 ['password-recovery',/باسورد|password|كلمه المرور|كلمه السر/,/نسيت|ناسي|نسيان|استرجاع|استعاده|forgot|forget|reset|recover/],
 ['duplicate-payment',/دفع|رسوم|خصم|paid|payment|tuition|charged/,/مرتين|مكرر|تكرر|twice|duplicate/],
 ['payment-unavailable',/دفع|رسوم|payment|tuition/,/موقع|بواب|سيستم|نظام|portal|website|system/,/معلق|ما بيفتح|مش راضي يفتح|لا يعمل|مش شغال|عطل|تعطل|not working|unavailable|down/],
 ['schedule-conflict',/جدول|شعب|محاضرات|امتحان|schedule|timetable|sections|exams/,/تعارض|نفس الوقت|نفس وقت|conflict|clash|overlap/],
 ['missing-grade',/علام|درجات|grade|marks/,/مش نازل|ما نزل|مش ظاهر|ما ظهر|غير ظاهر|not posted|missing|not visible/],
 ['lost-id',/هويه|بطاق|كرت|student id|student card/,/ضاع|ضايع|ضيعت|فقدت|مفقود|lost|missing/]
];
function issueSignals(text){
 const normalized=normalizeText(text).replace(/ة/g,'ه');
 return new Set(incidentSignals.filter(([, ...patterns])=>patterns.every(regex=>regex.test(normalized))).map(([id])=>id));
}
function publicIncidentTicket(t){const {id,title,description,status,department_id,category,created_at}=t;return {id,title,description,status,department_id,category,created_at}}
// One vectorization per department. Compare character n-grams and meaningful
// normalized support concepts; category differences do not prevent review.
// Every pair in a suggested group must meet the review threshold.
export function incidentReview(tickets,threshold=0.25){
 const buckets=new Map(),groups=[],nearest=new Map();
 for(const t of tickets){
  const key=t.department_id;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(t);
 }
 for(const rows of buckets.values()){
  if(rows.length<2)continue;
  const texts=rows.map(t=>incidentText(t.description));
  const vectors=similarityVectors(texts),concepts=similarityVectors(texts,conceptCounts);
  const matches=rows.map(t=>matchJustCases(t.description.slice(0,1500)));
  const signals=rows.map(t=>issueSignals(t.description.slice(0,1500)));
  const scores=Array.from({length:rows.length},()=>new Float64Array(rows.length));
  const pairs=[];
  for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++){
   const shared=[...concepts[a].keys()].filter(key=>concepts[b].has(key)).length;
   const semantic=shared>=2?cosineScore(concepts[a],concepts[b])*0.85:0;
   const sameCase=matches[a].closest&&matches[a].closest.id===matches[b].closest?.id&&(matches[a].exact||matches[b].exact||shared>=2);
   const sameSignal=[...signals[a]].some(signal=>signals[b].has(signal));
   const score=Math.max(cosineScore(vectors[a],vectors[b]),semantic,sameCase?0.6:0,sameSignal?0.52:0);
   scores[a][b]=scores[b][a]=score;
   for(const [current,other] of [[a,b],[b,a]])if(!nearest.has(rows[current].id)||nearest.get(rows[current].id).score<score)nearest.set(rows[current].id,{id:rows[other].id,score});
   if(score>=threshold)pairs.push({a,b,score});
  }
  pairs.sort((a,b)=>b.score-a.score);
  const used=new Set();
  for(const {a,b} of pairs){
   if(used.has(a)||used.has(b))continue;
   const members=[a,b];
   while(members.length<100){
    let best=-1,quality=threshold;
    for(let c=0;c<rows.length;c++){
     if(used.has(c)||members.includes(c))continue;
     const min=Math.min(...members.map(m=>scores[c][m]));
     if(min>=quality){best=c;quality=min}
    }
    if(best===-1)break;
    members.push(best);
   }
   for(const m of members)used.add(m);
   const minScore=Math.min(...members.flatMap((a,i)=>members.slice(i+1).map(b=>scores[a][b])));
   groups.push({department_id:rows[a].department_id,categories:[...new Set(members.map(m=>rows[m].category))],minScore,tickets:members.map(m=>({
    ...publicIncidentTicket(rows[m]),score:Math.min(...members.filter(p=>p!==m).map(p=>scores[m][p]))
   }))});
  }
 }
 return {groups:groups.sort((a,b)=>b.tickets.length-a.tickets.length||b.minScore-a.minScore),tickets:tickets.map(t=>({...publicIncidentTicket(t),nearest:nearest.get(t.id)||null}))};
}
export function incidentSuggestions(tickets,threshold=0.25){return incidentReview(tickets,threshold).groups}
export async function loadClassifier(path=new URL('../ml/artifacts/model.json',import.meta.url)){
 try {const m=JSON.parse(await readFile(path,'utf8'));if(m.schema!==1||m.classes.length!==8||!m.classes.every(c=>ticketCategories.includes(c))||m.weights.length!==8||!m.weights.every(w=>w.length===m.idf.length)||Object.keys(m.vocabulary).length!==m.idf.length)throw Error('Invalid classifier artifact');return m}catch{return null}
}
export function predict(text,model){
 const sensitive=protectedIntent(text);
 if(sensitive)return {category:sensitive,department:departmentFor(sensitive),confidence:1,reviewRequired:true,model:'protected-human-routing'};
 if(!model)return {category:'general',department:'general',confidence:0,reviewRequired:true,model:'manual-fallback'};
 const x=[];let norm=0;
 for(const [key,count] of characterCounts(text)){const i=model.vocabulary[key];if(i===undefined)continue;const w=(1+Math.log(count))*model.idf[i];x.push([i,w]);norm+=w*w}
 const length=Math.sqrt(norm)||1;
 const ranked=model.classes.map((category,c)=>({category,score:model.bias[c]+x.reduce((sum,[i,w])=>sum+model.weights[c][i]*w/length,0)})).sort((a,b)=>b.score-a.score);
 const confidence=1-Math.exp(-Math.max(0,ranked[0].score-ranked[1].score));
 const reviewRequired=!x.length||confidence<model.threshold;
 return {category:ranked[0].category,department:reviewRequired?'general':departmentFor(ranked[0].category),confidence,reviewRequired,model:model.name,trainingSource:model.trainingSource};
}

// Keep raw portable inference available for MLflow parity. The production
// classifier combines it with auditable category evidence for dialect text.
export function predictTicket(text,model){
 const svm=predict(text,model);
 if(protectedCategories.includes(svm.category)||!model)return svm;
 const cue=domainIntent(text);
 const independent=multipleIntents(text);
 const explicitAdditive=/\band (?:also |want|need|have)|\balso\b|وكمان|وايضا|وأيضاً|وبدي|وبنفس الوقت|بنفس الوقت|بالاضافه|بالإضافة/.test(text.toLowerCase());
 const competing=cue.competing.filter(c=>c.score>=4).map(c=>c.category);
 const possibleCategories=independent.length?independent:explicitAdditive&&cue.score>=4&&competing.length?[cue.category,...competing]:[];
 if(possibleCategories.length>=2)return {...svm,category:'general',department:'general',reviewRequired:true,model:'hybrid-domain-svm',classificationSource:'multiple-requests',possibleCategories,matchedSignals:cue.signals,svmCategory:svm.category,svmConfidence:svm.confidence};
 if(cue.score>=4&&cue.score-cue.runnerUp>=2){
  const agrees=cue.category===svm.category;
  // The heuristic score is not a probability. Retain explicit human review
  // when the evidence is ambiguous; no invented calibrated confidence.
  return {category:cue.category,department:departmentFor(cue.category),confidence:agrees?svm.confidence:0,confidenceKind:agrees?'svm-margin':'not-calibrated',routingEvidenceScore:cue.score,reviewRequired:false,model:'hybrid-domain-svm',trainingSource:model.trainingSource,classificationSource:agrees?'rules-and-svm':'domain-rules',matchedSignals:cue.signals,svmCategory:svm.category,svmConfidence:svm.confidence};
 }
 if(cue.score>=3&&cue.runnerUp>=3&&cue.score-cue.runnerUp<2)return {...svm,category:cue.category,department:'general',reviewRequired:true,model:'hybrid-domain-svm',classificationSource:'conflicting-domain-signals',matchedSignals:cue.signals,svmCategory:svm.category,svmConfidence:svm.confidence};
 // An unmatched dialect phrase is not evidence of a correct routing decision.
 // Retain the SVM suggestion and require human review if the margin is weak
 // or the description has no specific domain evidence.
 const reviewRequired=svm.reviewRequired||cue.score<3||cue.runnerUp>0||cue.category!==svm.category||svm.confidence<0.25||svm.category==='general';
 return {...svm,department:reviewRequired?'general':svm.department,reviewRequired,classificationSource:'svm',matchedSignals:cue.signals};
}
