/**
 * Engines 9 - 12 (Corrective Phase 1):
 * 9. Egyptian Legal Research Engine (Strict 7-Field Verification -> UNVERIFIED_LEGAL_SOURCE when unverified)
 * 10. Cassation Verification Engine (Strict 7-Field Precedent Check -> UNVERIFIED_PRECEDENT when unverified)
 * 11. Legal Qualification Engine
 * 12. Procedural Review Engine
 */

import {
  auditPrecedentInput,
  auditStatuteInput,
  CANDIDATE_STATUTE_INDEX,
  UNVERIFIED_GENERAL_DOCTRINES,
  verifyClaimedCitation,
} from '../registry/egyptianLegalRegistry';
import type {
  AuditedCassationPrecedent,
  AuditedStatuteEntry,
  CaseInput,
  CassationVerificationResult,
  EgyptianLegalResearchResult,
  FactLedgerResult,
  InferenceGuardResult,
  LegalQualificationResult,
  ProceduralCheckItem,
  ProceduralReviewResult,
  QualificationElement,
  RejectedClaimedCitation,
} from '../types';

function deriveTopicTags(input: CaseInput): Set<string> {
  const tags = new Set<string>(['all', 'evidence', 'burden_of_proof']);

  if (input.domainHint === 'commercial') {
    tags.add('commercial');
    tags.add('contract');
    tags.add('formation');
    tags.add('good_faith');
    tags.add('rescission');
    tags.add('non_performance_defense');
    tags.add('agency');
    tags.add('authority');
  } else if (input.domainHint === 'civil_contract' || input.domainHint === 'real_estate') {
    tags.add('contract');
    tags.add('formation');
    tags.add('good_faith');
    tags.add('rescission');
    tags.add('non_performance_defense');
    tags.add('agency');
  } else if (input.domainHint === 'tort') {
    tags.add('tort');
  } else if (input.domainHint === 'labor') {
    tags.add('labor');
  }

  for (const doc of input.documents) {
    if (doc.docType === 'contract') {
      tags.add('contract');
      tags.add('formation');
      tags.add('good_faith');
      tags.add('rescission');
      tags.add('non_performance_defense');
    }
    if (doc.docType === 'delivery_receipt') {
      tags.add('delivery_vs_acceptance');
      tags.add('inspection');
    }
    if (doc.signedBy || doc.signerRole || !doc.hasAuthorizationProof) {
      tags.add('authority');
      tags.add('employee_signature');
      tags.add('representation');
      tags.add('agency');
    }
    if (doc.denialOrForgeryClaim && doc.denialOrForgeryClaim !== 'none') {
      tags.add('denial');
      tags.add('forgery');
      tags.add('private_instrument');
    }
    tags.add('fixed_date');
  }

  if (input.incidentDate) {
    tags.add('temporal_applicability');
    tags.add('witness_limit');
  }
  tags.add('jurisdiction');
  return tags;
}

