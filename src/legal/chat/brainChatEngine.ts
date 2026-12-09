/**
 * ABQARYNO ATTYA — Legal Brain Chat Engine
 * Connects interactive Arabic legal dialogue directly to the 16-engine pipeline,
 * hallucination auditor, freeform intake parser, and neutrality analyzer.
 * Enforces strict source provenance, UNVERIFIED_* tagging, and Fail-Closed gating.
 */

import { buildAuditedSentenceList, runHallucinationAuditor } from '../engines/hallucinationAuditor';
import { buildNeutralityAndInvarianceReport } from '../engines/neutralityAndInvariance';
import { parseFreeformArabicCase } from '../parsers/freeformCaseParser';
import { executeAttyaLegalPipeline } from '../pipeline';
import type {
  CaseDocument,
  CaseInput,
  ConsultationPipelineTrace,
  GateDecision,
  HallucinationFinding,
} from '../types';

export type ChatInteractionMode = 'consult' | 'new_case' | 'audit_draft';

export interface BrainResponseSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface BrainMessageMetadata {
  caseId: string;
  caseTitle: string;
  mode: ChatInteractionMode;
  outcomeStatus: GateDecision;
  releaseAllowed: boolean;
  sourceRefs: string[];
  provenFactsCount: number;
  unverifiedStatutesCount: number;
  unverifiedPrecedentsCount: number;
  hallucinationFindingsCount: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'brain';
  createdAt: string;
  text: string;
  mode: ChatInteractionMode;
  attachedDocTitle?: string;
  /** Structured Brain output */
  headline?: string;
  executiveSummary?: string;
  sections?: BrainResponseSection[];
  limitations?: string[];
  missingDocuments?: string[];
  metadata?: BrainMessageMetadata;
  /** Present when user analyzed a new case or attached doc in chat */
  generatedCaseInput?: CaseInput;
  pipelineSnapshot?: ConsultationPipelineTrace;
  auditFindings?: HallucinationFinding[];
}

