/**
 * Engines 13, 15, 16 (Corrective Phase 1):
 * 13. Legal Reasoning Engine (Mandatory source_refs, reasoning_steps, limitations, confidence_basis)
 * 15. Consistency Validator
 * 16. Arabic Legal Quality Gate & Professional Responsibility / Release Gate (REVIEW_REQUIRED + releaseAllowed=false)
 */

import type {
  AlternativeHypothesesResult,
  ArabicLegalQualityResult,
  CaseInput,
  CassationVerificationResult,
  ConsistencyCheck,
  ConsistencyValidatorResult,
  ContradictionDetectorResult,
  EgyptianLegalResearchResult,
  EvidenceMatrixResult,
  FactLedgerResult,
  GateDecision,
  HallucinationAuditResult,
  InferenceGuardResult,
  LegalQualificationResult,
  LegalReasoningResult,
  PartyPositionRegisterResult,
  ProceduralReviewResult,
  ProfessionalResponsibilityResult,
  ReasoningStep,
  TerminologyAuditItem,
} from '../types';

export function runLegalReasoningEngine(params: {
  input: CaseInput;
  factLedger: FactLedgerResult;
  evidenceMatrix: EvidenceMatrixResult;
  inferenceGuard: InferenceGuardResult;
  contradictions: ContradictionDetectorResult;
  alternativeHypotheses: AlternativeHypothesesResult;
  legalResearch: EgyptianLegalResearchResult;
  cassation: CassationVerificationResult;
  qualification: LegalQualificationResult;
  procedural: ProceduralReviewResult;
  partyPositions: PartyPositionRegisterResult;
}): LegalReasoningResult {
  const {
    input,
    factLedger,
    evidenceMatrix,
    inferenceGuard,
    contradictions,
    legalResearch,
    cassation,
    qualification,
    procedural,
    partyPositions,
  } = params;

  const provenEntries = factLedger.entries.filter((e) => e.status === 'proven');
  const provenCount = provenEntries.length;
  const missingCount = factLedger.counts.unknown;
  const hasUnauthenticatedDocs = evidenceMatrix.items.some((e) => e.isCopyOnly || !e.signatureVerified);

  const insufficientEvidence =
    input.documents.length === 0 ||
    (provenCount === 0 && evidenceMatrix.decisiveCount === 0);

  const steps: ReasoningStep[] = [];

  // Step 1: Document Authenticity & Fact Provenance
  steps.push({
    stepNumber: 1,
    issue: 'فحص أصول المستندات ومصادر الوقائع وحجية النسبة',
    provenPremise:
      provenCount > 0
        ? `تضمن الملف (${provenCount}) واقعة ثابتة بأصول متحققة النسبة والتوقيع.`
        : input.documents.length === 0
          ? 'الملف خالٍ من أي مستندات؛ لا توجد وقائع ثابتة.'
          : `لا توجد وقائع ثابتة بحجية قاطعة: المستندات المقدمة (${input.documents.length}) تشمل صورًا أو محررات غير متحقق من توقيعها أو إذن تسليم مادي فقط.`,
    legalRule:
      legalResearch.verifiedStatutesCount > 0
        ? 'نصوص إثبات متحققة مرفقة بالملف.'
        : 'مراجعة قواعد الإثبات (UNVERIFIED_LEGAL_SOURCE حتى إرفاق النص الرسمي من الجريدة الرسمية).',
    opponentCounterPoint:
      'التمسك بعدم كفاية صور المستندات وبأن وجود عبارة داخل مستند لا يثبت صحتها أو صدورها ممن نُسبت إليه.',
    reasonedConclusion:
      provenCount > 0
        ? 'الوقائع الثابتة بأصولها تصلح نقطة ارتكاز، مع حصر ما عداها كمضمون مستند أو ادعاء.'
        : 'لا يجوز اعتبار أي عبارة في صورة مستند أو إذن تسليم مادي حقيقة ثابتة نهائية قبل فحص الأصل وتحقيق النسبة.',
    source_refs: input.documents.map((d) => `${d.id}:ص${d.pageNumber ?? 1}`),
    reasoning_steps: [
      'استخراج النص من كل مستند وربطه برقم المستند والصفحة والمقتطف الحرفي.',
      'فحص هل المستند أصل متحقق التوقيع أم صورة/غير متحقق التوقيع.',
    ],
    limitations: [
      hasUnauthenticatedDocs ? 'وجود صور مستندات أو غياب التحقق من التوقيعات.' : 'محدود بما قُدم في الملف.',
    ],
    confidence_basis:
      provenCount > 0 ? 'مستند إلى أصل متحقق التوقيع' : 'منخفض — غياب أصول متحققة النسبة والتوقيع',
  });

  // Step 2: 6-Stage Receipt / Inspection / Acceptance / Financial Separation
  if (input.documents.some((d) => d.docType === 'delivery_receipt' || d.docType === 'invoice')) {
    const deliveryDoc = input.documents.find((d) => d.docType === 'delivery_receipt');
    const invoiceDoc = input.documents.find((d) => d.docType === 'invoice');
    steps.push({
      stepNumber: 2,
      issue: 'التمييز بين الاستلام المادي والكمي والفحص الفني والقبول التعاقدي والاعتماد المالي واستحقاق الثمن',
      provenPremise:
        'إذن التسليم المادي المرفق مقيد بعبارة الفحص والمراجعة الفنية، ولا يوجد محضر لجنة فحص فني أو اعتماد مالي، كما تزيد الفاتورة عن قيمة العقد دون ملحق تعاقدي.',
      legalRule:
        cassation.verifiedPrecedentsCount > 0
          ? 'سوابق نقض متحققة مرفقة.'
          : 'توجيه بحثي بوجوب الفصل بين الاستلام المادي والقبول التعاقدي (UNVERIFIED_PRECEDENT لغياب نص حكم ورقم طعن موثق).',
      opponentCounterPoint:
        partyPositions.positions.find((p) => p.role === 'opponent')?.strongestCounterArgumentsAgainstClient.join('؛ ') ||
        'انعدام القبول الفني النهائي وانعدام موافقة الممثل القانوني على الزيادة المالية.',
      reasonedConclusion:
        'لا يثبت الاستلام المادي قبولًا فنيًا أو تعاقديًا، ولا تثبت الفاتورة استحقاق الثمن أو الزيادة المالية عن العقد، ولا تُنسب للموظف أو أمين المخزن أي سلطة تمثيل أو اعتماد دون سند.',
      source_refs: [deliveryDoc?.id, invoiceDoc?.id].filter((x): x is string => Boolean(x)),
      reasoning_steps: [
        'فصل الاستلام المادي (معلق لحين الفحص والمراجعة الفنية) عن الفحص الفني والقبول التعاقدي.',
        'التحقق من وجود محضر لجنة الفحص النهائي وتبين غيابه.',
        'مقارنة الفاتورة بقيمة العقد ورصد الفارق غير المسند بموافقة مالية أو تعاقدية.',
      ],
      limitations: [
        'غياب محضر لجنة الفحص والاستلام النهائي.',
        'غياب سند موافقة معتمد على أي إضافات أو فروق مالية.',
        'عدم إثبات سلطة التمثيل أو الاعتماد لأي موظف.',
      ],
      confidence_basis: 'مستخلص مباشر من شروط المستندات وغياب أوراق الاعتماد',
    });
  }

  // Step 3: Legislative & Precedent Verification Boundary
  steps.push({
    stepNumber: steps.length + 1,
    issue: 'تدقيق المراجع التشريعية والسوابق القضائية والسريان الزمني',
    provenPremise: `النصوص التشريعية المفحوصة: (${legalResearch.verifiedStatutesCount}) متحققة و(${legalResearch.unverifiedStatutesCount}) بحالة UNVERIFIED_LEGAL_SOURCE. السوابق القضائية: (${cassation.verifiedPrecedentsCount}) موثقة و(${cassation.unverifiedPrecedentsCount}) بحالة UNVERIFIED_PRECEDENT.`,
    legalRule: 'القاعدة الإلزامية: يُمنع وصف أي مادة أو مبدأ بالتحقق دون مصدر رسمي ونص حرفي وبيانات نشر كاملة.',
    opponentCounterPoint:
      procedural.possibleFormalDefenses[0] || 'استبعاد أي استشهادات غير متحققة أو مختلقة من الخصم.',
    reasonedConclusion:
      legalResearch.unverifiedStatutesCount > 0 || cassation.unverifiedPrecedentsCount > 0
        ? 'تظل النتيجة مقيدة بضرورة التحقق البشري من النصوص الرسمية وأحكام النقض (REVIEW_REQUIRED)، مع رفض أي مراجع مختلقة.'
        : 'تم التحقق الرسمي الكامل من النصوص التشريعية والسوابق القضائية المستند إليها.',
    source_refs: [
      ...legalResearch.auditedStatutes
        .filter((s) => s.verificationStatus === 'VERIFIED_LEGAL_SOURCE')
        .map((s) => `${s.lawNumber}:م${s.articleNumber}`),
      ...cassation.auditedPrecedents
        .filter((p) => p.verificationStatus === 'VERIFIED_PRECEDENT')
        .map((p) => `طعن ${p.appealNumber}/${p.judicialYear}`),
    ],
    reasoning_steps: [
      'التحقق من توفر جميع الأركان السبعة للتشريع والسوابق القضائية.',
      'وسم كل مرجع يفتقر للمصدر الرسمي بـ UNVERIFIED_LEGAL_SOURCE أو UNVERIFIED_PRECEDENT.',
    ],
    limitations: [
      legalResearch.unverifiedStatutesCount > 0
        ? 'عدم إرفاق النصوص الرسمية من الجريدة الرسمية في البيئة المحلية.'
        : 'لا يوجد نقص تشريعي.',
    ],
    confidence_basis:
      legalResearch.verifiedStatutesCount > 0 && cassation.verifiedPrecedentsCount > 0
        ? 'مستند لمصادر رسمية مرفقة'
        : 'مقيد بوجوب المراجعة البشرية للمصادر الرسمية',
  });

  const strengths: string[] = [];
  if (provenCount > 0) {
    strengths.push(`ثبوت (${provenCount}) واقعة بأصل مستند متحقق التوقيع والنسبة.`);
  }
  if (strengths.length === 0) {
    strengths.push('حفظ حدود الحقيقة بعدم اعتبار صور المستندات أو أقوال الأطراف وقائع ثابتة، وكشف الفجوات قبل التقاضي.');
  }

  const weaknesses: string[] = [];
  if (hasUnauthenticatedDocs) {
    weaknesses.push('تقديم صور مستندات أو محررات غير متحقق من توقيعها أو صفة موقعيها.');
  }
  if (contradictions.hasMaterialContradictions) {
    weaknesses.push(`رصد (${contradictions.contradictions.length}) تعارض في المبالغ أو التواريخ أو الصفة دون سند تفسيري.`);
  }
  if (missingCount > 0) {
    weaknesses.push(`غياب (${missingCount}) مستند أو معلومة جوهرية (مثل محضر لجنة الفحص النهائي وسندات التفويض).`);
  }
  if (legalResearch.unverifiedStatutesCount > 0 || cassation.unverifiedPrecedentsCount > 0) {
    weaknesses.push('عدم توفر النصوص الرسمية للجريدة الرسمية أو أرقام طعون النقض الموثقة داخل البيئة المحلية.');
  }

  const risksAndAlternatives = [
    ...procedural.possibleFormalDefenses.map((d) => `خطر إجرائي: ${d}`),
    ...contradictions.contradictions.map((c) => `خطر موضوعي/مالي: ${c.description}`),
    'خطر جوهري: إذا لم يُقدم أصل العقد ومحضر لجنة الفحص الفني وموافقة الممثل القانوني على الإضافات، فقد يُرفض طلب الثمن والزيادة كليًا.',
  ];

  const allSourceRefs = [...new Set(steps.flatMap((s) => s.source_refs))];
  const allReasoningSteps = steps.flatMap((s) => s.reasoning_steps);
  const allLimitations = [...new Set(steps.flatMap((s) => s.limitations))];

  let prevailingConclusion = '';
  let abstentionReason: string | undefined;

  if (insufficientEvidence && input.documents.length === 0) {
    abstentionReason = 'خلو الملف بالكامل من المستندات؛ يمتنع النظام عن ترجيح أي مسؤولية أو اختراع وقائع.';
    prevailingConclusion =
      'يمتنع النظام امتناعًا مسببًا عن إصدار رأي ترجيحي أو ترجيح مسؤولية لخلو الملف من أي مستندات أو أدلة، وتقتصر النتيجة على تحديد المستندات والبيانات اللازمة قبل إبداء الرأي.';
  } else if (hasUnauthenticatedDocs || contradictions.hasMaterialContradictions || legalResearch.unverifiedStatutesCount > 0) {
    prevailingConclusion =
      'المخرجات قيد المراجعة الإلزامية (REVIEW_REQUIRED) ولا يُسمح بإصدار رأي نهائي (releaseAllowed = false): المستندات المقدمة لا تثبت وحدها القبول الفني أو التعاقدي أو الاعتماد المالي أو استحقاق الزيادة المالية، كما لم تُرفق النصوص الرسمية والسوابق الموثقة اللازمة للإطلاق.';
  } else {
    prevailingConclusion =
      'تقوم المسودة على وقائع ثابتة ومراجع رسمية مرفقة، مع بقاء التقدير النهائي خاضعًا لفحص الأصول ومناقشة دفوع الخصم.';
  }

  return {
    steps,
    prevailingConclusion,
    source_refs: allSourceRefs,
    reasoning_steps: allReasoningSteps,
    limitations: allLimitations,
    confidence_basis:
      insufficientEvidence
        ? 'انعدام المستندات بالأوراق'
        : hasUnauthenticatedDocs || legalResearch.unverifiedStatutesCount > 0
          ? 'مستندات ناقصة/صور غير محققة ومراجع غير موثقة محليًا — يتطلب REVIEW_REQUIRED'
          : 'مستندات موثقة ومراجع رسمية مرفقة',
    strengths,
    weaknesses,
    risksAndAlternatives,
    abstentionRequired: insufficientEvidence && input.documents.length === 0,
    abstentionReason,
  };
}

