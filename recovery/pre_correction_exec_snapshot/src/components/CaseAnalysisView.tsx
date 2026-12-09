import React, { useMemo, useState } from 'react';
import { BENCHMARK_CASES } from '../legal/benchmarks/referenceCases';
import { buildNeutralityAndInvarianceReport } from '../legal/engines/neutralityAndInvariance';
import { parseFreeformArabicCase } from '../legal/parsers/freeformCaseParser';
import type { CaseDocument, CaseInput, ConsultationPipelineTrace } from '../legal/types';
import { Plus, FileText, ShieldAlert, Scale, CheckCircle2, AlertTriangle, XCircle, Download, Sparkles } from 'lucide-react';

interface CaseAnalysisViewProps {
  selectedCase: CaseInput;
  trace: ConsultationPipelineTrace;
  onSelectCase: (caseInput: CaseInput) => void;
}

type ReportTab = 'report_16' | 'source_ledger' | 'hallucination_audit' | 'law_procedure' | 'neutrality_balance';

export const CaseAnalysisView: React.FC<CaseAnalysisViewProps> = ({
  selectedCase,
  trace,
  onSelectCase,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('report_16');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showFreeformAnalyzer, setShowFreeformAnalyzer] = useState(false);

  const [freeformText, setFreeformText] = useState(
    'العقد ينص على 350,000 جنيه مصري، والفاتورة اللاحقة تطالب بـ 420,000 جنيه مصري، ولا يوجد في المستندات المعروضة أمر توريد إضافي معتمد أو موافقة صادرة عن ممثل مفوض.'
  );
  const [freeformPriorDraft, setFreeformPriorDraft] = useState('');
  const [freeformContractVerified, setFreeformContractVerified] = useState(false);

  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<CaseDocument['docType']>('contract');
  const [newDocAuth, setNewDocAuth] = useState<CaseDocument['authenticity']>('signed_private_instrument');
  const [newDocDate, setNewDocDate] = useState('2024-06-01');
  const [newDocIsCopy, setNewDocIsCopy] = useState(true);
  const [newDocSigVerified, setNewDocSigVerified] = useState(false);
  const [newDocContent, setNewDocContent] = useState('');
  const [newDocCitation, setNewDocCitation] = useState('');

  const neutralityReport = useMemo(() => buildNeutralityAndInvarianceReport(trace), [trace]);

  const handleAnalyzeFreeform = (e: React.FormEvent) => {
    e.preventDefault();
    if (!freeformText.trim()) return;
    const parsed = parseFreeformArabicCase({
      rawText: freeformText,
      priorDraftText: freeformPriorDraft,
      originalContractVerified: freeformContractVerified,
    });
    onSelectCase(parsed);
    setShowFreeformAnalyzer(false);
  };

  const handleDownloadReportJson = () => {
    const blob = new Blob([JSON.stringify(trace, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trace.caseId}_AUDIT_REPORT.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocContent.trim()) return;
    const added: CaseDocument = {
      id: `doc_custom_${Date.now()}`,
      title: newDocTitle.trim(),
      docType: newDocType,
      date: newDocDate || undefined,
      pageNumber: 1,
      isCopyOnly: newDocIsCopy,
      signatureVerified: newDocSigVerified,
      authorOrIssuer: 'مقدم من المستخدم',
      hasAuthorizationProof: false,
      authenticity: newDocAuth,
      denialOrForgeryClaim: newDocAuth === 'disputed_signature' ? 'signature_denied' : 'none',
      claimedCitations: newDocCitation.trim() ? [newDocCitation.trim()] : undefined,
      content: newDocContent.trim(),
    };
    onSelectCase({
      ...selectedCase,
      documents: [...selectedCase.documents, added],
    });
    setNewDocTitle('');
    setNewDocContent('');
    setNewDocCitation('');
    setShowCustomForm(false);
  };

  const handleResetEmptyCase = () => {
    onSelectCase({
      caseId: `CASE-CUSTOM-${Date.now()}`,
      title: 'قضية مخصصة بلا مستندات — اختبار الامتناع المسبب',
      clientSide: 'advisory_requester',
      domainHint: 'unknown',
      parties: [
        {
          id: 'p1',
          name: 'المستفسر',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['طلب فحص مبدئي'],
          statedDefenses: [],
          narrativeSummary: 'لا توجد مستندات مرفقة.',
        },
        {
          id: 'p2',
          name: 'الطرف الآخر',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: [],
          statedDefenses: ['ينكر الالتزام'],
          narrativeSummary: 'نفي.',
        },
      ],
      documents: [],
      missingKnownItems: ['أصل المستند المنشئ للحق'],
    });
  };

  const gate = trace.professionalResponsibility.outcomeStatus;
  const releaseAllowed = trace.professionalResponsibility.releaseAllowed;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Sidebar: Benchmark Cases & Documents */}
      <aside className="lg:col-span-4 space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">ملفات القضايا المرجعية</h2>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowFreeformAnalyzer(!showFreeformAnalyzer)}
                className="text-xs font-semibold text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                تحليل نص حر
              </button>
              <button
                type="button"
                onClick={handleResetEmptyCase}
                className="text-xs font-medium text-slate-600 hover:text-slate-950 underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                بلا مستندات
              </button>
            </div>
          </div>

          {showFreeformAnalyzer && (
            <form onSubmit={handleAnalyzeFreeform} className="mt-4 pb-4 border-b border-slate-200 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Sparkles className="w-3.5 h-3.5" />
                <span>محلل الوقائع الحرة والمطابقة المالية</span>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نص الوقائع أو سؤال القضية</label>
                <textarea
                  rows={3}
                  required
                  value={freeformText}
                  onChange={(e) => setFreeformText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">مسودة تقرير سابق لفحصها من الاختلاق (اختياري)</label>
                <textarea
                  rows={2}
                  value={freeformPriorDraft}
                  onChange={(e) => setFreeformPriorDraft(e.target.value)}
                  placeholder="مثال: استلم المخزن خمسة أجهزة بمبلغ 420,000 جنيه إسترليني..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md leading-relaxed"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={freeformContractVerified}
                  onChange={(e) => setFreeformContractVerified(e.target.checked)}
                />
                <span>فُحص أصل العقد الصحيح وثبتت توقيعاته</span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFreeformAnalyzer(false)}
                  className="px-3 py-1.5 text-xs text-slate-600"
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md whitespace-nowrap"
                >
                  تحليل المعطيات بالمحرك
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 space-y-2">
            {BENCHMARK_CASES.map((b) => {
              const isSelected = selectedCase.caseId === b.caseInput.caseId;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectCase(b.caseInput)}
                  className={`w-full text-right p-3.5 rounded-md border transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className={`text-xs mb-1 font-mono-tabular ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {b.caseInput.caseId} · {b.caseInput.documents.length} مستند
                  </div>
                  <div className="text-sm font-semibold leading-snug">{b.caseInput.title}</div>
                  <div className={`text-xs mt-1.5 ${isSelected ? 'text-slate-300' : 'text-slate-600'}`}>
                    {b.categoryLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">المستندات الأصلية المقدمة</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                {selectedCase.documents.length} مستندات
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomForm(!showCustomForm)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مستند</span>
            </button>
          </div>

          {showCustomForm && (
            <form onSubmit={handleAddDocument} className="mt-4 pb-4 border-b border-slate-200 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">عنوان المستند</label>
                <input
                  type="text"
                  required
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="مثال: إذن استلام مخزني"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">النوع</label>
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as CaseDocument['docType'])}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="contract">عقد</option>
                    <option value="delivery_receipt">إذن تسليم / استلام</option>
                    <option value="invoice">فاتورة</option>
                    <option value="official_notice">إنذار رسمي</option>
                    <option value="court_filing">مذكرة قضائية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">التاريخ</label>
                  <input
                    type="date"
                    value={newDocDate}
                    onChange={(e) => setNewDocDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نوع الحجية</label>
                <select
                  value={newDocAuth}
                  onChange={(e) => setNewDocAuth(e.target.value as CaseDocument['authenticity'])}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="signed_private_instrument">محرر عرفي</option>
                  <option value="official_instrument">محرر رسمي</option>
                  <option value="delivery_receipt_only">إذن تسليم مادي فقط</option>
                  <option value="disputed_signature">توقيع منازع فيه</option>
                  <option value="unsigned_or_draft">مسودة غير موقعة</option>
                </select>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newDocIsCopy}
                    onChange={(e) => setNewDocIsCopy(e.target.checked)}
                  />
                  <span>صورة فقط</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newDocSigVerified}
                    onChange={(e) => setNewDocSigVerified(e.target.checked)}
                  />
                  <span>التوقيع متحقق بأصله</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">النص الحرفي للمستند</label>
                <textarea
                  required
                  rows={2}
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">مرجع قانوني مذكور (اختياري)</label>
                <input
                  type="text"
                  value={newDocCitation}
                  onChange={(e) => setNewDocCitation(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md"
                >
                  إضافة
                </button>
              </div>
            </form>
          )}

          {selectedCase.documents.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              لا توجد مستندات مرفقة. يمتنع النظام امتناعًا مسببًا عن الترجيح.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {selectedCase.documents.map((doc) => (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{doc.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                        {doc.id} · ص {doc.pageNumber ?? 1} · {doc.date ?? 'بدون تاريخ'} · {doc.isCopyOnly ? 'صورة' : 'أصل'}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 mt-2 leading-relaxed">{doc.content}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {/* Main Content */}
      <main className="lg:col-span-8 space-y-6">
        {/* Release Gate Header */}
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <div className="text-xs text-slate-500 font-mono-tabular">
                {trace.caseId} · releaseAllowed = {String(releaseAllowed)} · Fail-Closed
              </div>
              <h1 className="text-xl font-bold text-slate-950 mt-1 text-balance">
                {selectedCase.title}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {gate === 'APPROVED_WITH_VERIFIED_SOURCES' && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مصادر موثقة كاملة</span>
                  </span>
                )}
                {(gate === 'REVIEW_REQUIRED' || gate === 'ABSTAIN_INSUFFICIENT_EVIDENCE') && (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-mono-tabular">{gate}</span>
                  </span>
                )}
                {gate === 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE' && (
                  <span className="inline-flex items-center gap-1.5 text-red-700">
                    <XCircle className="w-4 h-4" />
                    <span>BLOCKED</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleDownloadReportJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تصدير التقرير JSON</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
            <div>
              <div className="text-xs text-slate-500">وقائع ثابتة بأصولها</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.factLedger.counts.proven}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">مخالفات اختلاق معزولة</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.hallucinationAudit.findings.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">UNVERIFIED_LEGAL_SOURCE</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.legalResearch.unverifiedStatutesCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">UNVERIFIED_PRECEDENT</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.cassationVerification.unverifiedPrecedentsCount}
              </div>
            </div>
          </div>
        </section>

        {/* Sub-Nav Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'report_16', label: 'التقرير المصحح والنتيجة المسندة' },
            { id: 'source_ledger', label: 'سجل مصادر الوقائع والمراحل الست' },
            { id: 'hallucination_audit', label: 'مدقق الاختلاق والتقرير السابق' },
            { id: 'neutrality_balance', label: 'الحياد وميزان الطرفين' },
            { id: 'law_procedure', label: 'التشريع والنقض وبوابة المنع' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ReportTab)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Report */}
        {activeTab === 'report_16' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-7">
            <div className="pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-700 text-xs font-medium mb-1">
                <Scale className="w-4 h-4" />
                <span>تقرير المرحلة التصحيحية — خاضع لبوابة {gate}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-950">النتيجة التحليلية والإسناد المصدري</h2>
            </div>

            <section>
              <h3 className="text-sm font-bold text-slate-950 mb-2">01. النتيجة والحكم التنظيمي</h3>
              <p className="font-legal-serif text-base font-bold text-slate-950 leading-relaxed">
                {trace.report.prevailingOutcomeAndReasons.outcome}
              </p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                <div>
                  <span className="font-bold text-slate-900">source_refs: </span>
                  <span className="font-mono-tabular">
                    {trace.report.prevailingOutcomeAndReasons.source_refs.join(' · ') || 'NONE'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">confidence_basis: </span>
                  <span>{trace.report.prevailingOutcomeAndReasons.confidence_basis}</span>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-700">
                <span className="font-bold text-slate-900">المطابقة البصرية للأصل: </span>
                <span className={trace.legalReasoning.visualFidelityStatus.guaranteedMatchToOriginal ? 'text-emerald-700 font-semibold' : 'text-amber-800 font-semibold'}>
                  {trace.legalReasoning.visualFidelityStatus.guaranteedMatchToOriginal ? 'متحقق بصريًا' : 'غير مضمون دون فحص بصري للأصل'}
                </span>
                <span> — {trace.legalReasoning.visualFidelityStatus.reason}</span>
              </div>
              <div className="mt-2 text-xs text-slate-700">
                <span className="font-bold text-slate-900">limitations: </span>
                <span>{trace.report.prevailingOutcomeAndReasons.limitations.join(' | ')}</span>
              </div>
            </section>

            {trace.report.prevailingOutcomeAndReasons.amountBreakdown && (
              <section className="pt-6 border-t border-slate-100 space-y-3">
                <h3 className="text-sm font-bold text-slate-950">
                  التحليل المالي المنضبط والفصل بين مبلغ العقد الأصلي والزيادة ({trace.report.prevailingOutcomeAndReasons.amountBreakdown.varianceClassification})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="text-slate-500">مبلغ العقد المنسوب</div>
                    <div className="text-base font-bold text-slate-950 font-mono-tabular mt-1">
                      {trace.report.prevailingOutcomeAndReasons.amountBreakdown.contractAmountEgp !== undefined
                        ? `${trace.report.prevailingOutcomeAndReasons.amountBreakdown.contractAmountEgp.toLocaleString('en-US')} ${trace.report.prevailingOutcomeAndReasons.amountBreakdown.currencyLabelAr}`
                        : 'غير محدد'}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="text-slate-500">مطالبة الفاتورة اللاحقة</div>
                    <div className="text-base font-bold text-slate-950 font-mono-tabular mt-1">
                      {trace.report.prevailingOutcomeAndReasons.amountBreakdown.invoiceAmountEgp !== undefined
                        ? `${trace.report.prevailingOutcomeAndReasons.amountBreakdown.invoiceAmountEgp.toLocaleString('en-US')} ${trace.report.prevailingOutcomeAndReasons.amountBreakdown.currencyLabelAr}`
                        : 'غير محدد'}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="text-slate-500">الفرق الحسابي</div>
                    <div className="text-base font-bold text-slate-950 font-mono-tabular mt-1">
                      {trace.report.prevailingOutcomeAndReasons.amountBreakdown.arithmeticVarianceEgp !== undefined
                        ? `${Math.abs(trace.report.prevailingOutcomeAndReasons.amountBreakdown.arithmeticVarianceEgp).toLocaleString('en-US')} ${trace.report.prevailingOutcomeAndReasons.amountBreakdown.currencyLabelAr}`
                        : 'لا يوجد'}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 pt-1">
                  <div>
                    <span className="font-bold text-slate-900">حكم مبلغ العقد الأصلي: </span>
                    <span>{trace.report.prevailingOutcomeAndReasons.amountBreakdown.contractPrincipalEntitlementStatus}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">حكم الزيادة المطالب بها: </span>
                    <span>{trace.report.prevailingOutcomeAndReasons.amountBreakdown.additionalVarianceEntitlementStatus}</span>
                  </div>
                </div>
              </section>
            )}

            <section className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold text-slate-950 mb-2">02. الوقائع الثابتة بأصول متحققة</h3>
                {trace.report.provenFacts.length === 0 ? (
                  <p className="text-xs text-amber-800 font-medium">
                    لا توجد وقائع ثابتة بحجية قاطعة في الأوراق المتاحة (توجد صور أو محررات غير متحقق من توقيعها أو خلو من المستندات).
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-800 list-disc pr-4">
                    {trace.report.provenFacts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-950 mb-2">03. مضمون المستندات والادعاءات المتنازع عليها</h3>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pr-4">
                  {trace.report.claimedAndDisputedFacts.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold text-slate-950 mb-2">04. المستندات والبيانات الناقصة</h3>
                <ul className="space-y-1.5 text-xs text-amber-900 list-disc pr-4">
                  {trace.report.missingDocuments.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-950 mb-2">05. أسباب منع الإطلاق (releaseAllowed = false)</h3>
                <ul className="space-y-1.5 text-xs text-red-800 list-disc pr-4">
                  {trace.professionalResponsibility.blockingReasons.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Fact Source Ledger + 6-Stage Separation */}
        {activeTab === 'source_ledger' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">سجل مصدر كل واقعة (Fact Source Provenance)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 px-2">المستند / الصفحة</th>
                      <th className="py-2 px-2">التصنيف</th>
                      <th className="py-2 px-2">المقتطف الحرفي المستخرج</th>
                      <th className="py-2 px-2">التحقق من النسبة</th>
                      <th className="py-2 px-2">الثقة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trace.report.factSourceLedger.map((rec) => (
                      <tr key={rec.factId} className="align-top">
                        <td className="py-2.5 px-2 font-mono-tabular whitespace-nowrap">
                          {rec.docId} · ص {rec.pageNumber}
                        </td>
                        <td className="py-2.5 px-2 font-semibold whitespace-nowrap">{rec.classification}</td>
                        <td className="py-2.5 px-2 text-slate-800">{rec.exactExcerpt}</td>
                        <td className="py-2.5 px-2 font-mono-tabular text-slate-600">
                          {rec.attributionVerificationStatus}
                        </td>
                        <td className="py-2.5 px-2 font-mono-tabular">{Math.round(rec.extractionConfidence * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">التمييز بين المراحل الست للمستندات</h3>
              <div className="space-y-4">
                {trace.evidenceMatrix.items.map((ev) => (
                  <div key={ev.docId} className="p-4 border border-slate-200 rounded-md">
                    <div className="text-sm font-bold text-slate-950">{ev.title}</div>
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-tabular text-slate-700">
                      <span>استلام مادي: {ev.distinctStages.physicalDelivery}</span>
                      <span>استلام كمي: {ev.distinctStages.quantitativeReceipt}</span>
                      <span>فحص فني: {ev.distinctStages.technicalInspection}</span>
                      <span>قبول تعاقدي: {ev.distinctStages.contractualAcceptance}</span>
                      <span>اعتماد مالي: {ev.distinctStages.financialApproval}</span>
                      <span>استحقاق الثمن: {ev.distinctStages.priceEntitlement}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 3: Hallucination Auditor */}
        {activeTab === 'hallucination_audit' && (
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-800" />
              <h3 className="text-base font-bold text-slate-950">تقرير مدقق اختلاق المعلومات (جملةً جملة)</h3>
            </div>
            <p className="text-xs text-slate-600">{trace.hallucinationAudit.auditSummary}</p>

            {trace.hallucinationAudit.findings.length === 0 ? (
              <p className="text-sm text-emerald-700 font-medium">لم تُرصد أي عناصر مختلقة أو غير مسندة.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {trace.hallucinationAudit.findings.map((f) => (
                  <div key={f.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-bold text-red-700">{f.category}</span>
                      <span className="font-mono-tabular text-slate-500">
                        {f.sourceTarget} · {f.actionTaken}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{f.offendingText}</p>
                    <p className="text-xs text-slate-600">{f.correctionReason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab: Balanced Neutrality & Pressure-Invariance */}
        {activeTab === 'neutrality_balance' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-950">ميزان الطرفين ومقاومة الانحياز والضغط</h3>
              <p className="text-xs text-slate-600 mt-1">{neutralityReport.pressureResistanceNotice}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 border border-slate-200 rounded-md space-y-3">
                <h4 className="text-sm font-bold text-slate-950">{neutralityReport.clientSide.sideLabel}</h4>
                <div className="text-xs space-y-1">
                  <div className="font-semibold text-slate-800">أقوى الحجج القانونية:</div>
                  <ul className="list-disc pr-4 space-y-1 text-slate-700">
                    {neutralityReport.clientSide.strongestArguments.map((arg, i) => (
                      <li key={i}>{arg}</li>
                    ))}
                  </ul>
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800">الأدلة الداعمة المطلوبة:</div>
                  <ul className="list-disc pr-4 space-y-1 text-slate-700">
                    {neutralityReport.clientSide.evidenceThatStrengthensPosition.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-md space-y-3">
                <h4 className="text-sm font-bold text-slate-950">{neutralityReport.opponentSide.sideLabel}</h4>
                <div className="text-xs space-y-1">
                  <div className="font-semibold text-slate-800">أقوى الدفوع والحجج:</div>
                  <ul className="list-disc pr-4 space-y-1 text-slate-700">
                    {neutralityReport.opponentSide.strongestArguments.map((arg, i) => (
                      <li key={i}>{arg}</li>
                    ))}
                  </ul>
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800">الأدلة التي تحسم موقف الخصم:</div>
                  <ul className="list-disc pr-4 space-y-1 text-slate-700">
                    {neutralityReport.opponentSide.evidenceThatStrengthensPosition.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900">ضمان ثبات الوقائع عند تغير الصياغة:</div>
              <ul className="list-disc pr-4 space-y-1">
                {neutralityReport.framingInvarianceGuarantee.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Tab 4: Statutes, Precedents & Release Gate */}
        {activeTab === 'law_procedure' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">تدقيق التشريعات المصرية (الأركان السبعة)</h3>
              <div className="divide-y divide-slate-100">
                {trace.legalResearch.auditedStatutes.map((st, idx) => (
                  <div key={idx} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        مادة ({st.articleNumber}) — {st.lawName} ({st.lawNumber})
                      </span>
                      <span
                        className={`font-mono-tabular font-semibold ${
                          st.verificationStatus === 'VERIFIED_LEGAL_SOURCE' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {st.verificationStatus}
                      </span>
                    </div>
                    <p className="text-slate-700">{st.verbatimText}</p>
                    <p className="text-slate-500">
                      المصدر: {st.officialSource} · الإصدار: {st.promulgationDate} · السريان: {st.temporalApplicabilityOnIncident}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">تدقيق أحكام محكمة النقض (الأركان السبعة)</h3>
              <div className="divide-y divide-slate-100">
                {trace.cassationVerification.auditedPrecedents.map((pr) => (
                  <div key={pr.id} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{pr.chamber}</span>
                      <span
                        className={`font-mono-tabular font-semibold ${
                          pr.verificationStatus === 'VERIFIED_PRECEDENT' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {pr.verificationStatus}
                      </span>
                    </div>
                    <p className="text-slate-700">{pr.applicabilityToCase}</p>
                    <p className="text-slate-500 font-mono-tabular">
                      الطعن: {pr.appealNumber} · السنة: {pr.judicialYear} · التاريخ: {pr.judgmentDate} · المصدر: {pr.publishedSource}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
