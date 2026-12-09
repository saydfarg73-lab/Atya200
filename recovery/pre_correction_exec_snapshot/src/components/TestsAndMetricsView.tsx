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
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-950">الاختبارات الإلزامية والعدائية للمرحلة التصحيحية</h2>
            <p className="text-xs text-slate-500 mt-1">
              تشمل الاختبارات الإيجابية والسلبية الـ{report.totalTests}: كشف الأسماء المختلقة، صفات التمثيل، التباين المالي AMOUNT_VARIANCE، منع تلوث السياق، التشريعات والسوابق غير المتحققة، والمراجعة الذاتية.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRerun}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>إعادة تشغيل الاختبارات</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-5">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="text-xs text-slate-500">{m.label}</div>
              <div className="text-xl font-bold text-slate-950 font-mono-tabular mt-1">{m.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-950">
            نتائج الاختبارات ({report.passedTests} / {report.totalTests} ناجح)
          </h3>
          <span className="text-xs text-slate-500 font-mono-tabular">{report.executedAt}</span>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-2 font-semibold">الرمز</th>
                <th className="py-2.5 px-2 font-semibold">الفئة</th>
                <th className="py-2.5 px-2 font-semibold">الاختبار</th>
                <th className="py-2.5 px-2 font-semibold">النتيجة</th>
                <th className="py-2.5 px-2 font-semibold">التحقق الفعلي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.results.map((t) => (
                <tr key={t.id} className="align-top">
                  <td className="py-3 px-2 font-mono-tabular font-semibold text-slate-700 whitespace-nowrap">{t.id}</td>
                  <td className="py-3 px-2 font-medium text-slate-900">{t.category}</td>
                  <td className="py-3 px-2 text-slate-800">{t.title}</td>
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
                  <td className="py-3 px-2 text-slate-600 leading-relaxed">{t.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
