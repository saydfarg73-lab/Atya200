import React, { useEffect, useState } from 'react';
import { DELIVERY_METADATA, type DeliveryMetadata } from '../legal/deliveryMetadata';
import { Download, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const DeliveryPackageView: React.FC = () => {
  const [meta, setMeta] = useState<DeliveryMetadata>(DELIVERY_METADATA);

  useEffect(() => {
    let active = true;
    fetch('/delivery_manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: DeliveryMetadata | null) => {
        if (active && data && data.sha256) {
          setMeta(data);
        }
      })
      .catch(() => {
        // Keep static fallback metadata if manifest cannot be fetched
      });
    return () => {
      active = false;
    };
  }, []);

  const hasBuiltArchive = meta.sizeBytes > 0 && Boolean(meta.sha256);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E5DAC0] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#F0E8D5]">
          <div>
            <h2 className="text-lg font-bold text-[#16120B]">حزمة التسليم النهائية والتحقق من السلامة</h2>
            <p className="text-xs text-[#6B5D43] mt-1 font-mono-tabular">
              {meta.archiveFileName}
            </p>
          </div>
          {hasBuiltArchive && (
            <a
              href={meta.publicDownloadUrl}
              download={meta.archiveFileName}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#16120B] bg-gradient-to-b from-[#E4C267] to-[#C2952E] rounded-md hover:from-[#ECD07E] hover:to-[#CEA138] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تنزيل حزمة ZIP إلى جهازك</span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5">
          <div className="p-3.5 bg-[#FAF7F0] border border-[#E5DAC0] rounded-md">
            <div className="text-xs text-[#6B5D43]">حجم الأرشيف الدقيق</div>
            <div className="text-lg font-bold text-[#16120B] font-mono-tabular mt-1">
              {hasBuiltArchive ? `${meta.sizeBytes.toLocaleString('en-US')} بايت` : 'قيد التجهيز'}
            </div>
          </div>
          <div className="p-3.5 bg-[#FAF7F0] border border-[#E5DAC0] rounded-md">
            <div className="text-xs text-[#6B5D43]">عدد الملفات داخل الحزمة</div>
            <div className="text-lg font-bold text-[#16120B] font-mono-tabular mt-1">
              {meta.includedFilesCount}
            </div>
          </div>
          <div className="p-3.5 bg-[#FAF7F0] border border-[#E5DAC0] rounded-md">
            <div className="text-xs text-[#6B5D43]">حالة بوابة النشر العام والخاص</div>
            <div className="text-sm font-bold text-emerald-700 mt-1.5 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Fail-Closed (مغلقة)</span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#F0E8D5] space-y-2">
          <div className="text-xs text-[#6B5D43]">بصمة السلامة SHA-256</div>
          <div className="p-3 bg-[#FAF7F0] border border-[#DFD2B2] rounded font-mono-tabular text-xs text-[#1B160E] break-all">
            {meta.sha256 || 'لم تُستخرج بعد'}
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#D8C79F] rounded-lg p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#8F5A00] mt-0.5 shrink-0" />
          <div className="space-y-2 text-xs text-[#3D3322] leading-relaxed">
            <h3 className="text-sm font-bold text-[#16120B]">توثيق حدود بيئة التنفيذ والمسارات البديلة</h3>
            <p>
              <strong>1. مسار التسليم على الهاتف:</strong> المجلد المطلوب (<span className="font-mono-tabular">/storage/emulated/0/Download/</span>) غير متاح داخل حاوية السحابة المعزولة (Linux Sandbox). لذلك تم توليد الأرشيف فعليًا في المسار البديل داخل مساحة العمل: <span className="font-mono-tabular">{meta.workspaceArchivePath}</span>، وإتاحته للتنزيل المباشر عبر الرابط <span className="font-mono-tabular">{meta.publicDownloadUrl}</span> لحفظه في مجلد التنزيلات على هاتفك.
            </p>
            <p>
              <strong>2. المشروع المرجعي و Phase 48 و Qwen3:</strong> المجلد <span className="font-mono-tabular">$HOME/ABQARYNO_ATTYA_QWEN3_WORK_20261205</span> وملفات <span className="font-mono-tabular">Phase 48</span> وأوزان <span className="font-mono-tabular">Qwen3</span> وملف <span className="font-mono-tabular">server.ts</span> السابق غير موجودة أصلًا في هذه الحاوية، لذا لم يُدّع وجودها أو تعديلها، وبُنيت المنظومة كاملة بوضوح وشفافية داخل جذر التطبيق الحالي.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
