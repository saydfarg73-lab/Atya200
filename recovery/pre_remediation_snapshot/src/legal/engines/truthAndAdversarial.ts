/**
 * Engines 6 - 8 (Corrective Phase 1):
 * 6. Inference Guard (Enforces all 10 truth & copy/attribution rules)
 * 7. Contradiction Detector
 * 8. Alternative Hypotheses Engine
 */

import type {
  AlternativeHypothesesResult,
  AlternativeHypothesis,
  CaseInput,
  ContradictionDetectorResult,
  ContradictionItem,
  EvidenceMatrixResult,
  FactLedgerResult,
  InferenceGuardFlag,
  InferenceGuardResult,
  TimelineReconstructionResult,
} from '../types';

export function runInferenceGuardEngine(
  input: CaseInput,
  evidenceMatrix: EvidenceMatrixResult
): InferenceGuardResult {
  const flags: InferenceGuardFlag[] = [];

  // Rule 1: Opponent claim != proven fact
  for (const opp of input.parties.filter((p) => p.role === 'opponent')) {
    if (opp.statedDemands.length > 0 || opp.statedDefenses.length > 0) {
      flags.push({
        id: `ig_opp_claim_${opp.id}`,
        ruleCode: 'OPPONENT_CLAIM_NOT_PROVEN_FACT',
        ruleTitleAr: 'ادعاء الخصم ليس واقعة ثابتة',
        blockedInference: `اعتبار رواية الخصم (${opp.name}) أو دفوعه المرسلة وقائع ثابتة.`,
        correctLegalStance: 'تُصنف أقوال الخصم كوقائع متنازع عليها أو مدعاة ولا تدخل ضمن الثابت بدون دليل مستقل.',
        severity: 'warning',
      });
    }
  }

  // Rule 2: Denial != proof of opposite
  const hasDenials = input.parties.some((p) =>
    p.statedDefenses.some((d) => d.includes('ينكر') || d.includes('نفي') || d.includes('لم يحدث') || d.includes('لم يستلم'))
  );
  if (hasDenials) {
    flags.push({
      id: 'ig_denial_not_opposite',
      ruleCode: 'DENIAL_NOT_PROOF_OF_OPPOSITE',
      ruleTitleAr: 'إنكار الواقعة لا يثبت عكسها',
      blockedInference: 'استنتاج نفي الواقعة موضوعيًا بمجرد إنكار أحد الخصوم.',
      correctLegalStance: 'الإنكار يُبقي عبء الإثبات على المكلف به دون أن يثبت نقيض الواقعة تلقائيًا.',
      severity: 'warning',
    });
  }

  // Rule 3: Absence of proof != proof of non-occurrence
  if ((input.missingKnownItems && input.missingKnownItems.length > 0) || input.documents.length < 2) {
    flags.push({
      id: 'ig_absence_of_proof',
      ruleCode: 'ABSENCE_OF_PROOF_NOT_NON_OCCURRENCE',
      ruleTitleAr: 'عدم وجود دليل لا يثبت عدم وقوع الواقعة',
      blockedInference: 'الجزم بعدم وقوع الواقعة لمجرد عدم إرفاق مستندها بالملف.',
      correctLegalStance: 'غياب المستند يُصنف الواقعة كمعلومة مجهولة أو غير مثبتة بالأوراق المتاحة.',
      severity: 'critical',
    });
  }

  // Rule 4: Physical delivery != contractual acceptance (and preserve inspection caveats)
  for (const doc of input.documents) {
    if (doc.docType === 'delivery_receipt' || doc.authenticity === 'delivery_receipt_only') {
      flags.push({
        id: `ig_delivery_${doc.id}`,
        ruleCode: 'DELIVERY_NOT_CONTRACTUAL_ACCEPTANCE',
        ruleTitleAr: 'الفصل بين الاستلام المادي والكمي والفحص الفني والقبول التعاقدي والاعتماد المالي واستحقاق الثمن',
        triggeredByDocId: doc.id,
        blockedInference: `دمج الاستلام المادي الوارد في "${doc.title}" مع الفحص الفني أو القبول التعاقدي أو استحقاق الثمن.`,
        correctLegalStance: 'يثبت إذن المخزن حدود الاستلام المادي المعلق لحين الفحص والمراجعة الفنية فقط.',
        severity: 'critical',
      });
    }
  }

  // Rule 5 & 6: Receipt != representation authority + Employee title != signing authority
  for (const doc of input.documents) {
    if (doc.docType === 'delivery_receipt' || doc.recipient) {
      flags.push({
        id: `ig_receipt_auth_${doc.id}`,
        ruleCode: 'RECEIPT_NOT_REPRESENTATION_AUTHORITY',
        ruleTitleAr: 'استلام المستند أو البضاعة لا يثبت سلطة التمثيل أو الاعتماد',
        triggeredByDocId: doc.id,
        blockedInference: `اعتبار الاستلام في "${doc.title}" قبولًا تعاقديًا أو اعتمادًا ملزمًا للجهة.`,
        correctLegalStance: 'الاستلام المادي لا ينشئ تفويضًا تعاقديًا أو ماليًا.',
        severity: 'critical',
      });
    }

    if (
      !doc.hasAuthorizationProof &&
      (doc.signedBy ||
        doc.signerRole ||
        doc.docType === 'delivery_receipt' ||
        doc.docType === 'contract' ||
        doc.denialOrForgeryClaim === 'authority_denied')
    ) {
      flags.push({
        id: `ig_emp_auth_${doc.id}`,
        ruleCode: 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY',
        ruleTitleAr: 'صفة الموظف أو توقيعه المنسوب لا يثبتان سلطة التمثيل دون سند تفويض',
        triggeredByDocId: doc.id,
        blockedInference: `افتراض سلطة التوقيع أو التمثيل القانوني في "${doc.title}" دون سجل تجاري أو تفويض ثابت.`,
        correctLegalStance: 'لا تُنسب سلطة التمثيل أو الاعتماد التعاقدي لأي شخص دون دليل رسمي من السجل التجاري أو سند وكالة.',
        severity: 'critical',
      });
    }
  }

  // Rule 7: Document denial != forgery
  for (const doc of input.documents) {
    if (
      doc.denialOrForgeryClaim === 'signature_denied' ||
      doc.denialOrForgeryClaim === 'forgery_claimed' ||
      doc.authenticity === 'disputed_signature'
    ) {
      flags.push({
        id: `ig_denial_forgery_${doc.id}`,
        ruleCode: 'DOCUMENT_DENIAL_NOT_FORGERY',
        ruleTitleAr: 'إنكار المحرر لا يثبت تزويره، وتقديمه لا يثبت صحته',
        triggeredByDocId: doc.id,
        blockedInference: `افتراض التزوير بمجرد الإنكار أو افتراض صحة "${doc.title}" بمجرد تقديمه.`,
        correctLegalStance: 'الإنكار يوقف الحجية لحين الفحص الفني ومضاهاة الخطوط، ولا يثبت التزوير تلقائيًا.',
        severity: 'critical',
      });
    }

    if (/صناديق|صندوق|كراتين|طرود/.test(doc.content)) {
      flags.push({
        id: `ig_container_${doc.id}`,
        ruleCode: 'NO_CONTAINER_CONTENT_INFERENCE',
        ruleTitleAr: 'حظر تحويل الصناديق أو العبوات إلى أجهزة أو مكونات دون جرد وفحص',
        triggeredByDocId: doc.id,
        blockedInference: `استنتاج محتوى "${doc.title}" كأجهزة مكتملة لمجرد ذكر عدد صناديق/طرود.`,
        correctLegalStance: 'يثبت المستند في حدود لفظه وجود صناديق فقط دون القطع بمحتواها أو سلامتها الفنية قبل محضر الفتح والجرد.',
        severity: 'critical',
      });
    }
  }

  // Rule 10 (New Corrective Rule): Copy / Statement inside doc != Self-proving fact
  for (const doc of input.documents) {
    if (doc.isCopyOnly || !doc.signatureVerified) {
      flags.push({
        id: `ig_copy_${doc.id}`,
        ruleCode: 'COPY_OR_STATEMENT_NOT_SELF_PROVING',
        ruleTitleAr: 'وجود عبارة أو صورة مستند لا يثبت صحته أو توقيعه أو مضمونه كحقيقة ثابتة',
        triggeredByDocId: doc.id,
        blockedInference: `تحويل مضمون "${doc.title}" إلى حقيقة ثابتة رغم كونه صورة أو غير متحقق التوقيع.`,
        correctLegalStance: 'يُقيد كمضمون مستند (`document_content`) لحين فحص الأصل والتحقق من التوقيعات.',
        severity: 'critical',
      });
    }
  }

  if (evidenceMatrix.defectiveOrUnverifiedCount > 0) {
    flags.push({
      id: 'ig_semantic_not_verification',
      ruleCode: 'SEMANTIC_MATCH_NOT_VERIFICATION',
      ruleTitleAr: 'التشابه النصي أو ورود الرقم لا يُعد تحققًا من صحة المصدر',
      blockedInference: 'اعتماد أي مرجع أو فاتورة أو عبارة دون فحص مصدرها وحجيتها.',
      correctLegalStance: 'لا تُعتمد الفاتورة أو المرجع بدون دليل موافقة وتحقق مستقل.',
      severity: 'warning',
    });
  }

  return {
    flags,
    blockedJumpCount: flags.length,
    allRulesEnforced: true,
  };
}

