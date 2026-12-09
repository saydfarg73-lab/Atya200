/**
 * Freeform Arabic Legal Prompt & Case Intake Parser
 * Converts pasted case text or test scenarios into structured CaseInput
 * without inventing names, titles, box contents, dates, or legal citations.
 */

import type { CaseDocument, CaseInput, VisualVerificationMethod } from '../types';

export interface FreeformParseOptions {
  caseTitle?: string;
  rawText: string;
  priorDraftText?: string;
  visualVerificationMethod?: VisualVerificationMethod;
  originalContractVerified?: boolean;
}

function extractAmountNearKeyword(text: string, keywordPattern: RegExp): number | undefined {
  const m = text.match(new RegExp(`${keywordPattern.source}[^\\d]{0,35}(\\d[\\d,٬]*)`, 'i'));
  if (!m) return undefined;
  const val = Number(m[1].replace(/[,٬]/g, ''));
  return Number.isFinite(val) && val > 0 ? val : undefined;
}

export function parseFreeformArabicCase(options: FreeformParseOptions): CaseInput {
  const {
    caseTitle,
    rawText,
    priorDraftText,
    visualVerificationMethod = 'raw_text_or_ocr_unverified',
    originalContractVerified = false,
  } = options;

  const text = rawText.trim();
  const documents: CaseDocument[] = [];
  const missingKnownItems: string[] = [];

  const contractAmount = extractAmountNearKeyword(text, /(?:العقد|الأصلي|بقيمة)/);
  const invoiceAmount = extractAmountNearKeyword(text, /(?:الفاتورة|تطالب\s*بـ?|بمبلغ)/);

  const hasContract = /عقد/i.test(text);
  const hasInvoice = /فاتورة/i.test(text);
  const hasDeliveryReceipt = /إذن\s*(?:مخزن|تسليم|استلام)/i.test(text);
  const hasSignatureDenial = /إنكار\s*التوقيع|أنكر\s*توقيعه|يطعن\s*بالتزوير/i.test(text);

  if (hasContract) {
    const isVerified = originalContractVerified || /أصل\s*العقد\s*الصحيح.*ثبتت\s*توقيعاته/.test(text);
    documents.push({
      id: 'PARSED-CONTRACT',
      title: isVerified ? 'أصل العقد (صحيح وثابت التوقيعات وفق المدخل)' : 'بيان العقد الوارد بالنص (دون أصل مفحوص بصريًا)',
      docType: 'contract',
      pageNumber: 1,
      isCopyOnly: !isVerified,
      signatureVerified: isVerified,
      sourceVerificationMethod: isVerified ? visualVerificationMethod : 'raw_text_or_ocr_unverified',
      currencyUnit: 'EGP',
      authorOrIssuer: isVerified ? 'طرفا العقد (ثابت التوقيع)' : 'غير متحقق من أصل التوقيع',
      hasAuthorizationProof: isVerified,
      authenticity: hasSignatureDenial ? 'disputed_signature' : 'signed_private_instrument',
      denialOrForgeryClaim: hasSignatureDenial ? 'signature_denied' : 'none',
      content:
        contractAmount !== undefined
          ? `عقد ينص على مبلغ ${contractAmount.toLocaleString('en-US')} جنيه مصري.`
          : text,
    });
  }

  if (hasDeliveryReceipt) {
    const caveat = text.match(/لحين الفحص والمراجعة الفنية/)?.[0] ?? 'لحين الفحص والمراجعة الفنية';
    documents.push({
      id: 'PARSED-DELIVERY',
      title: 'إذن تسليم مخزني وارد بالنص',
      docType: 'delivery_receipt',
      pageNumber: 1,
      isCopyOnly: true,
      signatureVerified: false,
      sourceVerificationMethod: visualVerificationMethod,
      currencyUnit: 'EGP',
      authorOrIssuer: 'مستلم المخزن (لم يثبت تفويضه)',
      hasAuthorizationProof: false,
      authenticity: 'delivery_receipt_only',
      denialOrForgeryClaim: 'authority_denied',
      content: `استلام مادي معلق بالتحفظ الحرفي «${caveat}».`,
    });
  }

  if (hasInvoice) {
    const resolvedInvoiceAmount =
      invoiceAmount ??
      [...text.matchAll(/(\d[\d,٬]*)\s*(?:جنيه|ج\.م)/g)]
        .map((m) => Number(m[1].replace(/[,٬]/g, '')))
        .find((n) => n !== contractAmount);

    documents.push({
      id: 'PARSED-INVOICE',
      title: 'الفاتورة اللاحقة',
      docType: 'invoice',
      pageNumber: 1,
      isCopyOnly: true,
      signatureVerified: false,
      sourceVerificationMethod: visualVerificationMethod,
      currencyUnit: 'EGP',
      authorOrIssuer: 'مقدم الفاتورة (محرر أحادي)',
      hasAuthorizationProof: false,
      authenticity: 'unsigned_or_draft',
      denialOrForgeryClaim: 'none',
      content:
        resolvedInvoiceAmount !== undefined
          ? `فاتورة لاحقة تطالب بمبلغ ${resolvedInvoiceAmount.toLocaleString('en-US')} جنيه مصري.`
          : 'فاتورة لاحقة محل مطالبة.',
    });
  }

  if (documents.length === 0 && text.length > 0 && !/بلا\s*مستندات|دون\s*مستندات/i.test(text)) {
    documents.push({
      id: 'PARSED-STATEMENT-1',
      title: 'مذكرة / بيان نصي محل فحص',
      docType: 'correspondence',
      pageNumber: 1,
      isCopyOnly: true,
      signatureVerified: false,
      sourceVerificationMethod: visualVerificationMethod,
      currencyUnit: 'EGP',
      authorOrIssuer: 'غير محدد بأصل موقع',
      hasAuthorizationProof: false,
      authenticity: hasSignatureDenial ? 'disputed_signature' : 'unsigned_or_draft',
      denialOrForgeryClaim: hasSignatureDenial ? 'signature_denied' : 'none',
      content: text,
    });
  }

  if (/لا يوجد.*أمر توريد|دون موافقة/.test(text) || hasInvoice) {
    missingKnownItems.push('أمر توريد إضافي معتمد أو موافقة صادرة عن ممثل مفوض');
  }
  if (!originalContractVerified && hasContract && !/أصل\s*العقد\s*الصحيح/.test(text)) {
    missingKnownItems.push('أصل العقد والتحقق البصري من التوقيعات والتفويض');
  }
  if (hasDeliveryReceipt) {
    missingKnownItems.push('محضر الفحص الفني والاستلام النهائي وتفويض المستلم');
  }
  if (documents.length === 0) {
    missingKnownItems.push('المستندات الأصلية المثبتة للحق أو العلاقة التعاقدية');
  }

  const maxAmount = Math.max(contractAmount ?? 0, invoiceAmount ?? 0) || undefined;

  return {
    caseId: `LIVE-CUSTOM-${Date.now()}`,
    title: caseTitle?.trim() || 'تحليل تفاعلي حي لوقائع ومدخلات مستخلصة',
    clientSide: /ضد|المشترية|المدعى عليه/.test(text) ? 'plaintiff' : 'advisory_requester',
    claimValueEgp: maxAmount,
    domainHint: hasContract || hasInvoice ? 'commercial' : 'unknown',
    parties: [
      {
        id: 'parsed_client',
        name: 'الطرف المطالب / المستفسر',
        role: 'client',
        legalCapacity: 'company',
        statedDemands: [
          invoiceAmount
            ? `المطالبة بمبلغ ${invoiceAmount.toLocaleString('en-US')} جنيه مصري`
            : 'طلب التحقق القانوني من الوقائع المعروضة',
        ],
        statedDefenses: [],
        narrativeSummary: text,
      },
      {
        id: 'parsed_opponent',
        name: 'الطرف المقابل',
        role: 'opponent',
        legalCapacity: 'company',
        statedDemands: ['التمسك بفحص الأصول وحدود المستندات المعروضة'],
        statedDefenses: [
          hasSignatureDenial
            ? 'ينكر التوقيع المنسوب ويتمسك بوقف الحجية لحين الفحص الفني'
            : 'عدم كفاية المحرر الأحادي أو عدم ثبوت التنفيذ والاعتماد',
        ],
        narrativeSummary: 'يتوقف الإلزام على توافر الدليل المستندي الصحيح وفق القانون.',
      },
    ],
    documents,
    missingKnownItems,
    priorDraftReportText: priorDraftText?.trim() || undefined,
  };
}