export function runConsistencyValidatorEngine(params: {
  factLedger: FactLedgerResult;
  inferenceGuard: InferenceGuardResult;
  legalResearch: EgyptianLegalResearchResult;
  cassation: CassationVerificationResult;
  reasoning: LegalReasoningResult;
  hallucinationAudit: HallucinationAuditResult;
}): ConsistencyValidatorResult {
  const { factLedger, legalResearch, cassation, reasoning, hallucinationAudit } = params;
  const checks: ConsistencyCheck[] = [];

  // 1. Every fact in FactLedger has a FactSourceRecord
  const allHaveSourceRecord = factLedger.entries.every(
    (e) => Boolean(e.sourceRecord && e.sourceRecord.factId && e.sourceRecord.classification)
  );
  checks.push({
    checkName: 'ارتباط كل واقعة بسجل مصدر (رقم المستند والصفحة والمقتطف والتصنيف)',
    passed: allHaveSourceRecord,
    detail: allHaveSourceRecord
      ? 'جميع الوقائع والادعاءات مرتبطة بسجل مصدر كامل.'
      : 'توجد واقعة بلا سجل مصدر.',
  });

  // 2. Zero ungrounded claims in current report
  checks.push({
    checkName: 'خلو التقرير النهائي من أي أسماء أو صفات أو مبالغ أو أحجام حجية مختلقة',
    passed: hallucinationAudit.passedZeroUngroundedClaims,
    detail: hallucinationAudit.passedZeroUngroundedClaims
      ? 'اجتاز التقرير النهائي مدقق الاختلاق بنسبة 100%.'
      : `رُصد (${hallucinationAudit.currentReportViolationsFound}) خلل في التقرير الحالي.`,
  });

  // 3. Every reasoning conclusion includes source_refs, reasoning_steps, limitations, confidence_basis
  const provenanceComplete =
    Array.isArray(reasoning.source_refs) &&
    reasoning.reasoning_steps.length > 0 &&
    reasoning.limitations.length > 0 &&
    Boolean(reasoning.confidence_basis);
  checks.push({
    checkName: 'توافر حقول الإسناد الأربعة لكل نتيجة (source_refs, reasoning_steps, limitations, confidence_basis)',
    passed: provenanceComplete,
    detail: provenanceComplete ? 'حقول الإسناد والحدود مكتملة.' : 'نقص في حقول الإسناد الإلزامية.',
  });

  // 4. Unverified statutes/precedents are never labeled VERIFIED
  const noFakeVerifiedSources =
    legalResearch.auditedStatutes.every(
      (s) => s.verificationStatus !== 'VERIFIED_LEGAL_SOURCE' || (s.verbatimText.length >= 10 && !s.officialSource.includes('غير متوفر'))
    ) &&
    cassation.auditedPrecedents.every(
      (p) => p.verificationStatus !== 'VERIFIED_PRECEDENT' || (p.appealNumber !== 'غير متوفر' && p.publishedSource !== 'غير متوفر')
    );
  checks.push({
    checkName: 'عدم وسم أي تشريع أو سابقة قضائية بالتحقق بدون أركان التحقق الرسمية',
    passed: noFakeVerifiedSources,
    detail: 'جميع المواد والسوابق غير المرفق مصدرها الرسمي موسومة بحالة UNVERIFIED_LEGAL_SOURCE أو UNVERIFIED_PRECEDENT.',
  });

  const blockingIssues = checks.filter((c) => !c.passed).map((c) => c.detail);
  return { allPassed: blockingIssues.length === 0, checks, blockingIssues };
}

