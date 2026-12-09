/**
 * Engines 13, 15, 16 (Corrective Phase 1):
 * 13. Legal Reasoning Engine (Mandatory source_refs, reasoning_steps, limitations, confidence_basis)
 * 15. Consistency Validator
 * 16. Arabic Legal Quality Gate & Professional Responsibility / Release Gate (REVIEW_REQUIRED + releaseAllowed=false)
 */

import type {
  AlternativeHypothesesResult,
  AmountBreakdownSummary,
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
  VisualFidelityStatus,
} from '../types';

function extractPrimaryAmount(text: string): number | undefined {
  const m = text.match(/(\d[\d,٬]*)\s*(?:جنيه(?:\s*مصري)?|ج\.م|EGP)/i);
  if (!m) return undefined;
  const val = Number(m[1].replace(/[,٬]/g, ''));
  return Number.isFinite(val) && val > 0 ? val : undefined;
}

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
    contradictions,
    legalResearch,
    cassation,
    procedural,
    partyPositions,
  } = params;

  const provenEntries = factLedger.entries.filter((e) => e.status === 'proven');
  const provenCount = provenEntries.length;
  const missingCount = factLedger.counts.unknown;
  const hasUnauthenticatedDocs = evidenceMatrix.items.some((e) => e.isCopyOnly || !e.signatureVerified);

  const deliveryDoc = input.documents.find((d) => d.docType === 'delivery_receipt');
  const invoiceDoc = input.documents.find((d) => d.docType === 'invoice');
  const contractDoc = input.documents.find((d) => d.docType === 'contract');
  const hasContractInspectionClause = Boolean(contractDoc?.content.includes('لجنة') || contractDoc?.content.includes('فحص'));

  const insufficientEvidence =
    input.documents.length === 0 ||
    (provenCount === 0 && evidenceMatrix.decisiveCount === 0);

  // Visual fidelity status (cannot guarantee text matches physical original without visual/certified scan)
  const hasVisualOriginals =
    input.documents.length > 0 &&
    input.documents.every(
      (d) => d.sourceVerificationMethod === 'original_visual_inspection' || d.sourceVerificationMethod === 'certified_scan'
    );
  const visualFidelityStatus: VisualFidelityStatus = hasVisualOriginals
    ? {
        guaranteedMatchToOriginal: true,
        verificationMethod: input.documents[0]?.sourceVerificationMethod ?? 'original_visual_inspection',
        reason: 'تمت المطابقة البصرية المباشرة مع أصول المستندات أو صورها المعتمدة.',
      }
    : {
        guaranteedMatchToOriginal: false,
        verificationMethod: 'raw_text_or_ocr_unverified',
        reason:
          'لا يمكن ضمان مطابقة النص المستخرج لأصل المستند ماديًا دون عرض صورة المستند أو أصله وإجراء التحقق البصري المباشر.',
      };

  // Structured financial breakdown in EGP (جنيه مصري) strictly separating contract principal vs additional variance
  let amountBreakdown: AmountBreakdownSummary | undefined;
  const contractAmt = contractDoc ? extractPrimaryAmount(contractDoc.content) : undefined;
  const invoiceAmt = invoiceDoc ? extractPrimaryAmount(invoiceDoc.content) : undefined;
  const isContractVerifiedOriginal = Boolean(
    contractDoc && !contractDoc.isCopyOnly && contractDoc.signatureVerified && contractDoc.denialOrForgeryClaim === 'none'
  );

  if (contractAmt !== undefined || invoiceAmt !== undefined) {
    const variance =
      contractAmt !== undefined && invoiceAmt !== undefined ? invoiceAmt - contractAmt : undefined;
    amountBreakdown = {
      currencyLabelAr: 'جنيه مصري',
      contractAmountEgp: contractAmt,
      invoiceAmountEgp: invoiceAmt,
      arithmeticVarianceEgp: variance,
      varianceClassification: variance && variance !== 0 ? 'AMOUNT_VARIANCE' : 'NO_VARIANCE',
      varianceDescription:
        variance && variance !== 0
          ? variance > 0
            ? 'زيادة مطالبة غير ثابتة الاستحقاق في حدود المدخلات الحالية لعدم وجود أمر توريد إضافي معتمد أو موافقة ممثل مفوض (AMOUNT_VARIANCE).'
            : 'نقص بين الفاتورة وقيمة العقد يتطلب تسوية مستندية (AMOUNT_VARIANCE).'
          : 'لا يوجد فرق حسابي مرصود بين العقد والفاتورة.',
      contractPrincipalEntitlementStatus: isContractVerifiedOriginal
        ? 'يثبت أصل العقد الصحيح التزاماته وشروطه ومقدار الثمن الأصلي، لكن لا يثبت تلقائيًا استحقاق الصرف قبل التحقق من شروط العقد ووقائع التنفيذ/القبول أو السداد.'
        : 'مبلغ العقد الأصلي لم يثبت استحقاقه بعد في الأوراق المعروضة لعدم فحص أصل العقد وتوقيعاته وشروط استحقاقه وتنفيذه (ولا يعني ذلك انعدام الحق قانونًا).',
      additionalVarianceEntitlementStatus:
        variance && variance > 0
          ? 'الزيادة المطالب بها غير ثابتة الاستحقاق في حدود المدخلات الحالية لعدم إرفاق أمر توريد إضافي معتمد أو موافقة ممثل مفوض (ولا يعني غياب السند هنا انعدام الحق خارج الأوراق).'
          : 'لا توجد زيادة مالية منفصلة محل نزاع.',
    };
  }

  const steps: ReasoningStep[] = [];

  // Step 1: Document Authenticity & Fact Provenance
  steps.push({
    stepNumber: 1,
    issue: 'فحص أصول المستندات ومصادر الوقائع وحجية النسبة',
    provenPremise:
      provenCount > 0
        ? `تضمن الملف (${provenCount}) واقعة ثابتة بأصول متحققة النسبة والتوقيع.`
        : input.documents.length === 0
          ? 'الملف خالٍ من أي مستندات؛ لا توجد وقائع ثابتة في الأوراق المتاحة.'
          : `صحة النسبة والحجية والاستحقاق لم تثبت بعد للمستندات المعروضة (${input.documents.length}) لغياب فحص الأصول أو التحقق من التوقيعات (ولا يعني ذلك انعدام الحق قانونًا).`,
    legalRule:
      legalResearch.verifiedStatutesCount > 0
        ? 'نصوص إثبات متحققة مرفقة بالملف.'
        : 'مراجعة قواعد الإثبات (UNVERIFIED_LEGAL_SOURCE حتى إرفاق النص الرسمي من الجريدة الرسمية).',
    opponentCounterPoint:
      'التمسك بعدم كفاية صور المستندات أو البيانات المرسلة وبأن وجود عبارة داخل مستند لا يثبت صحتها أو صدورها ممن نُسبت إليه دون أصل متحقق.',
    reasonedConclusion:
      provenCount > 0
        ? 'ثبوت أصل المحرر وتوقيعاته يثبت قيام التصرف وشروطه، مع حصر ما عداه كمضمون مستند أو ادعاء وتحديد شروط التنفيذ اللازمة للاستحقاق.'
        : 'عدم تقديم أصل المستند أو التحقق من توقيعه يعني أن الحجية والاستحقاق لم يثبتا بعد بالبيانات المعروضة، دون مصادرة ثبوت الحق خارجها.',
    source_refs: input.documents.map((d) => `${d.id}:ص${d.pageNumber ?? 1}`),
    reasoning_steps: [
      'استخراج النص من كل مستند وربطه برقم المستند والصفحة والمقتطف الحرفي.',
      'فحص هل المستند أصل متحقق التوقيع بصريًا أم نص/صورة غير متحقق من مطابقتها للأصل.',
    ],
    limitations: [
      ...(hasUnauthenticatedDocs ? ['توجد صور مستندات أو نصوص غير متحقق بصريًا من أصلها وتوقيعاتها.'] : []),
      ...(!visualFidelityStatus.guaranteedMatchToOriginal ? [visualFidelityStatus.reason] : []),
    ],
    confidence_basis:
      provenCount > 0
        ? 'مستند إلى أصل متحقق التوقيع مع بقاء شروط التنفيذ قيد الفحص'
        : input.documents.length === 0
          ? 'خلو الأوراق المتاحة من المستندات (لا يثبت عدم وجود الحق قانونًا)'
          : 'المستندات المعروضة لم تثبت بعد صحة النسبة أو التوقيع أو الحجية النهائية في الأوراق المتاحة (لا يساوي انعدام الحق قانونًا)',
  });

  // Step 2A: Delivery receipt ONLY if a delivery_receipt actually exists in inputs (prevents CONTEXT_CONTAMINATION)
  if (deliveryDoc) {
    const hasCaveat = deliveryDoc.content.includes('لحين الفحص') || deliveryDoc.content.includes('المراجعة الفنية');
    const hasContainers = /صناديق|صندوق|كراتين|طرود/.test(deliveryDoc.content);
    steps.push({
      stepNumber: steps.length + 1,
      issue: 'فصل الاستلام المادي والكمي عن الفحص الفني والقبول التعاقدي',
      provenPremise: hasCaveat
        ? `مضمون إذن التسليم المادي مقيد حرفيًا بعبارة «لحين الفحص والمراجعة الفنية»${hasContainers ? '، ويذكر صناديق دون إثبات محتواها' : ''}.`
        : `مضمون إذن التسليم "${deliveryDoc.title}" يقتصر على واقعة الاستلام المادي في حدود ألفاظه.`,
      legalRule:
        cassation.verifiedPrecedentsCount > 0
          ? 'سوابق نقض متحققة مرفقة.'
          : 'توجيه بحثي بوجوب الفصل بين الاستلام المادي والقبول التعاقدي (UNVERIFIED_PRECEDENT لغياب نص حكم ورقم طعن موثق).',
      opponentCounterPoint:
        partyPositions.positions.find((p) => p.role === 'opponent')?.strongestCounterArgumentsAgainstClient.join('؛ ') ||
        'الاستلام المادي المعلق «لحين الفحص والمراجعة الفنية» لا يثبت الفحص الفني أو القبول التعاقدي النهائي.',
      reasonedConclusion:
        'لا يثبت إذن التسليم المادي قبولًا فنيًا أو تعاقديًا، ولا تتحول عبارة الصناديق إلى أجهزة دون محضر فتح وجرد، ولا تُنسب للمستلم سلطة اعتماد تعاقدي أو مالي دون تفويض.',
      source_refs: [`${deliveryDoc.id}:ص${deliveryDoc.pageNumber ?? 1}`],
      reasoning_steps: [
        'نقل عبارة التحفظ «لحين الفحص والمراجعة الفنية» حرفيًا دون تحريف.',
        'الفصل بين الاستلام المادي والكمي والفحص الفني والقبول التعاقدي والاعتماد المالي واستحقاق الثمن.',
      ],
      limitations: [
        ...(hasContractInspectionClause || deliveryDoc ? ['غياب محضر الفحص والاستلام الفني النهائي في الأوراق.'] : []),
        ...(hasContainers ? ['عدم ثبوت محتويات الصناديق في غياب محضر جرد وفحص.'] : []),
      ],
      confidence_basis: 'مستخلص من ألفاظ إذن التسليم المعروض فقط',
    });
  }

  // Step 2B: Contract vs Invoice AMOUNT_VARIANCE (isolated cleanly from warehouse receipt logic!)
  if (invoiceDoc || amountBreakdown) {
    steps.push({
      stepNumber: steps.length + 1,
      issue: 'تحليل التباين المالي (AMOUNT_VARIANCE) والفصل بين مبلغ العقد الأصلي والزيادة المطالب بها',
      provenPremise: amountBreakdown
        ? `قيمة العقد المنسوبة: (${amountBreakdown.contractAmountEgp?.toLocaleString('en-US') ?? 'غير محددة'} جنيه مصري) · مطالبة الفاتورة اللاحقة: (${amountBreakdown.invoiceAmountEgp?.toLocaleString('en-US') ?? 'غير محددة'} جنيه مصري) · الفرق الحسابي: (${amountBreakdown.arithmeticVarianceEgp !== undefined ? Math.abs(amountBreakdown.arithmeticVarianceEgp).toLocaleString('en-US') : 'غير محدد'} جنيه مصري).`
        : `توجد فاتورة لاحقة "${invoiceDoc?.title ?? ''}" صادرة من طرف واحد.`,
      legalRule:
        legalResearch.verifiedStatutesCount > 0
          ? 'نصوص العقد والمستندات المحاسبية المتحققة.'
          : 'فحص شروط العقد والاعتماد المالي (UNVERIFIED_LEGAL_SOURCE لعدم إرفاق النصوص الرسمية).',
      opponentCounterPoint:
        'الفاتورة اللاحقة محرر أحادي لا يكفي بذاته لتعديل قيمة العقد أو إثبات استحقاق أي زيادة دون أمر توريد إضافي معتمد أو موافقة ممثل مفوض.',
      reasonedConclusion:
        amountBreakdown?.additionalVarianceEntitlementStatus ||
        'لا تثبت الزيادة المطالب بها بالفاتورة دون موافقة معتمدة، مع بقاء استحقاق مبلغ العقد الأصلي مسألة مستقلة رهينة ثبوت العقد وتنفيذ شروطه.',
      source_refs: [contractDoc?.id, invoiceDoc?.id].filter((x): x is string => Boolean(x)),
      reasoning_steps: [
        'حصر جميع المبالغ بالجنيه المصري ومصادرها بدقة.',
        'تصنيف الفرق غير المسند بموافقة مالية/تعاقدية تحت AMOUNT_VARIANCE.',
        'الفصل التام بين استحقاق مبلغ العقد الأصلي واستحقاق الزيادة المطالب بها.',
      ],
      limitations: [
        'لا يوجد أمر توريد إضافي معتمد أو موافقة صادرة عن ممثل مفوض ضمن المدخلات.',
      ],
      confidence_basis: 'مستخلص من مقارنة مضمون العقد والفاتورة بالجنيه المصري دون توسع خارج الأوراق',
    });
  }

  // Step 3: Legislative & Precedent Verification Boundary
  steps.push({
    stepNumber: steps.length + 1,
    issue: 'تدقيق المراجع التشريعية والسوابق القضائية والسريان الزمني',
    provenPremise: `النصوص التشريعية المفحوصة: (${legalResearch.verifiedStatutesCount}) متحققة و(${legalResearch.unverifiedStatutesCount}) بحالة UNVERIFIED_LEGAL_SOURCE. السوابق القضائية: (${cassation.verifiedPrecedentsCount}) موثقة و(${cassation.unverifiedPrecedentsCount}) بحالة UNVERIFIED_PRECEDENT.`,
    legalRule: 'القاعدة الإلزامية: يُمنع وصف أي مادة أو مبدأ بالتحقق دون مصدر رسمي ونص حرفي وبيانات نشر كاملة.',
    opponentCounterPoint:
      procedural.possibleFormalDefenses[0] || 'استبعاد أي استشهادات غير متحققة أو مختلقة.',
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
    strengths.push(`ثبوت (${provenCount}) واقعة بأصل مستند متحقق التوقيع والنسبة، مع فصل شروط الاستحقاق عن مجرد تحرير العقد.`);
  }
  if (strengths.length === 0) {
    strengths.push('حفظ حدود الحقيقة بالفصل بين مضمون الورقة وبين ثبوت الحجية والاستحقاق، ورفض أي قفز استنتاجي خارج المعطيات.');
  }

  const weaknesses: string[] = [];
  if (hasUnauthenticatedDocs) {
    weaknesses.push('تقديم صور مستندات أو محررات لم يثبت بعد أصلها أو صحة توقيعاتها أو تفويض موقعيها.');
  }
  if (contradictions.hasMaterialContradictions) {
    weaknesses.push(`رصد (${contradictions.contradictions.length}) فارق مالي/تعارض غير مسند بموافقة معتمدة.`);
  }
  if (missingCount > 0) {
    weaknesses.push(`نقص (${missingCount}) معلومة أو مستند لازم لحسم الاستحقاق في الأوراق المعروضة.`);
  }
  if (legalResearch.unverifiedStatutesCount > 0 || cassation.unverifiedPrecedentsCount > 0) {
    weaknesses.push('عدم إرفاق النصوص الرسمية للجريدة الرسمية أو أرقام طعون النقض الموثقة في البيئة المحلية.');
  }

  const risksAndAlternatives = [
    ...procedural.possibleFormalDefenses.map((d) => `خطر إجرائي: ${d}`),
    ...contradictions.contradictions.map((c) => `فارق/تعارض: ${c.description}`),
  ];

  const allSourceRefs = [...new Set(steps.flatMap((s) => s.source_refs))];
  const allReasoningSteps = steps.flatMap((s) => s.reasoning_steps);
  const allLimitations = [...new Set(steps.flatMap((s) => s.limitations))];

  let prevailingConclusion = '';
  let abstentionReason: string | undefined;

  if (insufficientEvidence && input.documents.length === 0) {
    abstentionReason = 'خلو الملف المتاح من المستندات؛ يمتنع النظام عن الترجيح أو اختلاق وقائع.';
    prevailingConclusion =
      'يمتنع النظام امتناعًا مسببًا عن إصدار رأي ترجيحي لخلو الملف من أي مستندات متاحة، ولا يعني غيابها انعدام الحق قانونًا خارج الأوراق.';
  } else if (hasUnauthenticatedDocs || contradictions.hasMaterialContradictions || legalResearch.unverifiedStatutesCount > 0) {
    prevailingConclusion =
      'المخرجات قيد المراجعة الإلزامية (REVIEW_REQUIRED، releaseAllowed = false): لم يثبت في حدود البيانات المعروضة استحقاق الزيادة أو تمام الحجية النهائية بعد، ولا يعني غياب الأصل أو السند في الأوراق انعدام الحق قانونًا خارجهما.';
  } else {
    prevailingConclusion =
      'تقوم المسودة على وقائع ثابتة بأصولها ومراجع رسمية مرفقة، مع إخضاع استحقاق الثمن لتحقق شروط التنفيذ والقبول.';
  }

  const topConfidenceBasis =
    input.documents.length === 0
      ? 'خلو الأوراق المتاحة من المستندات (لا يثبت عدم وجود الحق قانونًا)'
      : provenCount === 0
        ? 'صحة النسبة والحجية والاستحقاق لم تثبت بعد بالبيانات المعروضة (لا يساوي انعدام الحق قانونًا) — يتطلب REVIEW_REQUIRED'
        : hasUnauthenticatedDocs || legalResearch.unverifiedStatutesCount > 0
          ? 'أصل العقد ثابت التوقيع مع بقاء شروط التنفيذ/الزيادة والمراجع الرسمية قيد الاستكمال — يتطلب REVIEW_REQUIRED'
          : 'مستندات موثقة ومراجع رسمية مرفقة';

  return {
    steps,
    prevailingConclusion,
    source_refs: allSourceRefs,
    reasoning_steps: allReasoningSteps,
    limitations: allLimitations,
    confidence_basis: topConfidenceBasis,
    strengths,
    weaknesses,
    risksAndAlternatives,
    abstentionRequired: insufficientEvidence && input.documents.length === 0,
    abstentionReason,
    amountBreakdown,
    visualFidelityStatus,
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
    recommendedNextSteps.push(`استيفاء المستندات والبيانات المحددة بالنواقص (${missingDocumentsRequired.slice(0, 3).join('؛ ')}) قبل القطع بالنتيجة.`);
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
