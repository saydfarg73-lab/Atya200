/**
 * Engines 1 - 5 (Corrective Phase 1):
 * 1. Case Understanding Engine
 * 2. Fact Ledger (with Mandatory FactSourceRecord per fact)
 * 3. Evidence Matrix (with strict 6-concept separation + copy/signature rules)
 * 4. Timeline Reconstruction
 * 5. Party Position Register
 */

import { extractCandidatePersonNames } from './hallucinationAuditor';
import type {
  AttributionVerificationStatus,
  CaseDocument,
  CaseInput,
  CaseUnderstandingResult,
  EntityAttributionEntry,
  EvidenceMatrixEntry,
  EvidenceMatrixResult,
  EvidenceWeight,
  FactClassification,
  FactLedgerEntry,
  FactLedgerResult,
  FourLevelDocumentAnalysis,
  LegalRelationship,
  PartyPositionEntry,
  PartyPositionRegisterResult,
  TimelineAnomaly,
  TimelineEvent,
  TimelineReconstructionResult,
} from '../types';

function resolveDocPageAndExcerpt(doc: CaseDocument): { pageNumber: string; excerpt: string } {
  if (doc.pages && doc.pages.length > 0) {
    const p = doc.pages[0];
    return {
      pageNumber: String(p.pageNumber),
      excerpt: p.text.slice(0, 180),
    };
  }
  return {
    pageNumber: doc.pageNumber ? String(doc.pageNumber) : '1',
    excerpt: doc.content.slice(0, 180),
  };
}

function getAttributionStatus(doc: CaseDocument): AttributionVerificationStatus {
  if (doc.denialOrForgeryClaim === 'signature_denied' || doc.denialOrForgeryClaim === 'forgery_claimed' || doc.authenticity === 'disputed_signature' || doc.authenticity === 'forgery_alleged') {
    return 'signature_disputed';
  }
  if (doc.isCopyOnly) {
    return 'copy_unauthenticated';
  }
  if (doc.signatureVerified && (doc.authenticity === 'official_instrument' || doc.authenticity === 'signed_private_instrument')) {
    return 'verified_author_and_signature';
  }
  return 'unverified_attribution';
}

