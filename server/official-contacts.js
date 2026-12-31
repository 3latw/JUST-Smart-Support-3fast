import {campusDepartments,campusFaculties,campusStaff} from './campus-directory.js';
import {contactReviewedAt,staffGroups,leadership,officeContacts} from './official-contact-data.js';
import {normalizeSupportText} from './student-support.js';

const root='https://www.just.edu.jo';
const telephoneDirectory=root+'/TelDir/Pages/SearchByName.aspx';
const academics=root+'/Academics/Pages/default.aspx';
const normalize=text=>normalizeSupportText(String(text??''))
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
const words=text=>normalize(text).split(' ').filter(Boolean);
const match=(text,alias)=>(' '+text+' ').includes(' '+normalize(alias)+' ');
const aliasesMatch=(text,aliases)=>aliases.some(a=>a&&match(text,a));
const peopleMap=new Map();
for(const [department,source,entries] of staffGroups){
 for(const [ar,account,en] of entries){
  const email=account+'@just.edu.jo';
  const legacy=campusStaff.find(p=>p.email===email);
  const p=peopleMap.get(account)||{ar,email,account,en:en||legacy?.name||null,profile:legacy?.url||null,
   aliases:new Set([ar,account,email,en,legacy?.name,...(legacy?.aliases||[])].filter(Boolean)),memberships:[]};
  p.memberships.push({department,source});
  p.aliases.add(ar);
  // Allow common optional Arabic definite article and split compound given names.
  const a=words(ar);
  if(a.length>1){
   const last=a.at(-1);
   p.aliases.add(a.slice(0,-1).join(' ')+' '+(last.startsWith('ال')?last.slice(2):'ال'+last));
  }
  p.aliases.add(ar.replace(/^عبد\s*/,'عبد '));
  p.aliases.add(ar.replace(/^عبد\s*/,'عبد'));
  peopleMap.set(account,p);
 }
}
for(const old of campusStaff){
 const account=old.email.split('@')[0];
 if(!peopleMap.has(account)){
  const ar=old.aliases.find(a=>/\p{Script=Arabic}/u.test(a))||old.name;
  peopleMap.set(account,{ar,en:old.name,account,email:old.email,profile:old.url,aliases:new Set(old.aliases),memberships:[{department:'it-cs',source:old.source}],previousSnapshot:old.checkedAt});
 }
}
for(const role of leadership){
 const person=peopleMap.get(role.account);
 if(person&&role.en)person.en=role.en;
}
const people=[...peopleMap.values()];
const departmentName=id=>campusDepartments.find(d=>d.id===id);
const officeById=id=>officeContacts.find(o=>o.id===id);
const academicName=(dept,ar)=>dept?.[ar?'ar':'en']||'';
const directoryLink={ar:'دليل الهاتف الرسمي – البحث بالاسم',en:'Official telephone directory – search by name',url:telephoneDirectory};
const academicLink={ar:'دليل الكليات والأقسام',en:'Official academic directory',url:academics};
const headPattern=/رئيس (?:ال)?قسم|رئيسه (?:ال)?قسم|رييس (?:ال)?قسم|\b(?:department head|head of (?:the )?(?:department|[a-z ]+)|chair(?:man|person)?(?: of)?|head of department)\b/;
const deanPattern=/عميد(?:ه)? (?:ال)?كليه|\bdean\b/;
const personTitle=/دكتور|دكتوره|استاذ|مدرس|محاضر|بروفيسور|\b(?:dr|professor|lecturer|instructor|teacher)\b/;
const contactPattern=/ايميل|بريد|تواصل|اتواصل|اتصل|اتصال|رقم(?:ه|ها)|رقم (?:هاتف|تلفون|موبايل|جوال|الدكتور|الدكتوره|الرئيس|العميد|الدعم|الجامعه|القسم)|(?:شو|وين|هات|اعطيني|بدي) (?:ال)?(?:تلفون|هاتف)|\b(?:email|e mail|contact|phone number|telephone|extension|reach|call)\b/;
const accountOrTemplate=/نسيت|باسورد|كلمه (?:المرور|السر)|استرجاع|استعاده|ما (?:وصل|بقدر|بفتح)|مش (?:راضي|شغال|قادر|واصل)|معلقه|تفعيل|فل |حسابي|ايميلي|بريدي|^(?:كيف |بدي )?(?:اكتب|اكتبل[ىي]|اكتبلي|صيغ|صياغه) |\b(?:forgot|password|my email|my account|write (?:an? |the )?email|draft (?:an? |the )?email|compose|not working|can t log)\b/;
const privateOrOffice=/الشخصي|خاص(?:ه)?|جوال|موبايل|وين مكتب|مكان مكتب|ساعات مكتبيه|دوام|متى.{0,20}مكتب|موجود اليوم|\b(?:personal|private|mobile|office hours|office location|available today)\b/;
const phoneRequested=/هاتف|تلفون|رقم|جوال|موبايل|\b(?:phone|telephone|extension|number|mobile)\b/;
const unknownNamed=/دكتور|دكتوره|مدرس|استاذ|محاضر|\b(?:dr|professor|lecturer|instructor)\b/;
const followPattern=/^(?:(?:طيب|تمام|طب|و|شو|ايش|وين|هات|اعطيني|بدي|ابعثلي|ابعث|ممكن|بس|وكمان) )*(?:و)?(?:ايميل(?:ه|ها|هم)?|بريد(?:ه|ها|هم)?(?: الالكتروني)?|رقم(?:ه|ها|هم)?(?: (?:الهاتف|التلفون|المكتب|الشخصي))?|تلفون(?:ه|ها)?|هاتف(?:ه|ها)?|اسم(?:ه|ها)?|رابط(?:ه|ها)?|مصدر(?:ه|ها)?|مكتب(?:ه|ها)?|ساعات(?:ه|ها) المكتبيه)$|^(?:(?:and|what is|whats|what s|give me|send me|where is|can i have) )?(?:(?:his|her|their|its|the) )?(?:e mail|email|phone(?: number)?|number|name|link|office hours|office|source)$/;
function findDepartment(text){
 const found=campusDepartments.filter(d=>aliasesMatch(text,d.aliases)||d.id==='it-cs'&&match(text,'علوم حاسوب'));
 return found.sort((a,b)=>b.ar.length-a.ar.length)[0];
}
function findFaculty(text){
 return campusFaculties.filter(d=>aliasesMatch(text,d.aliases)).sort((a,b)=>b.ar.length-a.ar.length)[0];
}
function matchedPeople(text,dept){
 const candidates=people.map(person=>({person,score:Math.max(0,...[...person.aliases].filter(a=>match(text,a)).map(a=>words(a).length))}));
 const maxScore=Math.max(0,...candidates.map(c=>c.score));
 let found=maxScore?candidates.filter(c=>c.score===maxScore).map(c=>c.person):[];
 if(dept&&found.length>1)found=found.filter(p=>p.memberships.some(m=>m.department===dept.id));
 // A first name alone is not a verified identity. Offer choices / request full name.
 if(!found.length&&personTitle.test(text)){
  const name=text.match(/(?:دكتور(?:ه)?|استاذ|مدرس|محاضر|\bdr\b|\bprofessor\b)\s+([^\s]+)/)?.[1];
  if(name&&!['القسم','الماده','الجامعه','قسم','اسم','فلان','الاسم','مجهول'].includes(name)){
   const pool=dept?people.filter(p=>p.memberships.some(m=>m.department===dept.id)):people;
   // Include exact first-name candidates only, not arbitrary substrings.
   found=pool.filter(p=>words(p.ar)[0]===name||words(p.en)[0]===name);
   return {found,partial:true};
  }
 }
 return {found,partial:false};
}
function identify(text){
 const dept=findDepartment(text);
 const faculty=findFaculty(text);
 const {found,partial}=matchedPeople(text,dept);
 if(headPattern.test(text)){
  const role=leadership.find(r=>r.department===dept?.id);
  return {kind:'head',dept,faculty,role,person:role&&peopleMap.get(role.account)};
 }
 if(deanPattern.test(text)){
  const role=faculty?.id==='it'?leadership.find(r=>r.department==='it-dean'):null;
  return {kind:'dean',dept,faculty,role,person:role&&peopleMap.get(role.account)};
 }
 if(found.length===1&&!partial)return {kind:'person',person:found[0],dept,faculty};
 if(found.length)return {kind:'ambiguous',found,dept,faculty};
 if(unknownNamed.test(text))return {kind:'unknown-person',dept,faculty};
 // Prefer a department to a broad university or faculty keyword.
 if(dept)return {kind:'office',dept,faculty,office:officeById(dept.id)};
 // Explicit unrelated named units must not fall back to general university contact.
 // Other published offices are matched below by their verified aliases.
 if(/دعم|helpdesk|help desk|it support/.test(text)&&/حاسوب|itcc|it support|helpdesk|help desk/.test(text))
  return {kind:'office',office:officeById('helpdesk')};
 const offices=officeContacts.filter(o=>aliasesMatch(text,o.aliases)).sort((a,b)=>b.ar.length-a.ar.length);
 // Prefer a specific entity when 'university' appears alongside it.
 const office=offices.find(o=>o.id!=='university')||(!faculty?offices[0]:null);
 if(office)return {kind:'office',office,faculty};
 if(faculty)return {kind:'office',faculty,office:officeById(faculty.id)};
 return null;
}
function validContext(text){
 if(accountOrTemplate.test(text)||/اشتكي|شكوي|شكاوي|شكاوى|اعتراض|علامتي|درجتي|حراره|وجع|علاج|fever|pain|complaint|appeal|(?:اغير|تغيير|احدث) (?:ال)?(?:ايميل|بريد)|لقيت|ضيع|مفقود|found a phone|lost (?:my |a )?phone|اشبك|اشغل نت|من المنصه|عالمودل|call number|رقم هاتفي/.test(text))return false;
 return true;
}
function getTarget(question,history){
 const text=normalize(question);
 if(!text)return null;
 // A message like "إيميله" refers only to the latest substantive student question.
 // Do not trust previous model-generated emails or names and do not revive an old
 // directory entity after a different topic has intervened.
 if(followPattern.test(text)&&(/ايميل|بريد|رقم|هاتف|تلفون|اسم|مكتب|رابط|مصدر|hours|name|source|email|link|phone|number|office/.test(text))){
  const previous=Array.isArray(history)?history.filter(t=>t?.role==='user'&&typeof t.content==='string').slice(-3).reverse():[];
  for(const t of previous){
   const q=normalize(t.content);
   if(followPattern.test(q))continue;
   if(!validContext(q))break;
   const candidate=identify(q);
   if(candidate&&candidate.kind!=='unknown-person'&&candidate.kind!=='unknown-office')return {target:candidate,text};
   break;
  }
  // Leave link-only followups for the existing university service guidance.
  if(/رابط|link|مصدر|source/.test(text))return null;
  // Bare "email" can refer to a student account; pronouns clearly ask for
  // an entity and should ask for its name rather than invent contacts.
  if(/(?:ايميل|بريد|رقم|تلفون|هاتف|اسم|مكتب)(?:ه|ها|هم)|\b(?:his|her|their|its)\b/.test(text))return {target:{kind:'missing'},text};
  return null;
 }
 if(!validContext(text))return null;
 const role=headPattern.test(text)||deanPattern.test(text);
 const named=personTitle.test(text)&&matchedPeople(text,findDepartment(text)).found.length>0;
 const contact=contactPattern.test(text);
 // E-learning contact is handled by the reviewed source-backed existing guide.
 if(/مودل|التعليم الالكتروني|التعلم الالكتروني|e learning|moodle/.test(text)&&!role&&!named)return null;
 // Existing phone directory navigation is preferable to a guessed contact.
 if(/تلفونات الموظفين|دليل الهاتف|telephone directory|staff phone numbers/.test(text))return null;
 const target=identify(text);
 if(!(role||named||contact))return null;
 // Generic account or email-writing questions remain in the support flow.
 if(!target&&!role&&!/(?:شو|وين|هات|اعطيني|بدي|ابحث|لمين|تواصل|اتصل|what|give|find|contact|reach|email of)/.test(text))return null;
 return {target:target||{kind:'missing'},text};
}

