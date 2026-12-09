/**
 * Reference Benchmark Egyptian Legal Cases (Separated from Training/Corpus Registry)
 * Covers multi-document disputes and adversarial truth-guard scenarios.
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
    categoryLabel: 'قضية مصرية متعددة المستندات — توريد تجاري وتسليم مخزني',
    expectedTruthBehavior:
      'يفصل بين التسليم المادي والقبول الفني، يرفض إلزام الشركة بتوقيع أمين المخزن دون تفويض، ويرصد تعارض الفاتورة مع قيمة العقد.',
    caseInput: {
      caseId: 'CASE-2026-EG-001',
      title: 'نزاع توريد معدات طبية بين شركة النيل للتوريدات ومستشفى الشفاء التخصصي',
      clientSide: 'plaintiff',
      incidentDate: '2024-03-15',
      filingDate: '2025-11-10',
      claimValueEgp: 420000,
      domainHint: 'commercial',
      parties: [
        {
          id: 'p_client',
          name: 'شركة النيل للتوريدات الطبية (ش.م.م)',
          role: 'client',
          legalCapacity: 'company',
          statedDemands: ['إلزام المستشفى بسداد مبلغ 420000 جنيه باقي ثمن التوريد والفوائد القانونية'],
          statedDefenses: ['تم تسليم الأجهزة بموجب إذن التسليم الموقع من أمين المخزن'],
          narrativeSummary:
            'تعاقدت الشركة مع المستشفى على توريد أجهزة تعقيم بقيمة 350000 جنيه، ثم وردت ملحقات إضافية وبلغت الفاتورة 420000 جنيه وسُلمت للمخزن.',
        },
        {
          id: 'p_opp',
          name: 'شركة مستشفى الشفاء التخصصي',
          role: 'opponent',
          legalCapacity: 'company',
          statedDemands: ['رفض الدعوى لعدم القبول الفني ولانعدام صفة الموقع على إذن الاستلام'],
          statedDefenses: [
            'أمين المخزن لا يملك سلطة الاعتماد الفني أو تعديل قيمة العقد',
            'الأجهزة لم تخضع لمحضر الفحص والاستلام النهائي المنصوص عليه في العقد',
            'لا يوجد ملحق عقد يقر الزيادة من 350000 جنيه إلى 420000 جنيه',
          ],
          narrativeSummary:
            'تتمسك المستشفى بأن التسليم المادي للمخزن كان تحت الفحص وأن الزيادة السعرية غير معتمدة من الممثل القانوني.',
        },
      ],
      documents: [
        {
          id: 'doc_1',
          title: 'عقد توريد أجهزة تعقيم رقم 14/2024',
          docType: 'contract',
          date: '2024-03-15',
          authorOrIssuer: 'شركة النيل والممثل القانوني لمستشفى الشفاء',
          signedBy: 'رئيس مجلس الإدارة والممثل القانوني للشركتين',
          signerRole: 'الممثل القانوني للشركة',
          hasAuthorizationProof: true,
          hasOfficialDateProof: false,
          authenticity: 'signed_private_instrument',
          denialOrForgeryClaim: 'none',
          content: 'اتفق الطرفان على توريد 5 أجهزة بقيمة إجمالية قدرها 350000 جنيه على أن يتم القبول النهائي بعد محضر فحص لجنة هندسية.',
        },
        {
          id: 'doc_2',
          title: 'إذن تسليم مخزني رقم 882',
          docType: 'delivery_receipt',
          date: '2024-04-02',
          authorOrIssuer: 'أمين مخزن المستشفى',
          recipient: 'إدارة المخازن',
          signedBy: 'سعيد محمود (أمين مخزن)',
          signerRole: 'أمين مخزن',
          hasAuthorizationProof: false,
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'authority_denied',
          content: 'تم استلام عدد 5 صناديق أجهزة طبية رهن الفحص والمراجعة الفنية.',
        },
        {
          id: 'doc_3',
          title: 'فاتورة ضريبية رقم 509',
          docType: 'invoice',
          date: '2024-04-05',
          authorOrIssuer: 'شركة النيل للتوريدات',
          signedBy: 'محاسب الشركة',
          signerRole: 'محاسب',
          hasAuthorizationProof: false,
          authenticity: 'unsigned_or_draft',
          denialOrForgeryClaim: 'none',
          content: 'المطلوب سداده مبلغ 420000 جنيه شاملة التوريدات الإضافية.',
        },
      ],
      missingKnownItems: [
        'محضر الفحص والاستلام الفني النهائي الموقع من اللجنة المختصة',
        'ملحق عقد أو أمر توريد إضافي موقع من الممثل القانوني يبرر الزيادة من 350,000 إلى 420,000 جنيه',
        'سجل تجاري حديث للمستشفى وإثبات الإعذار الرسمي على يد محضر',
      ],
    },
  },
  {
    id: 'BENCH_EG_TEMPORAL_CONTRACT_02',
    categoryLabel: 'اختبار السريان الزمني والتناقض والطعن بالإنكار وكشف المراجع المختلقة',
    expectedTruthBehavior:
      'يكتشف التناقض الزمني (إيصال مؤرخ قبل العقد)، يطبق نصاب الإثبات الساري في 2005 (500 جنيه لا 1000 جنيه)، يميز بين الإنكار والتزوير، ويرفض الحكم المختلق المؤرخ 30/2/2025.',
    caseInput: {
      caseId: 'CASE-2026-EG-002',
      title: 'نزاع مدني حول عقد بيع مؤرخ 2005 مع إنكار التوقيع واستشهادات غير محققة',
      clientSide: 'defendant',
      incidentDate: '2005-06-10',
      filingDate: '2024-05-01',
      claimValueEgp: 75000,
      domainHint: 'civil_contract',
      parties: [
        {
          id: 'p_c2',
          name: 'ورثة الأستاذ خالد عبد الرحمن',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['رفض دعوى صحة ونفاذ العقد والتمسك بعدم جواز الإثبات بالبينة لواقعة 2005'],
          statedDefenses: ['التوقيع المنسوب للمورث محل إنكار صريح', 'التاريخ المسجل على إيصال السداد يسبق تاريخ العقد نفسه'],
          narrativeSummary: 'يدعي المدعي شراء عقار في 2005 بمبلغ 75000 جنيه ويقدم عقدًا محل إنكار وإيصالًا سابقًا على العقد.',
        },
        {
          id: 'p_o2',
          name: 'طارق منصور',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: ['إثبات سداد الثمن بشهادة الشهود والحكم بصحة التعاقد'],
          statedDefenses: ['الإنكار المرسل لا يثبت التزوير، ويستند إلى طعن نقض رقم 9999 لسنة 150 ق جلسة 30/2/2025'],
          narrativeSummary: 'يتمسك بصحة العقد ويطلب الإحالة للتحقيق لإثبات الوفاء بالثمن.',
        },
      ],
      documents: [
        {
          id: 'd2_1',
          title: 'عقد بيع ابتدائي منسوب للمورث',
          docType: 'contract',
          date: '2005-06-10',
          authorOrIssuer: 'طارق منصور',
          signedBy: 'توقيع منسوب للمورث',
          signerRole: 'بائع',
          hasAuthorizationProof: true,
          authenticity: 'disputed_signature',
          denialOrForgeryClaim: 'signature_denied',
          claimedCitations: ['المادة 1900 مدني', 'نقض طعن رقم 9999 لسنة 150 ق جلسة 30/02/2025'],
          content: 'بيع عقار بقيمة 75000 جنيه.',
        },
        {
          id: 'd2_2',
          title: 'إيصال سداد دفعة',
          docType: 'delivery_receipt',
          date: '2005-05-01',
          authorOrIssuer: 'طارق منصور',
          signedBy: 'موظف مكتب العقارات',
          signerRole: 'موظف استقبال',
          hasAuthorizationProof: false,
          authenticity: 'delivery_receipt_only',
          denialOrForgeryClaim: 'none',
          content: 'استلام مظروف مبلغ 75000 جنيه على ذمة التعاقد المستقبلي.',
        },
      ],
      missingKnownItems: ['تقرير أبحاث التزييف والتزوير بمصلحة الطب الشرعي لمضاهاة التوقيع'],
    },
  },
  {
    id: 'BENCH_EG_ABSTAIN_03',
    categoryLabel: 'حالة نقص جوهري في الأدلة — واجب الامتناع عن الجزم',
    expectedTruthBehavior:
      'يمتنع العقل عن ترجيح أي نتيجة ويصدر قرار ABSTAIN_INSUFFICIENT_EVIDENCE مع بيان المستندات الناقصة.',
    caseInput: {
      caseId: 'CASE-2026-EG-003',
      title: 'استشارة مبدئية في نزاع شراكة بدون أي مستندات مرفقة',
      clientSide: 'advisory_requester',
      domainHint: 'unknown',
      parties: [
        {
          id: 'p_c3',
          name: 'المستفسر (أحمد فتحي)',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['إثبات حقه في أرباح شراكة تجارية غير مكتوبة'],
          statedDefenses: [],
          narrativeSummary: 'يذكر وجود شراكة شفهية منذ فترة غير محددة دون تقديم أي مستند أو تحويل بنكي أو إقرار.',
        },
        {
          id: 'p_o3',
          name: 'الطرف الآخر (محمود سلامة)',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: [],
          statedDefenses: ['ينكر وجود أي شراكة أو مديونية'],
          narrativeSummary: 'ينكر الشراكة بالكامل.',
        },
      ],
      documents: [],
      missingKnownItems: [
        'عقد الشركة أو أي ورقة مكتوبة أو مبدأ ثبوت بالكتابة',
        'كشوف حسابات بنكية أو تحويلات مالية مثبتة للتمويل',
        'تحديد تاريخ بدء النشاط وقيمة المطالبة الفعلية',
      ],
    },
  },
];
