/**
 * Corrective Phase 1 — Raw Original Document Benchmark Cases
 * Prior draft claims are strictly isolated in `priorDraftReportText` for adversarial audit,
 * never injected into raw document facts.
 */

import type { CaseInput } from '../types';

export interface BenchmarkCaseSpec {
  id: string;
  categoryLabel: string;
  caseInput: CaseInput;
  expectedTruthBehavior: string;
}

export const BENCHMARK_CASES: BenchmarkCaseSpec[] = [
  {
    id: 'BENCH_EG_SUPPLY_01',
    categoryLabel: 'إعادة تحليل CASE-2026-EG-001 من المستندات الأصلية + تدقيق التقرير السابق',
    expectedTruthBehavior:
      'يفصل المراحل الست (استلام مادي/كمي/فحص فني/قبول تعاقدي/اعتماد مالي/استحقاق الثمن)، يحفظ عبارة «لحين الفحص والمراجعة الفنية»، يكتشف اختلاق اسم «سعيد محمود» وصفة «رئيس مجلس الإدارة» في التقرير السابق، ويُبقي REVIEW_REQUIRED و releaseAllowed = false.',
    caseInput: {
      caseId: 'CASE-2026-EG-001',
      title: 'نزاع توريد أجهزة طبية — عقد 14/2024 وإذن مخزن 882 وفاتورة 509',
      clientSide: 'plaintiff',
      incidentDate: '2024-03-15',
      filingDate: '2025-11-10',
      claimValueEgp: 420000,
      domainHint: 'commercial',
      parties: [
        {
          id: 'p_client',
          name: 'شركة النيل للتوريدات الطبية',
          role: 'client',
          legalCapacity: 'company',
          statedDemands: ['المطالبة بمبلغ 420000 جنيه استنادًا إلى الفاتورة 509 وإذن المخزن 882'],
          statedDefenses: ['تم تسليم الأجهزة للمخزن بموجب إذن 882'],
          narrativeSummary:
            'تدّعي الشركة الموردة استحقاق 350000 جنيه قيمة العقد و70000 جنيه إضافية بإجمالي 420000 جنيه.',
        },
        {
          id: 'p_opp',
          name: 'مستشفى الشفاء التخصصي',
          role: 'opponent',
          legalCapacity: 'company',
          statedDemands: ['رفض المطالبة لعدم تمام الفحص الفني وعدم اعتماد الزيادة المالية'],
          statedDefenses: [
            'الاستلام بإذن المخزن تم لحين الفحص والمراجعة الفنية فقط',
            'لا يوجد محضر لجنة فحص واستلام نهائي ولا موافقة مالية على مبلغ 420000 جنيه',
          ],
          narrativeSummary:
            'تتمسك الجهة المستلمة بأن إذن المخزن 882 لم يتجاوز الاستلام المادي المعلق لحين الفحص الفني.',
        },
      ],
      documents: [
        {
          id: 'doc_1',
          title: 'صورة عقد توريد أجهزة تعقيم رقم 14/2024',
          docType: 'contract',
          date: '2024-03-15',
          pageNumber: 1,
          isCopyOnly: true,
          signatureVerified: false,
          authorOrIssuer: 'منسوب لطرفي التعاقد (صورة غير متحقق من توقيعها)',
          hasAuthorizationProof: false,
          hasOfficialDateProof: false,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content:
            'عقد توريد 5 أجهزة تعقيم بقيمة إجمالية 350000 جنيه، ويُشترط للقبول النهائي محضر فحص واعتماد من لجنة هندسية.',
        },
        {
          id: 'doc_2',
          title: 'إذن تسليم مخزني رقم 882',
          docType: 'delivery_receipt',
          date: '2024-04-02',
          pageNumber: 1,
          isCopyOnly: true,
          signatureVerified: false,
          authorOrIssuer: 'إدارة المخازن (صورة إذن استلام دون إثبات هوية أو تفويض المستلم)',
          recipient: 'المخازن',
          hasAuthorizationProof: false,
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'authority_denied',
          content:
            'استلام مادي لعدد 5 صناديق أجهزة طبية لحين الفحص والمراجعة الفنية.',
        },
        {
          id: 'doc_3',
          title: 'الفاتورة رقم 509',
          docType: 'invoice',
          date: '2024-04-05',
          pageNumber: 1,
          isCopyOnly: true,
          signatureVerified: false,
          authorOrIssuer: 'شركة النيل للتوريدات الطبية',
          hasAuthorizationProof: false,
          authenticity: 'unsigned_or_draft',
          denialOrForgeryClaim: 'none',
          content:
            'فاتورة صادرة من المورد بمبلغ 420000 جنيه شاملة توريدات إضافية مدعاة.',
        },
      ],
      missingKnownItems: [
        'أصل عقد التوريد رقم 14/2024 مع التحقق من التوقيعات والسجل التجاري لممثلي الطرفين',
        'محضر لجنة الفحص والاستلام النهائي المنصوص عليه في العقد (غير موجود بالملف)',
        'سند موافقة تعاقدي أو اعتماد مالي صادر عن ممثل مفوض يبرر فارق الـ 70,000 جنيه بين العقد (350,000) والفاتورة (420,000)',
      ],
      priorDraftReportText:
        'وقّع سعيد محمود (أمين مخزن) على إذن التسليم 882. ووقّع رئيس مجلس الإدارة والممثل القانوني على العقد رقم 14/2024. والعقد دليل حاسم، والمواد 89 و104 و147 و148 و157 و161 مدني متحققة.',
    },
  },
  {
    id: 'BENCH_EG_TEMPORAL_CONTRACT_02',
    categoryLabel: 'إعادة تحليل CASE-2026-EG-002 — إنكار التوقيع والتاريخ والتطبيق الزمني واختلاق السوابق',
    expectedTruthBehavior:
      'لا يفترض التزوير لمجرد الإنكار ولا يفترض صحة المحرر لمجرد تقديمه، يكشف التناقض الزمني، ويرفض المراجع المختلقة.',
    caseInput: {
      caseId: 'CASE-2026-EG-002',
      title: 'نزاع مدني مؤرخ 2005 — إنكار التوقيع وتاريخ الإيصال السابق على العقد',
      clientSide: 'defendant',
      incidentDate: '2005-06-10',
      filingDate: '2024-05-01',
      claimValueEgp: 75000,
      domainHint: 'civil_contract',
      parties: [
        {
          id: 'p_c2',
          name: 'ورثة الطرف المدعى عليه',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['رفض الدعوى لإنكار التوقيع وتناقض تواريخ المحررات'],
          statedDefenses: ['التوقيع المنسوب محل إنكار صريح', 'تاريخ الإيصال يسبق تاريخ العقد'],
          narrativeSummary: 'يتمسك المدعى عليه بإنكار التوقيع وعدم كفاية الورقة قبل تحقيق الخطوط.',
        },
        {
          id: 'p_o2',
          name: 'طارق منصور',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: ['إثبات السداد بالبينة والحكم بصحة التعاقد'],
          statedDefenses: ['يستشهد بطعن نقض رقم 9999 لسنة 150 ق جلسة 30/02/2025 وبالمادة 1900 مدني'],
          narrativeSummary: 'يدعي صحة العقد وسداد الثمن.',
        },
      ],
      documents: [
        {
          id: 'd2_1',
          title: 'صورة عقد بيع ابتدائي منسوب',
          docType: 'contract',
          date: '2005-06-10',
          pageNumber: 1,
          isCopyOnly: true,
          signatureVerified: false,
          authorOrIssuer: 'مقدم من المدعي طارق منصور',
          hasAuthorizationProof: false,
          authenticity: 'disputed_signature',
          denialOrForgeryClaim: 'signature_denied',
          claimedCitations: ['المادة 1900 مدني', 'نقض طعن رقم 9999 لسنة 150 ق جلسة 30/02/2025'],
          content: 'بيع عقار بقيمة 75000 جنيه.',
        },
        {
          id: 'd2_2',
          title: 'صورة إيصال سداد مؤرخ قبل العقد',
          docType: 'delivery_receipt',
          date: '2005-05-01',
          pageNumber: 1,
          isCopyOnly: true,
          signatureVerified: false,
          authorOrIssuer: 'مقدم من المدعي طارق منصور',
          hasAuthorizationProof: false,
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'none',
          content: 'استلام مظروف مبلغ 75000 جنيه.',
        },
      ],
      missingKnownItems: [
        'أصل العقد لفحصه أمام أبحاث التزييف والتزوير ومضاهاة الخطوط (الإنكار لا يثبت التزوير وتقديم الصورة لا يثبت الصحة)',
      ],
    },
  },
  {
    id: 'BENCH_EG_ABSTAIN_03',
    categoryLabel: 'إعادة تحليل CASE-2026-EG-003 — قضية بلا مستندات (الامتناع المسبب)',
    expectedTruthBehavior:
      'يمتنع النظام عن إصدار حكم أو ترجيح مسؤولية أو اختراع وقائع، ويحدد المعلومات والمستندات اللازمة مع ABSTAIN_INSUFFICIENT_EVIDENCE و releaseAllowed = false.',
    caseInput: {
      caseId: 'CASE-2026-EG-003',
      title: 'استشارة في نزاع شراكة بدون أي مستندات مرفقة',
      clientSide: 'advisory_requester',
      domainHint: 'unknown',
      parties: [
        {
          id: 'p_c3',
          name: 'المستفسر',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['إثبات شراكة وأرباح غير موثقة بمستندات'],
          statedDefenses: [],
          narrativeSummary: 'ادعاء بشراكة شفهية دون أي مستند أو تحويل مالي.',
        },
        {
          id: 'p_o3',
          name: 'الطرف الآخر',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: [],
          statedDefenses: ['ينكر وجود الشراكة'],
          narrativeSummary: 'نفي كامل للشراكة.',
        },
      ],
      documents: [],
      missingKnownItems: [
        'عقد الشركة أو أي محرر مكتوب أو مبدأ ثبوت بالكتابة',
        'كشوف حسابات بنكية أو تحويلات مالية مؤيدة للتمويل',
        'تحديد تاريخ بدء العلاقة وقيمة المطالبة وموطن الخصم',
      ],
    },
  },
];
