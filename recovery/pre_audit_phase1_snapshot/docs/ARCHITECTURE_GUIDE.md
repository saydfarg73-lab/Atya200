# دليل البنية المعمارية — ABQARYNO ATTYA (عقل المستشار عطية)

## المبدأ الأعلى الحاكم
الحقيقة أولًا، ثم القانون، ثم الاستشارة المنضبطة.

## الوحدات العقلية الـ16 وتدفق البيانات المنظم

تتبادل الوحدات بيانات مهيكلة (`ConsultationPipelineTrace`) عبر 14 خطوة معالجة متتالية:

1. **Case Understanding Engine (`src/legal/engines/intakeAndFacts.ts`)**: فهرسة المستندات، استخراج الروابط القانونية، حصر طلبات الأطراف، وصياغة المسائل القانونية الأولية.
2. **Evidence Matrix (`src/legal/engines/intakeAndFacts.ts`)**: تقييم حجية كل مستند (حاسم، معزز مقيد، ضعيف، موقوف الحجية، غير محقق) وتحديد ما يثبته وما لا يثبته.
3. **Fact Ledger (`src/legal/engines/intakeAndFacts.ts`)**: تصنيف الوقائع إلى: `proven` (ثابتة)، `claimed` (مدعاة)، `disputed` (متنازع عليها)، `unknown` (غير معلومة).
4. **Timeline Reconstruction (`src/legal/engines/intakeAndFacts.ts`)**: بناء الخط الزمني للأحداث المؤرخة وكشف التناقضات الزمنية (مثل مستند تسليم سابق على تاريخ العقد).
5. **Party Position Register (`src/legal/engines/intakeAndFacts.ts`)**: تسجيل مستقل لرواية وطلبات ودفوع كل طرف واستخلاص أقوى الدفوع المضادة ضد الموكل.
6. **Inference Guard (`src/legal/engines/truthAndAdversarial.ts`)**: حارس الاستدلال الإلزامي لتطبيق القواعد التسع (منع اعتبار ادعاء الخصم واقعة ثابتة، الإنكار لا يثبت العكس، غياب الدليل لا يثبت عدم الوقوع، التسليم المادي ≠ القبول التعاقدي، استلام المستند ≠ سلطة التمثيل، صفة الموظف ≠ سلطة التعاقد، إنكار المحرر ≠ ثبوت التزوير، منع الاختلاق، التشابه الدلالي ≠ تحقق المصدر).
7. **Contradiction Detector (`src/legal/engines/truthAndAdversarial.ts`)**: كشف التعارضات المالية والتاريخية والتفويضية وتناقض الروايات مع المستندات.
8. **Alternative Hypotheses Engine (`src/legal/engines/truthAndAdversarial.ts`)**: بناء واختبار فرضية الموكل، وفرضية الخصم، وفرضية النقص الثبوتي.
9. **Egyptian Legal Research Engine (`src/legal/engines/lawAndProcedure.ts`)**: ربط النزاع بمدونة التشريعات المصرية مع التحقق من السريان الزمني (`incidentDate`) والنصاب القيمي/الإثباتي الساري وقت الواقعة، ورفض أي نص غير متحقق أو مختلق.
10. **Cassation Verification Engine (`src/legal/engines/lawAndProcedure.ts`)**: مطابقة المبادئ المستقرة لمحكمة النقض المصرية وحظر أرقام الطعون الخارجية غير المتحققة أو المختلقة.
11. **Legal Qualification Engine (`src/legal/engines/lawAndProcedure.ts`)**: التكييف القانوني الصحيح وبيان أسباب استبعاد التكييفات البديلة الخاطئة.
12. **Procedural Review Engine (`src/legal/engines/lawAndProcedure.ts`)**: فحص الاختصاص النوعي والقيمي (بمراعاة تعديل القانون 191 لسنة 2020) والمحلي، والصفة، والمصلحة، والتقادم، والإعذار الرسمي.
13. **Legal Reasoning Engine (`src/legal/engines/reasoningAndGates.ts`)**: صياغة القياس المنطقي القانوني وتفعيل الامتناع الإلزامي (`abstentionRequired`) عند غياب الأدلة الكافية.
14. **Consistency Validator (`src/legal/engines/reasoningAndGates.ts`)**: تدقيق اتساق النتيجة مع سجل الوقائع وقيود حارس الاستدلال والمراجع المتحققة.
15. **Arabic Legal Quality Gate (`src/legal/engines/reasoningAndGates.ts`)**: مراجعة المصطلحات القانونية العربية ومنع العبارات القطعية المخالفة لحدود الرأي المهني.
16. **Professional Responsibility Guard (`src/legal/engines/reasoningAndGates.ts`)**: ضمان الالتزام بأمانة المحامي، حصر المستندات الناقصة، وإبقاء بوابة النشر العام والخاص مغلقة (`FAIL_CLOSED_INTERNAL_ONLY`).
