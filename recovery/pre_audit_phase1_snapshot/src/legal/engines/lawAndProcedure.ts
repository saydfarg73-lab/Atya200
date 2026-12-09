/**
 * Engines 9 - 12:
 * 9. Egyptian Legal Research Engine (Temporal Applicability + Anti-Fabrication)
 * 10. Cassation Verification Engine
 * 11. Legal Qualification Engine
 * 12. Procedural Review Engine
 */

import {
  EGYPTIAN_STATUTORY_CORPUS,
  SETTLED_CASSATION_CORPUS,
  verifyClaimedCitation,
} from '../registry/egyptianLegalRegistry';
import type {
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
  VerifiedCassationPrinciple,
  VerifiedStatuteEntry,
} from '../types';

function deriveTopicTags(input: CaseInput): Set<string> {
  const tags = new Set<string>(['all', 'evidence', 'burden_of_proof']);

  if (input.domainHint === 'commercial') {
    tags.add('commercial');
    tags.add('contract');
  } else if (input.domainHint === 'civil_contract' || input.domainHint === 'real_estate') {
    tags.add('contract');
    tags.add('sale');
  } else if (input.domainHint === 'tort') {
    tags.add('tort');
  } else if (input.domainHint === 'labor') {
    tags.add('labor');
  }

  for (const doc of input.documents) {
    if (doc.docType === 'contract') tags.add('contract');
    if (doc.docType === 'delivery_receipt') {
      tags.add('delivery_vs_acceptance');
      tags.add('inspection');
    }
    if (doc.signedBy && !doc.hasAuthorizationProof) {
      tags.add('authority');
      tags.add('employee_signature');
      tags.add('representation');
    }
    if (doc.denialOrForgeryClaim && doc.denialOrForgeryClaim !== 'none') {
      tags.add('denial');
      tags.add('forgery');
      tags.add('private_instrument');
    }
    if (doc.authenticity === 'electronic_record_unverified') {
      tags.add('electronic_record');
    }
  }

  if (input.incidentDate) {
    tags.add('temporal_applicability');
    tags.add('witness_limit');
  }

  tags.add('jurisdiction');
  tags.add('standing');
  tags.add('limitation');
  return tags;
}

