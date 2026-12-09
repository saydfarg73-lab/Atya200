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
      outputSummary: `${trace.caseUnderstanding.indexedDocumentsCount} مستندات مفهرسة · ${trace.caseUnderstanding.legalRelationships.length} روابط قيد التحقق.`,
    },
    {
      index: '02',
      name: 'Fact Ledger + Source Provenance',
      arName: 'سجل الوقائع وسجل المصادر الإلزامي',
      stage: 'تصنيف الحقيقة والمصدر',
      outputSummary: `ثابتة: ${trace.factLedger.counts.proven} · مدعاة: ${trace.factLedger.counts.claimed} · متنازع عليها: ${trace.factLedger.counts.disputed} · مجهولة: ${trace.factLedger.counts.unknown}.`,
    },
    {
      index: '03',
      name: 'Evidence Matrix (6-Stage Split)',
      arName: 'مصفوفة الأدلة وفصل المراحل الست',
      stage: 'فحص الحجية والأصول',
      outputSummary: `إجمالي الأدلة: ${trace.evidenceMatrix.items.length} · حاسمة: ${trace.evidenceMatrix.decisiveCount} · ضعيفة أو صور غير محققة: ${trace.evidenceMatrix.defectiveOrUnverifiedCount}.`,
    },
    {
      index: '04',
      name: 'Timeline Reconstruction',
      arName: 'إعادة بناء التسلسل الزمني',
      stage: 'الربط الزمني',
      outputSummary: `${trace.timeline.events.length} أحداث مؤرخة · ${trace.timeline.anomalies.length} تعارضات زمنية.`,
    },
    {
      index: '05',
      name: 'Party Position Register',
      arName: 'سجل مواقف ودفوع الأطراف',
      stage: 'موازنة الخصوم',
      outputSummary: `${trace.partyPositions.positions.length} أطراف مسجلة مع أقوى دفوع الخصم.`,
    },
    {
      index: '06',
      name: 'Inference Guard',
      arName: 'حارس الاستدلال (10 قواعد حقيقة)',
      stage: 'منع القفز غير المسند',
      outputSummary: `رُصد ومنع ${trace.inferenceGuard.blockedJumpCount} قفزة أو خلط غير مسند.`,
    },
    {
      index: '07',
      name: 'Contradiction Detector',
      arName: 'كاشف التناقضات',
      stage: 'التمحيص المتقاطع',
      outputSummary: `${trace.contradictions.contradictions.length} تعارض مرصود (${trace.contradictions.hasMaterialContradictions ? 'تعارضات جوهرية' : 'لا توجد تعارضات جوهرية'}).`,
    },
    {
      index: '08',
      name: 'Alternative Hypotheses Engine',
      arName: 'محرك الفرضيات البديلة',
      stage: 'اختبار التفسيرات',
      outputSummary: `${trace.alternativeHypotheses.hypotheses.length} فرضيات مختبرة.`,
    },
    {
      index: '09',
      name: 'Egyptian Legal Research (7-Field Audit)',
      arName: 'التدقيق التشريعي الصارم',
      stage: 'التحقق من النصوص',
      outputSummary: `متحققة رسميًا: ${trace.legalResearch.verifiedStatutesCount} · UNVERIFIED_LEGAL_SOURCE: ${trace.legalResearch.unverifiedStatutesCount}.`,
    },
    {
      index: '10',
      name: 'Cassation Verification (7-Field Audit)',
      arName: 'تدقيق أحكام النقض الصارم',
      stage: 'التحقق القضائي',
      outputSummary: `سوابق موثقة: ${trace.cassationVerification.verifiedPrecedentsCount} · UNVERIFIED_PRECEDENT: ${trace.cassationVerification.unverifiedPrecedentsCount}.`,
    },
    {
      index: '11',
      name: 'Legal Qualification Engine',
      arName: 'محرك التكييف القانوني',
      stage: 'التكييف السليم',
      outputSummary: `${trace.legalQualification.primaryQualification}.`,
    },
    {
      index: '12',
      name: 'Procedural Review Engine',
      arName: 'محرك المراجعة الإجرائية',
      stage: 'الاختصاص والصفة والمواعيد',
      outputSummary: `${trace.proceduralReview.checks.length} فحوص إجرائية · ${trace.proceduralReview.possibleFormalDefenses.length} دفوع شكلية محتملة.`,
    },
    {
      index: '13',
      name: 'Legal Reasoning Engine',
      arName: 'الاستدلال المسند بالحدود والمصادر',
      stage: 'بناء الرأي المسند',
      outputSummary: `${trace.legalReasoning.steps.length} خطوات مسندة · source_refs: ${trace.legalReasoning.source_refs.length} · الامتناع: ${trace.legalReasoning.abstentionRequired ? 'مفعّل' : 'غير مطلوب'}.`,
    },
    {
      index: '14',
      name: 'Hallucination Auditor',
      arName: 'مدقق اختلاق المعلومات (جملةً جملة)',
      stage: 'التدقيق العدائي الذاتي',
      outputSummary: `مخالفات مرصودة ومعزولة: ${trace.hallucinationAudit.findings.length} · تسرب بالتقرير النهائي: ${trace.hallucinationAudit.currentReportViolationsFound}.`,
    },
    {
      index: '15',
      name: 'Consistency & Arabic Quality Gates',
      arName: 'مدقق الاتساق وجودة الصياغة العربية',
      stage: 'المراجعة المستقلة',
      outputSummary: `${trace.consistencyValidation.checks.filter((c) => c.passed).length}/${trace.consistencyValidation.checks.length} فحوص اتساق ناجحة.`,
    },
    {
      index: '16',
      name: 'Release & Responsibility Gate',
      arName: 'بوابة منع الإطلاق غير المسند',
      stage: 'REVIEW_REQUIRED / Fail-Closed',
      outputSummary: `outcomeStatus: ${trace.professionalResponsibility.outcomeStatus} · releaseAllowed: ${String(trace.professionalResponsibility.releaseAllowed)}.`,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E5DAC0] rounded-lg p-6">
        <h2 className="text-lg font-bold text-[#16120B]">البنية العقلية والتدقيقية المترابطة (16 وحدة)</h2>
        <p className="text-sm text-[#5C513D] mt-1">
          مخرجات التدقيق الفعلي المتبادلة بين الوحدات أثناء فحص القضية النشطة ({trace.caseId}).
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {engines.map((eng) => (
            <div key={eng.index} className="p-4 border border-[#E5DAC0] rounded-md bg-[#FAF7F0]/50 hover:border-[#C59B3B] transition-colors">
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B5D43]">
                <span className="font-mono-tabular font-semibold text-[#8A6314]">
                  {eng.index} · {eng.name}
                </span>
                <span>{eng.stage}</span>
              </div>
              <h3 className="text-sm font-bold text-[#16120B] mt-1.5">{eng.arName}</h3>
              <p className="text-xs text-[#4A3F2D] mt-2 leading-relaxed font-mono-tabular">
                {eng.outputSummary}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