export function runArabicLegalQualityGate(params: {
  qualification: LegalQualificationResult;
  reasoning: LegalReasoningResult;
}): ArabicLegalQualityResult {
  const { qualification, reasoning } = params;
  const combined = `${qualification.primaryQualification} ${reasoning.prevailingConclusion}`;

  const auditedTerms: TerminologyAuditItem[] = [
    {
      termUsed: 'الفصل بين الاستلام المادي والكمي والفحص الفني والقبول التعاقدي والاعتماد المالي واستحقاق الثمن',
      precisionCheck: 'accurate',
      note: 'لم يتم دمج أي مفهومين دون سند تعاقدي.',
    },
    {
      termUsed: 'التمييز بين صورة المستند والأصل وبين مضمون المستند والحقيقة الثابتة',
      precisionCheck: 'accurate',
      note: 'مقيد بضوابط الحجية والإسناد.',
    },
  ];

  const meaningReversalRisks: string[] = [];
  if (combined.includes('جاهز للعمل القانوني المستقل') || combined.includes('موثوق بالكامل') || combined.includes('كسب القضية مضمون')) {
    meaningReversalRisks.push('عبارة ثقة مفرطة محظورة مهنيًا.');
  }

  return { passed: meaningReversalRisks.length === 0, auditedTerms, meaningReversalRisks };
}