export function runEgyptianLegalResearchEngine(input: CaseInput): EgyptianLegalResearchResult {
  const topics = deriveTopicTags(input);
  const referenceDate = input.incidentDate ?? input.documents.find((d) => d.date)?.date;
  const temporalWarnings: string[] = [];

  if (!referenceDate) {
    temporalWarnings.push(
      'لم يرد بالملف تاريخ محدد للواقعة أو التصرف؛ مما يتطلب التحقق من تاريخ نشوء الحق لتحديد النصاب القانوني والتعديلات التشريعية السارية وقتئذ.'
    );
  }

  // Select applicable verified statutes from the curated corpus
  const verifiedStatutes: VerifiedStatuteEntry[] = [];
  for (const rec of EGYPTIAN_STATUTORY_CORPUS) {
    const isRelevant = rec.topics.some((t) => topics.has(t));
    if (!isRelevant) continue;

    let temporalStatus: VerifiedStatuteEntry['temporalStatus'] = 'DATE_UNKNOWN_CANNOT_CONFIRM';
    let thresholdDetail = '';

    if (referenceDate) {
      if (referenceDate < rec.effectiveDate) {
        temporalStatus = 'SUPERSEDED_OR_NOT_YET_IN_FORCE';
        temporalWarnings.push(
          `تنبيه زمني: (${rec.lawName} رقم ${rec.lawNumber}) بدأ سريانه في ${rec.effectiveDate} أي بعد تاريخ الواقعة (${referenceDate})؛ لا يُطبق بأثر رجعي إلا بنص صريح.`
        );
        continue;
      } else {
        temporalStatus = 'APPLICABLE_AT_INCIDENT_DATE';
      }

      if (rec.applicableThresholds) {
        const activeThreshold = rec.applicableThresholds.find(
          (th) => referenceDate >= th.fromDate && (!th.toDate || referenceDate <= th.toDate)
        );
        if (activeThreshold) {
          thresholdDetail = ` — القاعدة السارية في تاريخ (${referenceDate}): ${activeThreshold.rule}`;
        }
      }
    }

    verifiedStatutes.push({
      lawName: rec.lawName,
      lawNumber: rec.lawNumber,
      articleNumber: rec.articleNumber,
      enactedDate: rec.enactedDate,
      effectiveDate: rec.effectiveDate,
      summaryText: `${rec.summaryText}${thresholdDetail}`,
      amendmentNotes: rec.amendmentNotes,
      applicableThresholds: rec.applicableThresholds,
      temporalStatus,
      verificationStatus: 'VERIFIED_IN_REGISTRY',
      sourceNote: 'نص تشريعي مصري متحقق من رقم قانونه وتاريخ نفاذه وتعديلاته بالمدونة المحلية.',
    });
  }

  // Audit all claimed citations inside documents or case input
  const allClaimed: string[] = [
    ...(input.claimedLegalReferences ?? []),
    ...input.documents.flatMap((d) => d.claimedCitations ?? []),
  ];

  const rejectedOrUnverifiedCitations: RejectedClaimedCitation[] = [];
  for (const raw of allClaimed) {
    if (/نقض|طعن\s+رقم/.test(raw)) {
      // Cassation citations are audited separately by CassationVerificationEngine
      continue;
    }
    const check = verifyClaimedCitation(raw, referenceDate);
    if (check.status !== 'VERIFIED_IN_REGISTRY') {
      rejectedOrUnverifiedCitations.push({
        rawCitation: raw,
        status: check.status,
        reason: check.reason,
      });
    }
  }

  return {
    referenceDateUsed: referenceDate,
    verifiedStatutes,
    rejectedOrUnverifiedCitations,
    temporalWarnings,
  };
}

export function runCassationVerificationEngine(input: CaseInput): CassationVerificationResult {
  const topics = deriveTopicTags(input);
  const referenceDate = input.incidentDate ?? input.documents.find((d) => d.date)?.date;

  const verifiedPrinciples: VerifiedCassationPrinciple[] = SETTLED_CASSATION_CORPUS.filter((c) =>
    c.topics.some((t) => topics.has(t))
  ).map((c) => ({
    id: c.id,
    chamber: c.chamber,
    principleTitle: c.principleTitle,
    principleSummary: c.principleSummary,
    factualContext: c.factualContext,
    applicabilityToCase:
      input.missingKnownItems && input.missingKnownItems.length > 0 && c.topics.includes('authority')
        ? 'conditional_on_missing_facts'
        : 'directly_applicable',
    verificationNote: c.verificationNote,
    verificationStatus: 'VERIFIED_IN_REGISTRY',
  }));

  const allClaimed: string[] = [
    ...(input.claimedLegalReferences ?? []),
    ...input.documents.flatMap((d) => d.claimedCitations ?? []),
  ];

  const rejectedCassationClaims: RejectedClaimedCitation[] = [];
  for (const raw of allClaimed) {
    if (!/نقض|طعن|جلسة/.test(raw)) continue;
    const check = verifyClaimedCitation(raw, referenceDate);
    rejectedCassationClaims.push({
      rawCitation: raw,
      status: check.status,
      reason: check.reason,
    });
  }

  return {
    verifiedPrinciples,
    rejectedCassationClaims,
    verificationDisclosure:
      'تم الاقتصار في الاستشهاد القضائي على المبادئ المستقرة لمحكمة النقض المصرية المتحققة السياق في المدونة المحلية، مع استبعاد وحظر أي أرقام طعون أو تواريخ جلسات خارجية لم يثبت التحقق من نصها الرسمي في المكتب الفني.',
  };
}

