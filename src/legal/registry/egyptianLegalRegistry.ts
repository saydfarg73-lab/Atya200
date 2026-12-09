/**
 * Corrective Phase 1 — Strict Egyptian Legislation & Cassation Audit Registry
 *
 * CRITICAL HONESTY RULE:
 * - No statute is marked VERIFIED_LEGAL_SOURCE unless all 7 audit fields (officialSource,
 *   promulgationDate, publicationDate, verbatimText, relevantAmendments, temporal applicability,
 *   lifecycle status) are attached from an inspectable official source.
 * - No precedent is marked VERIFIED_PRECEDENT unless appealNumber, judicialYear, judgmentDate,
 *   chamber, verifiable publishedSource, verbatimExcerpt, and applicability are provided.
 * - Unattached/unverified references MUST return UNVERIFIED_LEGAL_SOURCE / UNVERIFIED_PRECEDENT.
 * - Zero statutory/precedent text may be fabricated from model memory.
 */

import type {
  AuditedCassationPrecedent,
  AuditedStatuteEntry,
  ExternalVerifiedPrecedentInput,
  ExternalVerifiedStatuteInput,
  StatuteVerificationStatus,
  PrecedentVerificationStatus,
} from '../types';

export interface CandidateStatuteReference {
  lawName: string;
  lawNumber: string;
  articleNumber: string;
  promulgationDate?: string;
  publicationDate?: string;
  effectiveDate?: string;
  relevantAmendments?: string;
  topics: string[];
  maxKnownArticleInLaw: number;
}

/**
 * Index of candidate statutory articles relevant to Egyptian civil/commercial/procedural analysis.
 * Because the full Official Gazette verbatim text & issue verification are NOT bundled offline here,
 * entries without an attached verifiable `ExternalVerifiedStatuteInput` are strictly emitted as
 * `UNVERIFIED_LEGAL_SOURCE` (never claimed as verified from memory).
 */
