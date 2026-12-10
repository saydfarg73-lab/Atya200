/**
 * ABQARYNO ATTYA — Atya200 Legal Correction & Continuous Learning Log
 * Documents verified corrections, rule adjustments, hallucination quarantines,
 * and human audit approvals without relying on external weights training.
 */

export interface LegalCorrectionEntry {
  id: string;
  issueCategory: string;
  errorDescription: string;
  approvedCorrection: string;
  sourceOfCorrection: string;
  rationale: string;
  reviewDate: string;
  humanApprovalStatus: 'APPROVED_BY_HUMAN_EXPERT' | 'PENDING_REVIEW';
}

export const LEGAL_CORRECTION_LOG: LegalCorrectionEntry[] = [
  {
    id: 'CORR-01',
    issueCategory: 'اختلاق أسماء وصفات',
    errorDescription: 'نسبة توقيع لأمين المخزن (سعيد محمود) ورئيس مجلس الإدارة في المسودة السابقة دون سند في المتن الحرفي.',
    approvedCorrection: 'عزل الأسماء غير الواردة تمامًا في المستندات الأصلية وتصنيفها كـ UNGROUNDED_PERSON_NAME.',
    sourceOfCorrection: 'مطابقة حرفية لمدخلات المستندات (Doc 1, Doc 2, Doc 3).',
    rationale: 'منع اختلاق الوقائع والأسماء في استشارات الذكاء الاصطناعي القانونية.',
    reviewDate: '2026-12-09',
    humanApprovalStatus: 'APPROVED_BY_HUMAN_EXPERT',
  },
  {
    id: 'CORR-02',
    issueCategory: 'الخلط بين الاستلام المادي والقبول الفني',
    errorDescription: 'تفسير إذن التسليم 882 باعتباره قبولًا نهائيًا وإثباتًا لاستحقاق الثمن.',
    approvedCorrection: 'الالتزام بحرفية عبارة «لحين الفحص والمراجعة الفنية» وفصل الاستلام المادي عن القبول الفني والاعتماد المالي.',
    sourceOfCorrection: 'أحكام قواعد الإثبات وتفسير العقود التجارية.',
    rationale: 'منع القفز الاستنتاجي وتطبيق حارس الاستدلال (Inference Guard).',
    reviewDate: '2026-12-09',
    humanApprovalStatus: 'APPROVED_BY_HUMAN_EXPERT',
  },
  {
    id: 'CORR-03',
    issueCategory: 'التحقق من التوقيع والصفة',
    errorDescription: 'اعتبار signatureVerified المدخل من المستخدم دليلًا مستقلاً على صحة التوقيع.',
    approvedCorrection: 'الفصل بين ادعاء المستخدم وفحص الأصل بصريًا، ووسم الحالة الافتراضية بـ unverified_attribution.',
    sourceOfCorrection: 'قواعد الإثبات في المواد المدنية والتجارية (قانون 25 لسنة 1968).',
    rationale: 'عدم الاكتفاء بالبيانات الوصفية غير المفحوصة.',
    reviewDate: '2026-12-09',
    humanApprovalStatus: 'APPROVED_BY_HUMAN_EXPERT',
  },
  {
    id: 'CORR-04',
    issueCategory: 'بوابة الإطلاق والاتساق',
    errorDescription: 'تمرير التقارير التي تحتوي على مخالفات إسناد دون معالجة فعلية أو عزل.',
    approvedCorrection: 'استحداث مرحلة معالجة وتطهير فعلية للتقرير النهائي ضد نتائج مدقق الاختلاق، ومنع الإطلاق (releaseAllowed = false) عند وجود مخالفة جوهرية.',
    sourceOfCorrection: 'دستور التصميم والهندسة البرمجية الآمنة (SecureCoder & Frontend Design).',
    rationale: 'ضمان عدم تسرب أي جملة مختلقة أو محظورة إلى المخرج النهائي للمستخدم.',
    reviewDate: '2026-12-09',
    humanApprovalStatus: 'APPROVED_BY_HUMAN_EXPERT',
  },
];