export function runCaseUnderstandingEngine(input: CaseInput): CaseUnderstandingResult {
  const clientParty = input.parties.find((p) => p.role === 'client');
  const opponentParties = input.parties.filter((p) => p.role === 'opponent');

  const relationships: LegalRelationship[] = [];
  const contracts = input.documents.filter((d) => d.docType === 'contract');
  const deliveries = input.documents.filter((d) => d.docType === 'delivery_receipt');

  if (clientParty && opponentParties.length > 0) {
    for (const opp of opponentParties) {
      if (contracts.length > 0) {
        const hasAuthenticatedContract = contracts.some(
          (c) => !c.isCopyOnly && c.signatureVerified && c.denialOrForgeryClaim === 'none'
        );
        relationships.push({
          fromParty: clientParty.name,
          toParty: opp.name,
          nature:
            input.domainHint === 'commercial'
              ? 'علاقة تعاقدية مدعاة أو قيد التحقق (توريد / معاملات تجارية)'
              : 'علاقة تعاقدية أو التزام مدني محل فحص',
          basisDocumentIds: contracts.map((c) => c.id),
          status: hasAuthenticatedContract ? 'established' : 'disputed',
        });
      } else if (deliveries.length > 0) {
        relationships.push({
          fromParty: clientParty.name,
          toParty: opp.name,
          nature: 'واقعة تسليم مادي فقط دون عقد موثق مرفق بالأوراق',
          basisDocumentIds: deliveries.map((d) => d.id),
          status: 'alleged',
        });
      } else {
        relationships.push({
          fromParty: clientParty.name,
          toParty: opp.name,
          nature:
            input.domainHint === 'tort'
              ? 'ادعاء بمسؤولية تقصيرية عن خطأ وضرر'
              : input.domainHint === 'labor'
                ? 'نزاع عمل فردي'
                : 'نزاع لم ترفق له مستندات منشئة للعلاقة القانونية بعد',
          basisDocumentIds: input.documents.map((d) => d.id),
          status: 'alleged',
        });
      }
    }
  }

  const coreQuestions: string[] = [
    'هل ثبت أصل المستندات المقدمة وصحة توقيعاتها ونسبتها إلى من نُسبت إليهم أم هي صور أو محررات غير متحقق من توقيعها؟',
  ];
  if (input.documents.some((d) => d.docType === 'delivery_receipt')) {
    coreQuestions.push(
      'ما حدود ما يثبته إذن التسليم المادي (خاصة مع التحفظ «لحين الفحص والمراجعة الفنية»)، وهل وُجد محضر فحص فني أو قبول تعاقدي نهائي؟'
    );
  }
  if (input.documents.some((d) => d.docType === 'invoice')) {
    coreQuestions.push(
      'هل يوجد ملحق عقد أو موافقة مالية معتمدة ممن يملك سلطة التمثيل لتبرير أي فرق مالي بين الفاتورة وقيمة العقد؟'
    );
  }
  if (input.documents.some((d) => d.denialOrForgeryClaim && d.denialOrForgeryClaim !== 'none')) {
    coreQuestions.push('ما الأثر القانوني لإنكار التوقيع أو المنازعة في صفة الموقع على عبء الإثبات؟');
  }
  coreQuestions.push('هل النصوص التشريعية والسوابق القضائية المستند إليها محققة من مصادر رسمية أم تندرج ضمن المراجع غير المتحققة؟');

  const initialCompletenessWarnings: string[] = [];
  if (input.documents.length === 0) {
    initialCompletenessWarnings.push('الملف خالٍ من المستندات؛ يمتنع النظام عن الترجيح أو استنتاج أي وقائع.');
  }
  if (input.documents.some((d) => d.isCopyOnly || !d.signatureVerified)) {
    initialCompletenessWarnings.push('توجد صور مستندات أو محررات غير متحقق من توقيعها ونسبتها لمحرريها؛ لا تكفي وحدها لإثبات الحق.');
  }
  if (!input.incidentDate) {
    initialCompletenessWarnings.push('تاريخ الواقعة غير محدد، مما يمنع الجزم بالسريان الزمني.');
  }
  if (input.missingKnownItems && input.missingKnownItems.length > 0) {
    initialCompletenessWarnings.push(...input.missingKnownItems);
  }

  return {
    caseId: input.caseId,
    title: input.title,
    clientSide: input.clientSide,
    disputeSubject: input.title,
    legalRelationships: relationships,
    coreQuestions,
    partyDemandsSummary: input.parties.map((p) => ({
      partyName: p.name,
      role: p.role,
      demands: p.statedDemands,
    })),
    indexedDocumentsCount: input.documents.length,
    initialCompletenessWarnings,
  };
}