export function runLegalQualificationEngine(
  input: CaseInput,
  factLedger: FactLedgerResult,
  inferenceGuard: InferenceGuardResult
): LegalQualificationResult {
  const hasSignedContract = input.documents.some(
    (d) => d.docType === 'contract' && d.authenticity === 'signed_private_instrument' && d.denialOrForgeryClaim === 'none'
  );
  const hasDeliveryOnly = input.documents.some((d) => d.docType === 'delivery_receipt');
  const hasAuthorityBlock = inferenceGuard.flags.some(
    (f) => f.ruleCode === 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY' || f.ruleCode === 'RECEIPT_NOT_REPRESENTATION_AUTHORITY'
  );
  const hasDisputedSignature = input.documents.some(
    (d) => d.denialOrForgeryClaim === 'signature_denied' || d.denialOrForgeryClaim === 'forgery_claimed'
  );

  let primaryQualification = 'نزاع مدني أو تجاري غير مكتمل العناصر الثابتة';
  let legalBasisSummary = 'يتعذر التكييف القاطع لعدم كفاية المستندات المثبتة للرابطة القانونية.';
  const rejectedAlternatives: Array<{ qualification: string; whyRejected: string }> = [];
  const elementsChecklist: QualificationElement[] = [];

  if (input.domainHint === 'tort') {
    primaryQualification = 'دعوى مسؤولية تقصيرية عن عمل غير مشروع (المادة 163 مدني)';
    legalBasisSummary = 'تقوم المسؤولية التقصيرية على ثبوت ركن الخطأ والضرر وعلاقة السببية بينهما.';
    elementsChecklist.push(
      {
        elementName: 'الخطأ التقصيري الثابت',
        status: factLedger.counts.proven > 0 ? 'satisfied' : 'missing_proof',
        linkedFactOrDoc: factLedger.counts.proven > 0 ? 'مستندات الإثبات المرفقة' : 'يفتقر لدليل مادي حاسم',
      },
      {
        elementName: 'الضرر المباشر المحقق ومقداره',
        status: input.claimValueEgp ? 'disputed' : 'missing_proof',
        linkedFactOrDoc: 'يتطلب فواتير أو تقرير خبير يثبت الضرر الفعلي',
      }
    );
    rejectedAlternatives.push({
      qualification: 'المسؤولية العقدية (م 147 و215 مدني)',
      whyRejected: 'عدم ثبوت عقد صحيح نافذ بين الطرفين يحكم الواقعة محل النزاع.',
    });
  } else if (input.domainHint === 'labor') {
    primaryQualification = 'نزاع عمل فردي خاضع لقانون العمل رقم 12 لسنة 2003';
    legalBasisSummary = 'تختص المحكمة العمالية بنظر المطالبات الناشئة عن علاقة العمل الفردية ومقابل الفصل أو المستحقات.';
    elementsChecklist.push({
      elementName: 'ثبوت علاقة العمل والأجر وتاريخ انتهائها',
      status: factLedger.counts.proven > 0 ? 'satisfied' : 'missing_proof',
      linkedFactOrDoc: 'عقد العمل أو استمارة التأمينات الاجتماعية',
    });
  } else if (hasSignedContract || input.domainHint === 'commercial' || input.domainHint === 'civil_contract') {
    const isCommercial = input.domainHint === 'commercial';
    primaryQualification = isCommercial
      ? 'مطالبة ناتجة عن تنفيذ أو إخلال بعقد تجاري (قانون التجارة 17 لسنة 1999 والقانون المدني)'
      : 'مسؤولية عقدية / مطالبة بتنفيذ التزام تعاقدي أو فسخ مع التعويض (المادتان 147 و157 مدني)';
    legalBasisSummary = isCommercial
      ? 'تخضع المعاملة لقانون التجارة والقانون المدني فيما لم يرد به نص خاص، مع إعمال قواعد الفحص والتسليم والتمثيل التجاري.'
      : 'يحكم العلاقة مبدأ العقد شريعة المتعاقدين وعبء إثبات الالتزام والوفاء وفق قانون الإثبات.';

    elementsChecklist.push(
      {
        elementName: 'انعقاد العقد وتحديد التزامات الطرفين',
        status: hasSignedContract ? 'satisfied' : hasDisputedSignature ? 'disputed' : 'missing_proof',
        linkedFactOrDoc: hasSignedContract ? 'عقد موقع بالملف' : 'غياب عقد نهائي غير منازع فيه',
      },
      {
        elementName: 'أهلية وسلطة التمثيل والتوقيع الملزم',
        status: hasAuthorityBlock ? 'missing_proof' : hasSignedContract ? 'satisfied' : 'disputed',
        linkedFactOrDoc: hasAuthorityBlock ? 'غياب سند تفويض أو سجل تجاري للموقع' : 'تحقق الصفة الظاهرة أو العقد',
      },
      {
        elementName: 'ثبوت التنفيذ والقبول التعاقدي النهائي',
        status: hasDeliveryOnly ? 'disputed' : factLedger.counts.proven >= 2 ? 'satisfied' : 'missing_proof',
        linkedFactOrDoc: hasDeliveryOnly ? 'إذن تسليم مادي لا يثبت القبول الفني' : 'مستندات التنفيذ',
      }
    );

    rejectedAlternatives.push({
      qualification: 'المسؤولية التقصيرية',
      whyRejected: 'عدم جواز الخلط بين المسؤولية العقدية والتقصيرية متى ثبت وجود عقد يربط الطرفين إلا إذا انعدم العقد أو تحققت جريمة.',
    });
    if (hasDeliveryOnly) {
      rejectedAlternatives.push({
        qualification: 'اعتبار مجرد التسليم المادي إقرارًا نهائيًا بالمديونية',
        whyRejected: 'قاعدة الفصل بين التسليم المادي والقبول التعاقدي تمنع هذا التكييف ما لم يثبت الاعتماد الفني أو فوات ميعاد الإخطار.',
      });
    }
  } else {
    elementsChecklist.push({
      elementName: 'سند نشوء الحق (عقد أو واقعة ضارة أو علاقة قانونية)',
      status: 'missing_proof',
      linkedFactOrDoc: 'لا توجد مستندات كافية لتحديد الطبيعة القانونية للرابطة.',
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

  // 1. Qualitative jurisdiction
  if (input.domainHint === 'labor') {
    checks.push({
      dimension: 'qualitative_jurisdiction',
      labelAr: 'الاختصاص النوعي',
      status: 'clear',
      detail: 'تختص المحكمة العمالية نوعيًا بمنازعات العمل الفردية وفق المادة 70 من قانون العمل المعدل بالقانون 180 لسنة 2008.',
    });
  } else if (input.domainHint === 'commercial') {
    checks.push({
      dimension: 'qualitative_jurisdiction',
      labelAr: 'الاختصاص النوعي (مدني / تجاري / اقتصادي)',
      status: 'risk_or_defect',
      detail:
        'يلزم التحقق مما إذا كان النزاع يندرج ضمن القوانين الحصرية للمحكمة الاقتصادية (قانون 120 لسنة 2008 وتعديلاته كقانون 146 لسنة 2019) أو يظل من اختصاص الدوائر التجارية بالمحكمة الابتدائية/الجزئية.',
    });
    possibleFormalDefenses.push('الدفع بعدم الاختصاص النوعي إذا انطوى النزاع على أحد القوانين الخاضعة للمحاكم الاقتصادية.');
  } else {
    checks.push({
      dimension: 'qualitative_jurisdiction',
      labelAr: 'الاختصاص النوعي',
      status: input.domainHint === 'unknown' ? 'cannot_verify_missing_data' : 'clear',
      detail:
        input.domainHint === 'unknown'
          ? 'تحديد المحكمة المختصة نوعيًا متوقف على استكمال أوراق تحديد طبيعة العلاقة.'
          : 'تختص المحكمة المدنية (جزئية أو ابتدائية حسب النصاب) بنظر النزاع ما لم يوجد شرط تحكيم.',
    });
  }

  // 2. Value jurisdiction (Law 191/2020 temporal check)
  if (input.claimValueEgp !== undefined) {
    const postOct2020 = !refDate || refDate >= '2020-10-01';
    const threshold = postOct2020 ? 100000 : 40000;
    const courtLevel = input.claimValueEgp <= threshold ? 'المحكمة الجزئية' : 'المحكمة الابتدائية';
    checks.push({
      dimension: 'value_jurisdiction',
      labelAr: 'الاختصاص القيمي',
      status: 'clear',
      detail: `بقيمة مطالبة (${input.claimValueEgp.toLocaleString('en-US')} جنيه) وبتطبيق النصاب القيمي الساري (${threshold.toLocaleString('en-US')} جنيه ${postOct2020 ? 'وفق القانون 191 لسنة 2020' : 'وفق القانون 76 لسنة 2007 قبل أكتوبر 2020'})، ينعقد الاختصاص القيمي لـ (${courtLevel})، وهو من النظام العام.`,
    });
  } else {
    checks.push({
      dimension: 'value_jurisdiction',
      labelAr: 'الاختصاص القيمي',
      status: 'cannot_verify_missing_data',
      detail: 'قيمة المطالبة غير محددة بالأوراق، ويتعذر حسم الاختصاص القيمي بين الجزئية والابتدائية قبل تقدير الطلبات.',
    });
  }

  // 3. Territorial jurisdiction
  checks.push({
    dimension: 'territorial_jurisdiction',
    labelAr: 'الاختصاص المحلي',
    status: 'cannot_verify_missing_data',
    detail: 'الاختصاص المحلي لمحكمة موطن المدعى عليه (م 49 مرافعات) أو موطن الاتفاق/التنفيذ في المواد التجارية (م 55 مرافعات)؛ ويجب إبداء الدفع بعدم الاختصاص المحلي قبل أي دفع أو دفاع وإلا سقط الحق فيه (م 108 مرافعات).',
  });

  // 4. Standing (الصفة)
  const hasAuthGap = input.documents.some((d) => d.signedBy && !d.hasAuthorizationProof);
  checks.push({
    dimension: 'standing',
    labelAr: 'الصفة والتمثيل القانوني',
    status: hasAuthGap ? 'risk_or_defect' : 'clear',
    detail: hasAuthGap
      ? 'خطر دفع جوهري بانتفاء الصفة لعدم وجود سجل تجاري حديث أو سند وكالة يثبت صفة الموقع أو الممثل القانوني للشخص الاعتباري (م 115 مرافعات).'
      : 'الصفة الظاهرة للأطراف متوافقة مبدئيًا مع البيانات المتاحة، مع وجوب مراجعة السجل التجاري عند التقاضي.',
  });
  if (hasAuthGap) {
    possibleFormalDefenses.push('الدفع بعدم قبول الدعوى لرفعها على غير ذي صفة أو لانتفاء صفة الموقع عن الشركة (م 115 مرافعات).');
    criticalProceduralRisks.push('ضرورة استخراج سجل تجاري حديث للخصم قبل رفع الدعوى لتحديد الممثل القانوني ذي الصفة.');
  }

  // 5. Legal interest (المصلحة)
  checks.push({
    dimension: 'legal_interest',
    labelAr: 'المصلحة القانونية القائمة',
    status: input.documents.length > 0 ? 'clear' : 'cannot_verify_missing_data',
    detail: 'يشترط لقبول الدعوى أو الدفع توافر مصلحة شخصية ومباشرة وقائمة يقرها القانون (م 3 مرافعات).',
  });

  // 6. Limitation & Deadlines
  if (input.incidentDate) {
    const incidentYear = Number(input.incidentDate.slice(0, 4));
    const currentYear = 2026;
    const elapsedYears = currentYear - incidentYear;
    if (input.domainHint === 'commercial' && elapsedYears >= 7) {
      checks.push({
        dimension: 'limitation_and_deadlines',
        labelAr: 'المواعيد والتقادم المسقط',
        status: 'risk_or_defect',
        detail: `مضى قرابة ${elapsedYears} سنوات منذ تاريخ الواقعة (${input.incidentDate})؛ يحتمل التمسك بالتقادم التجاري السبعي (م 68 تجاري) ما لم يوجد قاطع للتقادم.`,
      });
      possibleFormalDefenses.push('الدفع بسقوط الحق في إقامة الدعوى بالتقادم التجاري (7 سنوات - م 68 تجاري).');
      criticalProceduralRisks.push('التحقق الفوري من وجود إعلانات أو إقرارات قاطعة للتقادم.');
    } else if (input.domainHint === 'tort' && elapsedYears >= 3) {
      checks.push({
        dimension: 'limitation_and_deadlines',
        labelAr: 'المواعيد والتقادم المسقط',
        status: 'risk_or_defect',
        detail: `مضى قرابة ${elapsedYears} سنوات منذ الواقعة؛ يحتمل الدفع بالتقادم الثلاثي لدعوى التعويض عن العمل غير المشروع (م 172 مدني) من تاريخ العلم بالضرر والمسؤول عنه.`,
      });
      possibleFormalDefenses.push('الدفع بتقادم دعوى المسؤولية التقصيرية بمضي 3 سنوات من تاريخ العلم (م 172 مدني).');
    } else {
      checks.push({
        dimension: 'limitation_and_deadlines',
        labelAr: 'المواعيد والتقادم المسقط',
        status: 'clear',
        detail: `المدة الزمنية المنقضية منذ (${input.incidentDate}) لا تكشف مبدئيًا عن اكتمال التقادم الطويل، مع مراعاة المواعيد الخاصة كضمان العيوب الخفية (سنة) أو مواعيد قانون العمل.`,
      });
    }
  } else {
    checks.push({
      dimension: 'limitation_and_deadlines',
      labelAr: 'المواعيد والتقادم المسقط',
      status: 'cannot_verify_missing_data',
      detail: 'غياب تاريخ الواقعة الدقيق يحول دون التحقق من اكتمال مدة التقادم أو فوات مواعيد السقوط.',
    });
  }

  // 7. Formal prerequisites (like formal notice / إعذار)
  const hasOfficialNotice = input.documents.some((d) => d.docType === 'official_notice');
  if (!hasOfficialNotice && input.domainHint !== 'tort') {
    checks.push({
      dimension: 'formal_prerequisites',
      labelAr: 'الإجراءات المسبقة (الإعذار الرسمي)',
      status: 'risk_or_defect',
      detail: 'لم يرفق بالملف إنذار رسمي على يد محضر بالإعذار بالتنفيذ أو الفسخ (م 157 و218 مدني).',
    });
    possibleFormalDefenses.push('الدفع بعدم استحقاق التعويض أو الفسخ لعدم سبق الإعذار الرسمي (م 157 مدني).');
  } else {
    checks.push({
      dimension: 'formal_prerequisites',
      labelAr: 'الإجراءات المسبقة (الإعذار الرسمي)',
      status: hasOfficialNotice ? 'clear' : 'cannot_verify_missing_data',
      detail: hasOfficialNotice
        ? 'يتضمن الملف إنذارًا رسميًا يمكن البناء عليه في إثبات الإعذار.'
        : 'يلزم التحقق من توافر أي شرط تحكيم أو إخطار مسبق قبل القيد.',
    });
  }

  return {
    checks,
    possibleFormalDefenses,
    criticalProceduralRisks,
  };
}