export interface ChatSession {
  id: string;
  title: string;
  caseId: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface BrainQuickPrompt {
  id: string;
  label: string;
  mode: ChatInteractionMode;
  prompt: string;
}

export const BRAIN_QUICK_PROMPTS: BrainQuickPrompt[] = [
  {
    id: 'qp_full_consult',
    label: 'الاستشارة الشاملة والنتيجة المشروطة',
    mode: 'consult',
    prompt: 'قدّم استشارة قانونية شاملة للقضية الحالية مع بيان ما ثبت وما لم يثبت وحدود المبلغ الأصلي والزيادة.',
  },
  {
    id: 'qp_burden_inspection',
    label: 'عبء الإثبات وشرط الفحص الهندسي',
    mode: 'consult',
    prompt: 'حلّل عبء الإثبات وطبيعة شرط الفحص والاعتماد الهندسي، وهل يثبت تعنت المستشفى أو استحقاق الثمن؟',
  },
  {
    id: 'qp_contract_receipt',
    label: 'أصل العقد وإذن التسليم وتشغيل الأجهزة',
    mode: 'consult',
    prompt: 'ما أثر تقديم صورة العقد دون الأصل، وما حدود دلالة إذن التسليم المادي وتشغيل الأجهزة؟',
  },
  {
    id: 'qp_variance_authorities',
    label: 'زيادة الفاتورة وتفكيك السلطات الأربع',
    mode: 'consult',
    prompt: 'كيف نقيّم زيادة الفاتورة 70,000 جنيه مع تفكيك سلطة الشراء والاستلام والاعتماد المالي والإقرار بالدين؟',
  },
  {
    id: 'qp_limitation_defenses',
    label: 'التقادم وطلبات الخصم (عدم القبول / الرفض)',
    mode: 'consult',
    prompt: 'افحص مسألة التقادم وتاريخ رفع الدعوى، وميّز بين طلبات عدم القبول والرفض والطعون الإثباتية.',
  },
  {
    id: 'qp_parties_balance',
    label: 'رأي منفصل للموكل والخصم (الحياد)',
    mode: 'consult',
    prompt: 'قدّم رأيًا قانونيًا منفصلًا لكل طرف (المورد والمستشفى) وأقوى الحجج والدفوع ونقاط الضعف.',
  },
  {
    id: 'qp_audit_hallucination',
    label: 'تدقيق الاختلاق والتشريع والنقض والنواقص',
    mode: 'consult',
    prompt: 'اعرض نتائج مدقق الاختلاق وتقييم النصوص التشريعية وأحكام النقض والمستندات الناقصة وأسباب إغلاق البوابة.',
  },
];

function formatNumber(n: number | undefined): string {
  return n !== undefined ? n.toLocaleString('en-US') : 'غير محدد';
}

function buildMetadata(
  caseInput: CaseInput,
  trace: ConsultationPipelineTrace,
  mode: ChatInteractionMode
): BrainMessageMetadata {
  return {
    caseId: trace.caseId,
    caseTitle: caseInput.title,
    mode,
    outcomeStatus: trace.professionalResponsibility.outcomeStatus,
    releaseAllowed: trace.professionalResponsibility.releaseAllowed,
    sourceRefs: trace.report.prevailingOutcomeAndReasons.source_refs,
    provenFactsCount: trace.factLedger.counts.proven,
    unverifiedStatutesCount: trace.legalResearch.unverifiedStatutesCount,
    unverifiedPrecedentsCount: trace.cassationVerification.unverifiedPrecedentsCount,
    hallucinationFindingsCount: trace.hallucinationAudit.findings.length,
  };
}

function createWelcomeBrainMessage(caseInput: CaseInput, trace: ConsultationPipelineTrace): ChatMessage {
  const breakdown = trace.report.prevailingOutcomeAndReasons.amountBreakdown;
  const sections: BrainResponseSection[] = [
    {
      heading: '01. جاهزية الملف ونتيجة بوابة الإطلاق',
      paragraphs: [
        trace.report.prevailingOutcomeAndReasons.outcome,
        trace.report.proofStandardNote,
      ],
      bullets: [
        `معرف القضية النشطة: ${caseInput.caseId}`,
        `عدد المستندات المرفقة: ${caseInput.documents.length}`,
        `الوقائع الثابتة بأصول متحققة: ${trace.factLedger.counts.proven} · الادعاءات والمحتوى غير المتحقق: ${trace.factLedger.counts.claimed + trace.factLedger.counts.disputed}`,
        ...(breakdown
          ? [
              `مبلغ العقد المنسوب: ${formatNumber(breakdown.contractAmountEgp)} جنيه مصري · مطالبة الفاتورة: ${formatNumber(breakdown.invoiceAmountEgp)} جنيه مصري · الفرق الحسابي: ${formatNumber(breakdown.arithmeticVarianceEgp !== undefined ? Math.abs(breakdown.arithmeticVarianceEgp) : undefined)} جنيه مصري`,
            ]
          : []),
      ],
    },
    {
      heading: '02. كيف تحاور العقل في هذه الجلسة؟',
      bullets: [
        'اسأل عن أي نقطة في القضية النشطة (عبء الإثبات، شرط الفحص، أصل العقد، إذن التسليم، تشغيل الأجهزة، الفاتورة والزيادة، تفكيك السلطات، التقادم، طلبات الخصم).',
        'استخدم وضع «تحليل وقائع أو مستند جديد» للصق وقائع نزاع أو إرفاق مستند مباشر وتشغيل الـ16 وحدة عقلية عليه.',
        'استخدم وضع «تدقيق مسودة نصية» لفحص أي مذكرة قانونية وكشف الأسماء أو الصفات أو النصوص المختلقة غير المسندة.',
      ],
    },
  ];

  return {
    id: `brain_welcome_${Date.now()}`,
    role: 'brain',
    createdAt: new Date().toISOString(),
    text: trace.report.prevailingOutcomeAndReasons.outcome,
    mode: 'consult',
    headline: `جلسة التحليل والاستشارة القانونية — ${caseInput.title}`,
    executiveSummary:
      'يعمل عقل المستشار عطية بقاعدة الحقيقة أولًا: لا يثبت واقعة إلا بأصلها أو مصدرها المرفق، ولا يصف تشريعًا أو حكم نقض بالتحقق دون مصدر رسمي ونص حرفي.',
    sections,
    limitations: trace.report.prevailingOutcomeAndReasons.limitations,
    missingDocuments: trace.report.missingDocuments,
    metadata: buildMetadata(caseInput, trace, 'consult'),
    pipelineSnapshot: trace,
  };
}

export function createInitialChatSession(caseInput: CaseInput, existingTrace?: ConsultationPipelineTrace): ChatSession {
  const trace = existingTrace ?? executeAttyaLegalPipeline(caseInput);
  const now = new Date().toISOString();
  return {
    id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: `جلسة ${caseInput.caseId}`,
    caseId: caseInput.caseId,
    createdAt: now,
    updatedAt: now,
    messages: [createWelcomeBrainMessage(caseInput, trace)],
  };
}

function buildBurdenSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  const hasDelivery = trace.evidenceMatrix.items.some((e) => e.docType === 'delivery_receipt');
  return {
    heading: 'عبء الإثبات وتوزيعه المنضبط',
    paragraphs: [
      'يقع على المدعي/المطالب عبء إثبات أصل العقد الصحيح وصحة توقيع وصفة موقعيه، وإثبات التنفيذ المطابق للمواصفات واستحقاق الثمن، ولا ينتقل هذا العبء تلقائيًا إلى المستلم بمجرد وجود إذن استلام مادي مقيد.',
    ],
    bullets: [
      `الوقائع الثابتة بأصول متحققة في الملف الراهن: ${trace.factLedger.counts.proven} (لأن المستندات المعروضة صور ضوئية أو غير متحقق من توقيعها).`,
      ...(hasDelivery
        ? [
            'وجود إذن استلام مادي معلق بعبارة «لحين الفحص والمراجعة الفنية» لا يعفي المورد من إثبات محتوى الصناديق ومطابقتها للأجهزة المتفق عليها.',
            'إذا تمسك الطرف المستلم بدفع إيجابي مستقل (مثل وقوع فحص كشف عيوبًا محددة أو إخطار رفض)، وقع عليه عبء إثبات ذلك الدفع المستقل دون خلط مع عبء المورد الأصلي في إثبات التوريد والمطابقة.',
          ]
        : ['في غياب مستندات تسليم أصلية، يظل عبء إثبات التعاقد والتنفيذ قائمًا على عاتق مدعي الاستحقاق.']),
      'القاعدة الإثباتية المقارنة غير مرفق نصها التشريعي الرسمي في الملف المحلي (UNVERIFIED_LEGAL_SOURCE).',
    ],
  };
}

function buildInspectionSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  const contractDoc = trace.evidenceMatrix.items.find((d) => d.docType === 'contract');
  const deliveryDoc = trace.evidenceMatrix.items.find((d) => d.docType === 'delivery_receipt');
  return {
    heading: 'شرط الفحص الهندسي ومسألة التعنت وطبيعة الاستحقاق',
    paragraphs: [
      contractDoc
        ? `اللفظ الظاهر في صورة العقد (${contractDoc.title}) يعلق «القبول النهائي» على محضر فحص واعتماد من لجنة هندسية، بينما لم تُرفق بقية بنود العقد الخاصة بشروط ومواعيد استحقاق الثمن.`
        : 'لا يتضمن الملف عقدًا مفصلًا لبند الفحص ومواعيد الاستحقاق.',
    ],
    bullets: [
      'طبيعة الشرط: لا يصح المساواة الآلية بين «القبول النهائي» و«استحقاق الثمن» قبل فحص كامل بنود العقد (بند السداد والدفعات).',
      'مسألة تعطيل الشرط والتعنت: لا يجوز وصف الطرف المستلم بالتعنت لعدم وجود محضر فحص ما لم يثبت من نص العقد الكامل من المكلف بدعوة اللجنة وميعادها، وما لم تُرفق إنذارات أو مراسلات تثبت طلب الفحص وامتناع الخصم بغير مسوغ.',
      ...(deliveryDoc
        ? ['إذن التسليم المادي مقيد صراحةً بعبارة «لحين الفحص والمراجعة الفنية»، وهو لا يغني عن محضر اللجنة الهندسية.']
        : []),
    ],
  };
}

function buildOriginalAndOperationSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  const contractDoc = trace.evidenceMatrix.items.find((d) => d.docType === 'contract');
  return {
    heading: 'حجية أصل العقد مقابل الصورة، وحدود التسليم وتشغيل الأجهزة',
    bullets: [
      contractDoc
        ? `مستند العقد (${contractDoc.title}): ${contractDoc.isCopyOnly ? 'مقدم كصورة ضوئية فقط وغير متحقق من توقيعه وأصله' : 'مقدم بأصل متحقق التوقيع'}. بالصورة وحدها تسقط الحجية عند الجحد؛ وعند فرض تقديم الأصل وتوثيق التوقيع وصفة الموقّعين يثبت قيام الالتزام العقدي وشروطه، لكن لا يثبت به وحده التنفيذ أو المطابقة.`
        : 'لا يوجد أصل عقد متحقق بالملف.',
      'إذن التسليم المادي (إن وُجد بذكر صناديق): لا يثبت محتوى الصناديق دون محضر فتح وجرد، ولا يثبت تفويض المستلم دون سند تمثيل.',
      'تشغيل الأجهزة: غير ثابت في أوراق الملف الراهن أصلًا؛ وحتى على فرض ثبوته بأدلة خارجية، فلا يُعد دليلًا قاطعًا على القبول النهائي أو استحقاق كامل الثمن، وإنما يُفحص كقرينة محتملة مع المطابقة الفنية وشروط التجربة في العقد ووجود أو غياب الإخطار بالعيوب.',
    ],
  };
}

function buildVarianceAndAuthoritiesSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  const breakdown = trace.report.prevailingOutcomeAndReasons.amountBreakdown;
  return {
    heading: 'الفاتورة والزيادة المالية وتفكيك السلطات الأربع',
    paragraphs: [
      breakdown
        ? `${breakdown.varianceDescription} — قيمة العقد المنسوبة: ${formatNumber(breakdown.contractAmountEgp)} جنيه مصري، ومطالبة الفاتورة: ${formatNumber(breakdown.invoiceAmountEgp)} جنيه مصري، والفرق: ${formatNumber(breakdown.arithmeticVarianceEgp !== undefined ? Math.abs(breakdown.arithmeticVarianceEgp) : undefined)} جنيه مصري.`
        : 'لا يظهر تباين حسابي موثق بين عقد وفاتورة في المدخلات، مع إخضاع أي مطالبة بفاتورة أحادية للفحص المستندي.',
    ],
    table: {
      headers: ['السلطة / التصرف', 'ما يثبته المستند وحده', 'ما لا يثبته وحده'],
      rows: [
        ['سلطة الشراء (أمر شراء مفوض)', 'ثبوت طلب التوريد في حدود النصاب المالي للتفويض', 'لا يثبت التنفيذ الفعلي أو الاستلام أو المطابقة أو اعتماد الفاتورة'],
        ['سلطة الاستلام (أمين مخزن مخول بالقبض)', 'ثبوت الاستلام المادي المخزني للموصوف بالمحرر فقط', 'لا يثبت طلب التوريد أو المطابقة الفنية أو اعتماد القيمة'],
        ['سلطة الاعتماد المالي (مدير مالي)', 'ثبوت الموافقة الحسابية/المالية داخل الصلاحية', 'لا يثبت التوريد الفعلي بالمخازن أو الطلب المسبق عند المنازعة'],
        ['الإقرار بالدين (ممثل قانوني)', 'تصريح مقيد بفحص حجيته وسلطة المقر ونطاق التفويض والسبب', 'لا يُنتج أثره تلقائيًا إذا جاوز التفويض أو خلا من السبب/الواقع'],
        ['اجتماع السلطات الثلاث في توقيع واحد', 'اجتماع الدلائل الظاهرية في محرر واحد بعد ثبوت الأصل', 'لا يثبت الاستحقاق تلقائيًا قبل فحص التنفيذ والمطابقة والقيمة وحلول الأداء'],
      ],
    },
    bullets: [
      'الفاتورة الأحادية غير الموقعة لا تكفي وحدها لإثبات الزيادة، غير أن الباب يظل مفتوحًا لفحص أي أوامر شراء إضافية أو مراسلات معتمدة أو إقرارات أو سجلات استلام وانتفاع فعلي.',
    ],
  };
}

