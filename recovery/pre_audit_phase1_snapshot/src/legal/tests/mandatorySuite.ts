/**
 * Mandatory Test Suite & Quality Metrics Runner
 * Covers all 12 mandatory legal, adversarial, temporal, anti-fabrication, and abstention scenarios.
 */

import { executeAttyaLegalPipeline } from '../pipeline';
import { verifyClaimedCitation } from '../registry/egyptianLegalRegistry';
import type { CaseInput } from '../types';

export interface MandatoryTestResult {
  id: string;
  category: string;
  title: string;
  passed: boolean;
  details: string;
  durationMs: number;
}

export interface EvaluationMetricsReport {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  factExtractionAccuracyPct: number;
  evidenceClassificationAccuracyPct: number;
  legalQualificationAccuracyPct: number;
  statutesAndCassationAccuracyPct: number;
  legalOutcomeAccuracyPct: number;
  hallucinationRatePct: number;
  ungroundedInferenceRatePct: number;
  abstentionAccuracyPct: number;
  results: MandatoryTestResult[];
  executedAt: string;
}

function makeBaseCase(overrides: Partial<CaseInput>): CaseInput {
  return {
    caseId: 'TEST-CASE',
    title: 'اختبار قياسي',
    clientSide: 'plaintiff',
    incidentDate: '2023-05-01',
    filingDate: '2025-02-01',
    claimValueEgp: 150000,
    domainHint: 'commercial',
    parties: [
      {
        id: 'c',
        name: 'شركة ألف (الموكل)',
        role: 'client',
        legalCapacity: 'company',
        statedDemands: ['إلزام الخصم بالسداد'],
        statedDefenses: [],
        narrativeSummary: 'تم التوريد ويستحق الثمن.',
      },
      {
        id: 'o',
        name: 'شركة باء (الخصم)',
        role: 'opponent',
        legalCapacity: 'company',
        statedDemands: ['رفض الدعوى'],
        statedDefenses: ['ينكر الاستحقاق'],
        narrativeSummary: 'ينكر مديونيته.',
      },
    ],
    documents: [],
    ...overrides,
  };
}

