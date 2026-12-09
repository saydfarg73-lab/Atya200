import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BENCHMARK_CASES } from '../legal/benchmarks/referenceCases';
import {
  BRAIN_QUICK_PROMPTS,
  createInitialChatSession,
  generateBrainChatReply,
  type ChatInteractionMode,
  type ChatMessage,
  type ChatSession,
} from '../legal/chat/brainChatEngine';
import {
  copyTextToClipboard,
  exportBrainMessage,
  exportChatSession,
  formatBrainMessageAsMarkdown,
  formatBrainMessageAsPlainText,
  formatSessionAsMarkdown,
} from '../legal/chat/chatExportUtils';
import type { CaseDocument, CaseInput, ConsultationPipelineTrace } from '../legal/types';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  MessageSquarePlus,
  Paperclip,
  Printer,
  Scale,
  Search,
  Send,
  Trash2,
} from 'lucide-react';

interface BrainChatViewProps {
  activeCase: CaseInput;
  activeTrace: ConsultationPipelineTrace;
  onSelectCase: (caseInput: CaseInput) => void;
}

const CHAT_STORAGE_KEY = 'abqaryno_attya_brain_chat_sessions_v1';

type ExportFormat = 'txt' | 'md' | 'html' | 'json';

export const BrainChatView: React.FC<BrainChatViewProps> = ({
  activeCase,
  activeTrace,
  onSelectCase,
}) => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore corrupt storage and initialize cleanly
    }
    return [createInitialChatSession(activeCase, activeTrace)];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id ?? '');
  const [mode, setMode] = useState<ChatInteractionMode>('consult');
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Optional inline attachment in chat
  const [showAttachmentForm, setShowAttachmentForm] = useState(false);
  const [attachTitle, setAttachTitle] = useState('');
  const [attachType, setAttachType] = useState<CaseDocument['docType']>('correspondence');
  const [attachIsCopy, setAttachIsCopy] = useState(true);
  const [attachSigVerified, setAttachSigVerified] = useState(false);
  const [attachContent, setAttachContent] = useState('');

  // Copy, Export menu, & Print states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openExportMenuId, setOpenExportMenuId] = useState<string | null>(null);
  const [sessionExportOpen, setSessionExportOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<
    { type: 'message'; message: ChatMessage } | { type: 'session'; session: ChatSession } | null
  >(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Storage quota fallback silently ignored
    }
  }, [sessions]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages.length]);

  useEffect(() => {
    if (!printTarget) return;
    document.body.classList.add('printing-brain-sheet');
    const timer = window.setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-brain-sheet');
      setPrintTarget(null);
    }, 60);
    return () => {
      window.clearTimeout(timer);
      document.body.classList.remove('printing-brain-sheet');
    };
  }, [printTarget]);

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleCopy = async (key: string, content: string) => {
    const ok = await copyTextToClipboard(content);
    if (ok) {
      markCopied(key);
    }
  };

  const handleNewSession = () => {
    const created = createInitialChatSession(activeCase, activeTrace);
    setSessions((prev) => [created, ...prev]);
    setActiveSessionId(created.id);
    setSearchQuery('');
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createInitialChatSession(activeCase, activeTrace);
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const dispatchMessage = (textToSend: string, forcedMode?: ChatInteractionMode) => {
    const trimmed = textToSend.trim();
    const hasAttached = showAttachmentForm && attachTitle.trim() && attachContent.trim();
    if (!trimmed && !hasAttached) return;

    const effectiveMode = forcedMode ?? mode;
    const userPrompt = trimmed || `فحص المستند المرفق: ${attachTitle.trim()}`;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      createdAt: new Date().toISOString(),
      text: userPrompt,
      mode: effectiveMode,
      attachedDocTitle: hasAttached ? attachTitle.trim() : undefined,
    };

    const brainMsg = generateBrainChatReply({
      userText: userPrompt,
      mode: effectiveMode,
      activeCase,
      activeTrace,
      attachedDoc: hasAttached
        ? {
            title: attachTitle.trim(),
            docType: attachType,
            isCopyOnly: attachIsCopy,
            signatureVerified: attachSigVerified,
            content: attachContent.trim(),
          }
        : undefined,
    });

    setSessions((prev) =>
      prev.map((sess) => {
        if (sess.id !== activeSession.id) return sess;
        const shouldAutoTitle = sess.messages.length <= 1;
        return {
          ...sess,
          title: shouldAutoTitle
            ? `${userPrompt.slice(0, 36)}${userPrompt.length > 36 ? '...' : ''}`
            : sess.title,
          caseId: brainMsg.metadata?.caseId ?? sess.caseId,
          updatedAt: new Date().toISOString(),
          messages: [...sess.messages, userMsg, brainMsg],
        };
      })
    );

    if (!forcedMode) {
      setInputText('');
      if (hasAttached) {
        setAttachTitle('');
        setAttachContent('');
        setShowAttachmentForm(false);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchMessage(inputText);
  };

  const filteredMessages = useMemo(() => {
    const list = activeSession?.messages ?? [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter((m) => {
      const haystack = [
        m.text,
        m.headline ?? '',
        m.executiveSummary ?? '',
        ...(m.sections?.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])]) ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeSession?.messages, searchQuery]);

  const modeLabel = (m: ChatInteractionMode): string => {
    if (m === 'consult') return 'استشارة وسؤال قانوني';
    if (m === 'new_case') return 'تحليل وقائع جديدة';
    return 'تدقيق مسودة نصية';
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar: Sessions, Case Binding & Quick Prompts */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Active Case Context */}
          <section className="bg-white border border-[#E5DAC0] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0E8D5]">
              <h2 className="text-sm font-bold text-[#1B160E]">ملف القضية المرتبط بالعقل</h2>
              <span className="text-xs text-[#8A6314] font-semibold font-mono-tabular">
                {activeCase.caseId}
              </span>
            </div>
            <div className="space-y-2">
              <label htmlFor="chat-case-select" className="block text-xs font-medium text-[#5C513D]">
                اختر قضية مرجعية للحوار والتحليل
              </label>
              <select
                id="chat-case-select"
                value={
                  BENCHMARK_CASES.some((b) => b.caseInput.caseId === activeCase.caseId)
                    ? activeCase.caseId
                    : '__custom__'
                }
                onChange={(e) => {
                  const found = BENCHMARK_CASES.find((b) => b.caseInput.caseId === e.target.value);
                  if (found) onSelectCase(found.caseInput);
                }}
                className="w-full px-3 py-2 text-xs font-medium border border-[#D8C79F] rounded-md bg-[#FAF7F0] text-[#1B160E] focus:outline-none focus:border-[#B08425]"
              >
                {BENCHMARK_CASES.map((b) => (
                  <option key={b.id} value={b.caseInput.caseId}>
                    {b.caseInput.caseId} — {b.caseInput.title}
                  </option>
                ))}
                {!BENCHMARK_CASES.some((b) => b.caseInput.caseId === activeCase.caseId) && (
                  <option value="__custom__">
                    {activeCase.caseId} — {activeCase.title}
                  </option>
                )}
              </select>
            </div>
            <div className="text-xs text-[#5C513D] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-tabular">
              <span>{activeCase.documents.length} مستندات</span>
              <span aria-hidden="true">·</span>
              <span>ثابتة: {activeTrace.factLedger.counts.proven}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#8F5A00]">
                {activeTrace.professionalResponsibility.outcomeStatus}
              </span>
              <span aria-hidden="true">·</span>
              <span>releaseAllowed = {String(activeTrace.professionalResponsibility.releaseAllowed)}</span>
            </div>
          </section>

          {/* Saved Chat Sessions */}
          <section className="bg-white border border-[#E5DAC0] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0E8D5]">
              <div>
                <h2 className="text-sm font-bold text-[#1B160E]">جلسات المحادثة</h2>
                <p className="text-xs text-[#7A6C52] font-mono-tabular">{sessions.length} جلسة محفوظة</p>
              </div>
              <button
                type="button"
                onClick={handleNewSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>محادثة جديدة</span>
              </button>
            </div>

            <ul className="divide-y divide-[#F0E8D5] max-h-60 overflow-y-auto">
              {sessions.map((sess) => {
                const isSelected = sess.id === activeSession.id;
                return (
                  <li key={sess.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSessionId(sess.id)}
                      className={`flex-1 text-right px-3 py-2 rounded-md border transition-colors min-w-0 ${
                        isSelected
                          ? 'bg-[#16120B] text-[#FAF6EB] border-[#C59B3B]'
                          : 'bg-white text-[#1B160E] border-transparent hover:bg-[#FAF7F0] hover:border-[#E5DAC0]'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{sess.title}</div>
                      <div
                        className={`text-[11px] mt-0.5 font-mono-tabular truncate ${
                          isSelected ? 'text-[#E5C158]' : 'text-[#7A6C52]'
                        }`}
                      >
                        {sess.caseId} · {sess.messages.length} رسالة
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(sess.id)}
                      title="حذف الجلسة"
                      aria-label={`حذف جلسة ${sess.title}`}
                      className="p-2 text-[#8C7B5B] hover:text-red-800 rounded-md shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Quick Analytical Prompts */}
          <section className="bg-white border border-[#E5DAC0] rounded-lg p-5 space-y-3">
            <div className="pb-3 border-b border-[#F0E8D5]">
              <h2 className="text-sm font-bold text-[#1B160E]">أسئلة تدقيق جاهزة للعقل</h2>
              <p className="text-xs text-[#7A6C52] mt-0.5">
                اضغط لإرسال السؤال مباشرة إلى المحرك العقلي
              </p>
            </div>
            <div className="space-y-1.5">
              {BRAIN_QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.id}
                  type="button"
                  onClick={() => dispatchMessage(qp.prompt, qp.mode)}
                  className="w-full text-right px-3 py-2 text-xs font-medium text-[#2C2416] bg-[#FAF7F0] border border-[#E5DAC0] rounded-md hover:bg-[#F3ECD8] hover:border-[#C59B3B] transition-colors"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </section>
        </aside>

        {/* Main Chat Area */}
        <main className="lg:col-span-8 bg-white border border-[#E5DAC0] rounded-lg flex flex-col min-h-[720px]">
          {/* Chat Header + Session Export / Copy / Print Controls */}
          <div className="p-5 border-b border-[#E5DAC0] bg-[#FAF7F0]/70 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#6B5D43] font-mono-tabular">
                <Scale className="w-3.5 h-3.5 text-[#9A721C] shrink-0" />
                <span className="font-semibold text-[#7A5912]">عقل المستشار عطية</span>
                <span aria-hidden="true">·</span>
                <span>{activeSession.caseId}</span>
                <span aria-hidden="true">·</span>
                <span>{activeSession.messages.length} رسالة</span>
              </div>
              <h1 className="text-lg font-bold text-[#16120B] mt-0.5 truncate">{activeSession.title}</h1>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Session Copy */}
              <button
                type="button"
                onClick={() => handleCopy(`session_${activeSession.id}`, formatSessionAsMarkdown(activeSession))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2C2416] bg-white border border-[#D8C79F] rounded-md hover:bg-[#F6F1E4] whitespace-nowrap shrink-0"
              >
                {copiedKey === `session_${activeSession.id}` ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span className="text-emerald-800 font-semibold">تم نسخ الجلسة</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#8A6314]" />
                    <span>نسخ المحادثة</span>
                  </>
                )}
              </button>

              {/* Session Print */}
              <button
                type="button"
                onClick={() => setPrintTarget({ type: 'session', session: activeSession })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2C2416] bg-white border border-[#D8C79F] rounded-md hover:bg-[#F6F1E4] whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-[#8A6314]" />
                <span>طباعة المحادثة</span>
              </button>

              {/* Session Export Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSessionExportOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير المحادثة</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {sessionExportOpen && (
                  <div className="absolute left-0 mt-1.5 w-48 bg-white border border-[#D8C79F] rounded-md shadow-lg z-20 py-1 text-xs">
                    {(
                      [
                        { fmt: 'html', label: 'تصدير HTML للطباعة والمشاركة' },
                        { fmt: 'md', label: 'تصدير Markdown (.md)' },
                        { fmt: 'txt', label: 'تصدير نص عادي (.txt)' },
                        { fmt: 'json', label: 'تصدير بيانات كاملة (.json)' },
                      ] as Array<{ fmt: ExportFormat; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.fmt}
                        type="button"
                        onClick={() => {
                          exportChatSession(activeSession, opt.fmt);
                          setSessionExportOpen(false);
                        }}
                        className="w-full text-right px-3 py-2 text-[#1B160E] hover:bg-[#F6F1E4]"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* In-chat Search Filter */}
          <div className="px-5 py-3 border-b border-[#F0E8D5] bg-[#F6F1E4]/60 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#8A6314] shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل ردود العقل وأسئلة الجلسة..."
              className="w-full bg-transparent text-xs text-[#1B160E] placeholder:text-[#8C7B5B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-[#7A5912] hover:text-[#1B160E] whitespace-nowrap shrink-0"
              >
                مسح البحث
              </button>
            )}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-5 space-y-6 overflow-y-auto max-h-[640px]">
            {filteredMessages.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#7A6C52]">
                لا توجد رسائل مطابقة لعبارة البحث الحالية.
              </div>
            ) : (
              filteredMessages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-3xl bg-[#16120B] text-[#FAF6EB] border border-[#C59B3B]/60 rounded-lg px-4 py-3.5 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#E5C158] font-mono-tabular">
                          <span className="font-bold text-[#FFF4D2]">أنت</span>
                          <span aria-hidden="true">·</span>
                          <span>{modeLabel(msg.mode)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        {msg.attachedDocTitle && (
                          <div className="inline-flex items-center gap-1.5 text-xs text-[#F4E3B2]">
                            <FileText className="w-3.5 h-3.5" />
                            <span>مرفق: {msg.attachedDocTitle}</span>
                          </div>
                        )}
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                const meta = msg.metadata;
                const isExportOpen = openExportMenuId === msg.id;
                return (
                  <article
                    key={msg.id}
                    className="border border-[#DFD2B2] rounded-lg bg-white p-5 space-y-4"
                  >
                    {/* Quiet Metadata Line (Zero-Pill) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0E8D5]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B5D43] font-mono-tabular">
                          <span className="font-bold text-[#8A6314]">عقل المستشار عطية</span>
                          {meta && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{meta.caseId}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#8F5A00] font-semibold">{meta.outcomeStatus}</span>
                              <span aria-hidden="true">·</span>
                              <span>releaseAllowed = {String(meta.releaseAllowed)}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        {msg.headline && (
                          <h2 className="text-base font-bold text-[#16120B] mt-1">{msg.headline}</h2>
                        )}
                      </div>

                      {/* Per-Response Copy / Print / Export Toolbar */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(`md_${msg.id}`, formatBrainMessageAsMarkdown(msg))}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#2C2416] border border-[#E5DAC0] rounded hover:bg-[#FAF7F0] whitespace-nowrap shrink-0"
                        >
                          {copiedKey === `md_${msg.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span className="text-emerald-800 font-semibold">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#8A6314]" />
                              <span>نسخ الرد</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(`txt_${msg.id}`, formatBrainMessageAsPlainText(msg))}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#2C2416] border border-[#E5DAC0] rounded hover:bg-[#FAF7F0] whitespace-nowrap shrink-0"
                        >
                          {copiedKey === `txt_${msg.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span className="text-emerald-800 font-semibold">نُسخ نصًا</span>
                            </>
                          ) : (
                            <span>نسخ نص مجرد</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setPrintTarget({ type: 'message', message: msg })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#2C2416] border border-[#E5DAC0] rounded hover:bg-[#FAF7F0] whitespace-nowrap shrink-0"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#8A6314]" />
                          <span>طباعة</span>
                        </button>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenExportMenuId(isExportOpen ? null : msg.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#16120B] bg-[#F6F1E4] border border-[#C59B3B] rounded hover:bg-[#EDE4CC] whitespace-nowrap shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-[#8A6314]" />
                            <span>تصدير</span>
                            <ChevronDown className="w-3 h-3" />
                          </button>
                          {isExportOpen && (
                            <div className="absolute left-0 mt-1 w-44 bg-white border border-[#D8C79F] rounded-md shadow-lg z-20 py-1 text-xs">
                              {(
                                [
                                  { fmt: 'html', label: 'مستند للطباعة (.html)' },
                                  { fmt: 'md', label: 'ملف Markdown (.md)' },
                                  { fmt: 'txt', label: 'ملف نصي (.txt)' },
                                  { fmt: 'json', label: 'تقرير منظم (.json)' },
                                ] as Array<{ fmt: ExportFormat; label: string }>
                              ).map((opt) => (
                                <button
                                  key={opt.fmt}
                                  type="button"
                                  onClick={() => {
                                    exportBrainMessage(msg, opt.fmt);
                                    setOpenExportMenuId(null);
                                  }}
                                  className="w-full text-right px-3 py-1.5 text-[#1B160E] hover:bg-[#F6F1E4]"
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Executive Summary */}
                    {msg.executiveSummary && (
                      <div className="bg-[#FAF7F0] border border-[#E5DAC0] rounded-md p-3.5">
                        <p className="font-legal-serif text-base font-bold text-[#16120B] leading-relaxed">
                          {msg.executiveSummary}
                        </p>
                      </div>
                    )}

                    {/* Structured Legal Analysis Sections */}
                    {msg.sections && msg.sections.length > 0 ? (
                      <div className="space-y-4">
                        {msg.sections.map((sec, idx) => (
                          <section key={idx} className="pt-3 border-t border-[#F0E8D5] first:pt-0 first:border-t-0 space-y-2">
                            <h3 className="text-sm font-bold text-[#16120B]">{sec.heading}</h3>
                            {sec.paragraphs?.map((p, pi) => (
                              <p key={pi} className="text-xs text-[#2C2416] leading-relaxed">
                                {p}
                              </p>
                            ))}
                            {sec.bullets && sec.bullets.length > 0 && (
                              <ul className="list-disc pr-4 space-y-1 text-xs text-[#3D3322] leading-relaxed">
                                {sec.bullets.map((b, bi) => (
                                  <li key={bi}>{b}</li>
                                ))}
                              </ul>
                            )}
                            {sec.table && (
                              <div className="overflow-x-auto pt-1">
                                <table className="w-full text-right text-xs border-collapse border border-[#DFD2B2]">
                                  <thead>
                                    <tr className="bg-[#F6F1E4] border-b border-[#DFD2B2] text-[#1B160E]">
                                      {sec.table.headers.map((h, hi) => (
                                        <th key={hi} className="py-2 px-2.5 font-semibold border-l border-[#DFD2B2] last:border-l-0">
                                          {h}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#F0E8D5]">
                                    {sec.table.rows.map((row, ri) => (
                                      <tr key={ri} className="align-top">
                                        {row.map((cell, ci) => (
                                          <td key={ci} className="py-2 px-2.5 text-[#2C2416] border-l border-[#F0E8D5] last:border-l-0 leading-relaxed">
                                            {cell}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </section>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#2C2416] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    )}

                    {/* Missing Docs & Limitations */}
                    {(msg.missingDocuments?.length || msg.limitations?.length) ? (
                      <div className="pt-3 border-t border-[#F0E8D5] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        {msg.missingDocuments && msg.missingDocuments.length > 0 && (
                          <div>
                            <div className="font-bold text-[#8F5A00] mb-1">المستندات الناقصة:</div>
                            <ul className="list-disc pr-4 space-y-1 text-[#734A08]">
                              {msg.missingDocuments.map((m, i) => (
                                <li key={i}>{m}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.limitations && msg.limitations.length > 0 && (
                          <div>
                            <div className="font-bold text-[#1B160E] mb-1">حدود اليقين وضوابط النتيجة:</div>
                            <ul className="list-disc pr-4 space-y-1 text-[#5C513D]">
                              {msg.limitations.map((l, i) => (
                                <li key={i}>{l}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : null}

                    {/* Optional Promote Generated Case CTA */}
                    {msg.generatedCaseInput && (
                      <div className="pt-3 border-t border-[#F0E8D5] flex items-center justify-between gap-3">
                        <span className="text-xs text-[#5C513D]">
                          أُنشئ تحليل 16 وحدة عقلية لهذه الوقائع ({msg.generatedCaseInput.caseId}).
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectCase(msg.generatedCaseInput!)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#16120B] bg-[#FAF7F0] border border-[#C59B3B] rounded-md hover:bg-[#F3ECD8] whitespace-nowrap shrink-0"
                        >
                          اعتماد كقضية نشطة في النظام
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form onSubmit={handleFormSubmit} className="p-4 border-t border-[#E5DAC0] bg-[#F6F1E4]/70 space-y-3">
            {/* Mode Switcher + Attachment Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE1CB] rounded-lg">
                {(
                  [
                    { id: 'consult', label: 'استشارة وسؤال قانوني' },
                    { id: 'new_case', label: 'تحليل وقائع جديدة' },
                    { id: 'audit_draft', label: 'تدقيق مسودة من الاختلاق' },
                  ] as Array<{ id: ChatInteractionMode; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMode(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      mode === tab.id
                        ? 'bg-white text-[#7A5912] shadow-sm'
                        : 'text-[#5C513D] hover:text-[#1B160E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAttachmentForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2C2416] border border-[#D8C79F] bg-white rounded-md hover:bg-[#FAF7F0] whitespace-nowrap shrink-0"
              >
                <Paperclip className="w-3.5 h-3.5 text-[#8A6314]" />
                <span>{showAttachmentForm ? 'إخفاء المرفق' : 'إرفاق مستند بالسؤال'}</span>
              </button>
            </div>

            {showAttachmentForm && (
              <div className="bg-white border border-[#DFD2B2] rounded-md p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C513D] mb-1">عنوان المستند</label>
                    <input
                      type="text"
                      value={attachTitle}
                      onChange={(e) => setAttachTitle(e.target.value)}
                      placeholder="مثال: أمر توريد إضافي / مراسلة إلكترونية"
                      className="w-full px-3 py-1.5 text-xs border border-[#D8C79F] rounded-md focus:outline-none focus:border-[#B08425]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C513D] mb-1">نوع المستند</label>
                    <select
                      value={attachType}
                      onChange={(e) => setAttachType(e.target.value as CaseDocument['docType'])}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#D8C79F] rounded-md bg-white focus:outline-none focus:border-[#B08425]"
                    >
                      <option value="correspondence">مراسلة / بريد إلكتروني</option>
                      <option value="contract">عقد أو ملحق</option>
                      <option value="delivery_receipt">إذن استلام مخزني</option>
                      <option value="invoice">فاتورة</option>
                      <option value="court_filing">صحيفة دعوى / مذكرة</option>
                      <option value="corporate_authority">تفويض أو سجل تجاري</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#3D3322]">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={attachIsCopy}
                      onChange={(e) => setAttachIsCopy(e.target.checked)}
                    />
                    <span>صورة فقط</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={attachSigVerified}
                      onChange={(e) => setAttachSigVerified(e.target.checked)}
                    />
                    <span>توقيع متحقق بأصله</span>
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C513D] mb-1">النص الحرفي للمستند المرفق</label>
                  <textarea
                    rows={2}
                    value={attachContent}
                    onChange={(e) => setAttachContent(e.target.value)}
                    placeholder="أدخل النص الحرفي للمستند ليقوم العقل بتحليله..."
                    className="w-full px-3 py-2 text-xs border border-[#D8C79F] rounded-md focus:outline-none focus:border-[#B08425]"
                  />
                </div>
              </div>
            )}

            <div className="flex items-end gap-3">
              <textarea
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    dispatchMessage(inputText);
                  }
                }}
                placeholder={
                  mode === 'consult'
                    ? 'اطرح سؤالك القانوني على عقل المستشار عطية حول القضية النشطة... (Enter للإرسال)'
                    : mode === 'new_case'
                      ? 'الصق وقائع قضية جديدة أو عقدًا وفاتورة وإذن تسليم لتحليله بالـ16 وحدة عقلية...'
                      : 'الصق مسودة تقرير أو مذكرة لفحصها من الأسماء أو الصفات أو النصوص المختلقة...'
                }
                className="flex-1 bg-white px-3.5 py-2.5 text-sm border border-[#D8C79F] rounded-md leading-relaxed text-[#1B160E] placeholder:text-[#8C7B5B] focus:outline-none focus:border-[#B08425]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال للعقل</span>
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* Formal Print Dossier Container (Portaled to document.body, rendered only during window.print) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="brain-print-sheet" aria-hidden={!printTarget}>
            {printTarget?.type === 'message' && (
              <div>
                <h1 className="text-xl font-bold border-b-2 border-[#B8902E] pb-2 mb-3 text-[#16120B]">
                  {printTarget.message.headline ?? 'رد عقل المستشار عطية القانوني'}
                </h1>
                {printTarget.message.metadata && (
                  <div className="text-xs text-[#5C513D] mb-4 font-mono-tabular">
                    القضية: {printTarget.message.metadata.caseId} · {printTarget.message.metadata.caseTitle} ·{' '}
                    {printTarget.message.metadata.outcomeStatus} · releaseAllowed ={' '}
                    {String(printTarget.message.metadata.releaseAllowed)} ·{' '}
                    {new Date(printTarget.message.createdAt).toLocaleString('ar-EG')}
                  </div>
                )}
                {printTarget.message.executiveSummary && (
                  <p className="font-legal-serif text-base font-bold bg-[#FAF7F0] border border-[#D8C79F] p-3 rounded mb-4">
                    {printTarget.message.executiveSummary}
                  </p>
                )}
                {printTarget.message.sections?.map((sec, i) => (
                  <div key={i} className="mb-4 pt-2 border-t border-[#E5DAC0]">
                    <h2 className="text-sm font-bold mb-1.5 text-[#16120B]">{sec.heading}</h2>
                    {sec.paragraphs?.map((p, pi) => (
                      <p key={pi} className="text-xs leading-relaxed mb-1">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && (
                      <ul className="list-disc pr-5 text-xs space-y-1">
                        {sec.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    )}
                    {sec.table && (
                      <table className="w-full text-right text-xs border-collapse border border-[#D8C79F] mt-2">
                        <thead>
                          <tr>
                            {sec.table.headers.map((h, hi) => (
                              <th key={hi} className="border border-[#D8C79F] bg-[#F6F1E4] p-1.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((r, ri) => (
                            <tr key={ri}>
                              {r.map((c, ci) => (
                                <td key={ci} className="border border-[#E5DAC0] p-1.5">
                                  {c}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ))}
                {printTarget.message.missingDocuments && printTarget.message.missingDocuments.length > 0 && (
                  <div className="mt-4 pt-2 border-t border-[#E5DAC0]">
                    <h2 className="text-sm font-bold mb-1 text-[#8F5A00]">المستندات الناقصة</h2>
                    <ul className="list-disc pr-5 text-xs space-y-1">
                      {printTarget.message.missingDocuments.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {printTarget?.type === 'session' && (
              <div>
                <h1 className="text-xl font-bold border-b-2 border-[#B8902E] pb-2 mb-3 text-[#16120B]">
                  سجل المحادثة مع عقل المستشار عطية — {printTarget.session.title}
                </h1>
                <div className="text-xs text-[#5C513D] mb-5 font-mono-tabular">
                  القضية المرتبطة: {printTarget.session.caseId} · عدد الرسائل: {printTarget.session.messages.length}
                </div>
                {printTarget.session.messages.map((m) => (
                  <div key={m.id} className="mb-5 pb-4 border-b border-[#E5DAC0]">
                    <div className="text-xs font-bold mb-1 text-[#7A5912]">
                      {m.role === 'user' ? 'مدخل المستخدم' : m.headline ?? 'رد العقل'} ·{' '}
                      {new Date(m.createdAt).toLocaleString('ar-EG')}
                    </div>
                    {m.executiveSummary && (
                      <p className="font-legal-serif text-sm font-bold mb-2">{m.executiveSummary}</p>
                    )}
                    {m.sections ? (
                      m.sections.map((sec, si) => (
                        <div key={si} className="mt-2">
                          <div className="text-xs font-bold">{sec.heading}</div>
                          {sec.paragraphs?.map((p, pi) => (
                            <p key={pi} className="text-xs leading-relaxed">
                              {p}
                            </p>
                          ))}
                          {sec.bullets && (
                            <ul className="list-disc pr-5 text-xs space-y-0.5">
                              {sec.bullets.map((b, bi) => (
                                <li key={bi}>{b}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