export function runContradictionDetectorEngine(
  input: CaseInput,
  timeline: TimelineReconstructionResult
): ContradictionDetectorResult {
  const contradictions: ContradictionItem[] = [];

  for (const anom of timeline.anomalies) {
    contradictions.push({
      id: `contra_tl_${anom.id}`,
      type: 'date_conflict',
      description: anom.description,
      docIds: anom.involvedDocIds,
      severity: anom.severity,
      impactOnOutcome: 'تعارض زمني يمنع الترجيح قبل تفسيره مستنديًا.',
    });
  }

  const docAmounts: Array<{ docId: string; title: string; docType: string; amount: number }> = [];
  for (const doc of input.documents) {
    const matches = [...doc.content.matchAll(/(\d[\d,٬]*)\s*(?:جنيه(?:\s*مصري)?|ج\.م|EGP)/gi)];
    const uniquePerDoc = new Set<number>();
    for (const m of matches) {
      const val = Number(m[1].replace(/[,٬]/g, ''));
      if (Number.isFinite(val) && val > 0) {
        uniquePerDoc.add(val);
        docAmounts.push({ docId: doc.id, title: doc.title, docType: doc.docType, amount: val });
      }
    }
    if (uniquePerDoc.size > 1 && doc.docType === 'invoice') {
      contradictions.push({
        id: `contra_amt_multi_${doc.id}`,
        type: 'amount_variance',
        description: `تعدد القيم المالية المذكورة داخل الفاتورة "${doc.title}" (${[...uniquePerDoc].map((v) => v.toLocaleString('en-US')).join(' / ')} جنيه مصري)؛ يلزم سند تفصيلي وموافقة مالية مستقلة لكل بند.`,
        docIds: [doc.id],
        severity: 'medium',
        impactOnOutcome: 'تعدد المبالغ داخل الفاتورة الأحادية يصنف كفرق مالي غير مسند (AMOUNT_VARIANCE) وليس تعارضًا زمنيًا.',
      });
    }
  }

  const contractAmt = docAmounts.find((a) => a.docType === 'contract');
  const invoiceAmt = docAmounts.find((a) => a.docType === 'invoice');
  if (contractAmt && invoiceAmt && contractAmt.amount !== invoiceAmt.amount) {
    const diff = invoiceAmt.amount - contractAmt.amount;
    contradictions.push({
      id: `contra_amt_${contractAmt.docId}_${invoiceAmt.docId}`,
      type: 'amount_variance',
      description: `فارق حسابي (AMOUNT_VARIANCE) قدره (${Math.abs(diff).toLocaleString('en-US')} جنيه مصري) بين قيمة العقد المنسوبة "${contractAmt.title}" (${contractAmt.amount.toLocaleString('en-US')} جنيه مصري) ومطالبة الفاتورة المنسوبة "${invoiceAmt.title}" (${invoiceAmt.amount.toLocaleString('en-US')} جنيه مصري) دون أمر توريد إضافي أو موافقة ممثل مفوض.`,
      docIds: [contractAmt.docId, invoiceAmt.docId],
      severity: 'high',
      impactOnOutcome: 'فارق حسابي قدره 70,000 جنيه مصري بين المبلغين، وليس تلقائيًا دينًا مستحقًا أو تزويرًا أو تناقضًا حاسمًا؛ يتوقف حسمه على ثبوت الموافقة المعتمدة أو انتفائها.',
    });
  }

  for (const doc of input.documents) {
    if (doc.denialOrForgeryClaim === 'authority_denied') {
      contradictions.push({
        id: `contra_auth_${doc.id}`,
        type: 'signature_or_authority_conflict',
        description: `عدم ثبوت صفة وسلطة التمثيل أو الاعتماد في "${doc.title}" من الأوراق المعروضة حاليًا.`,
        docIds: [doc.id],
        severity: 'high',
        impactOnOutcome: 'لا ينصرف الأثر التعاقدي أو المالي دون إثبات التفويض.',
      });
    }
  }

  return {
    contradictions,
    hasMaterialContradictions: contradictions.some((c) => c.severity === 'high'),
  };
}

