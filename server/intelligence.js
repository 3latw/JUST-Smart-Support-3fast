import {readFile} from 'node:fs/promises';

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
 const s=normalizeText(text);const humanRequired=protectedCategories.includes(category)||/medical|emergency|suicid|self harm|انتحار|طبي|طبية|نفسي|طوارئ/.test(s);
 // Assess impact, deadline and necessity independently, rather than requiring an exact phrase.
 const issue=/cannot|can t|unable|error|wrong|failed|blocked|locked|closed|unavailable|not working|مش قادر|ما بقدر|ما بشتغل|مش راضي|خطا|مشكله|مشكلة|عطل|مش زابط|ما بزبط|ما بفتح|مسكر|مغلق|مقفل|محظور|بسكر|بسّكر|علق|عالق|رافض|مش فاتح|ما بيفتح|مش متاح|ما قدرت|مش قادره|ما زبط|انمنعت|وقف|ممنوع/.test(s);
 const necessity=/لازم|ضروري|مضطر|بدي الحق|بدّي الحق|قبل ما|ما معي وقت|رح يروح علي|رح يفوتني|must|need to|have to|before|will miss/.test(s);
 const urgentTime=/اليوم|today|tomorrow|بكر[اةه]|غدا|هالليل|هالليله|الليله|الليلة|ع الصبح|عالليل|بعد يوم|خلال يوم|tonight|within 24 hours|بعد شوي|بعد شوى|خلال ساعات|بكره الصبح/.test(s);
 const timeBoundTask=/تسجيل|اسجل|سجل|تسليم|اسلم|امتحان|اختبار|دفع|ادفع|انسحاب|سحب|اضافه|اضافة|موعد|registration|enroll|submit|submission|payment|exam|deadline/.test(s);
 const exam=/exam|examination|امتحان|اختبار/.test(s);
 const immediate=/one hour|1 hour|within an hour|in an hour|60 minutes|after an hour|بعد ساعة|خلال ساعة|بعد ساعه|هسا|الان|now|minutes|دقائق/.test(s);
 if(exam&&immediate)return {priority:'critical',reason:'Immediate exam issue in the description / مشكلة امتحان قريبة بحسب الوصف',humanRequired};
 if(/urgent|deadline|عاجل|فوري/.test(s)||(issue&&(urgentTime||necessity))||(urgentTime&&necessity&&timeBoundTask))return {priority:'high',reason:'Urgency expressed in the description / استعجال مذكور في الوصف',humanRequired};
 if(!issue&&/when|where|what are|متي|وين|اين|شو موعد|next semester|الفصل القادم/.test(s))return {priority:'low',reason:'Routine information request / استفسار غير عاجل',humanRequired};
 return {priority:'medium',reason:'Standard support request / طلب دعم اعتيادي',humanRequired};
}
function similarityText(text){return normalizeText(text).replace(/e learning|learning platform|الايليرننغ|ايليرننغ|مودل|منصة التعلم/g,'moodle')}
function similarityVectors(texts){
 const corpus=texts.map(t=>characterCounts(t));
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
  .replace(/(?:مش شغال|ما بشتغل|مش راضي يفتح|ما بيفتح|غير متاح)/g,'تعطل')
  .slice(0,1500);
}
// One vectorization per category and department, no model generation or repeated
// per-query TF-IDF. Every pair in a suggestion must clear the threshold.
export function incidentSuggestions(tickets,threshold=0.4){
 const buckets=new Map(),groups=[];
 for(const t of tickets){
  const key=JSON.stringify([t.department_id,t.category]);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(t);
 }
 for(const rows of buckets.values()){
  if(rows.length<2)continue;
  const vectors=similarityVectors(rows.map(t=>incidentText(t.description)));
  const scores=Array.from({length:rows.length},()=>new Float64Array(rows.length));
  const pairs=[];
  for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++){
   const score=cosineScore(vectors[a],vectors[b]);scores[a][b]=scores[b][a]=score;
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
   groups.push({department_id:rows[a].department_id,category:rows[a].category,minScore,tickets:members.map(m=>{
    const {id,title,description,status}=rows[m];
    return {id,title,description:description.slice(0,450),status,score:Math.min(...members.filter(p=>p!==m).map(p=>scores[m][p]))};
   })});
  }
 }
 return groups.sort((a,b)=>b.tickets.length-a.tickets.length||b.minScore-a.minScore);
}
export async function loadClassifier(path=new URL('../ml/artifacts/model.json',import.meta.url)){
 try {const m=JSON.parse(await readFile(path,'utf8'));if(m.schema!==1||m.classes.length!==8||!m.classes.every(c=>ticketCategories.includes(c))||m.weights.length!==8||!m.weights.every(w=>w.length===m.idf.length)||Object.keys(m.vocabulary).length!==m.idf.length)throw Error('Invalid classifier artifact');return m}catch{return null}
}
export function predict(text,model){
 const normalized=normalizeText(text);
 const sensitive=/counseling|mental health|suicid|self harm|hurt myself|انتحار|نفسي|ارشاد نفسي/.test(normalized)?'mental_health':/medical|clinic|health problem|emergency|طبي|عيادة|صحي|طوارئ/.test(normalized)?'medical':null;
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