export function runEvidenceMatrixEngine(input: CaseInput): EvidenceMatrixResult {
  const items: EvidenceMatrixEntry[] = input.documents.map((doc: CaseDocument) => {
    const objections: string[] = [];
    const provesWhat: string[] = [];
    const cannotProve: string[] = [];
    const isCopyOnly = Boolean(doc.isCopyOnly);
    const signatureVerified = Boolean(doc.signatureVerified);
    let weight: EvidenceWeight = 'weak';

    const distinctStages: EvidenceMatrixEntry['distinctStages'] = {
      physicalDelivery: 'not_established',
      quantitativeReceipt: 'not_established',
      technicalInspection: 'not_established',
      contractualAcceptance: 'not_established',
      financialApproval: 'not_established',
      priceEntitlement: 'not_established',
    };

    if (isCopyOnly) {
      objections.push('المستند المقدم صورة فقط؛ وجود صورة مستند لا يثبت وحده صحته أو توقيعه أو صدوره ممن نُسب إليه.');
    }
    if (!signatureVerified && doc.authenticity !== 'official_instrument') {
      objections.push('التوقيع المنسوب غير متحقق منه بأصل المحرر أو بسند تفويض/سجل تجاري.');
    }

    if (doc.authenticity === 'official_instrument' && !isCopyOnly) {
      weight = 'decisive';
      provesWhat.push('محرر رسمي بأصله؛ يثبت ما تم على يد الموظف العام أو تلقاه في حدود اختصاصه.');
      cannotProve.push('لا يثبت وقائع لاحقة غير مدونة فيه.');
    } else if (doc.authenticity === 'delivery_receipt_only') {
      weight = isCopyOnly || !signatureVerified ? 'weak' : 'corroborating';
      const hasInspectionCaveat =
        doc.content.includes('لحين الفحص') || doc.content.includes('رهن الفحص') || doc.content.includes('المراجعة الفنية');
      const countMatch = doc.content.match(/عدد\s*\d+/);
      const hasContainers = /صناديق|صندوق|كراتين|طرود/.test(doc.content);

      distinctStages.physicalDelivery = isCopyOnly ? 'disputed' : 'established';
      distinctStages.quantitativeReceipt = countMatch && !isCopyOnly ? 'established' : 'not_established';
      distinctStages.technicalInspection = hasInspectionCaveat ? 'not_established' : 'disputed';
      distinctStages.contractualAcceptance = 'not_established';
      distinctStages.financialApproval = 'not_established';
      distinctStages.priceEntitlement = 'not_established';

      provesWhat.push(
        hasInspectionCaveat
          ? `ما ورد بالمستند عن الاستلام المادي المعلق بالتحفظ الحرفي «${doc.content.match(/لحين الفحص والمراجعة الفنية/)?.[0] ?? doc.content.match(/(?:لحين|رهن)\s+الفحص[^.،]*/)?.[0] ?? 'لحين الفحص والمراجعة الفنية'}» فقط.`
          : 'واقعة التسليم المادي في حدود البيانات الواردة بمتن المستند فقط.'
      );
      cannotProve.push(
        'لا يثبت الفحص الفني أو القبول التعاقدي النهائي أو الاعتماد المالي أو استحقاق الثمن، ولا يثبت سلطة أمين المخزن أو المستلم في التمثيل أو الاعتماد.'
      );
      if (hasContainers) {
        cannotProve.push(
          'وجود عبارة صناديق/طرود بالمستند لا يثبت عدد أو نوع الأجهزة بداخلها دون محضر فتح وجرد وفحص فعلي.'
        );
      }
      objections.push('وجود عبارة «لحين الفحص والمراجعة الفنية» يمنع تحويل الاستلام المادي إلى قبول فني أو تعاقدي.');
    } else if (doc.docType === 'invoice') {
      weight = isCopyOnly || !signatureVerified ? 'unverified' : 'weak';
      distinctStages.financialApproval = 'not_established';
      distinctStages.priceEntitlement = 'not_established';
      provesWhat.push('وثيقة مطالبة أحادية صادرة عن المورّد بمضمونها فقط؛ لا تنشئ التزامًا ماليًا بمفردها.');
      cannotProve.push('لا تثبت استحقاق المبلغ أو الزيادة المالية عن العقد دون موافقة تعاقدية واعتماد مالي ممن يملك سلطة التمثيل.');
      objections.push('الفاتورة من صنع المدعي نفسه؛ لا تكون حجة على الخصم دون إقرار أو اعتماد مالي موثق.');
    } else if (doc.authenticity === 'signed_private_instrument') {
      if (doc.denialOrForgeryClaim === 'signature_denied' || doc.denialOrForgeryClaim === 'forgery_claimed') {
        weight = 'defective';
        objections.push('التوقيع محل إنكار أو طعن بالتزوير؛ تقف الحجية مؤقتًا لحين تحقيق الخطوط أو الفصل في التزوير.');
        cannotProve.push('لا يصلح دليلًا قبل الفصل في الطعن، كما أن الإنكار وحده لا يثبت التزوير.');
      } else if (isCopyOnly || !signatureVerified) {
        weight = 'weak';
        provesWhat.push('مضمون العقد أو المحرر المنسوب من واقع صورته/نصّه المقدم، مع بقاء نسبته وتوقيعاته بحاجة إلى فحص الأصل.');
        cannotProve.push('لا يثبت بمفرده صحة التوقيعات أو صفات الموقعين أو سلطتهم في تمثيل الجهات المنسوبة إليهم.');
      } else {
        weight = 'decisive';
        provesWhat.push(
          'محرر عرفي بأصله متحقق التوقيع والتفويض؛ يثبت قيام العلاقة التعاقدية وشروطها ومقدار الثمن المتفق عليه، لكن لا يثبت تلقائيًا استحقاق الصرف دون تحقق شروط العقد والتنفيذ.'
        );
        cannotProve.push(
          'لا يثبت بذاته تمام التنفيذ أو الفحص أو القبول أو استحقاق أي مبالغ إضافية خارجة عن العقد، كما أن عدم كفايته وحده لا يعني انعدام الحق.'
        );
        if (!doc.hasOfficialDateProof) {
          objections.push('غير ثابت التاريخ رسميًا؛ لا يُحتج بتاريخه على الغير إلا من يوم ثبوت التاريخ.');
        }
      }
    } else if (doc.authenticity === 'disputed_signature' || doc.authenticity === 'forgery_alleged') {
      weight = 'defective';
      objections.push('محرر مطعون في توقيعه أو صحته؛ حجيته موقوفة.');
      cannotProve.push('لا يثبت صحة التصرف ولا يثبت التزوير لمجرد التقديم أو الإنكار.');
    } else {
      weight = 'unverified';
      objections.push('مستند غير موقع أو مسودة أو سجل إلكتروني غير موثق.');
      cannotProve.push('لا يثبت التزامًا تعاقديًا أو استحقاقًا ماليًا.');
    }

    const fourLevelSeparation: FourLevelDocumentAnalysis = {
      existsInCaseFile: isCopyOnly
        ? `نعم — توجد بالملف كصورة/بيان مستند (${doc.id}، ص ${doc.pageNumber ?? 1})`
        : `نعم — وارد بالملف كأصل (${doc.id}، ص ${doc.pageNumber ?? 1})`,
      apparentContent: doc.content,
      authenticityAndSignatureStatus:
        doc.denialOrForgeryClaim === 'signature_denied' || doc.denialOrForgeryClaim === 'forgery_claimed'
          ? 'UNVERIFIED — التوقيع محل إنكار أو طعن، ولم تثبت صحته أو نسبته بعد.'
          : !isCopyOnly && signatureVerified
            ? 'أصل متحقق التوقيع والنسبة في حدود البيانات المعروضة.'
            : 'UNVERIFIED — لم يُفحص أصل المحرر ولم تثبت بعد صحة صدوره أو نسبته أو توقيعه.',
      probativeEffectAndLimits:
        provesWhat[0] ||
        cannotProve[0] ||
        'عدم التحقق من الأصالة لا يعني انعدام المستند أو مضمونه الظاهر، وإنما يقف حجيته القانونية لحين التوثيق.',
    };

    return {
      docId: doc.id,
      title: doc.title,
      docType: doc.docType,
      authenticity: doc.authenticity,
      isCopyOnly,
      signatureVerified,
      weight,
      provesWhat,
      cannotProve,
      objections,
      fourLevelSeparation,
      distinctStages,
    };
  });

  return {
    items,
    decisiveCount: items.filter((i) => i.weight === 'decisive').length,
    defectiveOrUnverifiedCount: items.filter((i) => i.weight === 'defective' || i.weight === 'unverified' || i.weight === 'weak').length,
  };
}