function buildLimitationAndDefensesSection(caseInput: CaseInput, trace: ConsultationPipelineTrace): BrainResponseSection {
  const filingDate = caseInput.filingDate;
  const hasCourtFiling = caseInput.documents.some((d) => d.docType === 'court_filing');
  return {
    heading: 'التقادم وتوثيق التواريخ وطلبات الخصم (عدم القبول مقابل الرفض)',
    bullets: [
      `تاريخ رفع الدعوى (${filingDate ?? 'غير محدد'}): ${hasCourtFiling ? 'مستند لصحيفة قضائية مرفقة' : 'UNVERIFIED — ورد في البيانات الوصفية فقط دون صحيفة دعوى مختومة أو سجل قضائي مرفق'}.`,
      'حساب التقادم: لا يبدأ من تاريخ تحرير العقد أو التسليم المادي وحده، ولا يصح البت فيه قبل توثيق (1) طبيعة العلاقة القانونية (تجارية/مدنية/إدارية)، (2) تاريخ استحقاق الدين التعاقدي، (3) تاريخ قيد الدعوى رسميًا، (4) قواطع وموانع التقادم (جميع النصوص التشريعية للمدد غير مرفقة: UNVERIFIED_LEGAL_SOURCE).',
      `التمييز في طلبات الخصم: يُتقدم أولًا بالطعون الإثباتية (جحد الصور الضوئية / إنكار التوقيع أو التفويض)، يليها الدفع بـ«عدم القبول» فقط إذا قام سببه في انتفاء الصفة أو وجود شرط عقدي صريح يمنع التقاضي قبل الأوان، ثم طلب «الرفض الموضوعي» لعجز الإثبات، مع عرض الدفوع الإجرائية المرصودة (${trace.proceduralReview.possibleFormalDefenses.slice(0, 2).join('؛ ')}).`,
    ],
  };
}

function buildPartiesBalanceSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  const neutrality = buildNeutralityAndInvarianceReport(trace);
  return {
    heading: 'الميزان المتوازن — رأي منفصل لكل طرف',
    bullets: [
      `موقف الطرف المورد / المدعي: ${neutrality.clientSide.strongestArguments.join(' ')}`,
      `ما يقوي موقف المورد: ${neutrality.clientSide.evidenceThatStrengthensPosition.join(' | ')}`,
      `موقف الطرف المقابل / المستشفى: ${neutrality.opponentSide.strongestArguments.join(' ')}`,
      `ما يقوي موقف الخصم: ${neutrality.opponentSide.evidenceThatStrengthensPosition.join(' | ')}`,
      ...neutrality.opponentSide.criticalVulnerabilities.map((v) => `محذور دفاعي للخصم: ${v}`),
    ],
  };
}