const sourceRecord=(title,url,excerpt)=>({title,source:url,excerpt:excerpt||title,checkedAt:contactReviewedAt});
const linkRecord=(title,url)=>({title,url});
function result(answer,links,sourceLinks,ar,status='answered'){
 const unique=[...new Map(links.map(x=>[x.url,x])).values()];
 return {answer,mode:'official-knowledge',answerSource:'verified-public-contact-directory',category:'course',
  links:unique,sources:[...new Map(sourceLinks.map(x=>[x.url,sourceRecord(x.title,x.url,answer)])).values()],
  support:{department:ar?'الدليل الجامعي':'University directory',status,offerTicket:false}};
}
export function officialContactAnswer(question,config={}){
 const resolved=getTarget(question,config.history);
 if(!resolved)return null;
 const {target:t,text}=resolved;
 const ar=config.lang==='ar'||(config.lang!=='en'&&/\p{Script=Arabic}/u.test(question));
 const directory=linkRecord(directoryLink[ar?'ar':'en'],directoryLink.url);
 const academic=linkRecord(academicLink[ar?'ar':'en'],academicLink.url);
 const fallback=(message,links=[])=>result(message,[...links,directory],links.length?links:[directory],ar,'clarify');
 const dept=t.dept;
 const fallbackLink=dept?linkRecord(academicName(dept,ar),dept.url):t.faculty?linkRecord(t.faculty[ar?'ar':'en'],t.faculty.url):academic;
 if(t.kind==='missing')return fallback(ar?'إيميل أو رقم مين تقصد؟ اكتب اسم الدكتور أو القسم أو الجهة، حتى أعطيك معلومات منشورة رسميًا.':'Whose email or phone do you mean? Please name the instructor, department or office.');
 if(t.kind==='ambiguous'){
  const names=t.found.slice(0,5).map(p=>ar?p.ar:p.en||p.ar).join(ar?'، ':', ');
  return fallback(ar?`الاسم غير محدد بشكل كافٍ. تقصد ${names}؟ اكتب الاسم الكامل أو القسم للتأكد قبل إعطائك البريد.`
   :`The name is not specific enough. Possible matches: ${names}. Please give the full name or department before I provide an email.`,[fallbackLink]);
 }
 if(t.person){
  const p=t.person;
  const membership=p.memberships.find(m=>m.department===dept?.id||m.department===t.role?.department)||p.memberships[0];
  const roleLabel=t.kind==='head'?(ar?'رئيس قسم '+academicName(departmentName(t.role.department),ar):'Head of '+academicName(departmentName(t.role.department),ar)):t.kind==='dean'?(ar?'عميد كلية تكنولوجيا الحاسوب والمعلومات':'Dean of Computer & Information Technology'):null;
  const name=ar?p.ar:p.en||p.ar;
  const staffLink=linkRecord(ar?'دليل الهيئة التدريسية الرسمي':'Official academic staff directory',membership.source);
  const roleLink=t.role&&linkRecord(ar?'صفحة التواصل الرسمية':'Official contact page',t.role.source);
  const profile=p.profile&&linkRecord(ar?'الملف الأكاديمي':'Academic profile',p.profile);
  const links=[...(roleLink?[roleLink]:[]),staffLink,...(profile?[profile]:[]),directory];
  const role=t.role||leadership.find(r=>r.account===p.account&&r.extension);
  const isRestricted=privateOrOffice.test(text);
  const wantsPhone=phoneRequested.test(text);
  let reply=ar?`${name}${roleLabel?' — '+roleLabel:''}.\nالبريد الجامعي المنشور: ${p.email}.`:`${name}${roleLabel?' — '+roleLabel:''}.\nPublished university email: ${p.email}.`;
  if(isRestricted)reply+=(ar?'\nما عندي رقم شخصي أو ساعات مكتبية أو مكان مكتب موثّق. تواصل عبر البريد المهني لتأكيد الموعد.':'\nI do not have a verified private number, office location, attendance schedule or office hours. Confirm appointments using the professional email.');
  else if(wantsPhone||t.role){
   if(role?.extension){
    reply+=ar?`\nهاتف الجامعة: +962 2 7201000 — تحويلة: ${role.extension}.`:`\nUniversity telephone: +962 2 7201000 — extension: ${role.extension.replace('،',',')}.`;
    if(!roleLink)links.push(linkRecord(ar?'صفحة التواصل الرسمية':'Official contact page',role.source));
   }else if(wantsPhone)reply+=ar?'\nلم أجد تحويلة هاتف موثّقة لهذا الشخص. استخدم البريد أو دليل الهاتف الرسمي.':'\nNo verified phone extension is in my records. Use the email or official telephone directory.';
  }
  if(p.previousSnapshot)reply+=ar?`\nهذا البريد ورد في نسخة الدليل الإنجليزي التي روجعت بتاريخ ${p.previousSnapshot}؛ لم يؤكد الفهرس الأحدث العضوية الحالية، فتحقق من الملف الرسمي.`:`\nThis email appeared in the English directory reviewed on ${p.previousSnapshot}; the newer indexed list did not confirm the current affiliation. Check the official profile.`;
  else reply+=ar?'\nالمعلومات من الدليل الرسمي المتاح عند إعداد النسخة؛ تأكد من الصفحة إذا تغيّر المنصب.':'\nFrom the reviewed official directory snapshot; check the source for changes.';
  return result(reply,links,[...(roleLink?[roleLink]:[]),staffLink,...(profile?[profile]:[]),...(!roleLink&&role?.extension&&wantsPhone?[linkRecord(ar?'صفحة التواصل الرسمية':'Official contact page',role.source)]:[])],ar);
 }
 if(t.kind==='head'||t.kind==='dean')return fallback(ar?'ما عندي اسم أو بريد موثّق لشاغل هذا المنصب ضمن الدليل المتاح. افتح صفحة الجهة أو دليل الهاتف لتأكيد الاسم الحالي.':'I do not have a verified name or email for this role in the available directory. Check the department page or official telephone directory.',[fallbackLink]);
 if(t.office){
  const o=t.office;
  const link=linkRecord(ar?'صفحة التواصل الرسمية':'Official contact page',o.source);
  let reply=ar?`${o.ar}.\n${o.professional?'البريد المهني المنشور':'البريد الرسمي'}: ${o.email}.`:`${o.en}.\n${o.professional?'Published professional email':'Official email'}: ${o.email}.`;
  if(o.extension)reply+=ar?`\nهاتف الجامعة: +962 2 7201000 — تحويلة: ${o.extension}.`:`\nUniversity telephone: +962 2 7201000 — extension: ${o.extension}.`;
  else if(o.id==='university')reply+=ar?'\nهاتف الجامعة: +962 2 7201000.':'\nUniversity telephone: +962 2 7201000.';
  if(privateOrOffice.test(text))reply+=ar?'\nهذا التواصل المؤسسي وليس رقمًا شخصيًا.':'\nThis is the public institutional contact, not a personal number.';
  const phoneSource=o.phoneSource&&linkRecord(ar?'صفحة الدعم الهاتفي':'Official phone support',o.phoneSource);
  return result(reply,[link,...(phoneSource?[phoneSource]:[]),directory],[link,...(phoneSource?[phoneSource]:[])],ar);
 }
 return fallback(ar?'لم أجد بيانات التواصل المطلوبة في الدليل الموثّق عندي. اكتب الاسم كاملاً أو افتح دليل الهاتف/صفحة الجهة الرسمية. لن أخمّن البريد أو الهاتف.':'I did not find the requested contact in the reviewed directory. Give the full name or check the official directory/department page. I will not guess an email or phone.',[fallbackLink]);
}