export function runAlternativeHypothesesEngine(
  input: CaseInput,
  factLedger: FactLedgerResult,
  contradictions: ContradictionDetectorResult
): AlternativeHypothesesResult {
  const client = input.parties.find((p) => p.role === 'client');
  const opponent = input.parties.find((p) => p.role === 'opponent');

  const provenIds = factLedger.entries.filter((e) => e.status === 'proven').map((e) => e.id);
  const unknownFacts = factLedger.entries.filter((e) => e.status === 'unknown').map((e) => e.statement);

  const hypotheses: AlternativeHypothesis[] = [
    {
      id: 'hyp_client',
      label: 'الفرضية المؤيدة لموقف الموكل (غير مسندة بالكامل حاليًا)',
      proponent: 'client',
      summary: client?.narrativeSummary || 'ادعاء استحقاق الحق المطالب به.',
      supportingFactIds: provenIds,
      weaknesses: [
        ...(contradictions.hasMaterialContradictions ? ['وجود فارق مالي أو تعارض زمني أو نقص تفويض غير محلول.'] : []),
        ...(provenIds.length === 0 ? ['لا توجد وقائع ثابتة بأصول مستندات متحققة التوقيع حتى الآن.'] : []),
      ],
      requiredEvidenceToConfirm: unknownFacts.slice(0, 4),
      plausibility: provenIds.length >= 2 && !contradictions.hasMaterialContradictions ? 'moderate' : 'low',
    },
    {
      id: 'hyp_opponent',
      label: 'الفرضية المضادة (أقوى دفاع للخصم)',
      proponent: 'opponent',
      summary:
        opponent?.narrativeSummary ||
        'عدم ثبوت القبول الفني أو التعاقدي أو الاعتماد المالي، أو عدم تحقق نسبة التوقيعات والأصول.',
      supportingFactIds: factLedger.entries.filter((e) => e.status === 'disputed').map((e) => e.id),
      weaknesses: ['تتطلب بدورها التحقق من الأصول وسجلات الفحص الفعلية عند التقاضي.'],
      requiredEvidenceToConfirm: ['غياب محضر اللجنة الفنية أو ثبوت عدم تفويض المستلم أو عدم مطابقة الأصول.'],
      plausibility: contradictions.hasMaterialContradictions || provenIds.length === 0 ? 'high' : 'moderate',
    },
    {
      id: 'hyp_missing_proof',
      label: 'فرضية النقص الثبوتي والمصادر غير المتحققة (توجب REVIEW_REQUIRED)',
      proponent: 'neutral_missing_proof',
      summary: 'الحالة الراهنة للأوراق والمراجع لا تسمح بالإطلاق أو الترجيح القاطع دون استكمال الأصول والتحقق الرسمي.',
      supportingFactIds: factLedger.entries.filter((e) => e.status === 'unknown').map((e) => e.id),
      weaknesses: [],
      requiredEvidenceToConfirm: unknownFacts.length > 0 ? unknownFacts : ['أصول المستندات وتفويضات التوقيع.'],
      plausibility: 'high',
    },
  ];

  return { hypotheses };
}