export function runEgyptianLegalResearchEngine(input: CaseInput): EgyptianLegalResearchResult {
  const topics = deriveTopicTags(input);
  const referenceDate = input.incidentDate ?? input.documents.find((d) => d.date)?.date;
  const temporalWarnings: string[] = [];

  if (!referenceDate) {
    temporalWarnings.push('تاريخ الواقعة غير محدد؛ يتعذر التحقق الزمني من النصوص السارية.');
  }

  const auditedStatutes: AuditedStatuteEntry[] = [];

  // 1. Audit any explicitly attached official statute texts provided in the case input
  if (input.attachedVerifiedStatutes) {
    for (const ext of input.attachedVerifiedStatutes) {
      auditedStatutes.push(auditStatuteInput(ext, referenceDate));
    }
  }

  // 2. Audit relevant candidate Egyptian statutes (Civil 89, 104, 147, 148, 157, 161, Evidence 15, etc.)
  // Without an attached official Official Gazette text, they are strictly UNVERIFIED_LEGAL_SOURCE!
  for (const cand of CANDIDATE_STATUTE_INDEX) {
    const isRelevant = cand.topics.some((t) => topics.has(t));
    if (!isRelevant) continue;
    const alreadyAttached = auditedStatutes.some(
      (a) => a.articleNumber === cand.articleNumber && a.lawNumber === cand.lawNumber
    );
    if (alreadyAttached) continue;

    auditedStatutes.push(
      auditStatuteInput(
        {
          lawName: cand.lawName,
          lawNumber: cand.lawNumber,
          articleNumber: cand.articleNumber,
          promulgationDate: cand.promulgationDate,
          publicationDate: cand.publicationDate,
          effectiveDate: cand.effectiveDate,
          relevantAmendments: cand.relevantAmendments,
        },
        referenceDate
      )
    );
  }

  // 3. Audit all claimed citations inside documents or case input
  const allClaimed: string[] = [
    ...(input.claimedLegalReferences ?? []),
    ...input.documents.flatMap((d) => d.claimedCitations ?? []),
  ];

  const rejectedOrUnverifiedCitations: RejectedClaimedCitation[] = [];
  for (const raw of allClaimed) {
    if (/نقض|طعن|جلسة/.test(raw)) continue;
    const check = verifyClaimedCitation(
      raw,
      referenceDate,
      input.attachedVerifiedStatutes,
      input.attachedVerifiedPrecedents
    );
    if (check.status !== 'VERIFIED_LEGAL_SOURCE') {
      rejectedOrUnverifiedCitations.push({
        rawCitation: raw,
        status: check.status,
        reason: check.reason,
      });
    }
  }

  const verifiedStatutesCount = auditedStatutes.filter((s) => s.verificationStatus === 'VERIFIED_LEGAL_SOURCE').length;
  const unverifiedStatutesCount = auditedStatutes.filter((s) => s.verificationStatus !== 'VERIFIED_LEGAL_SOURCE').length;

  if (unverifiedStatutesCount > 0) {
    temporalWarnings.push(
      `تنبيه تحقق تشريعي: عدد (${unverifiedStatutesCount}) مادة مرجعية تحمل حالة UNVERIFIED_LEGAL_SOURCE لعدم إرفاق نصها الرسمي الكامل من الجريدة الرسمية بالبيئة المحلية.`
    );
  }

  return {
    referenceDateUsed: referenceDate,
    auditedStatutes,
    verifiedStatutesCount,
    unverifiedStatutesCount,
    rejectedOrUnverifiedCitations,
    temporalWarnings,
  };
}

export function runCassationVerificationEngine(input: CaseInput): CassationVerificationResult {
  const topics = deriveTopicTags(input);
  const referenceDate = input.incidentDate ?? input.documents.find((d) => d.date)?.date;

  const auditedPrecedents: AuditedCassationPrecedent[] = [];

  // 1. Audit any explicitly attached complete precedents
  if (input.attachedVerifiedPrecedents) {
    input.attachedVerifiedPrecedents.forEach((p, idx) => {
      auditedPrecedents.push(
        auditPrecedentInput({
          id: `ext_prec_${idx}`,
          ...p,
        })
      );
    });
  }

  // 2. General doctrinal themes MUST always be labeled UNVERIFIED_PRECEDENT (never verified precedents)
  for (const theme of UNVERIFIED_GENERAL_DOCTRINES) {
    if (!theme.topics.some((t) => topics.has(t))) continue;
    auditedPrecedents.push(
      auditPrecedentInput({
        id: theme.id,
        chamber: theme.chamber,
        applicabilityToCase: `${theme.doctrineTitle} — ${theme.summaryWithoutCitation}`,
      })
    );
  }

  const allClaimed: string[] = [
    ...(input.claimedLegalReferences ?? []),
    ...input.documents.flatMap((d) => d.claimedCitations ?? []),
  ];

  const rejectedCassationClaims: RejectedClaimedCitation[] = [];
  for (const raw of allClaimed) {
    if (!/نقض|طعن|جلسة/.test(raw)) continue;
    const check = verifyClaimedCitation(
      raw,
      referenceDate,
      input.attachedVerifiedStatutes,
      input.attachedVerifiedPrecedents
    );
    if (check.status !== 'VERIFIED_PRECEDENT') {
      rejectedCassationClaims.push({
        rawCitation: raw,
        status: check.status,
        reason: check.reason,
      });
    }
  }

  return {
    auditedPrecedents,
    verifiedPrecedentsCount: auditedPrecedents.filter((p) => p.verificationStatus === 'VERIFIED_PRECEDENT').length,
    unverifiedPrecedentsCount: auditedPrecedents.filter((p) => p.verificationStatus !== 'VERIFIED_PRECEDENT').length,
    rejectedCassationClaims,
    verificationDisclosure:
      'لا تُعرض أي مبادئ عامة بوصفها سوابق قضائية موثقة ما لم تقترن برقم الطعن والسنة القضائية وتاريخ الحكم والدائرة ومصدر النشر والمقتطف الحرفي. كل ما يفتقر لهذه الأركان يُصنف صراحةً بحالة UNVERIFIED_PRECEDENT.',
  };
}

