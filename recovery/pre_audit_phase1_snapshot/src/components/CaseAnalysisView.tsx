import React, { useState } from 'react';
import { BENCHMARK_CASES } from '../legal/benchmarks/referenceCases';
import type { CaseDocument, CaseInput, ConsultationPipelineTrace } from '../legal/types';
import { Plus, FileText, ShieldAlert, Scale, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface CaseAnalysisViewProps {
  selectedCase: CaseInput;
  trace: ConsultationPipelineTrace;
  onSelectCase: (caseInput: CaseInput) => void;
}

type ReportTab = 'report_16' | 'facts_evidence' | 'truth_guards' | 'law_procedure';

export const CaseAnalysisView: React.FC<CaseAnalysisViewProps> = ({
  selectedCase,
  trace,
  onSelectCase,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('report_16');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom document addition state
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<CaseDocument['docType']>('contract');
  const [newDocAuth, setNewDocAuth] = useState<CaseDocument['authenticity']>('signed_private_instrument');
  const [newDocDate, setNewDocDate] = useState('2024-06-01');
  const [newDocSigner, setNewDocSigner] = useState('');
  const [newDocHasAuth, setNewDocHasAuth] = useState(false);
  const [newDocContent, setNewDocContent] = useState('');
  const [newDocCitation, setNewDocCitation] = useState('');

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocContent.trim()) return;
    const added: CaseDocument = {
      id: `doc_custom_${Date.now()}`,
      title: newDocTitle.trim(),
      docType: newDocType,
      date: newDocDate || undefined,
      authorOrIssuer: newDocSigner.trim() || 'مقدم من المستخدم',
      signedBy: newDocSigner.trim() || undefined,
      signerRole: newDocSigner.trim() ? 'موظف / موقع' : undefined,
      hasAuthorizationProof: newDocHasAuth,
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
      title: 'قضية مخصصة جديدة — فحص أولي للأوراق',
      clientSide: 'advisory_requester',
      domainHint: 'unknown',
      parties: [
        {
          id: 'p1',
          name: 'الموكل',
          role: 'client',
          legalCapacity: 'natural_person',
          statedDemands: ['تقييم الموقف القانوني بناءً على المستندات المرفقة'],
          statedDefenses: [],
          narrativeSummary: 'ملف قيد الفحص الأولي.',
        },
        {
          id: 'p2',
          name: 'الطرف الآخر',
          role: 'opponent',
          legalCapacity: 'natural_person',
          statedDemands: [],
          statedDefenses: ['ينكر الالتزام'],
          narrativeSummary: 'موقف الخصم قيد الفحص.',
        },
      ],
      documents: [],
      missingKnownItems: ['أصل المستند المنشئ للحق'],
    });
  };

  const gate = trace.professionalResponsibility.gateDecision;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Right Sidebar in RTL: Case Selection & Documents */}
      <aside className="lg:col-span-4 space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">ملفات القضايا المرجعية</h2>
            <button
              type="button"
              onClick={handleResetEmptyCase}
              className="text-xs font-medium text-slate-700 hover:text-slate-950 underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              قضية فارغة للاختبار
            </button>
          </div>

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

        {/* Active Case Documents */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">مستندات الملف النشط</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                {selectedCase.documents.length} مستندات مفهرسة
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
                  placeholder="مثال: إيصال استلام بضاعة"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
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
                    <option value="correspondence">مراسلة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">تاريخ المستند</label>
                  <input
                    type="date"
                    value={newDocDate}
                    onChange={(e) => setNewDocDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">حالة الحجية والتوقيع</label>
                <select
                  value={newDocAuth}
                  onChange={(e) => setNewDocAuth(e.target.value as CaseDocument['authenticity'])}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="signed_private_instrument">محرر عرفي موقع</option>
                  <option value="official_instrument">محرر رسمي</option>
                  <option value="delivery_receipt_only">إيصال تسليم مادي فقط</option>
                  <option value="disputed_signature">توقيع محل إنكار</option>
                  <option value="electronic_record_unverified">مراسلة إلكترونية غير موثقة</option>
                  <option value="unsigned_or_draft">مسودة غير موقعة</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <input
                  type="text"
                  value={newDocSigner}
                  onChange={(e) => setNewDocSigner(e.target.value)}
                  placeholder="اسم الموقع (اختياري)"
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md"
                />
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={newDocHasAuth}
                    onChange={(e) => setNewDocHasAuth(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>يوجد سند تفويض</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">نص أو خلاصة المستند</label>
                <textarea
                  required
                  rows={2}
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  placeholder="مثال: تم استلام البضاعة بقيمة 120000 جنيه رهن الفحص..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">مرجع قانوني/طعن مذكور بالمستند (لاختبار الفحص)</label>
                <input
                  type="text"
                  value={newDocCitation}
                  onChange={(e) => setNewDocCitation(e.target.value)}
                  placeholder="مثال: المادة 1900 مدني أو طعن نقض رقم..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  إضافة وإعادة التحليل
                </button>
              </div>
            </form>
          )}

          {selectedCase.documents.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              لا توجد مستندات مرفقة بهذا الملف. سيفعّل العقل قاعدة الامتناع عن الجزم تلقائيًا.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {selectedCase.documents.map((doc) => (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{doc.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                          {doc.date ?? 'بدون تاريخ'} · {doc.authorOrIssuer}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{doc.content}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {/* Main Content Area: Consultation Report & Deep Inspection */}
      <main className="lg:col-span-8 space-y-6">
        {/* Gate & Summary Header */}
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <div className="text-xs text-slate-500 font-mono-tabular">
                {trace.caseId} · بوابة النشر العام والخاص: مغلقة (Fail-Closed)
              </div>
              <h1 className="text-xl font-bold text-slate-950 mt-1 text-balance">
                {selectedCase.title}
              </h1>
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold">
              {gate === 'FAIL_CLOSED_READY_FOR_LAWYER_REVIEW' && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>مسودة منضبطة لمراجعة المحامي</span>
                </span>
              )}
              {gate === 'ABSTAIN_INSUFFICIENT_EVIDENCE' && (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  <span>امتناع عن الجزم لنقص الأدلة</span>
                </span>
              )}
              {gate === 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE' && (
                <span className="inline-flex items-center gap-1.5 text-red-700">
                  <XCircle className="w-4 h-4" />
                  <span>محجوب لخلل اتساق أو مرجع غير متحقق</span>
                </span>
              )}
            </div>
          </div>

          {/* 4-column Tabular Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
            <div>
              <div className="text-xs text-slate-500">وقائع ثابتة</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.factLedger.counts.proven}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ادعاءات ومتنازع عليها</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.factLedger.counts.claimed + trace.factLedger.counts.disputed}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">قيود استدلال مفعّلة</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.inferenceGuard.blockedJumpCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">تعارضات / مراجع مرفوضة</div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                {trace.contradictions.contradictions.length +
                  trace.legalResearch.rejectedOrUnverifiedCitations.length +
                  trace.cassationVerification.rejectedCassationClaims.length}
              </div>
            </div>
          </div>
        </section>

        {/* Sub-Navigation Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'report_16', label: 'التقرير القانوني (16 قسمًا)' },
            { id: 'facts_evidence', label: 'الوقائع والأدلة والخط الزمني' },
            { id: 'truth_guards', label: 'حارس الحقيقة والتناقضات' },
            { id: 'law_procedure', label: 'التشريع والنقض والإجراءات' },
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

        {/* Tab 1: Complete 16-Section Legal Consultation Report */}
        {activeTab === 'report_16' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-8">
            <div className="pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-700 text-xs font-medium mb-1">
                <Scale className="w-4 h-4" />
                <span>معيار الاستشارة القانونية المنضبطة</span>
              </div>
              <h2 className="text-lg font-bold text-slate-950">المذكرة التحليلية الكاملة (16 عنصرًا إلزاميًا)</h2>
            </div>

            <ReportSection number="01" title="ملخص النزاع">
              <p className="font-legal-serif text-base leading-relaxed text-slate-800">{trace.report.disputeSummary}</p>
            </ReportSection>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <ReportSection number="02" title="الوقائع الثابتة بالأوراق">
                {trace.report.provenFacts.length === 0 ? (
                  <p className="text-sm text-amber-800 font-medium">لا توجد وقائع ثابتة بدليل حاسم في الأوراق المتاحة.</p>
                ) : (
                  <ul className="space-y-2 text-sm text-slate-800 list-disc pr-5">
                    {trace.report.provenFacts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                )}
              </ReportSection>

              <ReportSection number="03" title="الوقائع المدعاة والمتنازع عليها">
                <ul className="space-y-2 text-sm text-slate-700 list-disc pr-5">
                  {trace.report.claimedAndDisputedFacts.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </ReportSection>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <ReportSection number="04" title="جدول الأدلة ومصادرها وحجيتها">
                {trace.report.evidenceTable.length === 0 ? (
                  <p className="text-sm text-slate-500">لا توجد مستندات بالملف.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 px-2 font-semibold">المستند</th>
                          <th className="py-2.5 px-2 font-semibold">الحجية</th>
                          <th className="py-2.5 px-2 font-semibold">ما يثبته</th>
                          <th className="py-2.5 px-2 font-semibold">ما لا يثبته والاعتراضات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {trace.report.evidenceTable.map((ev) => (
                          <tr key={ev.docId} className="align-top">
                            <td className="py-3 px-2 font-semibold text-slate-900">{ev.title}</td>
                            <td className="py-3 px-2 whitespace-nowrap text-slate-700">{translateWeight(ev.weight)}</td>
                            <td className="py-3 px-2 text-slate-700">{ev.provesWhat.join(' ') || '—'}</td>
                            <td className="py-3 px-2 text-slate-600">
                              {[...ev.cannotProve, ...ev.objections].join(' | ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </ReportSection>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <ReportSection number="05" title="طلبات كل طرف ودفوعه">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {trace.report.partyDemandsAndDefenses.map((p) => (
                    <div key={p.partyId} className="space-y-2">
                      <div className="text-sm font-bold text-slate-900">
                        {p.partyName} · {p.role === 'client' ? 'الموكل' : 'الخصم'}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{p.coreNarrative}</p>
                      <div className="text-xs text-slate-800">
                        <span className="font-semibold">الطلبات: </span>
                        {p.demands.join('؛ ') || 'لا توجد طلبات مسجلة'}
                      </div>
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold">الدفوع: </span>
                        {p.substantiveDefenses.join('؛ ') || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </ReportSection>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <ReportSection number="06" title="المسائل القانونية محل البحث">
                <ul className="space-y-1.5 text-sm text-slate-800 list-decimal pr-5">
                  {trace.report.legalIssues.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </ReportSection>

              <ReportSection number="09" title="التكييف القانوني">
                <p className="text-sm font-bold text-slate-900">{trace.report.legalQualification.primaryQualification}</p>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                  {trace.report.legalQualification.legalBasisSummary}
                </p>
                {trace.report.legalQualification.rejectedAlternativeQualifications.length > 0 && (
                  <div className="mt-3 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">تكييفات مستبعدة: </span>
                    {trace.report.legalQualification.rejectedAlternativeQualifications
                      .map((r) => `${r.qualification} (${r.whyRejected})`)
                      .join(' — ')}
                  </div>
                )}
              </ReportSection>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <ReportSection number="07" title="النصوص التشريعية المتحقق منها">
                <ul className="space-y-2.5 text-xs text-slate-800">
                  {trace.report.verifiedStatutes.slice(0, 6).map((s, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="font-bold text-slate-950">
                        مادة ({s.articleNumber}) — {s.lawName} ({s.lawNumber}):
                      </span>{' '}
                      {s.summaryText}
                    </li>
                  ))}
                </ul>
              </ReportSection>

              <ReportSection number="08" title="المبادئ القضائية لمحكمة النقض المتحقق منها">
                <ul className="space-y-2.5 text-xs text-slate-800">
                  {trace.report.verifiedCassationPrinciples.map((c) => (
                    <li key={c.id} className="leading-relaxed">
                      <span className="font-bold text-slate-950">{c.principleTitle}: </span>
                      {c.principleSummary}
                    </li>
                  ))}
                </ul>
              </ReportSection>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <ReportSection number="10" title="التحليل وأوجه القوة والضعف">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                  <div>
                    <div className="text-xs font-bold text-emerald-800 mb-1.5">أوجه القوة الثابتة</div>
                    <ul className="space-y-1 text-xs text-slate-700 list-disc pr-4">
                      {trace.report.analysisStrengthsAndWeaknesses.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-red-800 mb-1.5">نقاط الضعف والفجوات</div>
                    <ul className="space-y-1 text-xs text-slate-700 list-disc pr-4">
                      {trace.report.analysisStrengthsAndWeaknesses.weaknesses.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </ReportSection>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <ReportSection number="11" title="أقوى الدفوع المحتملة للطرف الآخر">
                <ul className="space-y-1.5 text-sm text-slate-800 list-disc pr-5">
                  {trace.report.opponentLikelyDefenses.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </ReportSection>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <ReportSection number="12" title="النتيجة القانونية الراجحة وأسبابها">
                <p className="font-legal-serif text-base font-bold text-slate-950 leading-relaxed">
                  {trace.report.prevailingOutcomeAndReasons.outcome}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700 list-decimal pr-5">
                  {trace.report.prevailingOutcomeAndReasons.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </ReportSection>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <ReportSection number="13" title="المخاطر والاحتمالات البديلة">
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pr-4">
                  {trace.report.risksAndAlternatives.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </ReportSection>

              <ReportSection number="14" title="المستندات والمعلومات الناقصة">
                {trace.report.missingDocuments.length === 0 ? (
                  <p className="text-xs text-slate-500">لا توجد نواقص حرجة مسجلة.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-amber-900 list-disc pr-4">
                    {trace.report.missingDocuments.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </ReportSection>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <ReportSection number="15" title="الإجراءات والتوصيات القانونية">
                <ul className="space-y-1.5 text-xs text-slate-800 list-decimal pr-4">
                  {trace.report.recommendedActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </ReportSection>

              <ReportSection number="16" title="درجة اليقين وحدود الرأي المهنية">
                <p className="text-sm font-bold text-slate-900">
                  {trace.report.certaintyAndBoundaries.certaintyLevel}
                </p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {trace.report.certaintyAndBoundaries.disclosure}
                </p>
              </ReportSection>
            </div>
          </div>
        )}

        {/* Tab 2: Fact Ledger + Timeline */}
        {activeTab === 'facts_evidence' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">سجل الوقائع المصنف</h3>
              <div className="divide-y divide-slate-100">
                {trace.factLedger.entries.map((entry) => (
                  <div key={entry.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{entry.statement}</p>
                      <p className="text-xs text-slate-500 mt-1">{entry.rationale}</p>
                    </div>
                    <span className="text-xs font-semibold whitespace-nowrap shrink-0 text-slate-700 font-mono-tabular">
                      {translateFactStatus(entry.status)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">التسلسل الزمني للأحداث</h3>
              {trace.timeline.events.length === 0 ? (
                <p className="text-sm text-slate-500">لا توجد أحداث مؤرخة بالملف.</p>
              ) : (
                <ol className="space-y-3">
                  {trace.timeline.events.map((ev) => (
                    <li key={ev.id} className="flex items-baseline gap-4 text-sm">
                      <span className="font-mono-tabular text-xs font-semibold text-slate-500 w-24 shrink-0">
                        {ev.date}
                      </span>
                      <span className="text-slate-900">{ev.eventSummary}</span>
                    </li>
                  ))}
                </ol>
              )}
              {trace.timeline.anomalies.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-red-700">شذوذ وتعارضات التسلسل الزمني</div>
                  {trace.timeline.anomalies.map((a) => (
                    <p key={a.id} className="text-xs text-slate-800">{a.description}</p>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Tab 3: Inference Guard & Contradictions */}
        {activeTab === 'truth_guards' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <ShieldAlert className="w-4 h-4 text-slate-700" />
                <h3 className="text-base font-bold text-slate-950">حارس الاستدلال ومنع القفزات غير المسندة</h3>
              </div>
              {trace.inferenceGuard.flags.length === 0 ? (
                <p className="text-sm text-slate-500">لم تُرصد قفزات استدلالية محظورة في هذا الملف.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {trace.inferenceGuard.flags.map((flag) => (
                    <div key={flag.id} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{flag.ruleTitleAr}</span>
                        <span className={`text-xs font-semibold ${flag.severity === 'critical' ? 'text-red-700' : 'text-amber-700'}`}>
                          {flag.severity === 'critical' ? 'قيد حرج' : 'تنبيه منضبط'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-semibold">الاستنتاج الممنوع: </span>
                        {flag.blockedInference}
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold">الموقف القانوني الصحيح: </span>
                        {flag.correctLegalStance}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">كاشف التناقضات والفرضيات البديلة</h3>
              {trace.contradictions.contradictions.length === 0 ? (
                <p className="text-sm text-slate-500 mb-4">لم تُرصد تناقضات مادية أو حسابية بين المستندات.</p>
              ) : (
                <ul className="space-y-3 mb-6">
                  {trace.contradictions.contradictions.map((c) => (
                    <li key={c.id} className="text-xs text-slate-800 pb-3 border-b border-slate-100">
                      <span className="font-bold text-red-700">تعارض ({c.severity === 'high' ? 'جوهري' : 'متوسط'}): </span>
                      {c.description} — <span className="text-slate-600">{c.impactOnOutcome}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="space-y-3 pt-2">
                {trace.alternativeHypotheses.hypotheses.map((h) => (
                  <div key={h.id} className="pb-3 border-b border-slate-100 last:border-b-0">
                    <div className="text-sm font-bold text-slate-900">{h.label}</div>
                    <p className="text-xs text-slate-700 mt-1">{h.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 4: Law, Cassation & Procedural Review */}
        {activeTab === 'law_procedure' && (
          <div className="space-y-6">
            {(trace.legalResearch.rejectedOrUnverifiedCitations.length > 0 ||
              trace.cassationVerification.rejectedCassationClaims.length > 0) && (
              <section className="bg-white border border-red-200 rounded-lg p-6">
                <h3 className="text-base font-bold text-red-800 mb-3">
                  مراجع وأحكام مرفوضة أو مشتبه في اختلاقها (ممنوع الاستشهاد بها)
                </h3>
                <ul className="space-y-2 text-xs text-slate-800">
                  {[
                    ...trace.legalResearch.rejectedOrUnverifiedCitations,
                    ...trace.cassationVerification.rejectedCassationClaims,
                  ].map((rej, i) => (
                    <li key={i} className="pb-2 border-b border-red-100 last:border-b-0">
                      <span className="font-bold text-red-900">{rej.rawCitation}</span> — {rej.reason}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-bold text-slate-950 mb-4">المراجعة الإجرائية (الاختصاص والصفة والمصلحة والمواعيد)</h3>
              <div className="divide-y divide-slate-100">
                {trace.proceduralReview.checks.map((chk) => (
                  <div key={chk.dimension} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{chk.labelAr}</div>
                      <p className="text-xs text-slate-600 mt-1">{chk.detail}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        chk.status === 'clear'
                          ? 'text-emerald-700'
                          : chk.status === 'risk_or_defect'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {chk.status === 'clear'
                        ? 'مستوفٍ مبدئيًا'
                        : chk.status === 'risk_or_defect'
                          ? 'خطر دفع إجرائي'
                          : 'يتطلب بيانات ناقصة'}
                    </span>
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

function ReportSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="text-sm font-bold text-slate-950 mb-2">
        <span className="font-mono-tabular text-slate-400 ml-2">{number}.</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function translateWeight(w: string): string {
  switch (w) {
    case 'decisive':
      return 'حاسمة مبدئيًا';
    case 'corroborating':
      return 'معززة ومقيدة';
    case 'weak':
      return 'ضعيفة';
    case 'defective':
      return 'موقوفة الحجية / مطعون فيها';
    default:
      return 'غير محققة';
  }
}

function translateFactStatus(s: string): string {
  switch (s) {
    case 'proven':
      return 'ثابتة بالأوراق';
    case 'claimed':
      return 'مدعاة';
    case 'disputed':
      return 'متنازع عليها';
    default:
      return 'غير معلومة / ناقصة';
  }
}
