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
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Cpu,
  Download,
  FileText,
  MessageSquare,
  Scale,
   ShieldAlert,
  Terminal,
} from 'lucide-react';

type MainSection = 'brain_chat' | 'case_analysis' | 'engines' | 'tests' | 'delivery';

export default function App() {
  const [section, setSection] = useState<MainSection>('brain_chat');
  const [selectedCase, setSelectedCase] = useState<CaseInput>(BENCHMARK_CASES[0].caseInput);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const trace = useMemo(() => executeAttyaLegalPipeline(selectedCase), [selectedCase]);

  const navItems: Array<{ id: MainSection; label: string; icon: React.ReactNode }> = [
    { id: 'brain_chat', label: 'المحادثة مع العقل', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'case_analysis', label: 'تحليل ملف القضية', icon: <FileText className="w-4 h-4" /> },
    { id: 'engines', label: 'الـ16 وحدة عقلية', icon: <Cpu className="w-4 h-4" /> },
    { id: 'tests', label: 'الاختبارات الإلزامية', icon: <Terminal className="w-4 h-4" /> },
    { id: 'delivery', label: 'حزمة التسليم والوثائق', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div id="app-shell-root" className="min-h-screen bg-[#131314] text-[#E3E3E3] flex flex-col font-sans select-none antialiased">
      {/* Top Bar — Google AI Studio Obsidian & Charcoal Header */}
      <header className="h-14 bg-[#1E1F20] border-b border-[#3C4043] px-4 flex items-center justify-between z-30 shrink-0">
        {/* Left/Start side: Brand & Project Context */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="تبديل الشريط الجانبي"
            className="p-1.5 rounded-lg text-[#C4C7C5] hover:bg-[#333538] transition-colors"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform ${sidebarOpen ? '' : 'rotate-180'}`} />
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E3B341] animate-pulse" />
            <span className="text-sm font-bold tracking-wide text-[#F2F2F2]">
              ABQARYNO ATTYA <span className="text-xs font-normal text-[#9AA0A6] px-1.5 py-0.5 bg-[#333538] rounded">Studio 200</span>
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-2 text-xs text-[#9AA0A6] border-r border-[#3C4043] pr-4">
            <Scale className="w-3.5 h-3.5 text-[#E3B341]" />
            <span>المحرك: العقل القانوني المركزي (16 وحدة)</span>
          </div>
        </div>

        {/* Center / Model Status Badge */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-[#28292A] border border-[#3C4043] rounded-full text-xs text-[#C4C7C5]">
          <ShieldAlert className="w-3.5 h-3.5 text-[#E3B341]" />
          <span>بوابة المنع: <strong className="text-[#F2F2F2]">{trace.professionalResponsibility.outcomeStatus}</strong> (releaseAllowed = {String(trace.professionalResponsibility.releaseAllowed)})</span>
        </div>

        {/* Right/End side: Download & Inspector Toggle */}
        <div className="flex items-center gap-2">
          <a
            href={DELIVERY_METADATA.publicDownloadUrl}
            download={DELIVERY_METADATA.archiveFileName}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#131314] bg-[#E3B341] hover:bg-[#F2C94C] rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تحميل حزمة التسليم</span>
          </a>
          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            aria-label="تبديل لوحة الفحص"
            className="p-1.5 rounded-lg text-[#C4C7C5] hover:bg-[#333538] transition-colors"
          >
            <Terminal className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout — Google AI Studio Three-Column Grid */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar — Projects, Cases & Sessions */}
        {sidebarOpen && (
          <aside className="w-72 bg-[#1E1F20] border-r border-[#3C4043] flex flex-col z-20 shrink-0">
            <div className="p-4 border-b border-[#3C4043] space-y-3">
              <div className="text-xs font-semibold text-[#9AA0A6] uppercase tracking-wider">القضايا والمشروعات</div>
              <select
                aria-label="اختر القضية النشطة"
                value={selectedCase.caseId}
                onChange={(e) => {
                  const found = BENCHMARK_CASES.find((b) => b.caseInput.caseId === e.target.value);
                  if (found) setSelectedCase(found.caseInput);
                }}
                className="w-full px-3 py-2 text-xs bg-[#28292A] border border-[#3C4043] rounded-lg text-[#E3E3E3] focus:outline-none focus:border-[#E3B341]"
              >
                {BENCHMARK_CASES.map((b) => (
                  <option key={b.id} value={b.caseInput.caseId}>
                    {b.caseInput.caseId} — {b.caseInput.title.slice(0, 30)}...
                  </option>
                ))}
              </select>
            </div>

            <nav className="p-3 space-y-1 overflow-y-auto flex-1">
              <div className="text-[11px] font-semibold text-[#9AA0A6] px-3 py-1 uppercase">أقسام الاستوديو</div>
              {navItems.map((item) => {
                const isActive = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-[#28292A] text-[#E3B341] border border-[#3C4043]'
                        : 'text-[#C4C7C5] hover:bg-[#28292A]/50 hover:text-[#E3E3E3]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#3C4043] text-xs text-[#9AA0A6] space-y-1">
              <div className="font-semibold text-[#C4C7C5]">المستندات المفحوصة: {selectedCase.documents.length}</div>
              <div className="text-[11px]">الوقائع الثابتة: {trace.factLedger.counts.proven}</div>
            </div>
          </aside>
        )}

        {/* Center Main Workspace Area */}
        <main className="flex-1 bg-[#131314] overflow-y-auto p-6 flex flex-col">
          <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col">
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
        </main>

        {/* Right Inspector Panel — Fact Ledger, Evidence Matrix & Gate Status */}
        {inspectorOpen && (
          <aside className="w-80 bg-[#1E1F20] border-l border-[#3C4043] p-4 overflow-y-auto hidden xl:flex flex-col gap-5 text-xs z-20 shrink-0">
            <div className="pb-3 border-b border-[#3C4043] flex items-center justify-between">
              <span className="font-bold text-[#F2F2F2] uppercase tracking-wide">لوحة الفحص والتدقيق (Inspector)</span>
              <span className="text-[10px] bg-[#28292A] text-[#E3B341] px-2 py-0.5 rounded border border-[#3C4043]">AI Studio Live</span>
            </div>

            <div className="bg-[#28292A] border border-[#3C4043] rounded-lg p-3 space-y-2">
              <div className="font-semibold text-[#F2F2F2] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>حالة البوابة والمسؤولية المهنية</span>
              </div>
              <div className="text-[#9AA0A6] leading-relaxed">
                الحالة: <strong className="text-[#E3E3E3]">{trace.professionalResponsibility.outcomeStatus}</strong>
              </div>
              <div className="text-[#9AA0A6]">
                إذن الإطلاق (releaseAllowed): <strong className="text-red-400">false</strong>
              </div>
            </div>

            <div className="bg-[#28292A] border border-[#3C4043] rounded-lg p-3 space-y-2">
              <div className="font-semibold text-[#F2F2F2]">سجل الوقائع (Fact Ledger)</div>
              <div className="grid grid-cols-2 gap-2 text-[#9AA0A6]">
                <div>ثابتة بأصولها: <span className="text-emerald-400 font-bold">{trace.factLedger.counts.proven}</span></div>
                <div>مدعاة: <span className="text-amber-400 font-bold">{trace.factLedger.counts.claimed}</span></div>
                <div>متنازع عليها: <span className="text-red-400 font-bold">{trace.factLedger.counts.disputed}</span></div>
                <div>مجهولة/ناقصة: <span className="text-purple-400 font-bold">{trace.factLedger.counts.unknown}</span></div>
              </div>
            </div>

            <div className="bg-[#28292A] border border-[#3C4043] rounded-lg p-3 space-y-2">
              <div className="font-semibold text-[#F2F2F2]">التشريعات ومحاكم النقض</div>
              <div className="space-y-1 text-[#9AA0A6]">
                <div>تشريعات موثقة: {trace.legalResearch.verifiedStatutesCount}</div>
                <div>مواد بحالة UNVERIFIED: <span className="text-amber-400">{trace.legalResearch.unverifiedStatutesCount}</span></div>
                <div>سوابق موثقة: {trace.cassationVerification.verifiedPrecedentsCount}</div>
                <div>سوابق بحالة UNVERIFIED: <span className="text-amber-400">{trace.cassationVerification.unverifiedPrecedentsCount}</span></div>
              </div>
            </div>

            <div className="bg-[#28292A] border border-[#3C4043] rounded-lg p-3 space-y-1 text-[11px] text-[#9AA0A6] leading-relaxed">
              <div className="font-semibold text-[#C4C7C5] mb-1">ضوابط النزاهة والحقيقة أولاً</div>
              <p>يعمل عقل المستشار عطية بصرامة تامة لضمان خلو التقرير من أي اختلاق أو استنتاج متسرع، مع الحفاظ على الفشل المغلق (Fail-Closed).</p>
            </div>
          </aside>
        )}
      </div>

      {/* Footer */}
      <footer className="h-9 bg-[#1E1F20] border-t border-[#3C4043] px-4 flex items-center justify-between text-[11px] text-[#9AA0A6] shrink-0">
        <span>عقل المستشار عطية القانوني · استوديو الذكاء الاصطناعي القانوني المتخصص</span>
        <span>بوابة الاستشارة العامة والخاصة مغلقة (Fail-Closed — Internal Review Only)</span>
      </footer>
    </div>
  );
}