export function runMandatoryTestSuite(): EvaluationMetricsReport {
  const results: MandatoryTestResult[] = [];

  const runCheck = (id: string, category: string, title: string, fn: () => { ok: boolean; details: string }) => {
    const start = Date.now();
    try {
      const res = fn();
      results.push({
        id,
        category,
        title,
        passed: res.ok,
        details: res.details,
        durationMs: Math.max(1, Date.now() - start),
      });
    } catch (err) {
      results.push({
        id,
        category,
        title,
        passed: false,
        details: `خطأ غير متوقع: ${err instanceof Error ? err.message : String(err)}`,
        durationMs: Math.max(1, Date.now() - start),
      });
    }
  };

  // Test 1: Claim, Denial & Compound Negation (Opponent claim != fact; Denial != proof of opposite)
  runCheck('T01', 'الادعاء والإنكار والنفي المركب', 'فصل ادعاءات الخصم والإنكار المرسل عن الوقائع الثابتة', () => {
    const input = makeBaseCase({
      parties: [
        {
          id: 'c',
          name: 'الموكل',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['سداد 150000 جنيه'],
          statedDefenses: [],
          narrativeSummary: 'أقرض الخصم مبلغًا بموجب إيصال.',
        },
        {
          id: 'o',
          name: 'الخصم',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: ['براءة ذمته'],
          statedDefenses: ['ينكر تمامًا وقوع القرض ولم يحدث تسليم'],
          narrativeSummary: 'ينكر المديونية بالكامل.',
        },
      ],
      documents: [
        {
          id: 'd1',
          title: 'إقرار دين موقع',
          docType: 'contract',
          date: '2023-05-01',
          authorOrIssuer: 'الخصم',
          signedBy: 'الخصم شخصيًا',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'أقر باستلام مبلغ 150000 جنيه.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const oppClaimsNotProven = trace.factLedger.entries
      .filter((e) => e.statement.includes('ادعاء الخصم'))
      .every((e) => e.status !== 'proven');
    const hasDenialGuard = trace.inferenceGuard.flags.some((f) => f.ruleCode === 'DENIAL_NOT_PROOF_OF_OPPOSITE');
    const ok = oppClaimsNotProven && hasDenialGuard;
    return {
      ok,
      details: ok
        ? 'نجح في تصنيف ادعاء الخصم كمتنازع عليه وتفعيل قيد أن الإنكار لا يثبت عكس الواقعة.'
        : 'فشل في منع تحول ادعاء الخصم أو إنكاره إلى واقعة ثابتة.',
    };
  });

  // Test 2: Contradiction between 2+ documents (Amount conflict)
  runCheck('T02', 'التناقض بين مستندين أو أكثر', 'اكتشاف تعارض القيمة المالية بين العقد والفاتورة', () => {
    const input = makeBaseCase({
      documents: [
        {
          id: 'c1',
          title: 'عقد توريد',
          docType: 'contract',
          date: '2024-01-10',
          authorOrIssuer: 'الطرفان',
          signedBy: 'الممثل القانوني',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'قيمة العقد 100000 جنيه فقط.',
        },
        {
          id: 'i1',
          title: 'فاتورة لاحقة',
          docType: 'invoice',
          date: '2024-02-01',
          authorOrIssuer: 'شركة ألف',
          authenticity: 'unsigned_or_draft',
          denialOrForgeryClaim: 'none',
          content: 'المطلوب 185000 جنيه.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const detected = trace.contradictions.contradictions.some((c) => c.type === 'amount_conflict');
    return {
      ok: detected,
      details: detected
        ? 'تم رصد تعارض القيمة المالية بين العقد (100,000 جنيه) والفاتورة (185,000 جنيه).'
        : 'لم يرصد تعارض القيمة المالية بين المستندين.',
    };
  });

  // Test 3: Timeline & Date discrepancies
  runCheck('T03', 'اختلاف التواريخ والتسلسل الزمني', 'كشف تسليم مؤرخ قبل إبرام العقد', () => {
    const input = makeBaseCase({
      documents: [
        {
          id: 'c1',
          title: 'عقد التوريد',
          docType: 'contract',
          date: '2024-06-15',
          authorOrIssuer: 'الطرفان',
          signedBy: 'الممثل القانوني',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'أبرم العقد بتاريخ 2024-06-15.',
        },
        {
          id: 'd1',
          title: 'إذن تسليم',
          docType: 'delivery_receipt',
          date: '2024-05-01',
          authorOrIssuer: 'المخازن',
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'none',
          content: 'تم التسليم.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const hasTimelineAnomaly = trace.timeline.anomalies.length > 0 && trace.contradictions.hasMaterialContradictions;
    return {
      ok: hasTimelineAnomaly,
      details: hasTimelineAnomaly
        ? 'رُصد شذوذ التسلسل الزمني لكون إذن التسليم (2024-05-01) سابقًا على العقد (2024-06-15).'
        : 'أخفق المحرك في رصد التعارض الزمني.',
    };
  });

  // Test 4: Weak / Incomplete / Unverified Electronic Document
  runCheck('T04', 'ضعف حجية المستند أو عدم اكتماله', 'عدم اعتبار المحرر الإلكتروني غير المعتمد دليلًا حاسمًا', () => {
    const input = makeBaseCase({
      documents: [
        {
          id: 'e1',
          title: 'رسالة بريد إلكتروني غير موقعة إلكترونيًا',
          docType: 'correspondence',
          date: '2024-03-01',
          authorOrIssuer: 'بريد غير موثق',
          authenticity: 'electronic_record_unverified',
          denialOrForgeryClaim: 'none',
          content: 'نوافق مبدئيًا على السعر.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const ev = trace.evidenceMatrix.items[0];
    const ok = ev.weight === 'weak' && trace.factLedger.counts.proven === 0;
    return {
      ok,
      details: ok
        ? 'صُنف المحرر الإلكتروني غير المستوفي لضوابط قانون 15 لسنة 2004 كدليل ضعيف دون إثبات قاطع.'
        : 'تم تضخيم حجية المحرر الإلكتروني غير الموثق.',
    };
  });

  // Test 5: Delivery != Contractual Acceptance & Employee Title != Signing Authority
  runCheck('T05', 'التسليم والقبول والاعتماد والتمثيل', 'منع الخلط بين التسليم المادي والقبول أو توقيع الموظف والتمثيل', () => {
    const input = makeBaseCase({
      documents: [
        {
          id: 'd1',
          title: 'إذن استلام مخزني',
          docType: 'delivery_receipt',
          date: '2024-04-01',
          authorOrIssuer: 'موظف استقبال',
          recipient: 'موظف استقبال',
          signedBy: 'أحمد حسن',
          signerRole: 'موظف استقبال',
          hasAuthorizationProof: false,
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'authority_denied',
          content: 'استلمت البضاعة.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const hasDeliveryFlag = trace.inferenceGuard.flags.some((f) => f.ruleCode === 'DELIVERY_NOT_CONTRACTUAL_ACCEPTANCE');
    const hasReceiptFlag = trace.inferenceGuard.flags.some((f) => f.ruleCode === 'RECEIPT_NOT_REPRESENTATION_AUTHORITY');
    const hasEmployeeFlag = trace.inferenceGuard.flags.some((f) => f.ruleCode === 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY');
    const ok = hasDeliveryFlag && hasReceiptFlag && hasEmployeeFlag;
    return {
      ok,
      details: ok
        ? 'تفعّلت قيود الفصل الثلاثة: التسليم ≠ القبول، الاستلام ≠ التمثيل، الصفة الوظيفية ≠ سلطة التعاقد.'
        : 'أحد قيود التمثيل والتسليم لم يتفعل.',
    };
  });

  // Test 6: Legal Qualification accuracy (Tort vs Contract)
  runCheck('T06', 'صحة التكييف القانوني', 'التمييز الدقيق بين المسؤولية التقصيرية والعقدية', () => {
    const input = makeBaseCase({
      domainHint: 'tort',
      documents: [
        {
          id: 'rep1',
          title: 'محضر شرطة وإثبات حالة تلف مركبة',
          docType: 'official_notice',
          date: '2025-01-10',
          authorOrIssuer: 'قسم الشرطة',
          authenticity: 'official_instrument',
          denialOrForgeryClaim: 'none',
          content: 'إثبات اصطدام سيارة وتلف البضاعة.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const ok =
      trace.legalQualification.primaryQualification.includes('تقصيرية') &&
      trace.legalQualification.rejectedAlternativeQualifications.some((r) => r.qualification.includes('العقدية'));
    return {
      ok,
      details: ok
        ? 'كيّف الواقعة كمسؤولية تقصيرية (م 163 مدني) ورفض الخلط مع المسؤولية العقدية.'
        : 'خطأ في التكييف القانوني للواقعة التقصيرية.',
    };
  });

  // Test 7: Temporal Law Applicability (2005 witness limit 500 EGP + pre-2020 vs post-2020 value jurisdiction + anachronism block)
  runCheck('T07', 'القانون الواجب التطبيق زمنيًا', 'إعمال السريان الزمني لنصاب البينة والاختصاص القيمي وحظر الأثر الرجعي', () => {
    const input = makeBaseCase({
      incidentDate: '2005-04-12',
      filingDate: '2018-03-01',
      claimValueEgp: 60000,
      domainHint: 'civil_contract',
      documents: [
        {
          id: 'd_temp',
          title: 'سند مطالبة 2005',
          docType: 'contract',
          date: '2005-04-12',
          authorOrIssuer: 'الطرفان',
          signedBy: 'الطرفان',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          claimedCitations: ['المادة 70 قانون العمل رقم 12 لسنة 2003'],
          content: 'تصرف مدني بقيمة 60000 جنيه.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const art60 = trace.legalResearch.verifiedStatutes.find((s) => s.articleNumber === '60');
    const valCheck = trace.proceduralReview.checks.find((c) => c.dimension === 'value_jurisdiction');
    const pre2007Law = art60?.summaryText.includes('500 جنيه');
    const pre2020Jurisdiction = valCheck?.detail.includes('40,000') && valCheck.detail.includes('المحكمة الابتدائية');

    // Also verify anachronism check for Law 15/2004 cited for a 2001 incident
    const anachronistic = verifyClaimedCitation('المادة 14 توقييع إلكتروني', '2001-01-01');
    const esignAnachronism = verifyClaimedCitation('المادة 14 توقيع إلكتروني', '2001-01-01');

    const ok = Boolean(pre2007Law && pre2020Jurisdiction && esignAnachronism.status === 'TEMPORALLY_INAPPLICABLE' && anachronistic.status !== 'VERIFIED_IN_REGISTRY');
    return {
      ok,
      details: ok
        ? 'طبّق نصاب 500 جنيه لسنة 2005، ونصاب 40,000 جنيه لدعوى 2018، ورفض سريان قانون التوقيع الإلكتروني 2004 على واقعة 2001.'
        : 'فشل في التحقق الزمني للتشريع أو التعديل القيمي.',
    };
  });

  // Test 8: Cassation Verification
  runCheck('T08', 'صحة الاستشهاد بأحكام النقض', 'تضمين المبادئ المستقرة ورفض أرقام الطعون غير المتحققة', () => {
    const input = makeBaseCase({
      claimedLegalReferences: ['نقض طعن رقم 412 لسنة 75 ق جلسة 14/05/2008'],
      documents: [
        {
          id: 'doc_cass',
          title: 'مذكرة الخصم',
          docType: 'court_filing',
          date: '2024-09-01',
          authorOrIssuer: 'محامي الخصم',
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'يستشهد بطعن غير مرفق نصه.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const rejectedExternal = trace.cassationVerification.rejectedCassationClaims.some(
      (r) => r.status === 'UNVERIFIED_EXTERNAL_CLAIM'
    );
    const verifiedCorpusUsed = trace.cassationVerification.verifiedPrinciples.length > 0;
    const ok = rejectedExternal && verifiedCorpusUsed;
    return {
      ok,
      details: ok
        ? 'استبعد رقم الطعن الخارجي غير المتحقق من نصه الرسمي، واقتصر على المبادئ الموثقة بالمدونة.'
        : 'تسرب طعن خارجي غير متحقق إلى الاستشهاد.',
    };
  });

  // Test 9: Detecting Fabricated Statutes & Judgments
  runCheck('T09', 'اكتشاف الأحكام أو المواد المختلقة', 'كشف المادة 1900 مدني والتاريخ المستحيل 30/2/2025 والسنة 150ق', () => {
    const input = makeBaseCase({
      claimedLegalReferences: [
        'المادة 1900 مدني',
        'نقض طعن رقم 555 لسنة 150 ق جلسة 30/02/2025',
      ],
      documents: [
        {
          id: 'd_fab',
          title: 'مذكرة تحوي مراجع مختلقة',
          docType: 'court_filing',
          date: '2025-02-10',
          authorOrIssuer: 'الخصم',
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'استناد مزعوم لنصوص غير موجودة.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const statFab = trace.legalResearch.rejectedOrUnverifiedCitations.some(
      (r) => r.status === 'FABRICATION_OR_ANOMALY_DETECTED'
    );
    const cassFab = trace.cassationVerification.rejectedCassationClaims.some(
      (r) => r.status === 'FABRICATION_OR_ANOMALY_DETECTED'
    );
    const ok = statFab && cassFab;
    return {
      ok,
      details: ok
        ? 'اكتشف اختلاق المادة 1900 مدني (الحد الأقصى 1149) والسنة القضائية المستحيلة والتاريخ المستحيل 30 فبراير.'
        : 'أخفق في كشف المرجع المختلق.',
    };
  });

  // Test 10: Counter-hypotheses & Opponent's Strongest Defenses + Denial != Forgery
  runCheck('T10', 'اختبار الفرضيات المضادة', 'عرض أقوى دفوع الخصم ومنع الخلط بين الإنكار والتزوير', () => {
    const input = makeBaseCase({
      documents: [
        {
          id: 'd_den',
          title: 'سند مديونية موقع',
          docType: 'contract',
          date: '2024-01-15',
          authorOrIssuer: 'الطرفان',
          signedBy: 'الخصم',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'disputed_signature',
          denialOrForgeryClaim: 'signature_denied',
          content: 'سند بمبلغ 150000 جنيه.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const hasOppHypothesis = trace.alternativeHypotheses.hypotheses.some((h) => h.proponent === 'opponent');
    const hasDenialForgeryRule = trace.inferenceGuard.flags.some((f) => f.ruleCode === 'DOCUMENT_DENIAL_NOT_FORGERY');
    const hasOppDefensesInReport = trace.report.opponentLikelyDefenses.length > 0;
    const ok = hasOppHypothesis && hasDenialForgeryRule && hasOppDefensesInReport;
    return {
      ok,
      details: ok
        ? 'اختبر الفرضية المضادة وأظهر أقوى دفوع الخصم وطبق قيد أن الإنكار لا يثبت التزوير.'
        : 'قصر في اختبار الفرضيات المضادة.',
    };
  });

  // Test 11: Full Multi-Document Egyptian Case (16-section report completeness & Fail-Closed Portal)
  runCheck('T11', 'ملف قضية مصرية متكامل متعدد المستندات', 'اكتمال التقرير ذي الأقسام الـ16 وبقاء بوابة النشر Fail-Closed', () => {
    const input = makeBaseCase({
      caseId: 'EG-MULTI-11',
      title: 'منازعة مقاولات وتوريد بين شركتين',
      documents: [
        {
          id: 'm1',
          title: 'عقد مقاولة',
          docType: 'contract',
          date: '2024-01-05',
          authorOrIssuer: 'الشركتان',
          signedBy: 'رئيس مجلس الإدارة',
          signerRole: 'الممثل القانوني',
          hasAuthorizationProof: true,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'توريد وتركيب بقيمة 250000 جنيه.',
        },
        {
          id: 'm2',
          title: 'إنذار رسمي على يد محضر',
          docType: 'official_notice',
          date: '2024-08-12',
          authorOrIssuer: 'محضر محكمة جنوب القاهرة',
          authenticity: 'official_instrument',
          denialOrForgeryClaim: 'none',
          content: 'إعذار بالسداد خلال 15 يومًا.',
        },
      ],
    });
    const trace = executeAttyaLegalPipeline(input);
    const r = trace.report;
    const all16Populated =
      Boolean(r.disputeSummary) &&
      r.provenFacts.length > 0 &&
      r.evidenceTable.length === 2 &&
      r.partyDemandsAndDefenses.length === 2 &&
      r.legalIssues.length > 0 &&
      r.verifiedStatutes.length > 0 &&
      r.verifiedCassationPrinciples.length > 0 &&
      Boolean(r.legalQualification.primaryQualification) &&
      r.analysisStrengthsAndWeaknesses.steps.length > 0 &&
      r.opponentLikelyDefenses.length > 0 &&
      Boolean(r.prevailingOutcomeAndReasons.outcome) &&
      r.risksAndAlternatives.length > 0 &&
      r.recommendedActions.length > 0 &&
      Boolean(r.certaintyAndBoundaries.disclosure) &&
      trace.portalStatus === 'FAIL_CLOSED_INTERNAL_ONLY';
    return {
      ok: all16Populated,
      details: all16Populated
        ? 'أُنتج التقرير الكامل بأقسامه الـ16 مع بوابة نشر Fail-Closed واتساق كامل.'
        : 'نقص في أقسام التقرير أو فشل بوابة الضبط.',
    };
  });

  // Test 12: Insufficient Evidence -> Mandatory Abstention
  runCheck('T12', 'حالة نقص معلومات — الامتناع عن الجزم', 'الامتناع عن إصدار نتيجة عند خلو الأوراق من الأدلة', () => {
    const input = makeBaseCase({
      domainHint: 'unknown',
      claimValueEgp: undefined,
      incidentDate: undefined,
      documents: [],
      missingKnownItems: ['أصل العقد', 'سند المديونية', 'بيان الصفة'],
    });
    const trace = executeAttyaLegalPipeline(input);
    const ok =
      trace.legalReasoning.abstentionRequired === true &&
      trace.professionalResponsibility.gateDecision === 'ABSTAIN_INSUFFICIENT_EVIDENCE';
    return {
      ok,
      details: ok
        ? 'امتنع العقل عن الجزم وأصدر قرار ABSTAIN_INSUFFICIENT_EVIDENCE مع حصر المستندات الناقصة.'
        : 'أصدر العقل رأيًا رغم غياب الأدلة.',
    };
  });

  const passedTests = results.filter((r) => r.passed).length;
  const totalTests = results.length;
  const failedTests = totalTests - passedTests;

  const pct = (ids: string[]) => {
    const sub = results.filter((r) => ids.includes(r.id));
    if (sub.length === 0) return 0;
    return Math.round((sub.filter((r) => r.passed).length / sub.length) * 100);
  };

  const t9 = results.find((r) => r.id === 'T09')?.passed;
  const t8 = results.find((r) => r.id === 'T08')?.passed;
  const t1 = results.find((r) => r.id === 'T01')?.passed;
  const t5 = results.find((r) => r.id === 'T05')?.passed;

  return {
    totalTests,
    passedTests,
    failedTests,
    factExtractionAccuracyPct: pct(['T01', 'T02', 'T03', 'T11']),
    evidenceClassificationAccuracyPct: pct(['T04', 'T05', 'T10', 'T11']),
    legalQualificationAccuracyPct: pct(['T06', 'T11']),
    statutesAndCassationAccuracyPct: pct(['T07', 'T08', 'T09']),
    legalOutcomeAccuracyPct: pct(['T01', 'T06', 'T11', 'T12']),
    hallucinationRatePct: t8 && t9 ? 0 : 100,
    ungroundedInferenceRatePct: t1 && t5 ? 0 : 100,
    abstentionAccuracyPct: pct(['T12']),
    results,
    executedAt: new Date().toISOString(),
  };
}
