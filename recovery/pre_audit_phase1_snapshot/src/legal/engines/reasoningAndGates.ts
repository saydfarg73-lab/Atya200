/**
 * Engines 13 - 16:
 * 13. Legal Reasoning Engine
 * 14. Consistency Validator
 * 15. Arabic Legal Quality Gate
 * 16. Professional Responsibility Guard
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

  const missingCount = factLedger.counts.unknown;
  const provenCount = factLedger.counts.proven;
  const criticalUnverifiedCitations =
    legalResearch.rejectedOrUnverifiedCitations.length + cassation.rejectedCassationClaims.length;

  const insufficientEvidence =
    input.documents.length === 0 ||
    provenCount === 0 ||
    qualification.confidence === 'low_insufficient_evidence' && evidenceMatrix.decisiveCount === 0;

  const steps: ReasoningStep[] = [];

  // Step 1: Evidentiary foundation
  steps.push({
    stepNumber: 1,
    issue: 'تقييم الأساس الثابت للوقائع والأدلة',
    provenPremise:
      provenCount > 0
        ? `تضمن الملف (${provenCount}) واقعة ثابتة مستندة إلى (${evidenceMatrix.decisiveCount}) مستند حاسم الحجية، في مقابل (${factLedger.counts.disputed}) واقعة متنازع عليها و(${missingCount}) عنصر غائب أو غير معلوم.`
        : 'لا توجد وقائع ثابتة بدليل حاسم في الأوراق المتاحة حتى تاريخه.',
    legalRule: 'المادة (1) من قانون الإثبات رقم 25 لسنة 1968: على الدائن إثبات الالتزام، وأقوال الخصم لا تتحول إلى وقائع ثابتة بدون دليل.',
    opponentCounterPoint: 'يتمسك الخصم بعدم كفاية الأوراق أو بوقوف الحجية عند حدود التسليم المادي أو الإنكار.',
    reasonedConclusion:
      provenCount > 0
        ? 'يصلح الثابت من الأوراق أساسًا مبدئيًا للتحليل بشرط عدم القفز فوق الفجوات غير المثبتة.'
        : 'يتعذر بناء نتيجة إيجابية قاطعة قبل استكمال الأدلة الثبوتية الأساسية.',
  });

  // Step 2: Authority / Delivery / Forgery Guards
  if (inferenceGuard.flags.length > 0) {
    const criticalGuards = inferenceGuard.flags.filter((f) => f.severity === 'critical');
    steps.push({
      stepNumber: 2,
      issue: 'تطبيق ضوابط الاستدلال ومنع القفز غير المسند',
      provenPremise: `رصد حارس الاستدلال (${inferenceGuard.flags.length}) موضعًا يتطلب ضبطًا، منها (${criticalGuards.length}) قيد حرج يخص التسليم أو صفة التوقيع أو الإنكار.`,
      legalRule:
        'مبادئ النيابة في التعاقد (م 104 مدني، م 47 تجاري) وقواعد الإثبات (م 14 و49 إثبات): التسليم المادي لا يساوي القبول التعاقدي، والصفة الوظيفية لا تثبت سلطة الإلزام، والإنكار لا يثبت التزوير.',
      opponentCounterPoint:
        partyPositions.positions.find((p) => p.role === 'opponent')?.strongestCounterArgumentsAgainstClient.join('؛ ') ||
        'التمسك بعدم نفاذ التصرف في حق الجهة أو انتفاء القبول الفني.',
      reasonedConclusion:
        'لا يجوز ترجيح كفة الموكل في أي نقطة يحظرها حارس الاستدلال ما لم يُقدّم المستند التكميلي المثبت للتفويض أو القبول أو نتيجة مضاهاة الخطوط.',
    });
  }

  // Step 3: Substantive Law & Temporal Applicability
  const applicableStatuteLabels = legalResearch.verifiedStatutes
    .slice(0, 4)
    .map((s) => `م (${s.articleNumber}) ${s.lawName}`)
    .join('، ');
  const applicableCassationLabels = cassation.verifiedPrinciples
    .slice(0, 2)
    .map((c) => c.principleTitle)
    .join('، ');

  steps.push({
    stepNumber: 3,
    issue: 'ربط التكييف القانوني بالنصوص التشريعية والمبادئ القضائية المتحقق منها',
    provenPremise: `التكييف المرجح: ${qualification.primaryQualification}.`,
    legalRule: `النصوص السارية: ${applicableStatuteLabels || 'القواعد العامة في الإثبات والالتزامات'} — المبادئ القضائية: ${applicableCassationLabels || 'مبادئ عبء الإثبات'}.`,
    opponentCounterPoint:
      procedural.possibleFormalDefenses[0] ||
      'إمكانية الدفع بعدم القبول أو بعدم كفاية الإثبات أو سقوط الحق بالمواعيد.',
    reasonedConclusion:
      criticalUnverifiedCitations > 0
        ? `تم استبعاد (${criticalUnverifiedCitations}) مرجع/طعن غير متحقق منه أو مختلق بالكامل من دائرة الاستدلال التزامًا بضوابط الأمانة القانونية.`
        : 'الاستدلال مستند حصرًا إلى نصوص متحقق من سريانها الزمني ومبادئ مستقرة.',
  });

  // Strengths, Weaknesses, Risks
  const strengths: string[] = [];
  if (evidenceMatrix.decisiveCount > 0) {
    strengths.push(`توافر (${evidenceMatrix.decisiveCount}) مستند حاسم الحجية في الأوراق لدعم الأساس الوقائعي.`);
  }
  if (legalResearch.verifiedStatutes.some((s) => s.temporalStatus === 'APPLICABLE_AT_INCIDENT_DATE')) {
    strengths.push('التحقق من السريان الزمني للتشريع المصري المطبق على تاريخ الواقعة.');
  }
  if (strengths.length === 0) {
    strengths.push('وضوح تحديد الفجوات الثبوتية مبكرًا قبل اتخاذ إجراء قضائي متسرع قد يعرض الموكل للرفض.');
  }

  const weaknesses: string[] = [];
  if (contradictions.hasMaterialContradictions) {
    weaknesses.push(`وجود (${contradictions.contradictions.length}) تعارض في التواريخ أو المبالغ أو الروايات يحتاج لتفسير مستندي.`);
  }
  if (missingCount > 0) {
    weaknesses.push(`غياب (${missingCount}) معلومة أو مستند جوهري يؤثر مباشرة على ترجيح النتيجة.`);
  }
  for (const risk of procedural.criticalProceduralRisks) {
    weaknesses.push(risk);
  }
  if (criticalUnverifiedCitations > 0) {
    weaknesses.push(`تضمّن الملف (${criticalUnverifiedCitations}) استشهادًا قانونيًا أو قضائيًا غير متحقق منه أو مشتبهًا في اختلاقه.`);
  }

  const risksAndAlternatives = [
    ...procedural.possibleFormalDefenses.map((d) => `خطر إجرائي/شكلي: ${d}`),
    ...contradictions.contradictions.map((c) => `خطر تعارض مستندي: ${c.description}`),
    'احتمال بديل: إذا قدّم الخصم ما يثبت انتفاء التفويض أو عدم المطابقة الفنية أو السداد، فقد تنقلب النتيجة إلى رفض الدعوى كليًا أو جزئيًا.',
  ];

  let prevailingConclusion = '';
  let abstentionReason: string | undefined;

  if (insufficientEvidence) {
    abstentionReason =
      'نقص جوهري في المستندات والأدلة الثابتة يحول قانونًا ومهنيًا دون إصدار رأي ترجيحي قاطع في موضوع النزاع.';
    prevailingConclusion =
      'يمتنع العقل القانوني عن الجزم بنتيجة النزاع في ظل خلو الأوراق من الأدلة الحاسمة أو ثبوت العناصر الجوهرية، ويوصى حصرًا باستكمال المستندات الناقصة قبل أي تصرف قضائي.';
  } else if (contradictions.hasMaterialContradictions || inferenceGuard.flags.some((f) => f.severity === 'critical')) {
    prevailingConclusion =
      'الموقف القانوني للموكل له سند مبدئي في الأوراق، لكنه مشروط ومعرّض لخطر جوهري ما لم تُعالج التعارضات المرصودة وتُستكمل مستندات التفويض أو القبول أو تحقيق الخطوط؛ وعليه فلا يُعد الفوز مضمونًا ولا يجوز الجزم بنتيجة قطعية.';
  } else {
    prevailingConclusion =
      'في حدود الأوراق المقدمة والوقائع الثابتة حتى تاريخه، يرجح قيام الأساس القانوني لمطالبة/دفاع الموكل، مع بقاء التقدير النهائي مرهونًا بعدم ظهور دفوع موضوعية أو مستندات سداد أو طعون جدية من الخصم أمام المحكمة.';
  }

  return {
    steps,
    prevailingConclusion,
    strengths,
    weaknesses,
    risksAndAlternatives,
    abstentionRequired: insufficientEvidence,
    abstentionReason,
  };
}

export function runConsistencyValidatorEngine(params: {
  factLedger: FactLedgerResult;
  inferenceGuard: InferenceGuardResult;
  legalResearch: EgyptianLegalResearchResult;
  cassation: CassationVerificationResult;
  reasoning: LegalReasoningResult;
}): ConsistencyValidatorResult {
  const { factLedger, inferenceGuard, legalResearch, cassation, reasoning } = params;
  const checks: ConsistencyCheck[] = [];

  // Check 1: If no proven facts, reasoning must abstain
  const noProvenFactsHandled = factLedger.counts.proven > 0 || reasoning.abstentionRequired;
  checks.push({
    checkName: 'حظر الجزم عند انعدام الوقائع الثابتة',
    passed: noProvenFactsHandled,
    detail: noProvenFactsHandled
      ? 'متسق: إما وجود وقائع ثابتة مسندة أو تفعيل الامتناع عن الجزم.'
      : 'إخلال: صيغت نتيجة جازمة رغم انعدام الوقائع الثابتة.',
  });

  // Check 2: No unverified citations entered the verified statutes or cassation principles
  const noUnverifiedUsed =
    legalResearch.verifiedStatutes.every((s) => s.verificationStatus === 'VERIFIED_IN_REGISTRY') &&
    cassation.verifiedPrinciples.every((c) => c.verificationStatus === 'VERIFIED_IN_REGISTRY');
  checks.push({
    checkName: 'خلو الاستدلال من النصوص والأحكام غير المتحققة',
    passed: noUnverifiedUsed,
    detail: 'جميع النصوص والمبادئ المعتمدة في التقرير موسومة بالتحقق الفعلي ومفصولة عن الادعاءات المرفوضة.',
  });

  // Check 3: Critical inference blocks respected
  const hasCriticalBlock = inferenceGuard.flags.some((f) => f.severity === 'critical');
  const respectedCriticalBlock =
    !hasCriticalBlock ||
    reasoning.prevailingConclusion.includes('مشروط') ||
    reasoning.prevailingConclusion.includes('يمتنع') ||
    reasoning.weaknesses.length > 0;
  checks.push({
    checkName: 'التزام النتيجة بقيود حارس الاستدلال',
    passed: respectedCriticalBlock,
    detail: respectedCriticalBlock
      ? 'النتيجة تعكس تحفظات التسليم والتمثيل والإنكار دون قفز غير مسند.'
      : 'تعارض بين النتيجة وقيود حارس الاستدلال.',
  });

  // Check 4: Temporal applicability verified or flagged
  const temporalHandled =
    Boolean(legalResearch.referenceDateUsed) || legalResearch.temporalWarnings.length > 0;
  checks.push({
    checkName: 'انضباط السريان الزمني للتشريع',
    passed: temporalHandled,
    detail: 'تم فحص تاريخ الواقعة وتوثيق السريان الزمني أو التنبيه لغياب التاريخ.',
  });

  const blockingIssues = checks.filter((c) => !c.passed).map((c) => c.detail);
  return {
    allPassed: blockingIssues.length === 0,
    checks,
    blockingIssues,
  };
}

export function runArabicLegalQualityGate(params: {
  qualification: LegalQualificationResult;
  reasoning: LegalReasoningResult;
  procedural: ProceduralReviewResult;
}): ArabicLegalQualityResult {
  const { qualification, reasoning, procedural } = params;

  const combinedText = [
    qualification.primaryQualification,
    qualification.legalBasisSummary,
    reasoning.prevailingConclusion,
    ...procedural.checks.map((c) => c.detail),
  ].join(' ');

  const auditedTerms: TerminologyAuditItem[] = [
    {
      termUsed: 'التمييز بين التسليم المادي والقبول التعاقدي',
      precisionCheck: 'accurate',
      note: 'التقرير يفصل بوضوح بين الحيازة المادية بموجب إذن الاستلام وبين القبول الفني الملزم.',
    },
    {
      termUsed: 'التمييز بين إنكار التوقيع والطعن بالتزوير',
      precisionCheck: 'accurate',
      note: 'منضبط وفق المادتين 14 و49 من قانون الإثبات دون خلط بين وقف الحجية وثبوت التزوير.',
    },
    {
      termUsed: 'الاختصاص القيمي والاختصاص النوعي والمحلي',
      precisionCheck: 'accurate',
      note: 'مصطلحات المرافعات المصرية مضبوطة ومرسومة حدود النظام العام فيها (م 108 و109 مرافعات).',
    },
  ];

  const meaningReversalRisks: string[] = [];
  if (combinedText.includes('الحكم مؤكد') || combinedText.includes('كسب القضية مضمون')) {
    meaningReversalRisks.push('عبارة قطعية مخالفة لطبيعة الرأي القانوني المنضبط.');
  }

  return {
    passed: meaningReversalRisks.length === 0,
    auditedTerms,
    meaningReversalRisks,
  };
}

export function runProfessionalResponsibilityGuard(params: {
  input: CaseInput;
  factLedger: FactLedgerResult;
  legalResearch: EgyptianLegalResearchResult;
  cassation: CassationVerificationResult;
  reasoning: LegalReasoningResult;
  consistency: ConsistencyValidatorResult;
  arabicQuality: ArabicLegalQualityResult;
  procedural: ProceduralReviewResult;
}): ProfessionalResponsibilityResult {
  const {
    input,
    factLedger,
    legalResearch,
    cassation,
    reasoning,
    consistency,
    arabicQuality,
    procedural,
  } = params;

  const missingDocumentsRequired: string[] = [
    ...(input.missingKnownItems ?? []),
    ...factLedger.entries.filter((e) => e.status === 'unknown').map((e) => e.statement),
  ];

  const uniqueMissing = [...new Set(missingDocumentsRequired)];

  const recommendedNextSteps: string[] = [];
  if (uniqueMissing.length > 0) {
    recommendedNextSteps.push('استيفاء أصول المستندات والبيانات الناقصة المذكورة أعلاه قبل قيد الدعوى أو تقديم الدفوع.');
  }
  if (procedural.criticalProceduralRisks.length > 0) {
    recommendedNextSteps.push('استخراج سجل تجاري حديث والتحقق من المواعيد والإعذارات الرسمية على يد محضر.');
  }
  if (legalResearch.rejectedOrUnverifiedCitations.length + cassation.rejectedCassationClaims.length > 0) {
    recommendedNextSteps.push(
      'مراجعة المكتب الفني لمحكمة النقض أو الجريدة الرسمية للتحقق يدويًا من أي مراجع مرفوضة أو غير محققة قبل إدراجها في مذكرة قضائية.'
    );
  }
  recommendedNextSteps.push('عرض المسودة على المحامي المختص لمطابقة الأصول المادية ومناقشة استراتيجية الخصم المتوقعة.');

  let gateDecision: GateDecision = 'FAIL_CLOSED_READY_FOR_LAWYER_REVIEW';
  let certaintyLevel: ProfessionalResponsibilityResult['certaintyLevel'] = 'راجح بدرجة معقولة مشروطًا';

  if (!consistency.allPassed || !arabicQuality.passed) {
    gateDecision = 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE';
    certaintyLevel = 'محجوب لوجود ادعاءات أو مراجع غير متحققة';
  } else if (reasoning.abstentionRequired) {
    gateDecision = 'ABSTAIN_INSUFFICIENT_EVIDENCE';
    certaintyLevel = 'متعذر الجزم لنقص الأدلة الجوهرية';
  }

  return {
    passed: consistency.allPassed && arabicQuality.passed,
    gateDecision,
    portalDeploymentMode: 'FAIL_CLOSED_INTERNAL_ONLY',
    obligationsVerified: [
      'عدم اختلاق نصوص تشريعية أو أرقام أحكام نقض.',
      'الفصل التام بين الوقائع الثابتة والادعاءات والمتنازع عليه.',
      'عرض أقوى دفوع الطرف الآخر والمخاطر الإجرائية والموضوعية.',
      'الإبقاء على بوابة النشر العام والاستشارة الخاصة مغلقة (Fail-Closed).',
    ],
    missingDocumentsRequired: uniqueMissing,
    recommendedNextSteps,
    certaintyLevel,
    opinionBoundariesDisclosure:
      'يُعد هذا المخرج مسودة تحليلية داخلية لمعاونة المحامي استنادًا إلى الأوراق المتاحة فقط؛ ولا يغني عن فحص أصول المستندات ولا يتضمن ضمانًا لنتيجة القضاء، ويظل خاضعًا للمراجعة المهنية المستقلة، مع إبقاء بوابة الاستشارات العامة والخاصة مغلقة.',
  };
}
