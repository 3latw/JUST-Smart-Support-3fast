import {siteCards,siteSources} from './site-knowledge-data.js';
import {knowledgeTerms} from './knowledge-search.js';
import {intentText,protectedIntent,multipleIntents} from './ticket-intent.js';

// Lightweight, offline retrieval: intent groups + corpus-wide IDF. No model load,
// network request, external API key, or student history sent to the university.
export const SITE_REVIEWED_AT='2027-01-01';
const compile=([id,department,sourceKey,ar,en,groups,answerAr,answerEn,questions])=>({id:'site-'+id,department,sourceKey,source:siteSources[sourceKey],ar,en,groups,answers:{ar:answerAr,en:answerEn},questions,terms:knowledgeTerms([ar,en,...questions].join(' '))});
const cards=siteCards.map(compile);
const aliasMap=new Map();
const frequency=new Map();
for(const card of cards){
 for(const term of card.terms)frequency.set(term,1+(frequency.get(term)||0));
 for(const q of card.questions){const k=intentText(q);if(aliasMap.has(k))throw Error('Duplicate site question: '+q);aliasMap.set(k,card)}
 if(!card.source||!card.groups.length||!card.answers.ar||!card.answers.en)throw Error('Incomplete campus record: '+card.id);
}
const noUniversityAnswer=/(?:\bdemo\b|تجريب|\bc\s*\+\s*\+|\bpython\b|\bjavascript\b|\bcplusplus\b|بايثون|جافا سكربت|سي بلس بلس|\bwrite\s+(?:code|a program)|اكتب.{0,10}(?:كود|برنامج))/i;
const risky=/(?:تهديد|تحرش|انتحار|ايذاء النفس|اعتداء|اسعاف|\b(?:suicide|harassment|assault|emergency)\b)/i;
const followup=/^(?:طيب )?(?:(?:شو|وين|ايش|اعطيني|ابعتلي|ابعثلي) (?:ال)?رابط(?:ه|ها)?|(?:what is|where is|send me|give me) (?:the |its )?link)$/i;
const extraLinks={
 registration:{ar:'خدمات الطالب',en:'Student Services',url:'https://services.just.edu.jo/stuservices'},
 placement:{ar:'خدمات الطالب وحجز المستوى',en:'Student Services / placement tests',url:'https://services.just.edu.jo/stuservices'},
 unified:{ar:'بوابة القبول الموحد',en:'Unified Admission',url:'https://services.just.edu.jo/UnifiedAdmission'},
 application:{ar:'بوابة طلبات الالتحاق',en:'Application portal',url:'https://services.just.edu.jo/applic'},
 learning:{ar:'منصة الفصل الحالي',en:'Current LMS',url:'https://elearn.just.edu.jo/current/'},
 moodle:{ar:'منصة الفصل الحالي',en:'Current LMS',url:'https://elearn.just.edu.jo/current/'}
};
export function siteKnowledgeQuery(question,history=[]){
 const q=intentText(question);
 if(!followup.test(q))return question;
 const userTurns=Array.isArray(history)?history.slice(-6).filter(t=>t?.role==='user'&&typeof t.content==='string'):[];
 return userTurns.findLast(t=>!followup.test(intentText(t.content)))?.content||question;
}
export function matchSiteKnowledge(question,lang='ar'){
 if(typeof question!=='string'||!question.trim()||question.length>900||noUniversityAnswer.test(question)||risky.test(intentText(question))||protectedIntent(question)||multipleIntents(question).length>1)return null;
 const normalized=intentText(question);
 const exact=aliasMap.get(normalized);
 if(exact)return render(exact,lang);
 // Mixed general financial-aid requests belong to the existing broader guide.
 if(/منح|منحه|scholarship/.test(normalized)&&/قرض|قروض|loan/.test(normalized))return null;
 const query=knowledgeTerms(question);
 if(query.size<2)return null;
 const ranked=[];
 for(const card of cards){
  if(!card.groups.every(g=>g.test(normalized)))continue;
  const shared=[...query].filter(t=>card.terms.has(t));
  // Groups ensure the service and intent; IDF breaks ties only with evidence.
  const lexical=shared.reduce((s,t)=>s+1+Math.log((cards.length+1)/(1+frequency.get(t))),0);
  const score=card.groups.length*2+lexical+shared.length/query.size;
  ranked.push({card,score});
 }
 ranked.sort((a,b)=>b.score-a.score);
 const [first,second]=ranked;
 if(!first||(second&&first.score<second.score*1.18))return null;
 return render(first.card,lang);
}
function render(card,lang){
 const ar=lang!=='en',title=ar?card.ar:card.en,answer=card.answers[ar?'ar':'en'];
 const link={title,url:card.source.url};const extra=extraLinks[card.sourceKey];
 return {id:card.id,department:card.department,answer,source:{title,source:card.source.url,excerpt:answer,checkedAt:SITE_REVIEWED_AT},link,links:[link,...(extra?[{title:extra[ar?'ar':'en'],url:extra.url}]:[])]};
}
export const siteKnowledgeManifest=cards.map(c=>({id:c.id,url:c.source.url,title:c.ar,checkedAt:SITE_REVIEWED_AT}));
export const siteKnowledgeQuestions=cards.flatMap(c=>c.questions.map(question=>({topic:c.id,question,url:c.source.url})));
export const siteKnowledgeCoverage={topics:cards.length,sources:new Set(cards.map(c=>c.source.url)).size,questions:siteKnowledgeQuestions.length};
