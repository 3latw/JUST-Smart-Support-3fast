// Local, auditable domain cues; these complement (not retrain) the frozen SVM.
// Match topic-specific phrases, not ticket IDs, titles, or examples by identity.
export const intentText = text => String(text).normalize('NFKC').toLowerCase()
 .replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();

export function protectedIntent(text){
 const s=intentText(text);
 // Whole medical words avoid the substring in "التطبيق". Keep explicit emergencies
 // and counseling private regardless of any competing ordinary department cues.
 if(/\b(?:counseling|mental health|suicid\w*|self harm|hurt myself)\b|انتحار|ايذاء النفس|اوذي نفسي|ارشاد نفسي|دعم نفسي|معالج نفسي|(?:^| )(?:نفسي|نفسيه|نفسيتي|اكتئاب)(?: |$)/u.test(s))return 'mental_health';
 if(/\b(?:medical|clinic|health problem|emergency|doctor appointment)\b|(?:^| )(?:[وبف]?ال)?(?:طبي|طبيه|طبيب|طبيبه|عياده|صحي|صحيه|صحه|طوارئ)(?: |$)/u.test(s))return 'medical';
 return null;
}
// Signals are grouped by distinct topic. Each matching group contributes once;
// repeated words cannot inflate the score. Specific phrases outweigh generic
// words such as "exam", "portal", "course", "schedule", and "account".
const cues = [
 ['registration','enrolment',4,/تسجيل المساق|تسجيل المواد|تسجيل ماده|تسجيل الجامعه|(?:اسجل|اسجّل|اضيف|انزل) ماده|الشعب.{0,24}(?:مسكر|مغلق|ممتل)|(?:شعبه|شعب) (?:مسكر|مغلق|ممتل|فل)|course enrollment|course registration|register for (?:a |the )?course|add a course|section (?:is )?full|all sections (?:are )?full/],
 ['registration','prerequisite',5,/متطلب (?:سابق|مسبق)|متطلبات(?: المساق)?|prerequisite|registration hold/],
 ['registration','credit-load',5,/سقف (?:الساعات|الحموله)|ارفع السقف|رفع السقف|(?:انزل|اسجل) \d+ ساع|credit (?:limit|load)|maximum credits|extra credits|overload/],
 ['registration','academic-record',4,/معادل[هة]|خطه (?:دراسيه|التخصص)|بالخطه|تحويل.{0,18}(?:جامعه|تخصص)|حولت من جامعه|تغيير تخصص|التحويل بين التخصصات|ماينر|minor program|study plan|degree audit|transfer credits|change (?:my )?major|transfer (?:to|from) (?:another|a) university/],
 ['registration','enrolment-change',5,/سحب.{0,20}(?:ماده|واضافه)|(?:اسحب|انسحب) (?:ماده|مساق)|فتره السحب|حذف واضافه|اجل الفصل|تاجيل فصل|ايقاف قيد|تثبيت قبول|withdraw (?:a|from a) course|add drop|defer (?:my|the|a) semester/],
 ['registration','official-record',4,/قائمه الخريجين|نتائج التخرج|graduation list|graduation clearance|(?:غلط|خطا).{0,28}(?:باسمي|في اسمي|بالاسم)|correct (?:my )?name|name correction/],
 ['registration','course-offering',4,/(?:ماده|مساق).{0,24}(?:غير مطروح|مش مطروح|مش منزلين|مش متاح)|(?:غير مطروح|مش مطروح).{0,12}(?:مساق|ماده)|required course.{0,20}not offered|course not offered/],
 ['academic','grades',5,/علامت|علامه|علامات|درجات|المعدل التراكمي|تصحيح (?:الورقه|العلامه)|رصد.{0,10}علام|grade|marks|gpa|grading/],
 ['academic','assessment-review',5,/اعترض.{0,20}(?:علام|درج)|اعتراض اكاديمي|غير مكتمل|امتحان تكميلي|اقدم تكميلي|دفتر (?:اجابه|اضافي)|grade appeal|make up exam|incomplete grade|exam paper/],
 ['academic','advising',5,/المرشد|مرشد اكاديمي|اعتماد الجدول|يعتمدلي الجدول|academic advis|advisor approval/],
 ['academic','instruction',3,/غياب|حرمان|attendance|instructor feedback|المحاضر.{0,18}غياب/],
 ['technical','credentials',5,/باسورد|كلمه (?:المرور|السر)|كود التحقق|رمز التحقق|حساب.{0,22}(?:مقفل|موقف|موقوف|تسكر|مسكر|محظور)|password|\b2fa\b|verification code|locked account|account locked|sign in error/],
 ['technical','learning-platform',5,/مودل|moodle|e learning|التعلم الالكتروني|ايليرننغ|اوفيس 365|office 365|اونلاين.{0,20}تيمز|\bteams\b/],
 ['technical','net-and-client',5,/واي فاي|wifi|wi fi|\bvpn\b|النت.{0,25}(?:بفصل|مش شغال|بطيء)|شبكه.{0,16}(?:تفصل|مقطوعه|عطل)|المايكروفون|microphone|network outage|internet disconnect|browser crash|علق المتصفح|خطا (?:404|403|500)|\b(?:404|403|502|503)\b/],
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
 if(evidence.get('financial')?.some(x=>['payment','financial-return','tuition-rate','scholarship-payment'].includes(x))) {
  if(evidence.get('registration')?.every(x=>['enrolment','enrolment-change'].includes(x)))totals.set('registration',Math.min(2,totals.get('registration')));
  if(evidence.get('student_affairs')?.every(x=>x==='housing-programs'))totals.set('student_affairs',2);
 }
 if(evidence.get('facilities')?.includes('physical-services')&&evidence.get('student_affairs')?.every(x=>x==='identity'))totals.set('student_affairs',2);
 // Software, access, and platform failures are distinct from academic grades
 // or enrolment that simply supply context for the fault.
 if(evidence.get('technical')?.some(x=>['software-and-app','learning-platform','net-and-client','credentials'].includes(x))){
  if(evidence.get('academic')?.every(x=>x==='grades')&&/التطبيق|\bapp\b|\bapplication\b|مودل|moodle/.test(s))totals.set('academic',2);
  if(evidence.get('registration')?.every(x=>x==='enrolment')&&/مودل|moodle|e learning|التعلم الالكتروني/.test(s))totals.set('registration',2);
 }
 const ranked=[...totals].sort((a,b)=>b[1]-a[1]);
 return {category:ranked[0]?.[0]??null,score:ranked[0]?.[1]??0,runnerUp:ranked[1]?.[1]??0,signals:evidence.get(ranked[0]?.[0])??[],competing:ranked.slice(1).map(([category,score])=>({category,score}))};
}
