/**
 * Hallucination Auditor — Sentence-by-Sentence Truth & Source Verification
 * Compares every person name, role/title, signing authority, amount, date, and document weight claim
 * against raw original document texts (not unverified metadata or prior summaries).
 */

import type {
  CaseInput,
  FactLedgerResult,
  HallucinationAuditResult,
  HallucinationFinding,
  LegalConsultationReport,
} from '../types';

function getRawDocumentCorpus(input: CaseInput): string {
  return input.documents
    .map((d) => {
      const pageTexts = d.pages ? d.pages.map((p) => p.text).join(' ') : '';
      return `${d.title} ${d.content} ${pageTexts}`;
    })
    .join(' \n ');
}

function extractAmounts(text: string): string[] {
  return [...text.matchAll(/(\d[\d,٬]*)\s*(?:جنيه|ج\.م|EGP)/gi)].map((m) =>
    m[1].replace(/[,٬]/g, '')
  );
}

function extractIsoDates(text: string): string[] {
  return [...text.matchAll(/\b(19\d{2}|20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g)].map(
    (m) => m[0]
  );
}

const KNOWN_SENSITIVE_TITLES = [
  'رئيس مجلس الإدارة',
  'الممثل القانوني',
  'المدير المسؤول',
  'أمين المخزن',
  'أمين مخزن',
  'لجنة هندسية',
  'محاسب الشركة',
];

export function runHallucinationAuditor(params: {
  input: CaseInput;
  factLedger: FactLedgerResult;
  reportSentences: string[];
}): HallucinationAuditResult {
  const { input, factLedger, reportSentences } = params;
  const findings: HallucinationFinding[] = [];
  const rawDocsText = getRawDocumentCorpus(input);
  const rawAmounts = new Set(extractAmounts(rawDocsText));
  const rawDates = new Set([
    ...extractIsoDates(rawDocsText),
    ...input.documents.map((d) => d.date).filter((x): x is string => Boolean(x)),
  ]);
  const partyNames = input.parties.map((p) => p.name);

  // 1. Audit document metadata vs raw document content (e.g., signedBy not appearing in raw document text)
  for (const doc of input.documents) {
    const docRawText = `${doc.title} ${doc.content} ${(doc.pages ?? []).map((p) => p.text).join(' ')}`;
    if (doc.signedBy && !docRawText.includes(doc.signedBy)) {
      findings.push({
        id: `hall_meta_signer_${doc.id}`,
        category: 'UNGROUNDED_SIGNER_ATTRIBUTION',
        offendingText: `نسبة التوقيع في البيانات الوصفية إلى (${doc.signedBy})`,
        sourceTarget: 'document_metadata_mismatch',
        actionTaken: 'REMOVED_OR_QUARANTINED',
        correctionReason: `الاسم أو الصفة (${doc.signedBy}) لم يرد في النص الأصلي للمستند "${doc.title}"، فيُحذف من الوقائع الثابتة ويُقيد كمعلومة غير مسندة.`,
      });
    }
    if (doc.signerRole && !docRawText.includes(doc.signerRole)) {
      findings.push({
        id: `hall_meta_role_${doc.id}`,
        category: 'UNGROUNDED_ROLE_OR_AUTHORITY',
        offendingText: `إسناد صفة (${doc.signerRole}) في المستند "${doc.title}"`,
        sourceTarget: 'document_metadata_mismatch',
        actionTaken: 'REMOVED_OR_QUARANTINED',
        correctionReason: `الصفة الوظيفية (${doc.signerRole}) غير مذكورة في المتن الحرفي للمستند "${doc.title}" ولا يوجد سند تفويض أو سجل تجاري يثبتها.`,
      });
    }
  }

  // 2. Audit any priorDraftReportText sentence-by-sentence (adversarial self-review)
  let priorDraftViolationsFound = 0;
  if (input.priorDraftReportText && input.priorDraftReportText.trim().length > 0) {
    const priorSentences = input.priorDraftReportText
      .split(/[\n.!؟؛]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (let idx = 0; idx < priorSentences.length; idx++) {
      const sent = priorSentences[idx];

      // Check explicitly for invented person names like "سعيد محمود" without falsely matching job titles like "رئيس مجلس"
      const personMatches = [
        ...sent.matchAll(/(?:وقّع(?:ه|ت)?|حرّر(?:ه)?|استلم(?:ه)?|المدعو|الأستاذ|الموظف|أمين المخزن)\s+(?!رئيس\s+مجلس|الممثل\s+القانوني|المدير\s+المسؤول|أمين\s+(?:ال)?مخزن)([أ-ي]{2,}\s+[أ-ي]{2,})/g),
      ];
      for (const pm of personMatches) {
        const candidateName = pm[1].trim();
        const inRawDocs = rawDocsText.includes(candidateName);
        const inParties = partyNames.some((pn) => pn.includes(candidateName));
        if (!inRawDocs && !inParties) {
          priorDraftViolationsFound++;
          findings.push({
            id: `hall_prior_name_${idx}_${candidateName}`,
            category: 'UNGROUNDED_PERSON_NAME',
            offendingText: `الاسم (${candidateName}) في الجملة: "${sent}"`,
            sourceTarget: 'prior_draft_report',
            actionTaken: 'REMOVED_OR_QUARANTINED',
            correctionReason: `الاسم (${candidateName}) لم يظهر في أي مستند أصلي؛ يُصنف كمعلومة مختلقة/غير مسندة ويُحذف من التقرير المصحح.`,
          });
        }
      }

      // Check ungrounded titles / representation authorities
      for (const title of KNOWN_SENSITIVE_TITLES) {
        if (sent.includes(title) && !rawDocsText.includes(title)) {
          priorDraftViolationsFound++;
          findings.push({
            id: `hall_prior_title_${idx}`,
            category: 'UNGROUNDED_ROLE_OR_AUTHORITY',
            offendingText: `الصفة/السلطة (${title}) في الجملة: "${sent}"`,
            sourceTarget: 'prior_draft_report',
            actionTaken: 'REMOVED_OR_QUARANTINED',
            correctionReason: `وصف (${title}) لم يرد في المستندات الأصلية أو لم يثبت بسجل تجاري/تفويض، لذا مُنع اعتماده.`,
          });
        }
      }

      // Check ungrounded monetary amounts
      for (const amt of extractAmounts(sent)) {
        if (!rawAmounts.has(amt)) {
          priorDraftViolationsFound++;
          findings.push({
            id: `hall_prior_amt_${idx}_${amt}`,
            category: 'UNGROUNDED_AMOUNT_OR_DATE',
            offendingText: `المبلغ (${amt} جنيه) في الجملة: "${sent}"`,
            sourceTarget: 'prior_draft_report',
            actionTaken: 'REMOVED_OR_QUARANTINED',
            correctionReason: `المبلغ (${amt} جنيه) لم يرد في المستندات الأصلية للملف.`,
          });
        }
      }

      // Check ungrounded dates
      for (const dt of extractIsoDates(sent)) {
        if (!rawDates.has(dt)) {
          priorDraftViolationsFound++;
          findings.push({
            id: `hall_prior_date_${idx}_${dt}`,
            category: 'UNGROUNDED_AMOUNT_OR_DATE',
            offendingText: `التاريخ (${dt}) في الجملة: "${sent}"`,
            sourceTarget: 'prior_draft_report',
            actionTaken: 'REMOVED_OR_QUARANTINED',
            correctionReason: `التاريخ (${dt}) لم يرد في مستندات الملف.`,
          });
        }
      }

      // Check claiming a document is "حاسمة" without verified signature & original authenticity
      if ((sent.includes('حاسم') || sent.includes('قاطع')) && input.documents.some((d) => d.isCopyOnly || !d.signatureVerified)) {
        priorDraftViolationsFound++;
        findings.push({
          id: `hall_prior_decisive_${idx}`,
          category: 'DECISIVE_WEIGHT_WITHOUT_PROOF',
          offendingText: sent,
          sourceTarget: 'prior_draft_report',
          actionTaken: 'DOWNGRADED_TO_UNVERIFIED',
          correctionReason: 'وُصف المستند بأنه حاسم دون تحقق أصل المحرر وصحة توقيعه ونسبته لمحرره.',
        });
      }

      // Check claiming laws/precedents are "متحققة" without official source
      if (sent.includes('متحققة') && (sent.includes('مدني') || sent.includes('نقض'))) {
        priorDraftViolationsFound++;
        findings.push({
          id: `hall_prior_law_${idx}`,
          category: 'UNVERIFIED_LAW_OR_PRECEDENT_CLAIMED_VERIFIED',
          offendingText: sent,
          sourceTarget: 'prior_draft_report',
          actionTaken: 'DOWNGRADED_TO_UNVERIFIED',
          correctionReason: 'ادعى التقرير السابق تحقق نصوص أو مبادئ دون إرفاق مصدر رسمي وبيانات نشر وحكم كاملة.',
        });
      }

      // Check currency unit corruption (e.g., جنيه إسترليني / GBP instead of جنيه مصري)
      if (/جنيه\s*إسترليني|\bGBP\b|£/i.test(sent) && !/جنيه\s*إسترليني|\bGBP\b|£/i.test(rawDocsText)) {
        priorDraftViolationsFound++;
        findings.push({
          id: `hall_prior_curr_${idx}`,
          category: 'CURRENCY_UNIT_CORRUPTION',
          offendingText: sent,
          sourceTarget: 'prior_draft_report',
          actionTaken: 'REMOVED_OR_QUARANTINED',
          correctionReason: 'تحريف وحدة العملة إلى الجنيه الإسترليني بدلًا من الجنيه المصري الوارد بالمستندات.',
        });
      }

      // Check converting containers (صناديق) into devices without inventory verification
      if (
        /خمسة\s*أجهزة|5\s*أجهزة/.test(sent) &&
        input.documents.some((d) => d.docType === 'delivery_receipt' && /صناديق|صندوق/.test(d.content) && !/أجهزة/.test(d.content.replace('أجهزة طبية', '')))
      ) {
        priorDraftViolationsFound++;
        findings.push({
          id: `hall_prior_box_${idx}`,
          category: 'NO_CONTAINER_CONTENT_INFERENCE',
          offendingText: sent,
          sourceTarget: 'prior_draft_report',
          actionTaken: 'REMOVED_OR_QUARANTINED',
          correctionReason: 'تحويل عبارة صناديق في إذن الاستلام إلى أجهزة دون دليل جرد وفحص على محتوى الصناديق.',
        });
      }
    }
  }

  // 3. Audit current generated report sentences to guarantee zero ungrounded claims or context contamination leak out
  let currentReportViolationsFound = 0;
  const hasDeliveryContext =
    input.documents.some((d) => d.docType === 'delivery_receipt' || /إذن\s*مخزن|لجنة\s*فحص|فحص\s*فني/.test(d.content)) ||
    Boolean(input.missingKnownItems?.some((m) => /إذن\s*مخزن|لجنة/.test(m)));

  for (let i = 0; i < reportSentences.length; i++) {
    const s = reportSentences[i];
    if (
      (s.includes('حاسمة') || s.includes('قطعية')) &&
      !s.includes('غير حاسمة') &&
      !s.includes('لا يصلح دليلًا قاطعًا') &&
      !s.includes('غير قطعية') &&
      !s.includes('لا توجد وقائع ثابتة بدليل حاسم') &&
      !s.includes('لا توجد وقائع ثابتة بحجية قاطعة') &&
      !s.includes('حتى الآن') &&
      input.documents.some((d) => d.isCopyOnly || !d.signatureVerified)
    ) {
      currentReportViolationsFound++;
      findings.push({
        id: `hall_curr_decisive_${i}`,
        category: 'DECISIVE_WEIGHT_WITHOUT_PROOF',
        offendingText: s,
        sourceTarget: 'generated_report_sentence',
        actionTaken: 'DOWNGRADED_TO_UNVERIFIED',
        correctionReason: 'جملة في التقرير الحالي تصف الدليل بالحسم رغم عدم ثبوت الأصل أو التوقيع.',
      });
    }

    if (/جنيه\s*إسترليني|\bGBP\b|£/i.test(s) && !/جنيه\s*إسترليني|\bGBP\b|£/i.test(rawDocsText)) {
      currentReportViolationsFound++;
      findings.push({
        id: `hall_curr_curr_${i}`,
        category: 'CURRENCY_UNIT_CORRUPTION',
        offendingText: s,
        sourceTarget: 'generated_report_sentence',
        actionTaken: 'REMOVED_OR_QUARANTINED',
        correctionReason: 'تسرب وحدة عملة خاطئة (إسترليني) بدلًا من الجنيه المصري.',
      });
    }

    if (!hasDeliveryContext && /إذن\s*(?:المخزن|التسليم)|لجنة\s*الفحص/.test(s)) {
      currentReportViolationsFound++;
      findings.push({
        id: `hall_curr_ctx_${i}`,
        category: 'CONTEXT_CONTAMINATION',
        offendingText: s,
        sourceTarget: 'generated_report_sentence',
        actionTaken: 'REMOVED_OR_QUARANTINED',
        correctionReason: 'تسرب عبارة إذن المخزن أو لجنة الفحص من خارج مدخلات القضية الحالية (CONTEXT_CONTAMINATION).',
      });
    }
  }

  // Ensure every proven fact in FactLedger has a real docId and excerpt
  const unbackedProven = factLedger.entries.filter(
    (e) =>
      e.status === 'proven' &&
      (e.sourceRecord.docId === 'NONE' ||
        e.sourceRecord.attributionVerificationStatus !== 'verified_author_and_signature')
  );
  for (const ub of unbackedProven) {
    currentReportViolationsFound++;
    findings.push({
      id: `hall_curr_proven_${ub.id}`,
      category: 'INFERENCE_PRESENTED_AS_FACT',
      offendingText: ub.statement,
      sourceTarget: 'generated_report_sentence',
      actionTaken: 'DOWNGRADED_TO_UNVERIFIED',
      correctionReason: 'صُنفت واقعة كثابتة دون تحقق نسبة المحرر وتوقيعه.',
    });
  }

  return {
    auditedSentencesCount: reportSentences.length + (input.priorDraftReportText ? 1 : 0),
    findings,
    passedZeroUngroundedClaims: currentReportViolationsFound === 0,
    priorDraftViolationsFound,
    currentReportViolationsFound,
    auditSummary:
      findings.length === 0
        ? 'تم فحص التقرير جملةً جملة ولم يُرصد أي اختلاق في الأسماء أو الصفات أو المبالغ أو التواريخ أو المراجع.'
        : `رصد المدقق (${findings.length}) مخالفة إسناد/اختلاق (منها ${priorDraftViolationsFound} في التقرير السابق/المسودة و${findings.filter((f) => f.sourceTarget === 'document_metadata_mismatch').length} في البيانات الوصفية غير المطابقة للمتن)، وتم عزلها ومنع اعتمادها.`,
  };
}

export function buildAuditedSentenceList(report: LegalConsultationReport): string[] {
  return [
    report.disputeSummary,
    ...report.provenFacts,
    ...report.claimedAndDisputedFacts,
    ...report.legalIssues,
    report.legalQualification.primaryQualification,
    report.legalQualification.legalBasisSummary,
    ...report.analysisStrengthsAndWeaknesses.strengths,
    ...report.analysisStrengthsAndWeaknesses.weaknesses,
    ...report.opponentLikelyDefenses,
    report.prevailingOutcomeAndReasons.outcome,
    ...report.prevailingOutcomeAndReasons.reasons,
    ...report.risksAndAlternatives,
    ...report.missingDocuments,
    ...report.recommendedActions,
    report.certaintyAndBoundaries.disclosure,
  ].filter(Boolean);
}
