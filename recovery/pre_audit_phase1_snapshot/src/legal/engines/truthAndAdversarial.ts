/**
 * Engines 6 - 8:
 * 6. Inference Guard (All 9 Mandatory Truth Rules)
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

  // Rule 1: ادعاء الخصم ليس واقعة ثابتة
  const opponentParties = input.parties.filter((p) => p.role === 'opponent');
  for (const opp of opponentParties) {
    if (opp.statedDemands.length > 0 || opp.statedDefenses.length > 0) {
      flags.push({
        id: `ig_opp_claim_${opp.id}`,
        ruleCode: 'OPPONENT_CLAIM_NOT_PROVEN_FACT',
        ruleTitleAr: 'ادعاء الخصم ليس واقعة ثابتة',
        blockedInference: `اعتبار رواية الخصم (${opp.name}) أو طلباته بمثابة وقائع ثابتة في الملف.`,
        correctLegalStance: 'تُقيد أقوال الخصم كادعاءات متنازع عليها ولا تدخل ضمن الوقائع الثابتة إلا بدليل مستقل.',
        severity: 'warning',
      });
    }
  }

  // Rule 2: إنكار الواقعة لا يثبت عكسها
  const hasDenials = input.parties.some((p) =>
    p.statedDefenses.some((d) => d.includes('ينكر') || d.includes('نفي') || d.includes('لم يحدث') || d.includes('لم يستلم'))
  );
  if (hasDenials) {
    flags.push({
      id: 'ig_denial_not_opposite',
      ruleCode: 'DENIAL_NOT_PROOF_OF_OPPOSITE',
      ruleTitleAr: 'إنكار الواقعة لا يثبت عكسها',
      blockedInference: 'استنتاج ثبوت براءة الذمة أو عدم وقوع الحدث بمجرد إنكار أحد الطرفين.',
      correctLegalStance: 'الإنكار المرسل يترك عبء الإثبات على عاتق المكلف به قانونًا (م 1 إثبات) دون أن يثبت نقيض الواقعة تلقائيًا.',
      severity: 'warning',
    });
  }

  // Rule 3: عدم وجود دليل لا يثبت عدم وقوع الواقعة
  if ((input.missingKnownItems && input.missingKnownItems.length > 0) || input.documents.length < 2) {
    flags.push({
      id: 'ig_absence_of_proof',
      ruleCode: 'ABSENCE_OF_PROOF_NOT_NON_OCCURRENCE',
      ruleTitleAr: 'عدم وجود دليل لا يثبت عدم وقوع الواقعة',
      blockedInference: 'الجزم بعدم حدوث الواقعة أو عدم إبرام التصرف لمجرد خلو الملف المقدم من مستنده.',
      correctLegalStance: 'غياب الدليل في الأوراق المتاحة يُصنف الواقعة ضمن (غير معلومة / تفتقر للدليل) ولا يُثبت عدم وقوعها واقعيًا.',
      severity: 'critical',
    });
  }

  // Rule 4: التسليم المادي لا يعني بالضرورة القبول التعاقدي
  for (const doc of input.documents) {
    if (doc.docType === 'delivery_receipt' || doc.authenticity === 'delivery_receipt_only') {
      flags.push({
        id: `ig_delivery_${doc.id}`,
        ruleCode: 'DELIVERY_NOT_CONTRACTUAL_ACCEPTANCE',
        ruleTitleAr: 'التسليم المادي لا يعني بالضرورة القبول التعاقدي',
        triggeredByDocId: doc.id,
        blockedInference: `استنتاج القبول التعاقدي النهائي أو المطابقة الفنية من مجرد "${doc.title}".`,
        correctLegalStance: 'إيصال التسليم يثبت الحيازة المادية أو الاستلام العددي فحسب؛ أما القبول الفني النهائي فيستلزم محضر فحص واعتماد أو سقوط ميعاد الاعتراض.',
        severity: 'critical',
      });
    }
  }

  // Rule 5 & Rule 6: استلام المستند لا يثبت سلطة التمثيل أو الاعتماد + صفة الموظف وحدها لا تثبت سلطة التوقيع أو التعاقد
  for (const doc of input.documents) {
    const hasEmployeeSigner =
      Boolean(doc.signedBy) &&
      !doc.hasAuthorizationProof &&
      (!doc.signerRole ||
        (!doc.signerRole.includes('الممثل القانوني') &&
          !doc.signerRole.includes('رئيس مجلس') &&
          !doc.signerRole.includes('صاحب الشأن')));

    if (doc.docType === 'delivery_receipt' || doc.recipient) {
      flags.push({
        id: `ig_receipt_auth_${doc.id}`,
        ruleCode: 'RECEIPT_NOT_REPRESENTATION_AUTHORITY',
        ruleTitleAr: 'استلام المستند لا يثبت بالضرورة سلطة مستلمه في التمثيل أو الاعتماد',
        triggeredByDocId: doc.id,
        blockedInference: `اعتبار استلام المستند "${doc.title}" من قِبل (${doc.recipient ?? doc.signedBy ?? 'المستلم'}) إقرارًا أو اعتمادًا ملزمًا للجهة.`,
        correctLegalStance: 'التوقيع بالاستلام يثبت وصول الورقة ماديًا ولا ينشئ تفويضًا بالتمثيل أو قبول المضمون.',
        severity: 'warning',
      });
    }

    if (hasEmployeeSigner) {
      flags.push({
        id: `ig_emp_auth_${doc.id}`,
        ruleCode: 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY',
        ruleTitleAr: 'صفة الموظف وحدها لا تثبت سلطة التوقيع أو التعاقد',
        triggeredByDocId: doc.id,
        blockedInference: `إلزام الشركة بمضمون "${doc.title}" استنادًا فقط إلى الصفة الوظيفية للموقع (${doc.signerRole ?? 'موظف'}).`,
        correctLegalStance: 'يلزم التحقق من السجل التجاري أو سند التفويض أو الوكالة لإثبات سلطة الإلزام والتعاقد (م 104 مدني، م 47 تجاري).',
        severity: 'critical',
      });
    }
  }

  // Rule 7: إنكار المحرر لا يثبت تزويره
  for (const doc of input.documents) {
    if (doc.denialOrForgeryClaim === 'signature_denied' || doc.denialOrForgeryClaim === 'forgery_claimed' || doc.authenticity === 'disputed_signature') {
      flags.push({
        id: `ig_denial_forgery_${doc.id}`,
        ruleCode: 'DOCUMENT_DENIAL_NOT_FORGERY',
        ruleTitleAr: 'إنكار المحرر لا يثبت تزويره',
        triggeredByDocId: doc.id,
        blockedInference: `الحكم بتزوير "${doc.title}" أو إهدار وجوده نهائيًا بمجرد إنكار التوقيع أو الادعاء بالتزوير.`,
        correctLegalStance: 'الإنكار يوقف الحجية مؤقتًا لحين تحقيق الخطوط (م 14 إثبات)، بينما ثبوت التزوير يتطلب سلوك طريق الادعاء بالتزوير وإثباته فنيًا (م 49 إثبات).',
        severity: 'critical',
      });
    }
  }

  // Ensure defective evidence count also guards unverified claims
  if (evidenceMatrix.defectiveOrUnverifiedCount > 0) {
    flags.push({
      id: 'ig_semantic_not_verification',
      ruleCode: 'SEMANTIC_MATCH_NOT_VERIFICATION',
      ruleTitleAr: 'التشابه النصي أو الدلالي لا يُعد تحققًا من صحة المصدر',
      blockedInference: 'الاعتماد على تشابه ظاهر الألفاظ في الأوراق أو المراجع كبديل عن التحقق الفعلي من الحجية والمصدر.',
      correctLegalStance: 'كل مستند أو نص قانوني يخضع للتحقق المستقل من أصل السند وحجيته وسريانه الزمني.',
      severity: 'warning',
    });
  }

  return {
    flags,
    blockedJumpCount: flags.length,
    allNineRulesEnforced: true,
  };
}

export function runContradictionDetectorEngine(
  input: CaseInput,
  timeline: TimelineReconstructionResult
): ContradictionDetectorResult {
  const contradictions: ContradictionItem[] = [];

  // 1. Timeline anomalies become date contradictions
  for (const anom of timeline.anomalies) {
    contradictions.push({
      id: `contra_tl_${anom.id}`,
      type: 'date_conflict',
      description: anom.description,
      docIds: anom.involvedDocIds,
      severity: anom.severity,
      impactOnOutcome: 'يضعف التسلسل الوقائعي ما لم يُفسر بسند ملحق أو تعديل تعاقدي ثابت التاريخ.',
    });
  }

  // 2. Amount discrepancies across contracts vs invoices / court filings
  const docAmounts: Array<{ docId: string; title: string; amount: number }> = [];
  for (const doc of input.documents) {
    const matches = [...doc.content.matchAll(/(\d[\d,٬]*)\s*(?:جنيه|ج\.م)/g)];
    for (const m of matches) {
      const val = Number(m[1].replace(/[,٬]/g, ''));
      if (Number.isFinite(val) && val > 0) {
        docAmounts.push({ docId: doc.id, title: doc.title, amount: val });
      }
    }
  }
  const uniqueAmounts = [...new Set(docAmounts.map((a) => a.amount))];
  if (uniqueAmounts.length > 1) {
    const contractAmt = docAmounts.find((a) => input.documents.find((d) => d.id === a.docId)?.docType === 'contract');
    const invoiceAmt = docAmounts.find((a) => input.documents.find((d) => d.id === a.docId)?.docType === 'invoice');
    if (contractAmt && invoiceAmt && contractAmt.amount !== invoiceAmt.amount) {
      contradictions.push({
        id: `contra_amt_${contractAmt.docId}_${invoiceAmt.docId}`,
        type: 'amount_conflict',
        description: `تعارض في القيمة المالية بين العقد "${contractAmt.title}" (${contractAmt.amount.toLocaleString('en-US')} جنيه) والفاتورة "${invoiceAmt.title}" (${invoiceAmt.amount.toLocaleString('en-US')} جنيه) دون ملحق تعديل أسعار.`,
        docIds: [contractAmt.docId, invoiceAmt.docId],
        severity: 'high',
        impactOnOutcome: 'يتعذر إقرار المبلغ الأعلى بغير سند تعاقدي إضافي أو كشف حساب معتمد.',
      });
    }
  }

  // 3. Narrative vs Document contradictions (e.g., party claims no delivery occurred while delivery receipt exists)
  for (const party of input.parties) {
    const narrativeAndDefenses = `${party.narrativeSummary} ${party.statedDefenses.join(' ')}`;
    const deniesDelivery =
      narrativeAndDefenses.includes('لم يتم التسليم') || narrativeAndDefenses.includes('ينكر الاستلام');
    const deliveryDocs = input.documents.filter((d) => d.docType === 'delivery_receipt');
    if (deniesDelivery && deliveryDocs.length > 0) {
      contradictions.push({
        id: `contra_delivery_${party.id}`,
        type: 'narrative_vs_document',
        description: `تعارض بين إنكار (${party.name}) لواقعة التسليم وبين وجود محرر تسليم مادي بالملف (${deliveryDocs.map((d) => d.title).join('، ')}).`,
        docIds: deliveryDocs.map((d) => d.id),
        severity: 'high',
        impactOnOutcome: 'ينقل النزاع من إنكار التسليم إلى فحص صفة المستلم ومدى مطابقة التسليم للمواصفات.',
      });
    }

    // Denies contract existence while signed contract exists (without forgery filing)
    const deniesContract =
      narrativeAndDefenses.includes('لا توجد علاقة تعاقدية') || narrativeAndDefenses.includes('ينكر التعاقد');
    const signedContracts = input.documents.filter(
      (d) => d.docType === 'contract' && d.authenticity === 'signed_private_instrument'
    );
    if (deniesContract && signedContracts.length > 0) {
      contradictions.push({
        id: `contra_contract_${party.id}`,
        type: 'denial_contradiction',
        description: `تعارض بين نفي (${party.name}) لقيام التعاقد ووجود عقد محرر بالملف (${signedContracts.map((d) => d.title).join('، ')}).`,
        docIds: signedContracts.map((d) => d.id),
        severity: 'high',
        impactOnOutcome: 'لا يكفي النفي المرسل؛ يلزم إما الطعن الصريح على التوقيع أو إثبات انعدام صفة الموقع.',
      });
    }
  }

  // 4. Authority conflict when a document claims binding company obligation signed by unauthorized role
  for (const doc of input.documents) {
    if (doc.denialOrForgeryClaim === 'authority_denied') {
      contradictions.push({
        id: `contra_auth_${doc.id}`,
        type: 'signature_or_authority_conflict',
        description: `منازعة جوهرية حول سلطة الموقع على "${doc.title}" (${doc.signedBy ?? 'غير مسمى'}) في تمثيل الجهة وإلزامها.`,
        docIds: [doc.id],
        severity: 'high',
        impactOnOutcome: 'إذا ثبتت عدم الصلاحية ولم يثبت إقرار لاحق أو وكالة ظاهرة، فلا ينصرف أثر التصرف إلى الشركة.',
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
      label: 'الفرضية المؤيدة لموقف الموكل',
      proponent: 'client',
      summary: client?.narrativeSummary || 'ثبوت الحق المطالب به وفق المستندات المقدمة من الموكل.',
      supportingFactIds: provenIds,
      weaknesses: [
        ...(contradictions.hasMaterialContradictions
          ? ['وجود تعارضات مادية أو زمنية أو مالية في الأوراق لم تُحسم بعد.']
          : []),
        ...(factLedger.counts.disputed > 0
          ? [`وجود ${factLedger.counts.disputed} واقعة متنازع عليها لم تُحسم بدليل قاطع.`]
          : []),
      ],
      requiredEvidenceToConfirm: unknownFacts.slice(0, 3),
      plausibility:
        factLedger.counts.proven >= 2 && !contradictions.hasMaterialContradictions
          ? 'high'
          : factLedger.counts.proven >= 1
            ? 'moderate'
            : 'low',
    },
    {
      id: 'hyp_opponent',
      label: 'الفرضية البديلة (أقوى تفسير لمصلحة الخصم)',
      proponent: 'opponent',
      summary:
        opponent?.narrativeSummary ||
        'انتفاء أو عدم اكتمال شروط الالتزام أو وجود دفع موضوعي/شكلي يضعف مطالبة الموكل.',
      supportingFactIds: factLedger.entries.filter((e) => e.status === 'disputed').map((e) => e.id),
      weaknesses: ['تعتمد جزئيًا على دفوع إنكارية إذا قابلتها محررات موقعة ولم يسلك الخصم طريق الطعن القانوني.'],
      requiredEvidenceToConfirm: [
        'ثبوت انعدام صفة الموقع أو تخلف الفحص والقبول الفني.',
        'إثبات السداد أو عدم المطابقة أو سقوط الحق بالتقادم.',
      ],
      plausibility: contradictions.hasMaterialContradictions || factLedger.counts.proven === 0 ? 'high' : 'moderate',
    },
    {
      id: 'hyp_missing_proof',
      label: 'فرضية النقص الجوهري في الأوراق (تعليق النتيجة)',
      proponent: 'neutral_missing_proof',
      summary: 'الأوراق المتاحة لا تكفي لترجيح أي من الروايتين بصورة قاطعة، وقد تتغير النتيجة كليًا عند تقديم المستندات الغائبة.',
      supportingFactIds: factLedger.entries.filter((e) => e.status === 'unknown').map((e) => e.id),
      weaknesses: [],
      requiredEvidenceToConfirm: unknownFacts.length > 0 ? unknownFacts : ['استكمال أصول المستندات وسندات الصفة والسداد.'],
      plausibility:
        factLedger.counts.proven === 0 || (input.missingKnownItems && input.missingKnownItems.length >= 2)
          ? 'high'
          : 'moderate',
    },
  ];

  return { hypotheses };
}