// No model-generated contact details should be appended to source-backed answers.
// This catches placeholders, addresses and phone-size runs (including spaced digits).
export function hasGeneratedContact(text){
 return /\[email protected\]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\p{Nd}[\s().-]*){7,}|(?:هاتف|تلفون|رقم\s*(?:الهاتف|التلفون|الدعم|التواصل)|phone|telephone|extension)\s*[:：]?\s*\p{Nd}{3,}/iu.test(String(text??''));
}
export const verifiedContactManifest=[
 ...staffGroups.map(([id,url])=>({id:'public-staff-'+id,title:'Official academic staff — '+id,url,checkedAt:contactReviewedAt})),
 ...officeContacts.map(o=>({id:'public-contact-'+o.id,title:o.ar,url:o.source,checkedAt:contactReviewedAt})),
 {id:'official-leadership',title:'كلية تكنولوجيا الحاسوب والمعلومات — العمادة ورؤساء الأقسام',url:leadership.find(r=>r.department==='it-cpe').source,checkedAt:contactReviewedAt},
 {id:'official-tel-dir',title:'دليل الهاتف الرسمي — البحث بالاسم',url:telephoneDirectory,checkedAt:contactReviewedAt}
];
export const directoryCoverage={uniquePeople:people.length,staffDepartments:staffGroups.length,officeContacts:officeContacts.length};
