// Reviewed PUBLIC professional contact records only. Sources are official JUST
// directory pages; local snapshot, not a live copy. Do not infer missing emails,
// extensions, identities or appointments. Reference pages may change.
const root='https://www.just.edu.jo';
export const contactReviewedAt='2026-12-31';
const staff=(path)=>root+'/ar/FacultiesandDepartments/it/Departments/'+path+'/Pages/departmentstaff.aspx';
export const staffGroups=[
 ['it-cs',staff('cs'),[
  ['احمد الزعبي','agalzubi'],['عامر البدارنه','amerb'],['فراس البلص','faalbalas'],['حسن نجادات','najadat'],
  ['اسماعيل الحميدي','hmeidi'],['محمود الشبول','maalshbool'],['منير بني ياسين','masadeh'],['قانته بني بكر','qmbanibaker'],
  ['رحاب دويري','rehab'],['سليمان بني احمد','sabaniahmad'],['وائل مارديني','mardini'],['يحيى طشطوش','yahya-t'],
  ['ياسر جراروه','yijararweh'],['ملك عبد الله','mabdullah'],['محمد الصمادي','maalsmadi9'],['محمد السميرات','masmirat'],
  ['محمد الصالح','misaleh'],['عمر الزعبي','oaalzoubi'],['عمر الموسى','osalmousa'],['عبدالله العمارين','amalamaren'],
  ['احمد بطاينه','asbataineh'],['علاء جراروه','aijararweh'],['عاليه المضاعين','asmadain'],['دانا الرشيدات','dmelrushaidat'],
  ['فرح الشنيك','fmalshanik'],['محمد الرفاعي','mnalrefai'],['رشا عبيدات','rmobeidat'],['طارق العمري','talomari'],
  ['عبدالرحمن المدور','aaalmodawar'],['غدير عبيدات','gnobiedat'],['نور زغل','noorzaghal'],['وفاء القرقز','waalqarqaz']
 ]],
 ['it-se',staff('SE'),[
  ['حمزه الكوفحي','hoalkofahi'],['لؤي علاونه','lmalawneh'],['محمد ملكاوي','mimalkawi'],['قانته بني بكر','qmbanibaker'],
  ['رائد شطناوي','raedamin'],['احمد بني يونس','ahbaniyounes'],['احمد شطناوي','ahmedshatnawi'],['خلدون الزعبي','ktalzoubi'],
  ['محمد ردايده','maradaideh'],['محمود حماد','m-hammad'],['مالك قسايمه','mgqasaimeh'],['نذير خصاونه','natheer'],
  ['عمر مقدادي','ommeqdadi'],['قصي ياسين','qmyaseen'],['قتيبه الذبيان','qaalthebyan'],['زكريا الشرع','zmalshara'],
  ['زياد الشريف','zasharif'],['احمد العلي','aialali8'],['ينال الاحمد','ynalahmad'],['اسمهان ابو الحسن','amabuhassan'],['حسن البزور','hkalbzoor']
 ]],
 ['it-cis',staff('cis'),[
  ['عامر البدارنه','amerb'],['حسن نجادات','najadat'],['اسماعيل الحميدي','hmeidi'],['محمد شطناوي','mshatnawi'],
  ['مصطفى علي','mzali'],['رحاب دويري','rehab'],['شادي الجوارنه','saaljawarneh'],['احمد العياد','aiaiad'],
  ['امل الزعبي','aazoubi9'],['خالد الخطيب','khatib'],['قصي ابوعين','qabuein'],['قصي ياسين','qmyaseen'],
  ['رامي الغرايبه','rami'],['احمد مصطفى','ammustafa'],['علاء الهويدي','azalhowaide'],['اميره العامري','ahalamery'],
  ['ضياء الزعبي','daalzoubi'],['اياد الشريف','eyadsd'],['هشام عبنده','heshama'],['جواد دامر','jmdamir'],
  ['مصطفى ردايده','myradaideh'],['قيس مرجي','mqais'],['روان خصاونه','rtkhasawneh'],['سوزان البدور','bsuzan']
 ]],
 ['it-cybersec',staff('CyberSec'),[
  ['قاسم ابو الهيجاء','qsabuhaija'],['منير بني ياسين','masadeh'],['احمد العياد','aiaiad'],['مالك قسايمه','mgqasaimeh'],
  ['عمر الموسى','osalmousa'],['عبد الله الشرعه','asalshraa'],['عاصم بصول','aabsoul8'],['فواز خصاونه','fakhasawneh'],
  ['هاله حماده','hmhamadeh'],['هبه علاونه','hzalawneh'],['خالد الرواشده','kmalrawashdeh'],['مازن الوادي','mgalwadi'],
  ['محمد وديان','mwedyan'],['فاطمه ابو حجيله','fmabuhjeela']
 ]],
 ['it-cpe',staff('cpe'),[
  ['خلدون مهيدات','mhaidat'],['عبدالرؤوف الرجوب','abdoul'],['علي الشطناوي','ali'],['عناد الجراح','inad'],
  ['معاذ جراح','mjarrah'],['محمد فريوان','mafraiwan'],['مهند قويدر','mqquwaider'],['عمر الجراح','aljarrah'],
  ['اسامه الخليل','oda'],['صالح عبدالحفيظ','sabdel'],['عبدالله بطاينه','abb'],['لؤي طوالبه','tawalbeh'],
  ['رامي النعامنه','ramir11'],['تيسير الدوس','eldos'],['انس بصول','aabsoul1'],['فادي غانم','faghanim'],
  ['حسام سليمان','hasuleiman'],['مازن الوادي','mgalwadi'],['محمد الشبول','maalshboul3'],['محمد الحموري','hammori'],
  ['شذى الحسن','shatha-h']
 ]],
 // Partial reviewed list: the indexed English page excerpt did not include all rows.
 ['it-nes',root+'/FacultiesandDepartments/it/Departments/NES/Pages/departmentstaff.aspx',[
  ['معاذ موافي','mowafi','Moad Y. Mowafi'],['بشير الدويري','basheer','Basheer N. Al-Duwairi'],
  ['اياد تقي الدين','eyadtaq','Eyad S. Taqieddin'],['فاهد عواد','fhawad','Fahed H. Awad'],
  ['محمد الروسان','alrousan','Mohammad A. Al-Rousan'],['محمد الشرمان','alshurman','Mohammad M. Al-Shurman'],
  ['مهند قويدر','mqquwaider','Muhannad Q. Quwaider'],['عمر بني ملحم','omelhem','Omar Q. Banimelhem']
 ]]
];
const deanship=root+'/ar/FacultiesandDepartments/it/Pages/Deanship.aspx';
const csContact=root+'/FacultiesandDepartments/it/Departments/cs/Pages/Contacts.aspx';
const cisContact=root+'/FacultiesandDepartments/it/Departments/cis/Pages/Contacts.aspx';
export const leadership=[
 ['it-cs','agalzubi',csContact,'22879، 26690','Ahmad G. Alzu\'bi'],
 ['it-cis','qabuein',cisContact,'24176، 23553',null],
 ['it-cpe','mhaidat',deanship,null,null],
 ['it-se','hoalkofahi',deanship,null,null],
 ['it-cybersec','qsabuhaija',deanship,null,null],
 ['it-nes','mowafi',deanship,null,'Moad Y. Mowafi'],
 ['it-dean','masadeh',root+'/FacultiesandDepartments/it/Pages/Contacts.aspx','22797، 22792','Muneer Bani Yaseen']
].map(([department,account,source,extension,en])=>({department,account,source,extension,en:department==='it-cis'?null:en}));