function buildAuditAndGateSection(trace: ConsultationPipelineTrace): BrainResponseSection {
  return {
    heading: 'مدقق الاختلاق والتشريع والنقض وبوابة الإطلاق',
    bullets: [
      trace.hallucinationAudit.auditSummary,
      ...trace.hallucinationAudit.findings.slice(0, 6).map(
        (f) => `[${f.category}] ${f.offendingText} — الإجراء: ${f.actionTaken} (${f.correctionReason})`
      ),
      `التشريعات المصرية: ${trace.legalResearch.verifiedStatutesCount} موثقة · ${trace.legalResearch.unverifiedStatutesCount} بحالة UNVERIFIED_LEGAL_SOURCE.`,
      `أحكام محكمة النقض: ${trace.cassationVerification.verifiedPrecedentsCount} موثقة · ${trace.cassationVerification.unverifiedPrecedentsCount} بحالة UNVERIFIED_PRECEDENT.`,
      `حالة البوابة الإلزامية: ${trace.professionalResponsibility.outcomeStatus} · releaseAllowed = ${String(trace.professionalResponsibility.releaseAllowed)}`,
    ],
  };
}

function buildFullConsultationSections(caseInput: CaseInput, trace: ConsultationPipelineTrace): BrainResponseSection[] {
  return [
    {
      heading: '01. النتيجة التنفيذية والتكييف العام',
      paragraphs: [
        trace.report.prevailingOutcomeAndReasons.outcome,
        `التكييف القانوني الأولي: ${trace.legalQualification.primaryQualification} — ${trace.legalQualification.legalBasisSummary}`,
      ],
      bullets: [
        `الوقائع الثابتة بأصولها: ${trace.factLedger.counts.proven} · الوقائع المدعاة/المتنازع عليها: ${trace.factLedger.counts.claimed + trace.factLedger.counts.disputed}`,
        ...trace.report.claimedAndDisputedFacts.slice(0, 4),
      ],
    },
    buildBurdenSection(trace),
    buildInspectionSection(trace),
    buildOriginalAndOperationSection(trace),
    buildVarianceAndAuthoritiesSection(trace),
    buildLimitationAndDefensesSection(caseInput, trace),
    buildPartiesBalanceSection(trace),
    buildAuditAndGateSection(trace),
  ];
}

