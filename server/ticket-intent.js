import {fieldService} from './field-support.js';
// Local, auditable domain cues; these complement (not retrain) the frozen SVM.
// Match topic-specific phrases, not ticket IDs, titles, or examples by identity.
export const intentText = text => String(text).normalize('NFKC').toLowerCase()
 .replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();

export function protectedIntent(text){
 const s=intentText(text);
 // Whole medical words avoid the substring in "التطبيق". Keep explicit emergencies
 // and counseling private regardless of any competing ordinary department cues.
 if(/\b(?:mental health|psychological (?:support|help|care|counseling|counselling)|psychotherapy|psychologist|suicid\w*|self harm|hurt myself)\b|انتحار|ايذاء النفس|اوذي نفسي|(?:^| )(?:[وبف]?(?:ال|لل|ل)?)(?:ارشاد|دعم|معالج|مرشد|علاج|مساعده|استشاره|رعايه|صحه|ازمه|ضغط|تعب|مشكل[هة]) (?:ال)?نفسي(?:ه|ا)?(?: |$)|(?:^| )(?:تعبان|متعب|متعبه|منهار|مضغوط|مريض) نفسيا(?: |$)|(?:^| )(?:نفسيتي|اكتئاب|الاكتئاب|مكتئب|مكتئبه)(?: |$)/u.test(s))return 'mental_health';
 if(/\b(?:counseling|counselling)\b/.test(s)&&!/\b(?:academic|course|career|financial) (?:counseling|counselling)\b|\b(?:counseling|counselling) (?:for|about) (?:academic|course|career|financial)\b/.test(s))return 'mental_health';
 const medicalText=s.replace(/(?:خيارات|وجبات|اكل|طعام) صحيه/g,'');
 if(/\b(?:medical|clinic|health problem|emergency|doctor appointment)\b|(?:^| )(?:[وبف]?ال)?(?:طبي|طبيه|طبيب|طبيبه|عياده|صحي|صحيه|صحه|طوارئ)(?: |$)/u.test(medicalText))return 'medical';
 return null;
}
// Signals are grouped by distinct topic. Each matching group contributes once;
// repeated words cannot inflate the score. Specific phrases outweigh generic
// words such as "exam", "portal", "course", "schedule", and "account".
const cues = [
 ['technical','contact-message',5,/(?:رسائل|ايميلات|اعلانات).{0,25}(?:ما وصل|مش واصل)|(?:ما وصلني|مش واصلني).{0,20}(?:ايميل|اعلان)|email notifications|mail not received/],
 ['academic','grade-calculation',5,/(?:علام[هة]|معدل).{0,35}(?:بنحسب|بنزال|بنشال|احتساب)|(?:بنحسب|احتساب).{0,20}(?:علام[هة]|المعدل)|grade calculation|repeat course grade/],
 ['registration','offering-seats',5,/(?:كل (?:ال)?شعب|شعب المواد).{0,35}(?:فل|مسكر|مغلق)|(?:فتح|تفتحوا|يفتحوا).{0,16}شعب/],
 ['financial','financial-aid-fees',5,/(?:قرض|مكرم[هة]).{0,30}(?:اسجل|رسوم|تحويل|يتحول)|(?:رسوم|فاتور[هة]).{0,24}(?:خصم|دعم|مكرم[هة])|financial aid transfer/],
 // Additional phrases describe whole service intents, not IDs or test records.
 ['registration','admission-program',5,/(?:تحويل|احول|تحول|انتقل).{0,36}(?:برنامج|موازي|تنافسي|قبول)|(?:switch|transfer|change).{0,30}(?:admission program|degree program|regular program|international program)|admission status|admission appointment/],
 ['registration','course-record',5,/(?:متطلبات|متطلب).{0,15}(?:تخصص|خطه|تخرج)|(?:اثبت|احتساب|اعتماد).{0,15}(?:المواد|المساقات)|(?:انسحاب|انسحبت).{0,18}(?:من الجامعه|جامعه ثانيه)|(?:اضيف|اضافه|انزل|اسجل).{0,20}(?:المختبر|مختبر|مواد|المواد)|add (?:the |a )?(?:lab|laboratory|tutorial)|companion lecture|degree requirements|elective.{0,40}(?:counted|requirement)|recognition of prior study/],
 ['registration','enrollment-status',5,/(?:تفعيل|فعلوا|مفعل).{0,25}(?:الرقم الجامعي|القيد)|(?:تثبيت|الغاء|تنشيط).{0,12}(?:القيد|القبول)|(?:enrollment|enrolment) (?:appointment|status|period|activation)|(?:reactivate|restore|resume).{0,20}(?:enrollment|enrolment|student status)|course choices/],
 ['academic','assessment',4,/(?:خصم|غلط|محسوب).{0,25}(?:التقييم|درج|علام)|(?:التقييم|علامت|درج).{0,25}(?:محسوب|خصم|ناقص)|(?:تقييم|التقييم).{0,18}(?:المشروع|الواجب)|rubric|project assessment|laboratory report.{0,20}(?:assessment|mark)|midterm feedback|assessment feedback|grading criteria/],
 ['academic','attendance-review',4,/(?:غبت|غياب|الحضور|حضور).{0,22}(?:محاضره|دكتور|مدرس|سجل)|recorded.{0,24}(?:absent|attendance)|marked absent|attendance record/],
 ['technical','access-flow',5,/(?:مش قادر|ما بقدر|ما عم بقدر|مش راضي|ما بفتح|مش فاتح|مقفل|ما بيفتح).{0,22}(?:اوصل|افوت|ادخل|دخول|النظام|المنصه|الشبكه)|(?:شاشه|صفحه) (?:الدخول|تسجيل الدخول).{0,24}(?:فاضي|يرجع|علق)|(?:يرجعني|يرجع).{0,20}(?:شاشه|صفحه) الدخول|(?:ما بيفتح|ما بفتح|مش راضي يفتح|مش فاتح|ما عم يفتح).{0,15}(?:حسابي|الحساب|النظام|المنصه)(?! المالي)|(?:حسابي|الحساب)(?! المالي).{0,16}(?:ما بيفتح|ما بفتح|مش راضي يفتح|مش فاتح)|single sign on|sign on loop|login (?:loop|screen|page).{0,30}(?:empty|again|loop|blank|error)|(?:cannot|unable to|can t).{0,24}(?:log in|sign in|access the system)|empty login page/],
 ['technical','network-browser',5,/(?:اشبك|اتصل|يتصل|اتصال).{0,18}(?:شبكه|النت|انترنت)|شبكه الجامعه|wireless network|certificate error|(?:المتصفح|متصفح).{0,22}(?:علق|بعلق|خطا|بسكر|مش شغال)|(?:browser|desktop).{0,25}(?:crash|error|freeze)|(?:منصه|منصه المساقات).{0,35}(?:علق|بعلق|مش شغال|ما بفتح)/],
 ['technical','service-software-mail',5,/(?:ترخيص|الترخيص).{0,16}(?:انتهى|انتهي|مشكله|مش فعال)|برنامج.{0,24}(?:مرخص|الترخيص|ترخيص|مش شغال|ما بشتغل)|(?:صندوق الوارد|البريد الجامعي).{0,30}(?:ما بتوصل|ما بوصل|مش واصل|فاضي)|(?:الرسائل|رسائل).{0,28}(?:ما بتوصل|ما بوصل|ما توصل)|software.{0,35}(?:activation|expired|license)|licensed.{0,30}software|inbox|mailbox|(?:messages|mail).{0,25}bounc/],
 ['financial','amount-charge',5,/(?:مبلغ|المبلغ).{0,24}(?:دافع|دفع|مطلوب|تأمين|تامين|زياده|خصم|اعفاء)|(?:دافع|دفعت).{0,20}(?:زياده|مبلغ)|كشف الحساب.{0,22}(?:مبلغ|تامين|رسوم)|(?:اعفاء|خصم).{0,20}(?:القسط|الرسوم|قسط)|(?:overpayment|service charge|lab(?:oratory)? deposit|tuition waiver|amount due|billing statement|extra charge)|charged.{0,25}(?:deposit|fee)|(?:charge|charged).{0,20}(?:account|equipment)/],
 ['scheduling','time-change',5,/(?:نقلوا|غيروا|ينقلوا|تغير|اتغير|تغيير|ينقل).{0,20}(?:محاضره|محاضرات|مختبر|امتحان|مكان|المكان|الموعد)|(?:وقت|موعد).{0,15}(?:امتحان|محاضره).{0,30}(?:مختلف|تغير|اتغير)|مواعيد مختبر|مختبرين.{0,16}(?:ورا|نفس)|محاضره.{0,12}تعويض|(?:two|consecutive) (?:lectures|labs).{0,36}(?:overlap|travel time|same time)|(?:lecture|exam|tutorial).{0,24}(?:scheduled|moved|location changed).{0,35}(?:same time|am|pm|afternoon|morning|building|location|old)|makeup lecture/],
 ['student_affairs','activities-and-housing',5,/(?:نشاط|العمل|برنامج) تطوعي|(?:فريق|الفريق) طلابي|نادي الجامعه|(?:السكن|سكن).{0,22}(?:طلب|الفصل|غرفه|اولويه)|(?:طلب|تقديم|اقدم).{0,18}(?:للسكن|سكن)|volunteer program|student societ(?:y|ies)|student organization|student event|dormitory (?:place|allocation|room)|student housing application/],
 ['student_affairs','card-replacement',5,/(?:بطاقه|البطاقه) (?:الطالب|الجامعه|جامعيه)|استبدال.{0,16}(?:البطاقه|هويه)|student card.{0,30}(?:replace|unreadable|print|damaged)|replace.{0,20}student card/],
 ['facilities','building-maintenance',5,/(?:لمب[هة]|اضاء[هة]|اناره).{0,35}(?:بتطفي|تطفي|خربان|صيان|تشتغل)|(?:باب|الباب).{0,22}(?:قاع[هة]|مدرج|مختبر).{0,22}(?:ما بسكر|مش بسكر|خربان|عطل)|(?:مغسل[هة]|المغسل[هة]|حنفي[هة]).{0,25}(?:تسرب|بتسرب|خربان)|(?:كراسي|كرسي|مقاعد).{0,24}(?:مكسور|خربان)|(?:مصعد|المصعد).{0,22}(?:علق|بعلق|عالق|بيعلق)|(?:ceiling lights|lighting).{0,25}(?:flicker|broken|out)|(?:lecture hall|classroom|building).{0,25}door.{0,25}(?:close|broken|stuck)|(?:sink|tap|faucet).{0,25}(?:leak|broken)|(?:seats|chairs).{0,25}(?:broken|damaged)|elevator.{0,45}(?:stuck|fault|broken|out of service)/],
 ['registration','enrolment',4,/تسجيل المساق|تسجيل المواد|تسجيل ماده|تسجيل الجامعه|(?:اسجل|اسجّل|اضيف|انزل) ماده|الشعب.{0,24}(?:مسكر|مغلق|ممتل)|(?:شعبه|شعب) (?:مسكر|مغلق|ممتل|فل)|course enrollment|course registration|register for (?:a |the )?course|add a course|section (?:is )?full|all sections (?:are )?full/],
 ['registration','prerequisite',5,/متطلب (?:سابق|مسبق)|متطلبات(?: المساق)?|prerequisite|registration hold/],
 ['registration','credit-load',5,/سقف (?:الساعات|الحموله)|ارفع السقف|رفع السقف|(?:انزل|اسجل) \d+ ساع|credit (?:limit|load)|maximum credits|extra credits|overload/],
 ['registration','academic-record',4,/معادل[هة]|خطه (?:دراسيه|التخصص)|بالخطه|تحويل.{0,18}(?:جامعه|تخصص)|حولت من جامعه|تغيير تخصص|التحويل بين التخصصات|ماينر|minor program|study plan|degree audit|transfer credits|change (?:my )?major|transfer (?:to|from) (?:another|a) university/],
 ['registration','enrolment-change',5,/سحب.{0,20}(?:ماده|واضافه)|(?:اسحب|انسحب) (?:ماده|مساق)|فتره السحب|حذف واضافه|اجل الفصل|تاجيل فصل|ايقاف قيد|تثبيت قبول|withdraw (?:a|from a) course|add drop|defer (?:my|the|a) semester/],
 ['registration','official-record',4,/قائمه الخريجين|نتائج التخرج|graduation list|graduation clearance|(?:غلط|خطا).{0,28}(?:باسمي|في اسمي|بالاسم)|correct (?:my )?name|name correction/],
 ['registration','course-offering',4,/(?:ماده|مساق).{0,24}(?:غير مطروح|مش مطروح|مش منزلين|مش متاح)|(?:غير مطروح|مش مطروح).{0,12}(?:مساق|ماده)|required course.{0,20}not offered|course not offered/],
 ['academic','grades',5,/علامت|علامه|علامات|درجات|المعدل التراكمي|تصحيح (?:الورقه|العلامه)|رصد.{0,10}علام|grade|marks|gpa|grading/],
 ['academic','assessment-review',5,/اعترض.{0,20}(?:علام|درج)|اعتراض اكاديمي|غير مكتمل|امتحان تكميلي|اقدم تكميلي|دفتر (?:اجابه|اضافي)|grade appeal|(?:appeal|review|challenge|dispute).{0,24}(?:exam|project|midterm|grade|marks?)|make up exam|incomplete grade|exam paper/],
 ['academic','advising',5,/المرشد|مرشد اكاديمي|اعتماد الجدول|يعتمدلي الجدول|academic advis|academic counsel|advisor approval/],
 ['academic','instruction',3,/غياب|حرمان|attendance|instructor feedback|المحاضر.{0,18}غياب/],
 ['technical','credentials',5,/باسورد|كلمه (?:المرور|السر)|كود التحقق|رمز التحقق|حساب.{0,22}(?:مقفل|موقف|موقوف|تسكر|مسكر|محظور)|password|\b2fa\b|verification code|locked account|account locked|sign in error/],
 ['technical','learning-platform',5,/مودل|moodle|e learning|التعلم الالكتروني|ايليرننغ|اوفيس 365|office 365|اونلاين.{0,20}تيمز|\bteams\b/],
 ['technical','net-and-client',5,/واي فاي|wifi|wi fi|\bvpn\b|النت.{0,25}(?:بفصل|مش شغال|بطيء)|شبكه.{0,16}(?:تفصل|مقطوعه|عطل)|المايكروفون|microphone|network outage|network disconnect|internet disconnect|browser crash|علق المتصفح|خطا (?:404|403|500)|\b(?:404|403|502|503)\b/],
 ['technical','software-and-app',5,/التطبيق.{0,25}(?:بطلع|بس[كّ]ر|بعلق|بيعلق|ينهار|مش شغال|ما بيفتح)|(?:app|application).{0,25}(?:crash|freeze|not open)|اوتوكاد|autocad|ماتلاب|matlab|software (?:license|installation|version)|install software|ما عليها.{0,12}نسخه/],
 ['technical','email-storage-upload',4,/ايميل(?:ات)?|البريد الالكتروني|email.{0,15}(?:storage|full|receiv)|مساحه التخزين|رفع الملف|يرفع الملف|upload (?:a |the )?file|رفض الرفع/],
 ['financial','payment',6,/رسوم|ذمه|فاتور[هة]|غرام[هة]|قسط|تقسيط|وصل دفع|ايصال دفع|رصيدي|رصيد مالي|حساب مالي|الحساب المالي|انخصم|دافع.{0,24}غرامه|tuition|invoice|payment|refund|receipt|financial hold|late fee|installment/],
 ['financial','financial-return',6,/الفلوس.{0,28}(?:ترجع|ارجع)|استرداد.{0,12}(?:رسوم|مبلغ|فلوس)|رد الرسوم|خصم الاخوه|راتبي|مكافاه التشغ|salary|student employment payment|charged twice|refund/],
 ['financial','tuition-rate',5,/سعر الساعه|حاسبين.{0,17}الساعه|قبول تنافسي.{0,20}موازي|موازي.{0,20}قبول تنافسي|tuition rate|credit hour cost/],
 ['financial','scholarship-payment',4,/(?:منحه|منح).{0,28}(?:حساب مالي|الحساب المالي|رصيد|رسوم|فاتوره)|scholarship.{0,30}(?:balance|payment|tuition)/],
 ['scheduling','clash',7,/تعارض.{0,20}(?:محاضر|امتحان|جدول|وقت|ماد)|امتحانين.{0,30}(?:نفس|بوقت)|محاضرتين.{0,25}نفس|نفس الوقت.{0,15}(?:امتحان|محاضره)|exam clash|schedule conflict|timetable clash|overlap.{0,15}(?:exam|course)|two exams.{0,25}same/],
 ['scheduling','room-change',6,/(?:موعد|وقت|قاعه).{0,20}(?:امتحان|محاضره).{0,40}(?:تغيير|تنقلوا|تغيير|غير|ارضي|درج)|(?:تغيير|غيروا|نقل|تنقلوا).{0,25}(?:موعد|قاعه).{0,20}(?:امتحان|محاضره)|change.{0,24}(?:exam|lecture).{0,20}(?:date|time|room)|accessible exam room|move.{0,15}(?:exam|classroom)/],
 ['scheduling','timetable',3,/الجدول الدراسي|جدول المحاضرات|جدول الامتحانات|timetable|exam schedule|class schedule|lecture time/],
 ['student_affairs','student-documents',5,/اثبات طالب|كشف علامات رسمي|ترانسكريبت|شهاده حسن سيره|حسن سيره|student (?:status|enrollment) (?:letter|certificate)|proof of enrollment|official transcript|good conduct certificate/],
 ['student_affairs','identity',5,/هويت[يهاك]|هويه جامعيه|بطاقه جامعيه|بدل فاقد|student id card|student card|lost (?:my )?id/],
 ['student_affairs','housing-programs',4,/انقل.{0,15}غرفه|تغيير غرفه|غرفه سنجل|طلب غرفه|طلب سكن|housing application|room transfer|change rooms|dorm room|student club|نادي طلابي|نشاط طلابي|منحه|بعثه|scholarship/],
 ['student_affairs','insurance-administration',5,/بوليصه التامين|التامين تبع الجامعه|insurance coverage|insurance policy/],
 ['facilities','equipment',5,/بروجكتر|بروجيكتر|projector|مكيف|تكييف|air conditioning|air conditioner|جهاز.{0,22}(?:بالمختبر|في المختبر).{0,28}(?:بطفي|خربان|عطل)|(?:lab|laboratory) (?:computer|equipment).{0,25}(?:broken|shuts down|faulty)/],
 ['facilities','physical-services',6,/الم[ييا]ه?.{0,15}مقطوع|ميه.{0,15}مقطوع|ماء.{0,15}مقطوع|انقطاع المياه|بوابه.{0,15}الموقف|بوابه.{0,15}موقف|parking gate|water (?:outage|leak)|water supply|broken (?:door|chair)|اضاءه.{0,20}(?:خربان|مقطوع)|تسريب ميه|مصعد.{0,15}(?:عطل|خربان)/]
];
export function domainIntent(text){
 const s=intentText(text);
 const totals=new Map(),evidence=new Map();
 for(const [category,key,weight,pattern] of cues){
  if(!pattern.test(s))continue;
  totals.set(category,(totals.get(category)||0)+weight);
  if(!evidence.has(category))evidence.set(category,[]);
  evidence.get(category).push(key);
 }
 // Monetary consequences take precedence over withdrawal or enrollment words;
 // access problems for the physical parking gate are facilities, not lost ID.
 if(evidence.get('financial')?.some(x=>['payment','financial-return','tuition-rate','scholarship-payment','amount-charge'].includes(x))) {
  if(evidence.get('registration')?.every(x=>['enrolment','enrolment-change'].includes(x)))totals.set('registration',Math.min(2,totals.get('registration')));
  if(evidence.get('student_affairs')?.every(x=>x==='housing-programs'))totals.set('student_affairs',2);
 }
 if(evidence.get('facilities')?.includes('physical-services')&&evidence.get('student_affairs')?.every(x=>x==='identity'))totals.set('student_affairs',2);
 // Software, access, and platform failures are distinct from academic grades
 // or enrolment that simply supply context for the fault.
 if(evidence.get('technical')?.some(x=>['software-and-app','learning-platform','net-and-client','credentials','access-flow','network-browser','service-software-mail'].includes(x))){
  if(evidence.get('academic')?.every(x=>x==='grades')&&/التطبيق|\bapp\b|\bapplication\b|مودل|moodle/.test(s))totals.set('academic',2);
  if(evidence.get('registration')?.every(x=>x==='enrolment')&&/مودل|moodle|e learning|التعلم الالكتروني/.test(s))totals.set('registration',2);
 }
 const service=fieldService(text);
 if(service&&!service.competing.length){
  const top=Math.max(0,...totals.values());
  totals.set(service.category,Math.max(top+2,totals.get(service.category)||0,5));
  evidence.set(service.category,[...(evidence.get(service.category)||[]),'service-'+service.id]);
 }
 const ranked=[...totals].sort((a,b)=>b[1]-a[1]);
 return {category:ranked[0]?.[0]??null,score:ranked[0]?.[1]??0,runnerUp:ranked[1]?.[1]??0,signals:evidence.get(ranked[0]?.[0])??[],competing:ranked.slice(1).map(([category,score])=>({category,score}))};
}


// Explicit additive connectors separate independently requested actions;
// ordinary "because", exam context, and supporting details are not split.
export function multipleIntents(text){
 const raw=String(text).normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
 const clauses=raw.split(/(?:[;؛\n]+|\b(?:and\s+(?:(?:i|we)\s+)?(?:also|want|need|have|would like|cannot|can t)|also|in addition|separately|another issue|second issue)\b|(?:^|\s)(?:وبنفس الوقت|بنفس الوقت|وكمان|وكذلك|وايضا|بالاضافه(?: الى)?|وبدي|وبحتاج|وعندي مشكل[هة]|وفي مشكله ثانيه|ومشكله ثانيه)(?=\s|$))/u).map(s=>s.trim()).filter(Boolean);
 if(clauses.length<2)return [];
 const categories=new Set();
 for(const clause of clauses){
  const c=domainIntent(clause);
  if(c.category&&c.score>=3&&c.score-c.runnerUp>=1)categories.add(c.category);
 }
 return categories.size>=2?[...categories]:[];
}