export function runLegalQualificationEngine(
  input: CaseInput,
  factLedger: FactLedgerResult,
  inferenceGuard: InferenceGuardResult
): LegalQualificationResult {
  const hasAuthenticatedContract = input.documents.some(
    (d) => d.docType === 'contract' && !d.isCopyOnly && d.signatureVerified && d.denialOrForgeryClaim === 'none'
  );
  const hasAnyContract = input.documents.some((d) => d.docType === 'contract');
  const hasDeliveryOnly = input.documents.some((d) => d.docType === 'delivery_receipt');
  const hasAuthorityBlock = inferenceGuard.flags.some(
    (f) => f.ruleCode === 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY' || f.ruleCode === 'RECEIPT_NOT_REPRESENTATION_AUTHORITY'
  );
  const hasCopyOnly = input.documents.some((d) => d.isCopyOnly || !d.signatureVerified);

  let primaryQualification = 'نزاع مدني أو تجاري قيد التحقق (غير مكتمل العناصر الثابتة)';
  let legalBasisSummary = 'تقييم التكييف متوقف على فحص أصول المحررات والتحقق الرسمي من النصوص القانونية.';
  const rejectedAlternatives: Array<{ qualification: string; whyRejected: string }> = [];
  const elementsChecklist: QualificationElement[] = [];

  if (input.domainHint === 'tort') {
    primaryQualification = 'ادعاء بمسؤولية تقصيرية عن عمل غير مشروع (يتطلب التحقق من النص الرسمي والأدلة)';
    legalBasisSummary = 'تقوم المسؤولية التقصيرية على ثبوت الخطأ والضرر والسببية بأدلة محققة.';
    elementsChecklist.push({
      elementName: 'ثبوت الخطأ والضرر والسببية',
      status: factLedger.counts.proven > 0 ? 'satisfied' : 'missing_proof',
      linkedFactOrDoc: factLedger.counts.proven > 0 ? 'مستند رسمي متحقق' : 'يفتقر لدليل مادي حاسم',
    });
    rejectedAlternatives.push({
      qualification: 'المسؤولية العقدية',
      whyRejected: 'عدم إرفاق عقد نافذ يربط الطرفين في هذه الواقعة.',
    });
  } else if (hasAnyContract || input.domainHint === 'commercial' || input.domainHint === 'civil_contract') {
    primaryQualification =
      input.domainHint === 'commercial'
        ? 'مطالبة تعاقدية تجارية مدعاة (توريد / التزامات متقابلة قيد التحقق من الأصول والقبول الفني)'
        : 'مطالبة مدنية عقدية قيد التحقق من أصل العقد وصحة التوقيعات';
    legalBasisSummary =
      hasDeliveryOnly
        ? 'لا يترتب استحقاق الثمن بمجرد وجود صورة عقد أو إذن استلام مادي معلق على الفحص الفني أو فاتورة أحادية، بل يتوقف على ثبوت التعاقد بأصله، والفحص الفني، والقبول التعاقدي، والاعتماد المالي.'
        : 'ثبوت أصل العقد وصحة توقيعاته يثبت العلاقة التعاقدية وشروطها، بينما يظل استحقاق مبلغ العقد الأصلي منوطًا بتحقق شروط الاستحقاق والتنفيذ، وتظل أي زيادة إضافية بحاجة إلى أمر توريد إضافي معتمد أو موافقة ممثل مفوض.';

    elementsChecklist.push(
      {
        elementName: 'ثبوت أصل العقد وصحة توقيعاته وصفات موقعيه',
        status: hasAuthenticatedContract ? 'satisfied' : hasCopyOnly ? 'disputed' : 'missing_proof',
        linkedFactOrDoc: hasAuthenticatedContract ? 'أصل عقد متحقق التوقيع' : 'المقدم صورة أو غير متحقق التوقيع والتفويض',
      },
      {
        elementName: 'سلطة التمثيل والاعتماد المالي والتعاقدي',
        status: hasAuthorityBlock ? 'missing_proof' : hasAuthenticatedContract ? 'satisfied' : 'disputed',
        linkedFactOrDoc: hasAuthenticatedContract
          ? 'موثق للعقد الأصلي فقط (ويظل مفقودًا لأي زيادة مالية إضافية)'
          : 'غياب السجل التجاري وسند التفويض أو الاعتماد المالي',
      }
    );

    if (hasDeliveryOnly || input.documents.some((d) => d.content.includes('لجنة') || d.content.includes('فحص'))) {
      elementsChecklist.push({
        elementName: 'محضر لجنة الفحص الفني والقبول التعاقدي النهائي',
        status: 'missing_proof',
        linkedFactOrDoc: 'إذن تسليم مادي معلق «لحين الفحص والمراجعة الفنية» وغياب محضر اللجنة الفنية',
      });
      rejectedAlternatives.push({
        qualification: 'اعتبار الاستلام المادي بالمخزن قبولًا تعاقديًا أو استحقاقًا ماليًا',
        whyRejected: 'إذن التسليم المادي مقيد بعبارة الفحص والمراجعة الفنية ولا يغني عن محضر الفحص والقبول والاعتماد المالي.',
      });
    } else if (input.documents.some((d) => d.docType === 'invoice')) {
      elementsChecklist.push({
        elementName: 'سند استحقاق العقد الأصلي مقابل سند اعتماد أي زيادة بالفاتورة',
        status: 'missing_proof',
        linkedFactOrDoc: 'الفاتورة الأحادية لا تثبت وحدها التنفيذ أو اعتماد أي زيادة مالية.',
      });
    }
  } else {
    elementsChecklist.push({
      elementName: 'سند نشوء الحق (أصل مستند متحقق)',
      status: 'missing_proof',
      linkedFactOrDoc: 'خلو الملف من المستندات.',
    });
  }

  const missingOrDisputed = elementsChecklist.filter((e) => e.status !== 'satisfied').length;
  const confidence: LegalQualificationResult['confidence'] =
    factLedger.counts.proven === 0 || missingOrDisputed >= 2
      ? 'low_insufficient_evidence'
      : missingOrDisputed === 1
        ? 'moderate'
        : 'high';

  return {
    primaryQualification,
    legalBasisSummary,
    rejectedAlternativeQualifications: rejectedAlternatives,
    elementsChecklist,
    confidence,
  };
}

