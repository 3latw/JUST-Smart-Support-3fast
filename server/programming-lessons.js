// Small local bilingual reference lessons for basic educational questions.
// No student code is executed, and no generated facts are presented as verified.
const lessons=[
 {id:'cpp-pointer',match:/\bpointers?\b|بوينتر|مؤشر|الموشر|المؤشر/i,exclude:/pointers? arithmetic|pointer to pointer|function pointer|smart pointer|double pointer|مؤشر.{0,12}مؤشر|حساب المؤشرات|الفرق|versus|\bvs\b|comparison/i,
  ar:'الـ Pointer (المؤشر) متغير يخزّن عنوان متغير آخر في الذاكرة. الرمز & يأخذ العنوان، والرمز * يقرأ أو يعدّل القيمة الموجودة في ذلك العنوان.\n\nمثال C++ كامل (الناتج 20):\n',
  en:'A pointer is a variable that stores a memory address. & obtains the address of a variable; * dereferences the pointer to read or modify the value at that address.\n\nComplete C++ example (output: 20):\n',
  code:'#include <iostream>\nint main() {\n    int x = 10;\n    int* p = &x;\n    *p = 20;\n    std::cout << x;\n    return 0;\n}'},
 {id:'cpp-array',match:/\barrays?\b|مصفوف[هة]|مصفوفات/i,exclude:/2d|two dimensional|ثنائي|متعدد|multi.?dimensional|reverse|عكس|sort|ترتيب|pointer|الفرق|search|بحث|bounds/i,
  ar:'المصفوفة Array تخزّن عدة عناصر من نفس النوع، ونوصل لكل عنصر باستخدام الفهرس. أول فهرس في C++ هو 0، وآخر فهرس لمصفوفة حجمها 3 هو 2.\n\nمثال كامل (الناتج 4 7 9):\n',
  en:'An array holds multiple elements of the same type. In C++, indexing starts at 0, so the last valid index of a three-element array is 2.\n\nComplete example (output: 4 7 9):\n',
  code:'#include <iostream>\nint main() {\n    int a[3] = {4, 7, 9};\n    for (int i = 0; i < 3; ++i) {\n        std::cout << a[i] << " ";\n    }\n    return 0;\n}'},
 {id:'cpp-array2d',match:/2d array|two.dimensional array|مصفوف[هة].{0,12}ثنائي|مصفوف[هة].{0,12}بعدين/i,exclude:/reverse|عكس|sort|ترتيب|search|بحث|transpose|ضرب|جمع/i,
  ar:'المصفوفة ثنائية الأبعاد مثل جدول فيه صفوف وأعمدة. نستخدم a[row][col] للوصول لعنصر، ونبدأ الفهارس من صفر.\n\nمثال كامل يطبع 1 2 3 و4 5 6 في صفين:\n',
  en:'A two-dimensional array is a table of rows and columns. Use a[row][col] to access one element; indices start at zero.\n\nComplete example prints 1 2 3 and 4 5 6 on two lines:\n',
  code:'#include <iostream>\nint main() {\n    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};\n    for (int r = 0; r < 2; ++r) {\n        for (int c = 0; c < 3; ++c) std::cout << a[r][c] << " ";\n        std::cout << "\\n";\n    }\n    return 0;\n}'},
 {id:'cpp-stack-queue',match:/\bstack\b.*\bqueue\b|\bqueue\b.*\bstack\b|المكدس.*الطابور|الطابور.*المكدس/i,exclude:/implement|تنفيذ|complexity|تعقيد|pointer|array|linked list|priority queue/i,
  ar:'الـ Stack يعمل بمبدأ LIFO: آخر عنصر يدخل هو أول عنصر يخرج. أما Queue فتعمل بمبدأ FIFO: أول عنصر يدخل هو أول عنصر يخرج.\n\nمثال C++ كامل: نضيف 10 ثم 20؛ المكدس يعطينا 20 والطابور 10. الناتج 20 10.\n',
  en:'A stack uses LIFO (last in, first out). A queue uses FIFO (first in, first out).\n\nComplete C++ example: push 10 and then 20; the stack returns 20 and the queue returns 10. Output: 20 10.\n',
  code:'#include <iostream>\n#include <stack>\n#include <queue>\nint main() {\n    std::stack<int> s;\n    std::queue<int> q;\n    s.push(10); s.push(20);\n    q.push(10); q.push(20);\n    std::cout << s.top() << " " << q.front();\n    return 0;\n}'},
 {id:'cpp-scope',match:/\blocal\b.*\bglobal\b|\bglobal\b.*\blocal\b|(?:متغير|المتغير).{0,20}محلي.{0,30}(?:global|عام|عالمي)|(?:محلي|local).{0,35}(?:global|عام|عالمي)/i,exclude:/static|extern|thread|shadow|scope resolution|المؤشر|pointer|array/i,
  ar:'المتغير المحلي يُعرّف داخل دالة أو كتلة، ولا يمكن استخدامه بالاسم خارج نطاق تعريفه. المتغير العام (global) يُعرّف خارج الدوال، ويمكن الوصول إليه من الدوال التي يكون اسمه مرئياً فيها.\n\nمثال C++ كامل (الناتج 3 2):\n',
  en:'A local variable is declared inside a function or block and its name is limited to that scope. A global variable is declared outside functions and can be accessed where its name is visible.\n\nComplete example (output: 3 2):\n',
  code:'#include <iostream>\nint globalValue = 2;\nint main() {\n    int localValue = 3;\n    std::cout << localValue << " " << globalValue;\n    return 0;\n}'},
 {id:'cpp-function',match:/\bfunctions?\b|الدوال|الدال[هة]|دال[هة]/i,exclude:/pointer|recursive|recursion|استدعاء ذاتي|overload|template|lambda|الفرق/i,
  ar:'الدالة Function جزء من البرنامج ينفّذ مهمة محددة. ممكن تستقبل معاملات وترجع قيمة. نكتب تعريفها ثم نستدعيها بالاسم.\n\nمثال كامل (الناتج 7):\n',
  en:'A function is a named block that performs a task. It may take parameters and return a value. Define the function, then call it by name.\n\nComplete example (output: 7):\n',
  code:'#include <iostream>\nint add(int a, int b) { return a + b; }\nint main() {\n    std::cout << add(3, 4);\n    return 0;\n}'}
];
export function programmingLesson(question,lang){
 const s=String(question).trim();
 // Never replace a submitted code sample/debugging task, exam question, or
 // multiple-topic request with a canned introductory lesson.
 if(s.length>220||/[{};]|\x60\x60\x60|#include|debug|fix (?:this|my)|صحح|خطا|غلط|شو الناتج|what (?:does|is the output)|كم يطبع|حل السؤال|(?:\bwhy\b|ليش|لماذا)/i.test(s))return null;
 const cpp=/C\s*\+\s*\+|cplusplus|سي\s*(?:بلس\s*بلس|\+\s*\+)/i.test(s);
 if(!cpp||!/اشرح|شرح|مثال|معنى|شو|ما هو|ما هي|عرف|explain|what is|what are|example|define/i.test(s))return null;
 const mentioned=lessons.filter(l=>l.match.test(s));
 // A 2D array is a specific array topic, not a second topic.
 const distinct=mentioned.filter(l=>!(l.id==='cpp-array'&&mentioned.some(m=>m.id==='cpp-array2d')));
 if(distinct.length!==1)return null;
 const matches=distinct.filter(l=>!l.exclude.test(s));
 if(matches.length!==1)return null;
 const l=matches[0],ar=lang==='ar'||(lang!=='en'&&/\p{Script=Arabic}/u.test(s));
 return {id:l.id,answer:l[ar?'ar':'en']+'\n'+l.code,code:l.code};
}