export function runFactLedgerEngine(
  input: CaseInput,
  evidenceMatrix: EvidenceMatrixResult
): FactLedgerResult {
  const entries: FactLedgerEntry[] = [];
  const clientName = input.parties.find((p) => p.role === 'client')?.name ?? 'الموكل';
  const opponentName = input.parties.find((p) => p.role === 'opponent')?.name ?? 'الخصم';

  for (const doc of input.documents) {
    const ev = evidenceMatrix.items.find((e) => e.docId === doc.id);
    if (!ev) continue;

    const { pageNumber, excerpt } = resolveDocPageAndExcerpt(doc);
    const attributionStatus = getAttributionStatus(doc);
    const verificationMethod = doc.sourceVerificationMethod ?? 'raw_text_or_ocr_unverified';

    if (attributionStatus === 'verified_author_and_signature' && ev.weight === 'decisive') {
      entries.push({
        id: `fact_doc_${doc.id}`,
        statement: `ثبوت تحرير "${doc.title}"${doc.date ? ` بتاريخ ${doc.date}` : ''} ومضمونه المنسوب إلى (${doc.authorOrIssuer})، دون أن يثبت تلقائيًا استحقاق الصرف قبل تحقق شروط التنفيذ والقبول.`,
        status: 'proven',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [],
        date: doc.date,
        rationale: 'أصل مستند متحقق التوقيع والنسبة دون منازعة مبطلة، مع الفصل بين ثبوت التعاقد وشروط استحقاق الثمن.',
        sourceRecord: {
          factId: `fact_doc_${doc.id}`,
          docId: doc.id,
          pageNumber,
          exactExcerpt: excerpt,
          extractedText: doc.content,
          classification: 'document_content',
          extractionConfidence: verificationMethod === 'original_visual_inspection' ? 0.96 : 0.9,
          confidenceReason: 'استخراج مباشر من أصل مستند متحقق النسبة والتوقيع.',
          attributionVerificationStatus: attributionStatus,
          sourceVerificationMethod: verificationMethod,
        },
      });
    } else if (doc.docType === 'delivery_receipt') {
      // Physical delivery content (not contractual acceptance!)
      const hasInspectionCaveat = doc.content.includes('لحين الفحص') || doc.content.includes('رهن الفحص');
      entries.push({
        id: `fact_delivery_content_${doc.id}`,
        statement: `مضمون "${doc.title}"${doc.date ? ` المؤرخ ${doc.date}` : ''}: يفيد واقعة استلام مادي ${hasInspectionCaveat ? 'معلق بالتحفظ الحرفي «لحين الفحص والمراجعة الفنية»' : 'فقط'}، ولا يثبت محتويات الصناديق دون جرد أو صحة نسبة التوقيع دون فحص الأصل.`,
        status: attributionStatus === 'verified_author_and_signature' ? 'proven' : 'claimed',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [],
        date: doc.date,
        rationale: 'وجود عبارة داخل مستند أو صورة مستند لا يجعل مضمونها حقيقة ثابتة نهائية ولا يمتد للاستلام الفني أو القبول التعاقدي.',
        sourceRecord: {
          factId: `fact_delivery_content_${doc.id}`,
          docId: doc.id,
          pageNumber,
          exactExcerpt: excerpt,
          extractedText: doc.content,
          classification: 'document_content',
          extractionConfidence: doc.isCopyOnly ? 0.55 : 0.75,
          confidenceReason: doc.isCopyOnly
            ? 'النص مستخرج دون عرض الأصل ولم يُتحقق بصريًا من مطابقته أو توقيعه.'
            : 'النص مستخرج من متن إذن الاستلام المادي مع حفظ قيد الفحص الفني.',
          attributionVerificationStatus: attributionStatus,
          sourceVerificationMethod: verificationMethod,
        },
      });

      entries.push({
        id: `fact_acceptance_missing_${doc.id}`,
        statement: `القبول التعاقدي النهائي والفحص الفني للمسلّم بموجب "${doc.title}" غير ثابت بالأوراق (وعدم ثبوته في الأوراق لا يثبت انعدام الحق خارجها).`,
        status: 'disputed',
        sourceDocIds: [doc.id],
        assertedBy: [clientName],
        deniedBy: [opponentName],
        date: doc.date,
        rationale: 'إذن التسليم المادي المعلق «لحين الفحص والمراجعة الفنية» لا ينتج قبولًا تعاقديًا ولا يثبت استحقاق الثمن.',
        sourceRecord: {
          factId: `fact_acceptance_missing_${doc.id}`,
          docId: doc.id,
          pageNumber,
          exactExcerpt: excerpt,
          extractedText: 'لا يوجد نص يثبت القبول الفني أو التعاقدي النهائي في هذا المستند.',
          classification: 'disputed_fact',
          extractionConfidence: 0.9,
          confidenceReason: 'مستخلص من التحفظ الصريح بمتن إذن التسليم وغياب محضر اللجنة الفنية.',
          attributionVerificationStatus: attributionStatus,
          sourceVerificationMethod: verificationMethod,
        },
      });
    } else {
      const classification: FactClassification =
        attributionStatus === 'signature_disputed' ? 'disputed_fact' : 'document_content';
      entries.push({
        id: `fact_doc_content_${doc.id}`,
        statement: `مضمون "${doc.title}"${doc.date ? ` (${doc.date})` : ''}: عبارة مدونة بالورقة، وتظل صحة نسبتها وتوقيعاتها وحجيتها بحاجة للتحقق بأصل المستند قبل اعتبارها حقيقة ثابتة.`,
        status: attributionStatus === 'signature_disputed' ? 'disputed' : 'claimed',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: attributionStatus === 'signature_disputed' ? [opponentName] : [],
        date: doc.date,
        rationale:
          attributionStatus === 'copy_unauthenticated'
            ? 'المقدم صورة أو نص غير متحقق من أصله؛ وغياب الأصل يعني عدم ثبوت الحجية بعد ولا يعني انعدام الحق قانونًا.'
            : 'عبارة مستخلصة من المستند دون تحقق نهائي من التوقيع أو التفويض.',
        sourceRecord: {
          factId: `fact_doc_content_${doc.id}`,
          docId: doc.id,
          pageNumber,
          exactExcerpt: excerpt,
          extractedText: doc.content,
          classification,
          extractionConfidence: doc.isCopyOnly ? 0.55 : 0.7,
          confidenceReason: doc.isCopyOnly
            ? 'مستخرج من نص أو صورة مستند غير متحقق من أصله بصريًا.'
            : 'مستخرج من متن المستند بانتظار التحقق من النسبة والصفة.',
          attributionVerificationStatus: attributionStatus,
          sourceVerificationMethod: verificationMethod,
        },
      });
    }
  }

  // Party stated demands -> explicitly classified as claimed_fact or disputed_fact with NO document source
  for (const party of input.parties) {
    for (let idx = 0; idx < party.statedDemands.length; idx++) {
      const demand = party.statedDemands[idx];
      const isOpp = party.role === 'opponent';
      const id = `fact_party_claim_${party.id}_${idx}`;
      entries.push({
        id,
        statement: `${isOpp ? 'ادعاء الخصم' : 'ادعاء الموكل'} (${party.name}): ${demand}`,
        status: isOpp ? 'disputed' : 'claimed',
        sourceDocIds: [],
        assertedBy: [party.name],
        deniedBy: isOpp ? [clientName] : [opponentName],
        rationale: 'أقوال خصم أو طلباته لا تُعد واقعة ثابتة ولا تغني عن الدليل المستندي.',
        sourceRecord: {
          factId: id,
          docId: 'NONE',
          pageNumber: 'غير متاح',
          exactExcerpt: demand,
          extractedText: demand,
          classification: isOpp ? 'disputed_fact' : 'claimed_fact',
          extractionConfidence: 1.0,
          confidenceReason: 'منقول حرفيًا من عريضة/بيان الطرف كادعاء غير مثبت بمفرده.',
          attributionVerificationStatus: 'no_document_source',
          sourceVerificationMethod: 'raw_text_or_ocr_unverified',
        },
      });
    }
  }

  // Missing known items -> unknown_info
  if (input.missingKnownItems) {
    input.missingKnownItems.forEach((item, idx) => {
      const id = `fact_missing_${idx}`;
      entries.push({
        id,
        statement: item,
        status: 'unknown',
        sourceDocIds: [],
        assertedBy: [],
        deniedBy: [],
        rationale: 'معلومة أو مستند جوهري غائب عن الأوراق؛ يُقيد كمعلومة مجهولة ولا يُستنتج مضمونه ولا نفيه.',
        sourceRecord: {
          factId: id,
          docId: 'NONE',
          pageNumber: 'غير متاح',
          exactExcerpt: 'غير وارد بالأوراق',
          extractedText: item,
          classification: 'unknown_info',
          extractionConfidence: 1.0,
          confidenceReason: 'معلومة مفقودة مصرح بها عند الفحص.',
          attributionVerificationStatus: 'no_document_source',
          sourceVerificationMethod: 'raw_text_or_ocr_unverified',
        },
      });
    });
  }

  const counts = {
    proven: entries.filter((e) => e.status === 'proven').length,
    claimed: entries.filter((e) => e.status === 'claimed').length,
    disputed: entries.filter((e) => e.status === 'disputed').length,
    unknown: entries.filter((e) => e.status === 'unknown').length,
  };

  const classificationCounts = {
    document_content: entries.filter((e) => e.sourceRecord.classification === 'document_content').length,
    claimed_fact: entries.filter((e) => e.sourceRecord.classification === 'claimed_fact').length,
    disputed_fact: entries.filter((e) => e.sourceRecord.classification === 'disputed_fact').length,
    inference: entries.filter((e) => e.sourceRecord.classification === 'inference').length,
    unknown_info: entries.filter((e) => e.sourceRecord.classification === 'unknown_info').length,
  };

  const proofStandardNote =
    counts.proven === 0
      ? 'معيار الثبوت الصارم يشترط أصل مستند غير منسوخ مع توقيع متحقق وخلوه من طعن مبطل؛ ونتيجة (0 وقائع ثابتة بأصولها) تعني عدم استيفاء هذا المعيار في الأوراق المعروضة حاليًا فقط، ولا تعني أبدًا استحالة الإثبات أو انعدام الوقائع والحقوق قانونًا.'
      : `تضمنت الأوراق (${counts.proven}) واقعة مستوفية لمعيار الثبوت بأصل مستند متحقق التوقيع، مع بقاء سائر البيانات قيد الفصل بين المضمون الظاهر والحجية.`;

  // Build mandatory entity/party/role/authority audit register
  const entityAttributionRegister: EntityAttributionEntry[] = [];
  const rawCorpus = input.documents.map((d) => `${d.title} ${d.content}`).join('\n');

  for (const party of input.parties) {
    const matchingOriginal = input.documents.find(
      (d) => !d.isCopyOnly && d.signatureVerified && d.content.includes(party.name)
    );
    const mentionedInDoc = input.documents.find((d) => d.content.includes(party.name) || d.authorOrIssuer.includes(party.name));
    entityAttributionRegister.push({
      id: `ent_party_${party.id}`,
      literalText: party.name,
      category: party.legalCapacity === 'company' ? 'company' : party.legalCapacity === 'public_entity' ? 'entity' : 'person',
      docRef: matchingOriginal?.id ?? mentionedInDoc?.id ?? 'بيان الطرف (بدون أصل عقد مفحوص)',
      pageRef: matchingOriginal ? `ص ${matchingOriginal.pageNumber ?? 1}` : mentionedInDoc ? `ص ${mentionedInDoc.pageNumber ?? 1}` : 'غير وارد بأصل',
      verificationStatus: matchingOriginal ? 'VERIFIED_FROM_ORIGINAL' : 'UNVERIFIED',
      reason: matchingOriginal
        ? 'ورد الاسم في أصل مستند متحقق التوقيع.'
        : 'ورد في بيانات تعريف الأطراف أو البيانات الوصفية دون أصل مستند موقع أو سجل تجاري مفحوص؛ يُصنف UNVERIFIED.',
    });
  }

  for (const doc of input.documents) {
    const pageRef = `ص ${doc.pageNumber ?? 1}`;
    if (doc.recipient && !entityAttributionRegister.some((e) => e.literalText === doc.recipient)) {
      entityAttributionRegister.push({
        id: `ent_rec_${doc.id}`,
        literalText: doc.recipient,
        category: 'entity',
        docRef: `${doc.id} (البيانات الوصفية)`,
        pageRef,
        verificationStatus: !doc.isCopyOnly && doc.hasAuthorizationProof ? 'VERIFIED_FROM_ORIGINAL' : 'UNVERIFIED',
        reason: 'وصف جهة الاستلام في بيانات المستند؛ لم يثبت تفويضها بالقبول التعاقدي أو المالي.',
      });
    }
    if (doc.signedBy) {
      const inText = doc.content.includes(doc.signedBy);
      entityAttributionRegister.push({
        id: `ent_signer_${doc.id}`,
        literalText: doc.signedBy,
        category: 'person',
        docRef: inText ? doc.id : 'NONE (بيانات وصفية غير واردة بالمتن)',
        pageRef: inText ? pageRef : 'غير متاح',
        verificationStatus: inText && doc.signatureVerified && !doc.isCopyOnly ? 'VERIFIED_FROM_ORIGINAL' : 'UNVERIFIED',
        reason: inText ? 'مذكور بانتظار التحقق من التوقيع والأصل.' : 'غير وارد في المتن الحرفي للمستند؛ مصنف UNVERIFIED.',
      });
    }
    if (doc.signerRole) {
      const inText = doc.content.includes(doc.signerRole);
      entityAttributionRegister.push({
        id: `ent_role_${doc.id}`,
        literalText: doc.signerRole,
        category: 'role_or_authority',
        docRef: inText ? doc.id : 'NONE (صفة وصفية غير واردة بالمتن)',
        pageRef: inText ? pageRef : 'غير متاح',
        verificationStatus: inText && doc.hasAuthorizationProof ? 'VERIFIED_FROM_ORIGINAL' : 'UNVERIFIED',
        reason: 'صفة/سلطة تمثيل بدون سجل تجاري أو سند تفويض مرفق؛ مصنفة UNVERIFIED.',
      });
    }
    if (doc.content.includes('لجنة هندسية')) {
      entityAttributionRegister.push({
        id: `ent_comm_${doc.id}`,
        literalText: 'لجنة هندسية',
        category: 'entity',
        docRef: doc.id,
        pageRef,
        verificationStatus: 'UNVERIFIED',
        reason: 'وردت كشرط في متن صورة المستند ولم يُرفق محضر صادر عنها.',
      });
    }
  }

  // Flag ungrounded names or roles in priorDraftReportText explicitly as UNVERIFIED
  if (input.priorDraftReportText) {
    const priorRoles = ['أمين مخزن', 'أمين المخزن', 'رئيس مجلس الإدارة', 'الممثل القانوني'];
    for (const r of priorRoles) {
      if (input.priorDraftReportText.includes(r) && !rawCorpus.includes(r)) {
        entityAttributionRegister.push({
          id: `ent_prior_role_${r}`,
          literalText: r,
          category: 'role_or_authority',
          docRef: 'NONE (مسودة سابقة معزولة)',
          pageRef: 'غير متاح',
          verificationStatus: 'UNVERIFIED',
          reason: 'صفة أو سلطة وردت في مسودة سابقة دون أي وجود لها في المستندات؛ معزولة ولا تُعرض كحقيقة.',
        });
      }
    }
    const priorSentences = input.priorDraftReportText
      .split(/[\n.!؟؛،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of priorSentences) {
      for (const pc of extractCandidatePersonNames(s)) {
        const cand = pc.name;
        if (!rawCorpus.includes(cand) && !entityAttributionRegister.some((e) => e.id === `ent_prior_person_${cand}`)) {
          entityAttributionRegister.push({
            id: `ent_prior_person_${cand}`,
            literalText: cand,
            category: 'person',
            docRef: 'NONE (مسودة سابقة معزولة)',
            pageRef: 'غير متاح',
            verificationStatus: 'UNVERIFIED',
            reason:
              pc.isNegated || pc.isQuotedOrClaimed
                ? 'اسم شخص ورد في مسودة بسياق نفي/اقتباس دون وجود له في المستندات؛ مصنف UNVERIFIED ومعزول.'
                : 'اسم شخص لم يرد في أي مستند بالملف؛ مصنف UNVERIFIED ومعزول.',
          });
        }
      }
    }
  }

  return {
    entries,
    counts,
    classificationCounts,
    proofStandardNote,
    entityAttributionRegister,
  };
}

export function runTimelineReconstructionEngine(input: CaseInput): TimelineReconstructionResult {
  const datedEvents: TimelineEvent[] = [];
  const undatedDocIds: string[] = [];

  for (const doc of input.documents) {
    if (!doc.date) {
      undatedDocIds.push(doc.id);
      continue;
    }
    const isExact = /^\d{4}-\d{2}-\d{2}$/.test(doc.date);
    datedEvents.push({
      id: `tl_${doc.id}`,
      date: doc.date,
      datePrecision: isExact ? 'exact' : 'month_only',
      eventSummary: `${doc.title} — مقدم/منسوب إلى ${doc.authorOrIssuer}`,
      docId: doc.id,
      docTitle: doc.title,
      actor: doc.authorOrIssuer,
    });
  }

  datedEvents.sort((a, b) => a.date.localeCompare(b.date));

  const anomalies: TimelineAnomaly[] = [];
  const contracts = datedEvents.filter((e) => input.documents.find((d) => d.id === e.docId)?.docType === 'contract');
  const deliveries = datedEvents.filter((e) => {
    const doc = input.documents.find((d) => d.id === e.docId);
    return doc?.docType === 'delivery_receipt' || doc?.docType === 'invoice';
  });

  for (const c of contracts) {
    for (const d of deliveries) {
      if (d.date < c.date) {
        anomalies.push({
          id: `anom_pre_contract_${d.docId}_${c.docId}`,
          description: `تاريخ "${d.docTitle}" (${d.date}) يسبق تاريخ العقد "${c.docTitle}" (${c.date})؛ تعارض زمني يستوجب التحقق.`,
          involvedDocIds: [d.docId, c.docId],
          severity: 'high',
        });
      }
    }
  }

  return { events: datedEvents, anomalies, undatedDocIds };
}

export function runPartyPositionRegisterEngine(input: CaseInput): PartyPositionRegisterResult {
  const positions: PartyPositionEntry[] = input.parties.map((party) => {
    const proceduralDefenses: string[] = [];
    const strongestCounterArgumentsAgainstClient: string[] = [];

    if (party.role === 'opponent') {
      strongestCounterArgumentsAgainstClient.push(...party.statedDefenses);
      if (input.documents.some((d) => d.docType === 'delivery_receipt')) {
        strongestCounterArgumentsAgainstClient.push(
          'إذن المخزن المعلق «لحين الفحص والمراجعة الفنية» يثبت التسليم المادي فقط ولا يثبت الفحص الفني أو القبول التعاقدي أو الاعتماد المالي.'
        );
      }
      if (input.documents.some((d) => d.isCopyOnly || !d.signatureVerified)) {
        strongestCounterArgumentsAgainstClient.push(
          'الجحد أو المطالبة بتقديم أصول المحررات والتحقق من صفة وتفويض الموقعين قبل الاحتجاج بها.'
        );
      }
    }

    return {
      partyId: party.id,
      partyName: party.name,
      role: party.role,
      coreNarrative: party.narrativeSummary,
      demands: party.statedDemands,
      substantiveDefenses: party.statedDefenses,
      proceduralDefenses,
      strongestCounterArgumentsAgainstClient,
    };
  });

  return { positions };
}
