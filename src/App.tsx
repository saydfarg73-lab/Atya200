import { useMemo, useState } from 'react';
import { BENCHMARK_CASES } from './legal/benchmarks/referenceCases';
import { executeAttyaLegalPipeline } from './legal/pipeline';
import { DELIVERY_METADATA } from './legal/deliveryMetadata';
import type { CaseInput } from './legal/types';
import { BrainChatView } from './components/BrainChatView';
import { CaseAnalysisView } from './components/CaseAnalysisView';
import { EnginesArchitectureView } from './components/EnginesArchitectureView';
import { TestsAndMetricsView } from './components/TestsAndMetricsView';
import { DeliveryPackageView } from './components/DeliveryPackageView';
import { Download } from 'lucide-react';

type MainSection = 'brain_chat' | 'case_analysis' | 'engines' | 'tests' | 'delivery';

export default function App() {
  const [section, setSection] = useState<MainSection>('brain_chat');
  const [selectedCase, setSelectedCase] = useState<CaseInput>(BENCHMARK_CASES[0].caseInput);

  const trace = useMemo(() => executeAttyaLegalPipeline(selectedCase), [selectedCase]);

  const navItems: Array<{ id: MainSection; label: string }> = [
    { id: 'brain_chat', label: 'المحادثة مع العقل' },
    { id: 'case_analysis', label: 'تحليل ملف القضية' },
    { id: 'engines', label: 'الـ16 وحدة عقلية' },
    { id: 'tests', label: 'الاختبارات الإلزامية' },
    { id: 'delivery', label: 'حزمة التسليم والوثائق' },
  ];

  return (
    <div id="app-shell-root" className="min-h-screen bg-[#FAF7F0] text-[#1B160E] flex flex-col">
      {/* Three-Zone Top Bar Contract — Executive Obsidian & Brushed Gold */}
      <header className="bg-[#16120B] text-[#FAF6EB] border-b-2 border-[#C59B3B]/70 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <span className="text-lg font-bold tracking-tight text-[#E5C158] whitespace-nowrap shrink-0">
            ABQARYNO ATTYA
          </span>

          {/* Zone 2: 5 Single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#D5CCB8]">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`whitespace-nowrap shrink-0 pb-1 transition-colors border-b-2 ${
                  section === item.id
                    ? 'text-[#FFF4D2] border-[#D4AF37] font-semibold'
                    : 'border-transparent hover:text-[#F4E3B2]'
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
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل حزمة التسليم</span>
            </a>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <nav className="flex md:hidden items-center gap-4 overflow-x-auto pt-3 mt-3 border-t border-[#C59B3B]/25 text-xs font-medium text-[#D5CCB8]">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 ${
                section === item.id
                  ? 'text-[#FFF4D2] border-[#D4AF37] font-semibold'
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
        {section === 'brain_chat' && (
          <BrainChatView
            activeCase={selectedCase}
            activeTrace={trace}
            onSelectCase={setSelectedCase}
          />
        )}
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
      <footer className="border-t border-[#E5DAC0] bg-[#F6F1E4] px-6 py-4 text-xs text-[#6B5D43]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>عقل المستشار عطية القانوني · الحقيقة أولًا، ثم القانون، ثم الاستشارة المنضبطة</span>
          <span>للمراجعة المهنية الداخلية فقط — بوابة الاستشارة العامة والخاصة مغلقة (Fail-Closed)</span>
        </div>
      </footer>
    </div>
  );
}