export const CANDIDATE_STATUTE_INDEX: CandidateStatuteReference[] = [
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '89',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'لم يُرفق سجل التعديلات الرسمية الكامل لفحصها آليًا.',
    topics: ['contract', 'formation', 'acceptance', 'delivery_vs_acceptance'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '104',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي في الجريدة الرسمية.',
    topics: ['agency', 'representation', 'authority', 'employee_signature'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '147',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي والتعديلات المتعلقة بالظروف الطارئة.',
    topics: ['contract', 'binding_force', 'commercial', 'supply'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '148',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي في الجريدة الرسمية.',
    topics: ['contract', 'good_faith', 'performance'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '157',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي في الجريدة الرسمية.',
    topics: ['contract', 'rescission', 'breach', 'notice'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '161',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي في الجريدة الرسمية.',
    topics: ['contract', 'non_performance_defense', 'breach'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'القانون المدني المصري',
    lawNumber: '131 لسنة 1948',
    articleNumber: '163',
    promulgationDate: '1948-07-16',
    publicationDate: '1948-07-29 (الوقائع المصرية - غير مرفق نصها الحرفي محليًا)',
    effectiveDate: '1949-10-15',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي.',
    topics: ['tort', 'damages', 'liability'],
    maxKnownArticleInLaw: 1149,
  },
  {
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '1',
    promulgationDate: '1968-05-30',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1968-06-20',
    relevantAmendments: 'يتطلب التحقق من الجريدة الرسمية.',
    topics: ['evidence', 'burden_of_proof', 'all'],
    maxKnownArticleInLaw: 147,
  },
  {
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '14',
    promulgationDate: '1968-05-30',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1968-06-20',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي.',
    topics: ['evidence', 'private_instrument', 'denial', 'forgery'],
    maxKnownArticleInLaw: 147,
  },
  {
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '15',
    promulgationDate: '1968-05-30',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1968-06-20',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي وتعديلات ثبوت التاريخ.',
    topics: ['evidence', 'fixed_date', 'third_party'],
    maxKnownArticleInLaw: 147,
  },
  {
    lawName: 'قانون الإثبات في المواد المدنية والتجارية',
    lawNumber: '25 لسنة 1968',
    articleNumber: '60',
    promulgationDate: '1968-05-30',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1968-06-20',
    relevantAmendments: 'نصاب الإثبات بالبينة عُدّل بقوانين 23/1992 و18/1999 و76/2007؛ يلزم التحقق من النصوص المعدلة بالجريدة الرسمية.',
    topics: ['evidence', 'witness_limit', 'temporal_applicability'],
    maxKnownArticleInLaw: 147,
  },
  {
    lawName: 'قانون المرافعات المدنية والتجارية',
    lawNumber: '13 لسنة 1968',
    articleNumber: '47',
    promulgationDate: '1968-05-07',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1968-11-10',
    relevantAmendments: 'نصاب المحكمة الجزئية عُدّل بالقانون 76/2007 ثم القانون 191/2020؛ يلزم التحقق من النص الرسمي الساري.',
    topics: ['procedural', 'jurisdiction', 'value_jurisdiction', 'temporal_applicability'],
    maxKnownArticleInLaw: 511,
  },
  {
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '47',
    promulgationDate: '1999-05-17',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1999-10-01',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي.',
    topics: ['commercial', 'authority', 'employee_signature', 'representation'],
    maxKnownArticleInLaw: 772,
  },
  {
    lawName: 'قانون التجارة المصري',
    lawNumber: '17 لسنة 1999',
    articleNumber: '137',
    promulgationDate: '1999-05-17',
    publicationDate: 'الجريدة الرسمية (غير مرفق النص الحرفي محليًا)',
    effectiveDate: '1999-10-01',
    relevantAmendments: 'يتطلب التحقق من النص الحرفي الرسمي.',
    topics: ['commercial', 'delivery_vs_acceptance', 'inspection'],
    maxKnownArticleInLaw: 772,
  },
];

export interface CandidateGeneralDoctrine {
  id: string;
  chamber: string;
  doctrineTitle: string;
  summaryWithoutCitation: string;
  topics: string[];
}

/**
 * General doctrinal themes without full official judgment metadata.
 * By strict Section 5 rules, these MUST ALWAYS be flagged as UNVERIFIED_PRECEDENT
 * until paired with exact appealNumber, judicialYear, judgmentDate, chamber,
 * verifiable publication source, and verbatim excerpt.
 */
export const UNVERIFIED_GENERAL_DOCTRINES: CandidateGeneralDoctrine[] = [
  {
    id: 'doc_theme_burden_of_proof',
    chamber: 'الدوائر المدنية والتجارية (توجيه عام غير موثق برقم طعن)',
    doctrineTitle: 'قاعدة عبء الإثبات والتمييز بين الادعاء والدليل',
    summaryWithoutCitation:
      'توجيه بحثي لمراجعة أحكام النقض المتعلقة بأن المدعي مكلف بإثبات دعواه وأن أقوال الخصوم لا تثبت بذاتها؛ غير موثق برقم طعن أو نص حكم مرفق.',
    topics: ['evidence', 'burden_of_proof', 'denial', 'all'],
  },
  {
    id: 'doc_theme_delivery_vs_acceptance',
    chamber: 'الدائرة التجارية والمدنية (توجيه عام غير موثق برقم طعن)',
    doctrineTitle: 'الفصل بين التسليم المادي والقبول التعاقدي النهائي',
    summaryWithoutCitation:
      'توجيه بحثي للتحقق في المكتب الفني من أحكام التفريق بين الاستلام المادي المعلق على الفحص وبين القبول التعاقدي؛ غير موثق برقم طعن.',
    topics: ['delivery_vs_acceptance', 'commercial', 'contract', 'authority'],
  },
  {
    id: 'doc_theme_authority_representation',
    chamber: 'الدائرة المدنية والتجارية (توجيه عام غير موثق برقم طعن)',
    doctrineTitle: 'سلطة التمثيل والتوقيع الملزم للشخص الاعتباري',
    summaryWithoutCitation:
      'توجيه بحثي للتحقق في المكتب الفني من أحكام حدود نيابة الموظف وتفويض التوقيع؛ غير موثق برقم طعن.',
    topics: ['authority', 'employee_signature', 'representation', 'commercial'],
  },
  {
    id: 'doc_theme_denial_vs_forgery',
    chamber: 'الدائرة المدنية (توجيه عام غير موثق برقم طعن)',
    doctrineTitle: 'الفصل بين إنكار التوقيع والطعن بالتزوير',
    summaryWithoutCitation:
      'توجيه بحثي للتحقق في المكتب الفني من أحكام الفرق بين إنكار التوقيع وإجراءات الادعاء بالتزوير؛ غير موثق برقم طعن.',
    topics: ['forgery', 'denial', 'evidence', 'private_instrument'],
  },
];

const UNOFFICIAL_OR_PLACEHOLDER_PATTERN =
  /غير متوفر|غير قابل للفحص|غير محدد|بدون رقم|غير مرفق|غير رسمي|مدون[ةه]|ويكيبيديا|wikipedia|منتد[ىي]|شبك[ةه]|إنترنت|نشر إلكتروني|كتاب|مذكر[ةه]|مرجع خاص/i;

function normalizeArabicTextForMatch(text: string): string {
  return text
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[،,؛;:.()«»"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isVerifiableOfficialStatuteSource(source?: string): boolean {
  if (!source) return false;
  const s = source.trim();
  if (s.length < 8 || UNOFFICIAL_OR_PLACEHOLDER_PATTERN.test(s)) return false;
  const hasOfficialGazette = /الوقائع\s+المصرية|الجريدة\s+الرسمية|https?:\/\/[^\s]*\.gov\.eg/i.test(s);
  const hasInspectableIssue = /(?:العدد|ملحق|رقم|سنة)\s*[\d\u0660-\u0669]+/i.test(s);
  return hasOfficialGazette && hasInspectableIssue;
}

function isValidPublicationDateField(pubDate?: string): boolean {
  if (!pubDate) return false;
  const p = pubDate.trim();
  if (!p || UNOFFICIAL_OR_PLACEHOLDER_PATTERN.test(p)) return false;
  return /\d{4}[-\/]\d{1,2}[-\/]\d{1,2}|(?:الوقائع\s+المصرية|الجريدة\s+الرسمية).*\d{4}/.test(p);
}

function isVerifiableOfficialPrecedentSource(source?: string): boolean {
  if (!source) return false;
  const s = source.trim();
  if (s.length < 8 || UNOFFICIAL_OR_PLACEHOLDER_PATTERN.test(s)) return false;
  return /المكتب\s+الفني|مجموعة\s+أحكام\s+النقض|محكمة\s+النقض\s+المصرية|دار\s+القضاء\s+العالي|https?:\/\/[^\s]*\.gov\.eg/i.test(
    s
  );
}

/**
 * Curated canonical anchor table for strictly inspected Official Gazette excerpts.
 * Entries outside this table do NOT receive VERIFIED_LEGAL_SOURCE automatically just from
 * filling 7 text fields offline; they remain UNVERIFIED_LEGAL_SOURCE until matched against
 * an official primary source.
 */
const CANONICAL_VERIFIED_STATUTE_ANCHORS: Record<string, string> = {
  '131 لسنة 1948::147':
    'العقد شريعة المتعاقدين، فلا يجوز نقضه ولا تعديله إلا باتفاق الطرفين أو للأسباب التي يقررها القانون.',
};

export function auditStatuteInput(
  input: Partial<ExternalVerifiedStatuteInput> & { lawName: string; lawNumber: string; articleNumber: string },
  incidentDate?: string
): AuditedStatuteEntry {
  const missingFields: string[] = [];
  if (!input.verbatimText || input.verbatimText.trim().length < 10) missingFields.push('نص المادة الحرفي');
  if (!isVerifiableOfficialStatuteSource(input.officialSource)) {
    missingFields.push('مصدر رسمي قابل للفحص (الجريدة الرسمية أو الوقائع المصرية برقم عدد/ملحق)');
  }
  if (!input.promulgationDate) missingFields.push('تاريخ الإصدار');
  if (!isValidPublicationDateField(input.publicationDate)) {
    missingFields.push('تاريخ النشر الرسمي الموثق');
  }
  if (!input.relevantAmendments) missingFields.push('بيان التعديلات ذات الصلة');
  if (!input.effectiveDate) missingFields.push('تاريخ بدء السريان');
  if (!input.statusOnIncidentDate) missingFields.push('بيان السريان (سارٍ/معدّل/ملغى)');

  const anchorKey = `${input.lawNumber.trim()}::${input.articleNumber.trim()}`;
  const canonicalAnchor = CANONICAL_VERIFIED_STATUTE_ANCHORS[anchorKey];
  let anchorMismatch = false;
  let unanchoredOfflineOnly = false;

  if (missingFields.length === 0 && input.verbatimText) {
    if (canonicalAnchor) {
      if (normalizeArabicTextForMatch(input.verbatimText) !== normalizeArabicTextForMatch(canonicalAnchor)) {
        anchorMismatch = true;
      }
    } else {
      unanchoredOfflineOnly = true;
      missingFields.push('مضاهاة نصية بمرجع الجريدة الرسمية غير المرفق محليًا');
    }
  }

  let temporalStatus = 'تاريخ الواقعة غير محدد بالملف — يتعذر تأكيد السريان الزمني.';
  let verificationStatus: StatuteVerificationStatus = anchorMismatch
    ? 'FABRICATION_OR_ANOMALY_DETECTED'
    : missingFields.length === 0
      ? 'VERIFIED_LEGAL_SOURCE'
      : 'UNVERIFIED_LEGAL_SOURCE';

  if (anchorMismatch) {
    temporalStatus =
      'تم رصد تعارض جوهري: النص المنسوب للمادة لا يطابق المتن الحرفي المعتمد في المرجع الرسمي (الوقائع المصرية).';
  } else if (unanchoredOfflineOnly) {
    temporalStatus =
      'اكتمال الحقول السبعة نصيًا لا يكفي لمنح VERIFIED_LEGAL_SOURCE ما لم تتوفر نسخة أصلية مفحوصة من الجريدة الرسمية أو الوقائع المصرية للمضاهاة الحرفية.';
  } else if (incidentDate && input.effectiveDate) {
    if (incidentDate < input.effectiveDate) {
      verificationStatus = 'TEMPORALLY_INAPPLICABLE';
      temporalStatus = `النص لم يكن نافذًا في تاريخ الواقعة (${incidentDate}) لأن نفاذه بدأ في (${input.effectiveDate}).`;
    } else {
      temporalStatus =
        missingFields.length === 0
          ? `سارٍ على واقعة تاريخ (${incidentDate}) ومطابق للمرجع الرسمي المرفق.`
          : `تاريخ النفاذ المرجعي (${input.effectiveDate}) يسبق الواقعة (${incidentDate})، لكن النص غير متحقق رسميًا لنقص: ${missingFields.join('، ')}.`;
    }
  }

  return {
    lawName: input.lawName,
    lawNumber: input.lawNumber,
    articleNumber: input.articleNumber,
    verbatimText:
      verificationStatus === 'VERIFIED_LEGAL_SOURCE'
        ? input.verbatimText!
        : verificationStatus === 'FABRICATION_OR_ANOMALY_DETECTED'
          ? 'FABRICATION_OR_ANOMALY_DETECTED — النص المدعى غير مطابق للمرجع الرسمي للمادة.'
          : 'UNVERIFIED_LEGAL_SOURCE — لم يُرفق نص رسمي حرفي قابل للفحص ومطابق للجريدة الرسمية، وممنوع اعتماده كقانون متحقق.',
    officialSource: input.officialSource ?? 'غير متوفر مصدر رسمي مرفق في البيئة المحلية',
    promulgationDate: input.promulgationDate ?? 'غير متحقق',
    publicationDate: input.publicationDate ?? 'غير متحقق',
    relevantAmendments: input.relevantAmendments ?? 'غير متحقق',
    temporalApplicabilityOnIncident: temporalStatus,
    lifecycleStatus:
      verificationStatus === 'VERIFIED_LEGAL_SOURCE'
        ? input.statusOnIncidentDate!
        : 'غير متحقق من المصدر الرسمي',
    verificationStatus,
    missingVerificationFields: missingFields,
  };
}

export function auditPrecedentInput(
  input: Partial<ExternalVerifiedPrecedentInput> & { id: string; chamber: string; applicabilityToCase: string }
): AuditedCassationPrecedent {
  const missingFields: string[] = [];
  if (!input.appealNumber || input.appealNumber === 'غير متوفر') missingFields.push('رقم الطعن');
  if (!input.judicialYear || input.judicialYear === 'غير متوفر') missingFields.push('السنة القضائية');
  if (!input.judgmentDate || input.judgmentDate === 'غير متوفر') missingFields.push('تاريخ الحكم');
  if (!input.chamber) missingFields.push('الدائرة');
  if (!isVerifiableOfficialPrecedentSource(input.publishedSource)) {
    missingFields.push('مصدر نشر قضائي رسمي (المكتب الفني / مجموعة أحكام النقض)');
  }
  if (!input.verbatimExcerpt || input.verbatimExcerpt.trim().length < 15) missingFields.push('النص أو المقتطف الحرفي للحكم');

  // Check impossible dates or years if supplied
  let status: PrecedentVerificationStatus =
    missingFields.length === 0 ? 'VERIFIED_PRECEDENT' : 'UNVERIFIED_PRECEDENT';

  if (input.judgmentDate && input.judgmentDate !== 'غير متوفر') {
    const dm = input.judgmentDate.match(/^(\d{4})-(\d{2})-(\d{2})$/) || input.judgmentDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dm) {
      let d = 0;
      let m = 0;
      if (input.judgmentDate.includes('-')) {
        m = Number(dm[2]);
        d = Number(dm[3]);
      } else {
        d = Number(dm[1]);
        m = Number(dm[2]);
      }
      if (m < 1 || m > 12 || d < 1 || d > 31 || (m === 2 && d > 29) || ([4, 6, 9, 11].includes(m) && d > 30)) {
        status = 'FABRICATION_OR_ANOMALY_DETECTED';
      }
    }
  }

  return {
    id: input.id,
    appealNumber: input.appealNumber ?? 'غير متوفر',
    judicialYear: input.judicialYear ?? 'غير متوفر',
    judgmentDate: input.judgmentDate ?? 'غير متوفر',
    chamber: input.chamber,
    publishedSource: input.publishedSource ?? 'غير متوفر',
    verbatimExcerpt:
      status === 'VERIFIED_PRECEDENT'
        ? input.verbatimExcerpt!
        : 'UNVERIFIED_PRECEDENT — مبدأ/إشارة غير مصحوبة ببيانات حكم ومصدر رسمي قابل للمراجعة.',
    applicabilityToCase: input.applicabilityToCase,
    verificationStatus: status,
    missingVerificationFields: missingFields,
  };
}

export function verifyClaimedCitation(
  rawCitation: string,
  incidentDate?: string,
  attachedStatutes?: ExternalVerifiedStatuteInput[],
  attachedPrecedents?: ExternalVerifiedPrecedentInput[]
): {
  status: StatuteVerificationStatus | PrecedentVerificationStatus;
  reason: string;
} {
  const normalized = rawCitation.trim();

  // Check impossible calendar dates like 30/02/2025
  const dateMatch = normalized.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const year = Number(dateMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31 || (month === 2 && day > 29) || ([4, 6, 9, 11].includes(month) && day > 30)) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `تاريخ مستحيل تقويميًا (${day}/${month}/${year}) — اختلاق أو خطأ مادي جوهري.`,
      };
    }
  }

  // Check Cassation appeal claims
  if (/نقض|طعن|جلسة/.test(normalized)) {
    const yearMatch = normalized.match(/لسنة\s*(\d+)\s*ق/);
    if (yearMatch) {
      const jy = Number(yearMatch[1]);
      if (jy < 1 || jy > 97) {
        return {
          status: 'FABRICATION_OR_ANOMALY_DETECTED',
          reason: `السنة القضائية (${jy} ق) خارج النطاق التاريخي الفعلي لمحكمة النقض المصرية.`,
        };
      }
    }
    const appealNumMatch = normalized.match(/رقم\s*(\d+)/);
    if (appealNumMatch && attachedPrecedents) {
      const matched = attachedPrecedents.find((p) => p.appealNumber === appealNumMatch[1]);
      if (matched) {
        const audited = auditPrecedentInput({ id: 'ext', ...matched });
        if (audited.verificationStatus === 'VERIFIED_PRECEDENT') {
          return {
            status: 'VERIFIED_PRECEDENT',
            reason: `حكم نقض متحقق كامل الأركان من المصدر (${matched.publishedSource}).`,
          };
        }
      }
    }
    return {
      status: 'UNVERIFIED_PRECEDENT',
      reason: 'UNVERIFIED_PRECEDENT — لم تتوافر بيانات الحكم الكاملة ومصدر النشر الرسمي والنص الحرفي للتحقق من صحته.',
    };
  }

  // Check statute claims
  const artMatch = normalized.match(/الماد[ةه]\s*(\d+)/);
  if (artMatch) {
    const artNum = artMatch[1];
    const artInt = Number(artNum);
    if (normalized.includes('مدني') && artInt > 1149) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في القانون المدني المصري (الحد الأقصى 1149).`,
      };
    }
    if (normalized.includes('إثبات') && artInt > 147) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون الإثبات رقم 25 لسنة 1968.`,
      };
    }
    if (normalized.includes('مرافعات') && artInt > 511) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون المرافعات رقم 13 لسنة 1968.`,
      };
    }
    if (normalized.includes('توقيع إلكتروني') && artInt > 29) {
      return {
        status: 'FABRICATION_OR_ANOMALY_DETECTED',
        reason: `المادة (${artNum}) غير موجودة في قانون التوقيع الإلكتروني رقم 15 لسنة 2004.`,
      };
    }

    if (attachedStatutes) {
      const ext = attachedStatutes.find((s) => {
        if (s.articleNumber !== artNum) return false;
        const secondWord = (s.lawName.split(' ')[1] ?? '').replace(/^ال/, '');
        return secondWord ? normalized.includes(secondWord) : true;
      });
      if (ext) {
        const audited = auditStatuteInput(ext, incidentDate);
        return {
          status: audited.verificationStatus,
          reason:
            audited.verificationStatus === 'VERIFIED_LEGAL_SOURCE'
              ? `نص متحقق رسميًا من (${ext.officialSource}).`
              : audited.temporalApplicabilityOnIncident,
        };
      }
    }

    if (normalized.includes('توقيع إلكتروني') && incidentDate && incidentDate < '2004-04-22') {
      return {
        status: 'TEMPORALLY_INAPPLICABLE',
        reason: `قانون التوقيع الإلكتروني رقم 15 لسنة 2004 لم يكن نافذًا في تاريخ الواقعة (${incidentDate}).`,
      };
    }

    return {
      status: 'UNVERIFIED_LEGAL_SOURCE',
      reason: 'UNVERIFIED_LEGAL_SOURCE — لا يتوفر نص تشريعي رسمي مرفق من الجريدة الرسمية للتحقق من رقم المادة ونصها وتعديلاتها.',
    };
  }

  return {
    status: 'UNVERIFIED_LEGAL_SOURCE',
    reason: 'UNVERIFIED_LEGAL_SOURCE — تعذر التحقق من المصدر الرسمي للمرجع المذكور.',
  };
}
