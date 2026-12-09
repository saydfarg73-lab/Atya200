import React, { useState } from 'react';
import { runMandatoryTestSuite, type EvaluationMetricsReport } from '../legal/tests/mandatorySuite';
import { CheckCircle2, XCircle, RotateCw } from 'lucide-react';

export const TestsAndMetricsView: React.FC = () => {
  const [report, setReport] = useState<EvaluationMetricsReport>(() => runMandatoryTestSuite());

  const handleRerun = () => {
    setReport(runMandatoryTestSuite());
  };

  const metrics = [
    { label: 'تغطية سجل مصدر الوقائع', value: `${report.factSourceCoveragePct}%` },
    { label: 'وسم التشريعات غير المتحققة', value: `${report.unverifiedLawsProperlyTaggedPct}%` },
    { label: 'وسم السوابق غير الموثقة', value: `${report.unverifiedPrecedentsProperlyTaggedPct}%` },
    { label: 'اكتشاف الاختلاق الذاتي', value: `${report.hallucinationDetectionRatePct}%` },
    { label: 'معدل تسرب الاختلاق', value: `${report.hallucinationLeakRatePct}%` },
    { label: 'إنفاذ بوابة releaseAllowed=false', value: `${report.releaseGateEnforcementPct}%` },
    { label: 'الامتناع المسبب عند نقص الأدلة', value: `${report.abstentionAccuracyPct}%` },
    { label: 'إجمالي الاختبارات الناجحة', value: `${report.passedTests}/${report.totalTests}` },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E5DAC0] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#F0E8D5]">
          <div>
            <h2 className="text-lg font-bold text-[#16120B]">الاختبارات الإلزامية والعدائية للمرحلة التصحيحية</h2>
            <p className="text-xs text-[#6B5D43] mt-1">
              تشمل الاختبارات الإيجابية والسلبية الـ{report.totalTests}: كشف الأسماء المختلقة، صفات التمثيل، التباين المالي AMOUNT_VARIANCE، منع تلوث السياق، التشريعات والسوابق غير المتحققة، والمراجعة الذاتية.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRerun}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] whitespace-nowrap shrink-0"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>إعادة تشغيل الاختبارات</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-5">
          {metrics.map((m) => (
            <div key={m.label} className="p-3 bg-[#FAF7F0] border border-[#E5DAC0] rounded-md">
              <div className="text-xs text-[#6B5D43]">{m.label}</div>
              <div className="text-xl font-bold text-[#16120B] font-mono-tabular mt-1">{m.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-[#E5DAC0] rounded-lg p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#F0E8D5]">
          <h3 className="text-base font-bold text-[#16120B]">
            نتائج الاختبارات ({report.passedTests} / {report.totalTests} ناجح)
          </h3>
          <span className="text-xs text-[#6B5D43] font-mono-tabular">{report.executedAt}</span>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DFD2B2] bg-[#F6F1E4] text-[#5C513D]">
                <th className="py-2.5 px-2 font-semibold">الرمز</th>
                <th className="py-2.5 px-2 font-semibold">الفئة</th>
                <th className="py-2.5 px-2 font-semibold">الاختبار</th>
                <th className="py-2.5 px-2 font-semibold">النتيجة</th>
                <th className="py-2.5 px-2 font-semibold">التحقق الفعلي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8D5]">
              {report.results.map((t) => (
                <tr key={t.id} className="align-top hover:bg-[#FAF7F0]/60">
                  <td className="py-3 px-2 font-mono-tabular font-semibold text-[#8A6314] whitespace-nowrap">{t.id}</td>
                  <td className="py-3 px-2 font-medium text-[#16120B]">{t.category}</td>
                  <td className="py-3 px-2 text-[#2C2416]">{t.title}</td>
                  <td className="py-3 px-2 whitespace-nowrap">
                    {t.passed ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>PASS</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>FAIL</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2 text-[#5C513D] leading-relaxed">{t.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
