/**
 * Verified Egyptian Statutory & Settled Cassation Corpus
 *
 * Strictly grounded against actual Egyptian legislation and settled Cassation doctrines.
 * Any citation NOT found in this registry—or temporally inapplicable to the incident date—
 * is explicitly flagged as UNVERIFIED or FABRICATION_DETECTED and blocked from reasoning.
 */

import type { CitationVerificationStatus } from '../types';

export interface StatutoryCorpusRecord {
  id: string;
  lawName: string;
  lawNumber: string;
  articleNumber: string;
  enactedDate: string;
  effectiveDate: string;
  summaryText: string;
  amendmentNotes?: string;
  topics: string[];
  applicableThresholds?: Array<{
    fromDate: string;
    toDate?: string;
    rule: string;
  }>;
  maxKnownArticleInLaw: number;
}

export interface CassationCorpusRecord {
  id: string;
  chamber: string;
  principleTitle: string;
  principleSummary: string;
  factualContext: string;
  topics: string[];
  verificationNote: string;
}

export const EGYPTIAN_STATUTORY_CORPUS: StatutoryCorpusRecord[] = [
  {
    id: 'civ_131_1948_art_89',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '89',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'يتم العقد بمجرد أن يتبادل طرفان التعبير عن إرادتين متطابقتين، مع مراعاة ما يقرره القانون فوق ذلك من أوضاع معينة لانعقاد العقد.',
    topics: ['contract', 'formation', 'acceptance', 'delivery_vs_acceptance'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_104',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '104',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'إذا تم العقد بطريق النيابة، كان شخص النائب لا شخص الأصيل هو محل الاعتبار عند النظر في عيوب الإرادة، على أن أثر العقد لا ينصرف إلى الأصيل إلا إذا تصرف النائب في حدود نيابته وباسم الأصيل (م 104 - 106 مدني).',
    topics: ['agency', 'representation', 'authority', 'employee_signature'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_147',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '147',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'العقد شريعة المتعاقدين، فلا يجوز نقضه ولا تعديله إلا باتفاق الطرفين أو للأسباب التي يقررها القانون.',
    topics: ['contract', 'binding_force', 'commercial', 'supply'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_148',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '148',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'يجب تنفيذ العقد طبقًا لما اشتمل عليه وبطريقة تتفق مع ما يوجبه حسن النية.',
    topics: ['contract', 'good_faith', 'performance'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_157',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '157',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'في العقود الملزمة للجانبين، إذا لم يوف أحد المتعاقدين بالتزامه جاز للمتعاقد الآخر بعد إعذاره المدين أن يطالب بتنفيذ العقد أو بفسخه مع التعويض في الحالتين إن كان له مقتضى.',
    topics: ['contract', 'rescission', 'breach', 'notice'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_161',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '161',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'في العقود الملزمة للجانبين إذا كانت الالتزامات المتقابلة مستحقة الوفاء، جاز لكل من المتعاقدين أن يمتنع عن تنفيذ التزامه إذا لم يقم المتعاقد الآخر بتنفيذ ما التزم به (الدفع بعدم التنفيذ).',
    topics: ['contract', 'non_performance_defense', 'breach'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_163',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '163',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'كل خطأ سبب ضررًا للغير يلزم من ارتكبه بالتعويض.',
    topics: ['tort', 'damages', 'liability'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_215',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '215',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'إذا استحال على المدين أن ينفذ الالتزام عينًا حكم عليه بالتعويض لعدم الوفاء بالتزامه، ما لم يثبت أن استحالة التنفيذ قد نشأت عن سبب أجنبي لا يد له فيه.',
    topics: ['contract', 'damages', 'breach'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_374',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '374',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'يتقادم الالتزام بانقضاء خمس عشرة سنة فيما عدا الحالات التي ورد عنها نص خاص في القانون.',
    topics: ['limitation', 'civil_prescription'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'civ_131_1948_art_452',
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '452',
    enactedDate: '1948-07-16',
    effectiveDate: '1949-10-15',
    summaryText: 'تسقط بالتقادم دعوى ضمان العيب بانقضاء سنة من وقت تسليم المبيع ولو لم يكشف المشتري العيب إلا بعد ذلك، ما لم يقبل البائع أن يلتزم بالضمان لمدة أطول أو يتعمد إخفاء العيب غشًا منه.',
    topics: ['sale', 'defect', 'limitation', 'delivery_vs_acceptance'],
    maxKnownArticleInLaw: 1149,
  },
  {
    id: 'evid_25_1968_art_1',
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '1',
    enactedDate: '1968-05-30',
    effectiveDate: '1968-06-20',
    summaryText: 'على الدائن إثبات الالتزام، وعلى المدين إثبات التخلص منه.',
    topics: ['evidence', 'burden_of_proof', 'all'],
    maxKnownArticleInLaw: 147,
  },
  {
    id: 'evid_25_1968_art_14',
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '14',
    enactedDate: '1968-05-30',
    effectiveDate: '1968-06-20',
    summaryText: 'يعتبر المحرر العرفي صادرًا ممن وقعه ما لم ينكر صراحة ما هو منسوب إليه من خط أو إمضاء أو ختم أو بصمة. ولا يغني مجرد الإنكار عن تحقيق الخطوط، كما لا يثبت الإنكار وحده وقوع التزوير.',
    topics: ['evidence', 'private_instrument', 'denial', 'forgery'],
    maxKnownArticleInLaw: 147,
  },
  {
    id: 'evid_25_1968_art_15',
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '15',
    enactedDate: '1968-05-30',
    effectiveDate: '1968-06-20',
    summaryText: 'لا يكون المحرر العرفي حجة على الغير في تاريخه إلا منذ أن يكون له تاريخ ثابت.',
    topics: ['evidence', 'fixed_date', 'third_party'],
    maxKnownArticleInLaw: 147,
  },
  {
    id: 'evid_25_1968_art_49',
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '49',
    enactedDate: '1968-05-30',
    effectiveDate: '1968-06-20',
    summaryText: 'يكون الادعاء بالتزوير في أية حالة تكون عليها الدعوى بتقرير في قلم الكتاب وتحديد مواضع التزوير المدعاة وإجراءات تحقيقه؛ ومجرد التشكيك أو الإنكار المرسل لا يُعد ادعاءً بالتزوير.',
    topics: ['evidence', 'forgery', 'denial'],
    maxKnownArticleInLaw: 147,
  },
  {
    id: 'evid_25_1968_art_60',
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '60',
    enactedDate: '1968-05-30',
    effectiveDate: '1968-06-20',
    summaryText: 'في غير المواد التجارية إذا كان التصرف القانوني تزيد قيمته على النصاب المقرر قانونًا أو كان غير محدد القيمة، فلا تجوز شهادة الشهود في إثبات وجوده أو انقضائه ما لم يوجد اتفاق أو نص يقضي بغير ذلك.',
    amendmentNotes: 'عدّل النصاب بالقانون 23 لسنة 1992 (100 جنيه)، ثم القانون 18 لسنة 1999 (500 جنيه)، ثم القانون 76 لسنة 2007 (1000 جنيه). يُطبق النصاب الساري وقت نشوء التصرف القانوني.',
    applicableThresholds: [
      { fromDate: '1968-06-20', toDate: '1992-09-30', rule: 'نصاب الإثبات بالبينة 20 جنيهًا' },
      { fromDate: '1992-10-01', toDate: '1999-05-24', rule: 'نصاب الإثبات بالبينة 100 جنيه بموجب القانون 23 لسنة 1992' },
      { fromDate: '1999-05-25', toDate: '2007-09-30', rule: 'نصاب الإثبات بالبينة 500 جنيه بموجب القانون 18 لسنة 1999' },
      { fromDate: '2007-10-01', rule: 'نصاب الإثبات بالبينة 1000 جنيه بموجب القانون 76 لسنة 2007' },
    ],
    topics: ['evidence', 'witness_limit', 'temporal_applicability'],
    maxKnownArticleInLaw: 147,
  },
  {
    id: 'proc_13_1968_art_3',
    lawName: 'قانون المرافعات المدنية والتجارية',
    lawNumber: '13 لسنة 1968',
    articleNumber: '3',
    enactedDate: '1968-05-07',
    effectiveDate: '1968-11-10',
    summaryText: 'لا تقبل أي دعوى كما لا يقبل أي طلب أو دفع استنادًا لأحكام هذا القانون أو أي قانون آخر، لا يكون لصاحبه فيها مصلحة شخصية ومباشرة وقائمة يقرها القانون.',
    topics: ['procedural', 'interest', 'standing', 'admissibility'],
    maxKnownArticleInLaw: 511,
  },
  {
    id: 'proc_13_1968_art_47',
    lawName: 'قانون المرافعات المدنية والتجارية',
    lawNumber: '13 لسنة 1968',
    articleNumber: '47',
    enactedDate: '1968-05-07',
    effectiveDate: '1968-11-10',
    summaryText: 'تختص المحكمة الابتدائية بالحكم ابتدائيًا في جميع الدعاوى المدنية والتجارية التي ليست من اختصاص محكمة المواد الجزئية (المحدد نصابها القيمي بموجب المادة 42 وتعديلاتها).',
    amendmentNotes: 'عدّل نصاب المحكمة الجزئية في المادة 42 بالقانون 76 لسنة 2007 (40 ألف جنيه) ثم بالقانون 191 لسنة 2020 (100 ألف جنيه اعتبارًا من 1 أكتوبر 2020).',
    applicableThresholds: [
      { fromDate: '2007-10-01', toDate: '2020-09-30', rule: 'نصاب المحكمة الجزئية حتى 40,000 جنيه، وما زاد للمحكمة الابتدائية' },
      { fromDate: '2020-10-01', rule: 'نصاب المحكمة الجزئية حتى 100,000 جنيه بموجب القانون 191 لسنة 2020، وما زاد للمحكمة الابتدائية' },
    ],
    topics: ['procedural', 'jurisdiction', 'value_jurisdiction', 'temporal_applicability'],
    maxKnownArticleInLaw: 511,
  },
  {
    id: 'proc_13_1968_art_49',
    lawName: 'قانون المرافعات المدنية والتجارية',
    lawNumber: '13 لسنة 1968',
    articleNumber: '49',
    enactedDate: '1968-05-07',
    effectiveDate: '1968-11-10',
    summaryText: 'يكون الاختصاص للمحكمة التي يقع في دائرتها موطن المدعى عليه ما لم ينص القانون على خلاف ذلك، وفي المواد التجارية يجوز رفع الدعوى أمام محكمة موطن المدعى عليه أو المحكمة التي تم الاتفاق ونفذ كله أو بعضه في دائرتها (م 55 مرافعات).',
    topics: ['procedural', 'territorial_jurisdiction'],
    maxKnownArticleInLaw: 511,
  },
  {
    id: 'proc_13_1968_art_115',
    lawName: 'قانون المرافعات المدنية والتجارية',
    lawNumber: '13 لسنة 1968',
    articleNumber: '115',
    enactedDate: '1968-05-07',
    effectiveDate: '1968-11-10',
    summaryText: 'الدفع بعدم قبول الدعوى يجوز إبداؤه في أية حالة كانت عليها، وإذا رأت المحكمة أن الدفع بعدم قبول الدعوى لانتفاء صفة المدعى عليه قائم على أساس أجلت الدعوى لإعلان ذي الصفة.',
    topics: ['procedural', 'standing', 'admissibility'],
    maxKnownArticleInLaw: 511,
  },
  {
    id: 'comm_17_1999_art_47',
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '47',
    enactedDate: '1999-05-17',
    effectiveDate: '1999-10-01',
    summaryText: 'تنظم أحكام التجارة حدود نيابة الممثل التجاري والتزامات التاجر؛ ولا يلزم التوقيع الشخصي للممثل القانوني إلا في حدود الصلاحيات الثابتة بالسجل التجاري أو سند التفويض، ولا تكفي الصفة الوظيفية العامة لإلزام الشركة بتصرفات خارجة عن التفويض.',
    topics: ['commercial', 'authority', 'employee_signature', 'representation'],
    maxKnownArticleInLaw: 772,
  },
  {
    id: 'comm_17_1999_art_68',
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '68',
    enactedDate: '1999-05-17',
    effectiveDate: '1999-10-01',
    summaryText: 'تتقادم الدعاوى الناشئة عن التزامات التجار قبل بعضهم البعض والمتعلقة بمعاملاتهم التجارية بمضي سبع سنوات من تاريخ حلول ميعاد الوفاء بالالتزام ما لم ينص القانون على مدة أقصر.',
    topics: ['commercial', 'limitation'],
    maxKnownArticleInLaw: 772,
  },
  {
    id: 'comm_17_1999_art_100',
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '100',
    enactedDate: '1999-05-17',
    effectiveDate: '1999-10-01',
    summaryText: 'فيما عدا الحالات التي يوجب فيها القانون الإثبات بالكتابة في المواد التجارية، يجوز إثبات الالتزامات التجارية أيا كانت قيمتها بكافة طرق الإثبات ما لم ينص القانون على غير ذلك.',
    topics: ['commercial', 'evidence'],
    maxKnownArticleInLaw: 772,
  },
  {
    id: 'comm_17_1999_art_137',
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '137',
    enactedDate: '1999-05-17',
    effectiveDate: '1999-10-01',
    summaryText: 'على المشتري في البيوع التجارية فحص المبيع فور تسلمه وفقًا للمألوف في التعامل، وإخطار البائع بأي عيب أو نقص في المواصفات خلال الميعاد القانوني، على أن التسليم المادي وحده لا يسقط حق الفحص أو يقطع بالقبول النهائي إذا كان مقترنًا بالتحفظ أو مشروطًا بالفحص الفني.',
    topics: ['commercial', 'delivery_vs_acceptance', 'inspection'],
    maxKnownArticleInLaw: 772,
  },
  {
    id: 'labor_12_2003_art_70',
    lawName: 'قانون العمل المصري',
    lawNumber: '12 لسنة 2003',
    articleNumber: '70',
    enactedDate: '2003-04-07',
    effectiveDate: '2003-07-07',
    amendmentNotes: 'معدّل بالقانون رقم 180 لسنة 2008 بإحالة النزاع إلى المحكمة العمالية المختصة.',
    summaryText: 'إذا نشأ نزاع فردي في شأن تطبيق أحكام قانون العمل، جاز لكل من العامل وصاحب العمل اللجوء لمكتب العمل للتسوية الودية ثم الإحالة إلى المحكمة العمالية المختصة خلال المواعيد القانونية المقررة.',
    topics: ['labor', 'procedural', 'deadlines'],
    maxKnownArticleInLaw: 257,
  },
  {
    id: 'esign_15_2004_art_14',
    lawName: 'قانون تنظيم التوقيع الإلكتروني',
    lawNumber: '15 لسنة 2004',
    articleNumber: '14',
    enactedDate: '2004-04-21',
    effectiveDate: '2004-04-22',
    summaryText: 'للتوقيع الإلكتروني في نطاق المعاملات المدنية والتجارية والإدارية ذات الحجية المقررة للتوقيعات في أحكام قانون الإثبات، متى روعي في إنشائه وإتمامه الضوابط الفنية المنصوص عليها في القانون ولائحته التنفيذية (المادة 15 و18).',
    topics: ['electronic_record', 'evidence', 'signature'],
    maxKnownArticleInLaw: 29,
  },
];

export const SETTLED_CASSATION_CORPUS: CassationCorpusRecord[] = [
  {
    id: 'cass_settled_burden_of_proof',
    chamber: 'الدوائر المدنية والتجارية — محكمة النقض المصرية',
    principleTitle: 'عبء الإثبات وتمييز الادعاء عن الواقعة الثابتة',
    principleSummary:
      'المقرر في قضاء محكمة النقض أن المدعي هو المكلف قانونًا بإثبات دعواه وتقديم الدليل على ما يدعيه، وأن أقوال الخصوم أو مجرد إنكارهم لا تصلح وحدها دليلًا لإثبات الواقعة أو نفيها ما لم يسندها دليل معتبر في الأوراق.',
    factualContext: 'يُطبق عند تعارض أقوال الخصوم المرسلة مع خلو الأوراق من دليل كتابي أو قرينة معتبرة.',
    topics: ['evidence', 'burden_of_proof', 'denial', 'all'],
    verificationNote: 'مبدأ قضائي مستقر في قضاء النقض المصري — التحقق من رقم الطعن المحدد يتطلب مراجعة موسوعة المكتب الفني متى طُلب رقم طعن معين.',
  },
  {
    id: 'cass_settled_delivery_vs_acceptance',
    chamber: 'الدائرة التجارية والمدنية — محكمة النقض المصرية',
    principleTitle: 'التفريق بين التسليم المادي والقبول التعاقدي النهائي',
    principleSummary:
      'التسليم المادي للشيء أو توقيع أمين المخزن أو الموظف المختص بالاستلام العددي على إذن التسليم لا يفيد بذاته القبول الفني النهائي أو المطابقة للمواصفات أو تعديل شروط التعاقد ما لم يثبت تفويضه بالاعتماد أو تحقق القبول الصريح أو الضمني الجازم.',
    factualContext: 'عقود التوريد والمقاولات واستلام البضائع أو المستندات بإيصالات تسليم مادي.',
    topics: ['delivery_vs_acceptance', 'commercial', 'contract', 'authority'],
    verificationNote: 'مبدأ مستقر؛ ويلزم فحص نصوص العقد وشروط الاستلام الابتدائي والنهائي في أوراق كل دعوى.',
  },
  {
    id: 'cass_settled_authority_representation',
    chamber: 'الدائرة المدنية والتجارية — محكمة النقض المصرية',
    principleTitle: 'سلطة التمثيل والتوقيع الملزم للشخص الاعتباري',
    principleSummary:
      'الشخص الاعتباري لا يُلزم بالتصرفات القانونية إلا إذا صدرت ممن يملك سلطة تمثيله قانونًا وفق عقد التأسيس والسجل التجاري أو بتفويض خاص ثابت؛ ومجرد حمل الشخص لصفة وظيفية أو تسلمه لمستند لا يكفي بذاته لإثبات سلطة التعاقد أو الإقرار أو التنازل.',
    factualContext: 'منازعات الشركات والموظفين الموقعين على محررات أو محاضر استلام أو تسويات.',
    topics: ['authority', 'employee_signature', 'representation', 'commercial'],
    verificationNote: 'مبدأ مستقر مقيد بفحص السجل التجاري أو وجود وكالة ظاهرة توافرت شروطها القانونية.',
  },
  {
    id: 'cass_settled_denial_vs_forgery',
    chamber: 'الدائرة المدنية — محكمة النقض المصرية',
    principleTitle: 'الإنكار المرسل للمحرر العرفي لا يثبت تزويره',
    principleSummary:
      'إنكار التوقيع أو الادعاء بعدم صدور المحرر العرفي يقتصر أثره على وقف حجيته مؤقتًا وإلزام المتمسك به بسلوك طريق تحقيق الخطوط، ولا يثبت بذاته وقوع التزوير الذي يتطلب سلوك طريق الادعاء بالتزوير وإقامة الدليل عليه عبر مصلحة الطب الشرعي أو التحقيق.',
    factualContext: 'الطعن بالإنكار أو التزوير على العقود والإيصالات العرفية.',
    topics: ['forgery', 'denial', 'evidence', 'private_instrument'],
    verificationNote: 'مبدأ مستقر مستمد من المادتين 14 و49 من قانون الإثبات.',
  },
  {
    id: 'cass_settled_temporal_law',
    chamber: 'الدائرة المدنية — محكمة النقض المصرية',
    principleTitle: 'سريان القانون من حيث الزمان وتطبيق القواعد الموضوعية وقت نشوء التصرف',
    principleSummary:
      'العبرة في قواعد الإثبات الموضوعية (كنصاب البينة) وفي تحديد صحة التصرف وآثاره هي بالقانون الساري وقت إبرام التصرف القانوني، بينما تسري قوانين المرافعات المعدلة للاختصاص والإجراءات بأثر فوري على ما لم يُفصل فيه من الدعاوى وفق القواعد الانتقالية المقررة.',
    factualContext: 'القضايا التي تشهد تعديلات تشريعية بين تاريخ الواقعة وتاريخ رفع الدعوى.',
    topics: ['temporal_applicability', 'evidence', 'procedural'],
    verificationNote: 'مبدأ مستقر؛ يتوقف تطبيقه على التحقق من التاريخ الثابت للتصرف وتاريخ قيد الدعوى.',
  },
  {
    id: 'cass_settled_court_qualification',
    chamber: 'الدائرة المدنية — محكمة النقض المصرية',
    principleTitle: 'سلطة التكييف القانوني السليم للوقائع والطلبات',
    principleSummary:
      'العبرة في تكييف الدعوى ليست بالوصف الذي يخلعه الخصوم على طلباتهم، وإنما بحقيقة المقصود من الطلبات والوقائع المعروضة وتطبيق النص القانوني الصحيح عليها دون تغيير لسبب الدعوى أو موضوعها.',
    factualContext: 'إعادة التكييف بين المسؤولية العقدية والتقصيرية أو بين الفسخ والبطلان.',
    topics: ['qualification', 'contract', 'tort', 'all'],
    verificationNote: 'مبدأ مستقر في قضاء النقض المصري.',
  },
];

/**
 * Validates any raw citation string claimed inside documents or user input.
 * Rejects impossible calendar dates (e.g., 30/2), out-of-range article numbers,
 * anachronistic laws enacted after the incident date, and unverified Cassation appeal numbers.
 */
export function verifyClaimedCitation(
  rawCitation: string,
  incidentDate?: string
): {
  status: CitationVerificationStatus;
  matchedStatute?: StatutoryCorpusRecord;
  reason: string;
} {
  const normalized = rawCitation.trim();

  // Check for impossible dates like 30/2 or 31/2 or 31/4 or month > 12
  const dateMatch = normalized.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const year = Number(dateMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `تاريخ غير صحيح منطقيًا أو تقويميًا في المرجع المدعى (${day}/${month}/${year}).`,
      };
    }
    if (month === 2 && day > 29) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `تاريخ مستحيل تقويميًا (${day} فبراير) — قرينة قوية على اختلاق المرجع أو خطأ جوهري.`,
      };
    }
    if ([4, 6, 9, 11].includes(month) && day > 30) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `تاريخ مستحيل تقويميًا (${day}/${month}/${year}) — الشهر لا يتجاوز 30 يومًا.`,
      };
    }
  }

  // Check if it claims a Cassation appeal number (نقض / طعن رقم ...)
  if (/نقض|طعن\s+رقم|جلسة/.test(normalized)) {
    const appealYearMatch = normalized.match(/لسنة\s*(\d+)\s*ق/);
    if (appealYearMatch) {
      const judicialYear = Number(appealYearMatch[1]);
      // Egyptian Court of Cassation judicial year 1 began in 1931 (2026 => ~96ق)
      if (judicialYear < 1 || judicialYear > 97) {
        return {
          status: 'FABRICATION_OR_ANOMALY_DETECTED',
          reason: `رقم السنة القضائية (${judicialYear} ق) خارج النطاق التاريخي الفعلي لمحكمة النقض المصرية (تأسست 1931).`,
        };
      }
    }
    return {
      status: 'UNVERIFIED_EXTERNAL_CLAIM',
      reason: 'رقم الطعن بالنقض المذكور غير موجود في مدونة الأحكام الموثقة محليًا ولا يمكن التحقق من نصه الأصلي وسياقه دون الرجوع إلى مجموعة المكتب الفني الرسمية.',
    };
  }

  // Check statutory article claims: e.g., المادة 147 مدني
  const articleMatch = normalized.match(/الماد[ةه]\s*(\d+)/);
  if (articleMatch) {
    const artNum = articleMatch[1];
    const artInt = Number(artNum);

    const matched = EGYPTIAN_STATUTORY_CORPUS.find((rec) => {
      if (rec.articleNumber !== artNum) return false;
      if (normalized.includes('مدني') && rec.lawNumber.includes('131')) return true;
      if (normalized.includes('إثبات') && rec.lawNumber.includes('25')) return true;
      if (normalized.includes('مرافعات') && rec.lawNumber.includes('13')) return true;
      if (normalized.includes('تجار') && rec.lawNumber.includes('17')) return true;
      if (normalized.includes('عمل') && rec.lawNumber.includes('12')) return true;
      if (normalized.includes('توقيع إلكتروني') && rec.lawNumber.includes('15')) return true;
      return false;
    });

    if (matched) {
      if (incidentDate && matched.effectiveDate > incidentDate) {
        return {
          status: 'TEMPORALLY_INAPPLICABLE',
          matchedStatute: matched,
          reason: `القانون (${matched.lawName} ${matched.lawNumber}) لم يكن نافذًا في تاريخ الواقعة (${incidentDate}) إذ بدأ العمل به في (${matched.effectiveDate}).`,
        };
      }
      return {
        status: 'VERIFIED_IN_REGISTRY',
        matchedStatute: matched,
        reason: `نص متحقق منه في المدونة التشريعية المصرية (${matched.lawName} رقم ${matched.lawNumber}).`,
      };
    }

    // Check absurdly out-of-range article numbers for known laws
    if (normalized.includes('مدني') && artInt > 1149) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في القانون المدني المصري الذي تنتهي مواده عند المادة 1149.`,
      };
    }
    if (normalized.includes('إثبات') && artInt > 147) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون الإثبات المصري رقم 25 لسنة 1968 (الحد الأقصى 147 مادة).`,
      };
    }
    if (normalized.includes('مرافعات') && artInt > 511) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون المرافعات المصري رقم 13 لسنة 1968.`,
      };
    }
    if (normalized.includes('توقيع إلكتروني') && artInt > 29) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون التوقيع الإلكتروني رقم 15 لسنة 2004 (29 مادة فقط).`,
      };
    }
  }

  return {
    status: 'UNVERIFIED_EXTERNAL_CLAIM',
    reason: 'المرجع المذكور لم يثبت التحقق من نصه وسريانه الزمني في المدونة التشريعية الموثقة.',
  };
}