export const officeContacts=[
 {id:'it-cs',ar:'قسم علوم الحاسوب',en:'Computer Science Department',aliases:['قسم علوم الحاسوب','علوم الحاسوب','علوم حاسوب','computer science','cs'],email:'cs@just.edu.jo',extension:'23661',source:csContact},
 {id:'it-cis',ar:'قسم نظم المعلومات الحاسوبية',en:'Computer Information Systems Department',aliases:['نظم المعلومات الحاسوبية','نظم معلومات','computer information systems','cis'],email:'cis@just.edu.jo',extension:'23503',source:cisContact},
 {id:'it',ar:'كلية تكنولوجيا الحاسوب والمعلومات',en:'Faculty of Computer & Information Technology',aliases:['كلية تكنولوجيا الحاسوب والمعلومات','كلية تكنولوجيا الحاسوب','كلية الحاسوب','كلية تكنولوجيا المعلومات','faculty of computer and information technology','computer information technology faculty','cit'],email:'cit@just.edu.jo',extension:'20000',source:root+'/FacultiesandDepartments/it/Pages/Contacts.aspx'},
 {id:'registration',ar:'وحدة القبول والتسجيل',en:'Admission and Registration Unit',aliases:['القبول والتسجيل','قسم التسجيل','وحدة التسجيل','دائرة التسجيل','التسجيل','admission and registration','registration office','admissions','registration'],email:'register@just.edu.jo',extension:'22437',source:root+'/Admission/Pages/contacts.aspx'},
 {id:'student-affairs',ar:'عمادة شؤون الطلبة',en:'Deanship of Student Affairs',aliases:['عمادة شؤون الطلبة','شؤون الطلبة','شؤون الطلاب','student affairs'],email:'studentaffairs@just.edu.jo',extension:'22466',source:root+'/Deanships/DeanshipofStudentsAffairs/Pages/Contacts.aspx'},
 {id:'helpdesk',ar:'الدعم الفني للجامعة',en:'IT Helpdesk',aliases:['الدعم الفني','الدعم التقني','مكتب المساعدة','helpdesk','help desk','it support'],email:'helpdesk@just.edu.jo',extension:'500',source:root+'/centers/cic/Pages/default.aspx',phoneSource:root+'/Centers/cic/Pages/Help.aspx'},
 {id:'itcc',ar:'مركز تكنولوجيا المعلومات والاتصالات',en:'Information Technology & Communications Center',aliases:['مركز الحاسوب','مركز تكنولوجيا المعلومات والاتصالات','مركز تكنولوجيا المعلومات','itcc','computer and information center','information technology and communications center'],email:'itcc@just.edu.jo',extension:'24010',source:root+'/Centers/cic/Pages/Help.aspx'},
 {id:'university',ar:'التواصل العام مع الجامعة',en:'University general contact',aliases:['الجامعة','جامعة العلوم والتكنولوجيا','جامعة التكنو','التكنو','just university','university'],email:'public@just.edu.jo',source:root+'/aboutjust/Pages/Contacts.aspx'},
 {id:'finance',ar:'عاصم فؤاد كنعان — مدير وحدة الشؤون المالية',en:'Director of Financial Affairs (Asim Kanaan)',aliases:['وحدة الشؤون المالية','الدائرة المالية','مالية','المحاسبة','finance','financial affairs','accounting'],email:'asfk@just.edu.jo',extension:'22660، 26867',source:root+'/Units_and_offices/Units/FinancialAffairsUnit/Pages/ContactInformation.aspx',professional:true},
 {id:'library',ar:'وحدة المكتبة المئوية',en:'Centennial Library',aliases:['المكتبة','مكتبة الجامعة','المكتبة المئوية','library'],email:'library@just.edu.jo',extension:'27501',source:root+'/library/Pages/default.aspx'},
 {id:'medicine',ar:'كلية الطب',en:'Faculty of Medicine',aliases:['كلية الطب','faculty of medicine'],email:'medicine@just.edu.jo',extension:'23781',source:root+'/FacultiesandDepartments/FacultyofMedicine/Pages/Contacts.aspx'},
 {id:'accessibility',ar:'منصة إمكانية الوصول والتعليم الدامج',en:'Accessibility and Inclusive Education',aliases:['التعليم الدامج','امكانية الوصول','accessibility','inclusive education'],email:'accessibility@just.edu.jo',extension:'22466',source:root+'/accessibility/Pages/contact-us.aspx'}
];