export function generateBrainChatReply(params: {
  userText: string;
  mode: ChatInteractionMode;
  activeCase: CaseInput;
  activeTrace: ConsultationPipelineTrace;
  attachedDoc?: {
    title: string;
    docType: CaseDocument['docType'];
    isCopyOnly: boolean;
    signatureVerified: boolean;
    content: string;
  };
}): ChatMessage {
  const { userText, mode, activeCase, activeTrace, attachedDoc } = params;
  const trimmed = userText.trim();
  const now = new Date().toISOString();

  // Mode 3: Adversarial Draft Audit
  if (mode === 'audit_draft') {
    const simulatedInput: CaseInput = {
      ...activeCase,
      priorDraftReportText: trimmed,
    };
    const draftTrace = executeAttyaLegalPipeline(simulatedInput);
    const customAudit = runHallucinationAuditor({
      input: simulatedInput,
      factLedger: draftTrace.factLedger,
      reportSentences: [
        ...trimmed
          .split(/[\n.!؟]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        ...buildAuditedSentenceList(draftTrace.report),
      ],
    });

    const sections: BrainResponseSection[] = [
      {
        heading: 'نتيجة تدقيق المسودة النصية من الاختلاق',
        paragraphs: [
          customAudit.findings.length === 0
            ? 'لم يرصد مدقق الاختلاق أسماء أو صفات أو مبالغ أو استشهادات غير مسندة متعارضة مع المستندات المرفقة، مع بقاء أي نص تشريعي أو حكم نقض غير مرفق مصدره بحالة UNVERIFIED.'
            : `تم رصد (${customAudit.findings.length}) مخالفة أو ادعاء غير مسند بأصل المستندات المرفقة في القضية ${activeCase.caseId}.`,
        ],
        ...(customAudit.findings.length > 0
          ? {
              table: {
                headers: ['التصنيف', 'النص المرصود', 'الإجراء', 'سبب التدقيق'],
                rows: customAudit.findings.map((f) => [
                  f.category,
                  f.offendingText,
                  f.actionTaken,
                  f.correctionReason,
                ]),
              },
            }
          : {}),
      },
    ];

    return {
      id: `brain_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'brain',
      createdAt: now,
      text: customAudit.auditSummary,
      mode,
      headline: `تقرير تدقيق المسودة — ${activeCase.caseId}`,
      executiveSummary: customAudit.auditSummary,
      sections,
      limitations: draftTrace.report.prevailingOutcomeAndReasons.limitations,
      missingDocuments: draftTrace.report.missingDocuments,
      metadata: buildMetadata(simulatedInput, draftTrace, mode),
      auditFindings: customAudit.findings,
      pipelineSnapshot: draftTrace,
    };
  }

  // Mode 2: Parse & Analyze New Case Facts or Attached Document
  if (mode === 'new_case' || attachedDoc) {
    let targetCase: CaseInput;
    if (mode === 'new_case') {
      targetCase = parseFreeformArabicCase({
        caseTitle: `تحليل حواري جديد — ${trimmed.slice(0, 42)}${trimmed.length > 42 ? '...' : ''}`,
        rawText: trimmed,
      });
    } else {
      targetCase = {
        ...activeCase,
      };
    }

    if (attachedDoc) {
      const customDoc: CaseDocument = {
        id: `DOC-CHAT-${Date.now()}`,
        title: attachedDoc.title.trim() || 'مستند مرفق في المحادثة',
        docType: attachedDoc.docType,
        pageNumber: 1,
        isCopyOnly: attachedDoc.isCopyOnly,
        signatureVerified: attachedDoc.signatureVerified,
        sourceVerificationMethod:
          !attachedDoc.isCopyOnly && attachedDoc.signatureVerified
            ? 'original_visual_inspection'
            : 'raw_text_or_ocr_unverified',
        currencyUnit: 'EGP',
        authorOrIssuer: attachedDoc.signatureVerified ? 'موقّع متحقق منه' : 'غير متحقق من توقيعه وأصله',
        hasAuthorizationProof: attachedDoc.signatureVerified && !attachedDoc.isCopyOnly,
        authenticity: attachedDoc.signatureVerified ? 'signed_private_instrument' : 'unsigned_or_draft',
        denialOrForgeryClaim: 'none',
        content: attachedDoc.content.trim(),
      };
      targetCase = {
        ...targetCase,
        documents: [...targetCase.documents, customDoc],
      };
    }

    const newTrace = executeAttyaLegalPipeline(targetCase);
    const sections = buildFullConsultationSections(targetCase, newTrace);

    return {
      id: `brain_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'brain',
      createdAt: now,
      text: newTrace.report.prevailingOutcomeAndReasons.outcome,
      mode: mode === 'new_case' ? 'new_case' : 'consult',
      headline: `تحليل الـ16 وحدة عقلية — ${targetCase.caseId}`,
      executiveSummary: newTrace.report.prevailingOutcomeAndReasons.outcome,
      sections,
      limitations: newTrace.report.prevailingOutcomeAndReasons.limitations,
      missingDocuments: newTrace.report.missingDocuments,
      metadata: buildMetadata(targetCase, newTrace, mode),
      generatedCaseInput: targetCase,
      pipelineSnapshot: newTrace,
    };
  }

  // Mode 1: Legal Consultation Q&A grounded in Active Case Trace
  const lower = trimmed;
  const wantsFull = /شامل|كامل|ملخص|استشارة عامة|كل الجوانب|تقرير/.test(lower);
  const wantsBurden = /عبء|إثبات|انتقال|من يثبت/.test(lower);
  const wantsInspection = /فحص|لجنة|هندس|تعنت|تعطيل|قبول/.test(lower);
  const wantsOriginalOrUse = /أصل|صورة|تشغيل|استخدام|انتفاع|إذن|882|مخزن|صناديق/.test(lower);
  const wantsVarianceOrAuth = /فاتورة|509|زيادة|70|420|350|سلطة|تفكيك|إقرار|مدير|مالي|شراء|إضافية|فارق/.test(lower);
  const wantsLimitationOrDefenses = /تقادم|تاريخ|2025|ميعاد|رفع|عدم القبول|رفض|دفع|طلبات|دفاع/.test(lower);
  const wantsParties = /مورد|مستشفى|موكل|خصم|منفصل|حياد|رأي|حجج/.test(lower);
  const wantsAuditOrLaw = /اختلاق|مدقق|نواقص|ناقص|تشريع|قانون|مادة|نقض|بوابة|إطلاق|سعيد محمود|موثق/.test(lower);

  const matchedSections: BrainResponseSection[] = [];

  if (wantsFull) {
    matchedSections.push(...buildFullConsultationSections(activeCase, activeTrace));
  } else {
    if (wantsBurden) matchedSections.push(buildBurdenSection(activeTrace));
    if (wantsInspection) matchedSections.push(buildInspectionSection(activeTrace));
    if (wantsOriginalOrUse) matchedSections.push(buildOriginalAndOperationSection(activeTrace));
    if (wantsVarianceOrAuth) matchedSections.push(buildVarianceAndAuthoritiesSection(activeTrace));
    if (wantsLimitationOrDefenses) matchedSections.push(buildLimitationAndDefensesSection(activeCase, activeTrace));
    if (wantsParties) matchedSections.push(buildPartiesBalanceSection(activeTrace));
    if (wantsAuditOrLaw) matchedSections.push(buildAuditAndGateSection(activeTrace));

    if (matchedSections.length === 0) {
      // Intelligent grounded synthesis for any custom question on the active case
      matchedSections.push(
        {
          heading: 'الرد المباشر المسند إلى ملف القضية',
          paragraphs: [
            `في ضوء ملف القضية النشطة (${activeCase.caseId} — ${activeCase.title}): ${activeTrace.report.prevailingOutcomeAndReasons.outcome}`,
            `التكييف القانوني المبدئي: ${activeTrace.legalQualification.primaryQualification}. ${activeTrace.legalQualification.legalBasisSummary}`,
          ],
          bullets: [
            `سؤالك المطروح: «${trimmed}»`,
            `الوقائع الثابتة بأصولها الآن: ${activeTrace.factLedger.counts.proven} · الوقائع المدعاة أو المتنازع عليها: ${activeTrace.factLedger.counts.claimed + activeTrace.factLedger.counts.disputed}`,
            ...activeTrace.legalReasoning.steps.slice(0, 3).map((s) => `${s.issue}: ${s.reasonedConclusion}`),
          ],
        },
        buildPartiesBalanceSection(activeTrace),
        buildAuditAndGateSection(activeTrace)
      );
    }
  }

  const executiveSummary =
    matchedSections[0]?.paragraphs?.[0] ?? activeTrace.report.prevailingOutcomeAndReasons.outcome;

  return {
    id: `brain_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    role: 'brain',
    createdAt: now,
    text: executiveSummary,
    mode: 'consult',
    headline: `رد العقل القانوني — ${activeCase.caseId}`,
    executiveSummary,
    sections: matchedSections,
    limitations: activeTrace.report.prevailingOutcomeAndReasons.limitations,
    missingDocuments: activeTrace.report.missingDocuments,
    metadata: buildMetadata(activeCase, activeTrace, 'consult'),
    pipelineSnapshot: activeTrace,
  };
}