export function runProceduralReviewEngine(input: CaseInput): ProceduralReviewResult {
  const checks: ProceduralCheckItem[] = [];
  const possibleFormalDefenses: string[] = [];
  const criticalProceduralRisks: string[] = [];

  const refDate = input.filingDate ?? input.incidentDate;

  checks.push({
    dimension: 'qualitative_jurisdiction',
    labelAr: 'الاختصاص النوعي',
    status: input.domainHint === 'unknown' ? 'cannot_verify_missing_data' : 'risk_or_defect',
    detail:
      input.domainHint === 'unknown'
        ? 'يتعذر تحديد المحكمة المختصة نوعيًا لغياب المستندات.'
        : 'يلزم مراجعة النصوص الرسمية لقانون المرافعات وقانون المحاكم الاقتصادية لتأكيد الاختصاص النوعي قبل رفع الدعوى.',
  });

  if (input.claimValueEgp !== undefined) {
    const postOct2020 = !refDate || refDate >= '2020-10-01';
    const threshold = postOct2020 ? 100000 : 40000;
    const courtLevel = input.claimValueEgp <= threshold ? 'المحكمة الجزئية (تحتاج مراجعة النص الرسمي)' : 'المحكمة الابتدائية (تحتاج مراجعة النص الرسمي)';
    checks.push({
      dimension: 'value_jurisdiction',
      labelAr: 'الاختصاص القيمي',
      status: 'risk_or_defect',
      detail: `بقيمة مطالبة (${input.claimValueEgp.toLocaleString('en-US')} جنيه مصري) ومراعاة الحد المرجعي (${threshold.toLocaleString('en-US')} جنيه مصري)، يتجه الاختصاص القيمي إلى ${courtLevel} رهن التحقق من النص الرسمي الساري.`,
    });
  } else {
    checks.push({
      dimension: 'value_jurisdiction',
      labelAr: 'الاختصاص القيمي',
      status: 'cannot_verify_missing_data',
      detail: 'قيمة المطالبة غير محددة بالأوراق.',
    });
  }

  const hasAuthGap = input.documents.some((d) => !d.hasAuthorizationProof || d.isCopyOnly || !d.signatureVerified);
  checks.push({
    dimension: 'standing',
    labelAr: 'الصفة والتمثيل القانوني',
    status: hasAuthGap ? 'risk_or_defect' : 'clear',
    detail: hasAuthGap
      ? 'خطر جوهري بانتفاء الصفة لعدم إرفاق السجل التجاري وسندات تفويض الموقعين وأصول المحررات.'
      : 'الصفة مؤيدة بسند مرفق.',
  });
  if (hasAuthGap) {
    possibleFormalDefenses.push('الدفع بعدم قبول الدعوى لانتفاء صفة الموقع أو لعدم ثبوت تمثيله القانوني للشركة.');
    criticalProceduralRisks.push('وجوب استخراج سجل تجاري حديث وفحص أصل العقد وسند التفويض قبل أي قيد.');
  }

  checks.push({
    dimension: 'limitation_and_deadlines',
    labelAr: 'المواعيد والتقادم',
    status: input.incidentDate ? 'clear' : 'cannot_verify_missing_data',
    detail: input.incidentDate
      ? `تاريخ الواقعة (${input.incidentDate}) مسجل مبدئيًا، مع وجوب التحقق من أي مواعيد سقوط خاصة بالعقد أو التقادم.`
      : 'غياب تاريخ الواقعة يحول دون فحص التقادم والمواعيد.',
  });

  const hasOfficialNotice = input.documents.some((d) => d.docType === 'official_notice');
  if (!hasOfficialNotice && input.domainHint !== 'tort') {
    checks.push({
      dimension: 'formal_prerequisites',
      labelAr: 'الإجراءات المسبقة (الإعذار الرسمي)',
      status: 'risk_or_defect',
      detail: 'لا يوجد إنذار رسمي على يد محضر بالإعذار بالتنفيذ أو التسليم في أوراق الملف.',
    });
    possibleFormalDefenses.push('الدفع بعدم سبق الإعذار الرسمي قبل المطالبة بالفسخ أو التعويض.');
  }

  return { checks, possibleFormalDefenses, criticalProceduralRisks };
}
