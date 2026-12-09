import { useMemo, useState } from 'react';
import { BENCHMARK_CASES } from './legal/benchmarks/referenceCases';
import { executeAttyaLegalPipeline } from './legal/pipeline';
import { DELIVERY_METADATA } from './legal/deliveryMetadata';
import type { CaseInput } from './legal/types';
import { CaseAnalysisView } from './components/CaseAnalysisView';
import { EnginesArchitectureView } from './components/EnginesArchitectureView';
import { TestsAndMetricsView } from './components/TestsAndMetricsView';
import { DeliveryPackageView } from './components/DeliveryPackageView';
import { Download } from 'lucide-react';

type MainSection = 'case_analysis' | 'engines' | 'tests' | 'delivery';

export default function App() {
  const [section, setSection] = useState<MainSection>('case_analysis');
  const [selectedCase, setSelectedCase] = useState<CaseInput>(BENCHMARK_CASES[0].caseInput);

  const trace = useMemo(() => executeAttyaLegalPipeline(selectedCase), [selectedCase]);

  const navItems: Array<{ id: MainSection; label: string }> = [
    { id: 'case_analysis', label: 'تحليل ملف القضية' },
    { id: 'engines', label: 'الـ16 وحدة عقلية' },
    { id: 'tests', label: 'الاختبارات الإلزامية' },
    { id: 'delivery', label: 'حزمة التسليم والوثائق' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <span className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
            ABQARYNO ATTYA
          </span>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`whitespace-nowrap shrink-0 pb-1 transition-colors border-b-2 ${
                  section === item.id
                    ? 'text-slate-950 border-slate-950 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center shrink-0">
            <a
              href={DELIVERY_METADATA.publicDownloadUrl}
              download={DELIVERY_METADATA.archiveFileName}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل حزمة التسليم</span>
            </a>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <nav className="flex md:hidden items-center gap-4 overflow-x-auto pt-3 mt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 ${
                section === item.id
                  ? 'text-slate-950 border-slate-950 font-semibold'
                  : 'border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {section === 'case_analysis' && (
          <CaseAnalysisView
            selectedCase={selectedCase}
            trace={trace}
            onSelectCase={setSelectedCase}
          />
        )}
        {section === 'engines' && <EnginesArchitectureView trace={trace} />}
        {section === 'tests' && <TestsAndMetricsView />}
        {section === 'delivery' && <DeliveryPackageView />}
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>عقل المستشار عطية القانوني · الحقيقة أولًا، ثم القانون، ثم الاستشارة المنضبطة</span>
          <span>للمراجعة المهنية الداخلية فقط — بوابة الاستشارة العامة والخاصة مغلقة (Fail-Closed)</span>
        </div>
      </footer>
    </div>
  );
}
