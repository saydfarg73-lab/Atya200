import React from 'react';
import type { ConsultationPipelineTrace } from '../legal/types';

interface EnginesArchitectureViewProps {
  trace: ConsultationPipelineTrace;
}

export const EnginesArchitectureView: React.FC<EnginesArchitectureViewProps> = ({ trace }) => {
  const engines = [
    {
      index: '01',
      name: 'Case Understanding Engine',
      arName: 'محرك فهم القضية وتحديد النزاع',
      stage: 'الاستيعاب والفهرسة',
      outputSummary: `${trace.caseUnderstanding.indexedDocumentsCount} مستندات مفهرسة · ${trace.caseUnderstanding.legalRelationships.length} روابط قانونية · ${trace.caseUnderstanding.coreQuestions.length} مسائل محل بحث.`,
    },
    {
      index: '02',
      name: 'Fact Ledger',
      arName: 'سجل الوقائع المصنف',
      stage: 'تصنيف الحقيقة',
      outputSummary: `ثابتة: ${trace.factLedger.counts.proven} · مدعاة: ${trace.factLedger.counts.claimed} · متنازع عليها: ${trace.factLedger.counts.disputed} · غير معلومة: ${trace.factLedger.counts.unknown}.`,
    },
    {
      index: '03',
      name: 'Evidence Matrix',
      arName: 'مصفوفة الأدلة والحجية',
      stage: 'تقييم الإثبات',
      outputSummary: `إجمالي الأدلة: ${trace.evidenceMatrix.items.length} · حاسمة: ${trace.evidenceMatrix.decisiveCount} · ضعيفة أو معلقة الحجية: ${trace.evidenceMatrix.defectiveOrUnverifiedCount}.`,
    },
    {
      index: '04',
      name: 'Timeline Reconstruction',
      arName: 'إعادة بناء التسلسل الزمني',
      stage: 'الربط الزمني',
      outputSummary: `${trace.timeline.events.length} أحداث مؤرخة · ${trace.timeline.anomalies.length} تعارضات زمنية · ${trace.timeline.undatedDocIds.length} مستند غير مؤرخ.`,
    },
    {
      index: '05',
      name: 'Party Position Register',
      arName: 'سجل مواقف ودفوع الأطراف',
      stage: 'موازنة الخصوم',
      outputSummary: `${trace.partyPositions.positions.length} أطراف مسجلة مع استخلاص أقوى دفوع الطرف الآخر ضد الموكل.`,
    },
    {
      index: '06',
      name: 'Inference Guard',
      arName: 'حارس الاستدلال (9 قواعد حقيقة)',
      stage: 'منع القفز غير المسند',
      outputSummary: `رُصد ومنع ${trace.inferenceGuard.blockedJumpCount} استنتاج غير مسند؛ القواعد التسع مفعّلة بالكامل.`,
    },
    {
      index: '07',
      name: 'Contradiction Detector',
      arName: 'كاشف التناقضات',
      stage: 'التمحيص المتقاطع',
      outputSummary: `${trace.contradictions.contradictions.length} تعارض مرصود (${trace.contradictions.hasMaterialContradictions ? 'توجد تعارضات جوهرية' : 'لا توجد تعارضات جوهرية'}).`,
    },
    {
      index: '08',
      name: 'Alternative Hypotheses Engine',
      arName: 'محرك الفرضيات البديلة',
      stage: 'اختبار التفسيرات',
      outputSummary: `${trace.alternativeHypotheses.hypotheses.length} فرضيات مختبرة (الموكل، الخصم، فرضية النقص الثبوتي).`,
    },
    {
      index: '09',
      name: 'Egyptian Legal Research Engine',
      arName: 'محرك التشريع المصري والسريان الزمني',
      stage: 'القانون الواجب التطبيق',
      outputSummary: `${trace.legalResearch.verifiedStatutes.length} نصوص متحققة السريان · ${trace.legalResearch.rejectedOrUnverifiedCitations.length} نصوص مرفوضة أو غير محققة.`,
    },
    {
      index: '10',
      name: 'Cassation Verification Engine',
      arName: 'محرك التحقق من أحكام ومبادئ النقض',
      stage: 'التدقيق القضائي',
      outputSummary: `${trace.cassationVerification.verifiedPrinciples.length} مبادئ مستقرة متحققة · ${trace.cassationVerification.rejectedCassationClaims.length} طعون خارجية مرفوضة لعدم التحقق أو الاختلاق.`,
    },
    {
      index: '11',
      name: 'Legal Qualification Engine',
      arName: 'محرك التكييف القانوني',
      stage: 'التكييف السليم',
      outputSummary: `${trace.legalQualification.primaryQualification} · استبعاد ${trace.legalQualification.rejectedAlternativeQualifications.length} تكييفات خاطئة.`,
    },
    {
      index: '12',
      name: 'Procedural Review Engine',
      arName: 'محرك المراجعة الإجرائية والدفوع الشكلية',
      stage: 'الاختصاص والصفة والمواعيد',
      outputSummary: `${trace.proceduralReview.checks.length} فحوص إجرائية · ${trace.proceduralReview.possibleFormalDefenses.length} دفوع شكلية محتملة.`,
    },
    {
      index: '13',
      name: 'Legal Reasoning Engine',
      arName: 'محرك الاستدلال القانوني المنضبط',
      stage: 'بناء الرأي والأسباب',
      outputSummary: `${trace.legalReasoning.steps.length} خطوات قياس منطقي · قرار الامتناع: ${trace.legalReasoning.abstentionRequired ? 'مفعّل' : 'غير مطلوب'}.`,
    },
    {
      index: '14',
      name: 'Consistency Validator',
      arName: 'مُحقق الاتساق النهائي',
      stage: 'المراجعة المستقلة',
      outputSummary: `${trace.consistencyValidation.checks.filter((c) => c.passed).length} من ${trace.consistencyValidation.checks.length} فحوص اتساق ناجحة.`,
    },
    {
      index: '15',
      name: 'Arabic Legal Quality Gate',
      arName: 'بوابة جودة الصياغة القانونية العربية',
      stage: 'دقة المصطلح',
      outputSummary: `${trace.arabicQualityGate.passed ? 'مجتازة' : 'مرفوضة'} · فحص ${trace.arabicQualityGate.auditedTerms.length} مصطلحات قانونية دقيقة.`,
    },
    {
      index: '16',
      name: 'Professional Responsibility Guard',
      arName: 'حارس الأمانة والمسؤولية المهنية',
      stage: 'بوابة Fail-Closed',
      outputSummary: `القرار: ${trace.professionalResponsibility.gateDecision} · حالة النشر العام/الخاص: مغلقة.`,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-lg font-bold text-slate-950">البنية العقلية المترابطة (16 وحدة متبادلة البيانات)</h2>
        <p className="text-sm text-slate-600 mt-1">
          تعرض هذه الشبكة المخرجات المنظمة الفعلية المتبادلة بين الوحدات الست عشرة أثناء معالجة القضية النشطة ({trace.caseId}).
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {engines.map((eng) => (
            <div key={eng.index} className="p-4 border border-slate-200 rounded-md bg-white">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono-tabular font-semibold text-slate-700">
                  {eng.index} · {eng.name}
                </span>
                <span>{eng.stage}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-950 mt-1.5">{eng.arName}</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed font-mono-tabular">
                {eng.outputSummary}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