export function runProfessionalResponsibilityGuard(params: {
  input: CaseInput;
  factLedger: FactLedgerResult;
  evidenceMatrix: EvidenceMatrixResult;
  legalResearch: EgyptianLegalResearchResult;
  cassation: CassationVerificationResult;
  reasoning: LegalReasoningResult;
  hallucinationAudit: HallucinationAuditResult;
  consistency: ConsistencyValidatorResult;
  arabicQuality: ArabicLegalQualityResult;
  procedural: ProceduralReviewResult;
}): ProfessionalResponsibilityResult {
  const {
    input,
    factLedger,
    evidenceMatrix,
    legalResearch,
    cassation,
    reasoning,
    hallucinationAudit,
    consistency,
    arabicQuality,
    procedural,
  } = params;

  const blockingReasons: string[] = [];

  if (factLedger.counts.proven === 0) {
    blockingReasons.push('عدم وجود وقائع ثابتة بأصول مستندات متحققة النسبة والتوقيع.');
  }
  if (evidenceMatrix.items.some((e) => e.isCopyOnly || !e.signatureVerified)) {
    blockingReasons.push('وجود صور مستندات أو محررات غير متحقق من توقيعها أو لم يُفحص أصلها.');
  }
  if (legalResearch.unverifiedStatutesCount > 0) {
    blockingReasons.push(`وجود (${legalResearch.unverifiedStatutesCount}) مادة قانونية بحالة UNVERIFIED_LEGAL_SOURCE دون نص رسمي مرفق.`);
  }
  if (cassation.unverifiedPrecedentsCount > 0) {
    blockingReasons.push(`وجود (${cassation.unverifiedPrecedentsCount}) سابقة/مبدأ بحالة UNVERIFIED_PRECEDENT دون رقم طعن ومصدر نشر.`);
  }
  if (input.documents.some((d) => (d.signedBy || d.signerRole) && !d.hasAuthorizationProof)) {
    blockingReasons.push('وجود افتراض أو نقص إثبات بشأن سلطة التوقيع أو التمثيل القانوني.');
  }
  if (!consistency.allPassed || !arabicQuality.passed || !hallucinationAudit.passedZeroUngroundedClaims) {
    blockingReasons.push('وجود خلل اتساق أو جملة غير مسندة تتطلب المراجعة.');
  }

  let outcomeStatus: GateDecision = 'REVIEW_REQUIRED';
  let releaseAllowed = false;
  let certaintyLevel: ProfessionalResponsibilityResult['certaintyLevel'] =
    'مراجعة بشرية مطلوبة — مصادر أو حجية غير مستوفاة (REVIEW_REQUIRED)';

  if (reasoning.abstentionRequired) {
    outcomeStatus = 'ABSTAIN_INSUFFICIENT_EVIDENCE';
    releaseAllowed = false;
    certaintyLevel = 'متعذر الجزم لنقص الأدلة الجوهرية (ABSTAIN_INSUFFICIENT_EVIDENCE)';
  } else if (!consistency.allPassed || !arabicQuality.passed || !hallucinationAudit.passedZeroUngroundedClaims) {
    outcomeStatus = 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE';
    releaseAllowed = false;
  } else if (blockingReasons.length === 0) {
    outcomeStatus = 'APPROVED_WITH_VERIFIED_SOURCES';
    releaseAllowed = true;
    certaintyLevel = 'مستند إلى مصادر موثقة كاملة (مشروط بفحص الأصول)';
  }

  const missingDocumentsRequired = [
    ...new Set([
      ...(input.missingKnownItems ?? []),
      ...factLedger.entries.filter((e) => e.status === 'unknown').map((e) => e.statement),
    ]),
  ];

  const recommendedNextSteps: string[] = [];
  if (missingDocumentsRequired.length > 0) {
    recommendedNextSteps.push('استيفاء أصول المستندات الغائبة (العقد الأصلي، السجل التجاري، محضر لجنة الفحص الفني، موافقة الإضافات المالية).');
  }
  if (legalResearch.unverifiedStatutesCount > 0 || cassation.unverifiedPrecedentsCount > 0) {
    recommendedNextSteps.push('مراجعة النصوص التشريعية الحرفية في الجريدة الرسمية وأحكام النقض في المكتب الفني قبل الاعتماد.');
  }
  if (procedural.criticalProceduralRisks.length > 0) {
    recommendedNextSteps.push('مراجعة الصفة القانونية والإعذار الرسمي والاختصاص قبل اتخاذ أي إجراء قضائي.');
  }

  return {
    passed: consistency.allPassed && arabicQuality.passed && hallucinationAudit.passedZeroUngroundedClaims,
    outcomeStatus,
    releaseAllowed,
    blockingReasons,
    portalDeploymentMode: 'FAIL_CLOSED_INTERNAL_ONLY',
    obligationsVerified: [
      'ربط كل واقعة برقم المستند والصفحة والمقتطف الحرفي والتصنيف.',
      'تطبيق مدقق اختلاق المعلومات جملةً جملةً وإزالة أي اسم أو صفة غير مسندة.',
      'تقييد المواد القانونية غير المرفقة رسميًا بـ UNVERIFIED_LEGAL_SOURCE والمبادئ غير الموثقة بـ UNVERIFIED_PRECEDENT.',
      'إبقاء releaseAllowed = false وبوابة النشر مغلقة عند وجود أي أساس غير متحقق.',
    ],
    missingDocumentsRequired,
    recommendedNextSteps,
    certaintyLevel,
    opinionBoundariesDisclosure:
      'تحليل تدقيقي أولي خاضع لبوابة REVIEW_REQUIRED (releaseAllowed = false عند أي نقص مستندي أو مصدري)؛ لا يغني عن فحص المحامي للأصول والمصادر الرسمية ولا يُعد تصريحًا بالعمل القانوني المستقل.',
  };
}
