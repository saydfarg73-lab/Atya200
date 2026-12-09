/**
 * Engines 1 - 5:
 * 1. Case Understanding Engine
 * 2. Fact Ledger
 * 3. Evidence Matrix
 * 4. Timeline Reconstruction
 * 5. Party Position Register
 */

import type {
  CaseDocument,
  CaseInput,
  CaseUnderstandingResult,
  EvidenceMatrixEntry,
  EvidenceMatrixResult,
  EvidenceWeight,
  FactLedgerEntry,
  FactLedgerResult,
  LegalRelationship,
  PartyPositionEntry,
  PartyPositionRegisterResult,
  TimelineAnomaly,
  TimelineEvent,
  TimelineReconstructionResult,
} from '../types';

function extractMonetaryAmounts(text: string): number[] {
  const matches = [...text.matchAll(/(\d[\d,٬]*)\s*(?:جنيه|ج\.م|EGP)/gi)];
  return matches
    .map((m) => Number(m[1].replace(/[,٬]/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0);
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
        const hasSignedContract = contracts.some(
          (c) => c.authenticity === 'signed_private_instrument' || c.authenticity === 'official_instrument'
        );
        const hasDisputedContract = contracts.some(
          (c) => c.denialOrForgeryClaim && c.denialOrForgeryClaim !== 'none'
        );
        relationships.push({
          fromParty: clientParty.name,
          toParty: opp.name,
          nature: input.domainHint === 'commercial' ? 'علاقة تعاقدية تجارية (توريد / مقاولات / معاملات تجارية)' : 'علاقة تعاقدية أو التزام مدني محل نزاع',
          basisDocumentIds: contracts.map((c) => c.id),
          status: hasDisputedContract ? 'disputed' : hasSignedContract ? 'established' : 'alleged',
        });
      } else if (deliveries.length > 0) {
        relationships.push({
          fromParty: clientParty.name,
          toParty: opp.name,
          nature: 'واقعة تسليم مادي بدون عقد مكتوب مرفق بالأوراق',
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

  const coreQuestions: string[] = [];
  if (contracts.length === 0 && input.domainHint !== 'tort') {
    coreQuestions.push('هل ثبتت العلاقة التعاقدية وشروطها ونطاق الالتزامات المتقابلة بأوراق الملف؟');
  } else {
    coreQuestions.push('ما مدى ثبوت الالتزام التعاقدي وإخلال أي طرف به بالأدلة المقدمة؟');
  }
  if (input.documents.some((d) => d.docType === 'delivery_receipt')) {
    coreQuestions.push('هل يرقى التسليم المادي أو التوقيع على الاستلام إلى القبول التعاقدي والاعتماد الفني؟');
  }
  if (input.documents.some((d) => d.signedBy && !d.hasAuthorizationProof)) {
    coreQuestions.push('هل يملك الموقع على المحرر أو إيصال الاستلام صفة قانونية وتفويضًا ملزمًا للشخص الاعتباري؟');
  }
  if (input.documents.some((d) => d.denialOrForgeryClaim && d.denialOrForgeryClaim !== 'none')) {
    coreQuestions.push('ما الأثر القانوني لإنكار التوقيع أو الطعن بالتزوير على حجية المحرر وعبء الإثبات؟');
  }
  coreQuestions.push('ما التشريع المصري واجب التطبيق زمنيًا، وهل تتوافر شروط الاختصاص والصفة والمصلحة؟');

  const initialCompletenessWarnings: string[] = [];
  if (input.documents.length === 0) {
    initialCompletenessWarnings.push('الملف خالٍ من المستندات؛ لا توجد قاعدة واقعية تسمح بالرأي الجازم.');
  }
  if (!input.incidentDate) {
    initialCompletenessWarnings.push('تاريخ الواقعة غير محدد بدقة، مما يوجب التحفظ بشأن السريان الزمني للتعديلات التشريعية.');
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
    let weight: EvidenceWeight = 'weak';

    if (doc.authenticity === 'official_instrument') {
      weight = 'decisive';
      provesWhat.push('يثبت ما دون فيه مما عاينه الموظف العام أو تلقاه من ذوي الشأن في حدود سلطته.');
      cannotProve.push('لا يمتد تلقائيًا لإثبات وقائع لاحقة على تحريره أو خارج نطاق إشهاده.');
    } else if (doc.authenticity === 'signed_private_instrument') {
      if (doc.denialOrForgeryClaim === 'signature_denied') {
        weight = 'defective';
        objections.push('توقيع المحرر محل إنكار صريح؛ تقف حجيته مؤقتًا لحين إجراء مضاهاة/تحقيق خطوط (م 14 إثبات).');
        cannotProve.push('لا يصلح دليلًا قاطعًا قبل الفصل في الإنكار، كما أن مجرد الإنكار لا يثبت التزوير.');
      } else if (doc.denialOrForgeryClaim === 'forgery_claimed') {
        weight = 'defective';
        objections.push('المحرر مطعون عليه بالتزوير؛ تتوقف حجيته على تقرير الطب الشرعي والحكم في دعوى التزوير.');
        cannotProve.push('مجرد الادعاء بالتزوير لا يهدر المحرر ولا يثبت تزويره قبل سلوك طريق المادة 49 إثبات.');
      } else if (doc.signedBy && !doc.hasAuthorizationProof && doc.signerRole && !doc.signerRole.includes('رئيس مجلس') && !doc.signerRole.includes('المدير المسؤول') && !doc.signerRole.includes('الممثل القانوني')) {
        weight = 'corroborating';
        provesWhat.push(`يثبت صدور المحرر من الشخص الموقع (${doc.signedBy}) بصفته الوظيفية المذكورة.`);
        objections.push('عدم إرفاق سند وكالة أو سجل تجاري يثبت سلطة الموقع في التعاقد أو الإقرار نيابة عن الشركة.');
        cannotProve.push('صفة الموظف وحدها لا تثبت سلطة التوقيع الملزم أو التعاقد باسم الجهة.');
      } else {
        weight = 'decisive';
        provesWhat.push(`يثبت صدور المحرر العرفي ممن وقعه (${doc.signedBy ?? doc.authorOrIssuer}) ما لم يُنكر صراحة.`);
        if (!doc.hasOfficialDateProof) {
          objections.push('محرر عرفي غير ثابت التاريخ؛ لا يُحتج بتاريخه على الغير إلا من يوم ثبوت التاريخ (م 15 إثبات).');
        }
      }
    } else if (doc.authenticity === 'delivery_receipt_only') {
      weight = 'corroborating';
      provesWhat.push('يثبت واقعة التسليم المادي أو الاستلام العددي للشيء أو المستند في التاريخ المدون.');
      objections.push('سند تسليم مادي فقط؛ لا يتضمن محضر فحص فني أو قبول نهائي أو اعتماد تعاقدي.');
      cannotProve.push('التسليم المادي لا يعني بالضرورة القبول التعاقدي، واستلام المستند لا يثبت سلطة مستلمه في التمثيل أو الاعتماد.');
    } else if (doc.authenticity === 'electronic_record_unverified') {
      weight = 'weak';
      provesWhat.push('قرينة إلكترونية مبدئية إذا اقترنت بأدلة فنية أو إقرار.');
      objections.push('محرر إلكتروني غير مستوفٍ لشروط التوقيع الإلكتروني المعتمد (قانون 15 لسنة 2004).');
      cannotProve.push('لا يرقى بمفرده إلى حجية المحرر العرفي الكامل إذا جُحد أصله.');
    } else if (doc.authenticity === 'disputed_signature' || doc.authenticity === 'forgery_alleged') {
      weight = 'defective';
      objections.push('حجية المستند معلقة لوجود منازعة في نسبة التوقيع أو صحته.');
      cannotProve.push('لا يثبت الالتزام بصورة قاطعة قبل حسم الطعن بالإنكار أو التزوير.');
    } else {
      weight = 'unverified';
      objections.push('مستند غير موقع أو مسودة؛ يفتقر للحجية الإلزامية ما لم يقترن بمبدأ ثبوت بالكتابة أو إقرار.');
      cannotProve.push('لا ينشئ التزامًا ثابتًا بمفرده.');
    }

    if (!doc.date) {
      objections.push('المستند خالٍ من التاريخ، مما يضعف ربطه بالتسلسل الزمني.');
    }

    return {
      docId: doc.id,
      title: doc.title,
      docType: doc.docType,
      authenticity: doc.authenticity,
      weight,
      provesWhat,
      cannotProve,
      objections,
    };
  });

  return {
    items,
    decisiveCount: items.filter((i) => i.weight === 'decisive').length,
    defectiveOrUnverifiedCount: items.filter((i) => i.weight === 'defective' || i.weight === 'unverified').length,
  };
}

export function runFactLedgerEngine(
  input: CaseInput,
  evidenceMatrix: EvidenceMatrixResult
): FactLedgerResult {
  const entries: FactLedgerEntry[] = [];
  const clientName = input.parties.find((p) => p.role === 'client')?.name ?? 'الموكل';
  const opponentName = input.parties.find((p) => p.role === 'opponent')?.name ?? 'الخصم';

  // Derive facts from documents first, respecting evidence weights
  for (const doc of input.documents) {
    const ev = evidenceMatrix.items.find((e) => e.docId === doc.id);
    if (!ev) continue;

    if (ev.weight === 'decisive') {
      entries.push({
        id: `fact_doc_${doc.id}`,
        statement: `ثبوت تحرير "${doc.title}"${doc.date ? ` بتاريخ ${doc.date}` : ''} ومضمونه المنسوب إلى (${doc.signedBy ?? doc.authorOrIssuer}).`,
        status: 'proven',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [],
        date: doc.date,
        rationale: 'مستند موقع أو رسمي لم يثبت جحده ولم يناقضه دليل أقوى.',
      });
    } else if (doc.authenticity === 'delivery_receipt_only') {
      entries.push({
        id: `fact_delivery_${doc.id}`,
        statement: `حدوث تسليم مادي وفق "${doc.title}"${doc.date ? ` بتاريخ ${doc.date}` : ''}.`,
        status: 'proven',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [],
        date: doc.date,
        rationale: 'الثابت هو واقعة الاستلام المادي فقط دون امتداده إلى القبول التعاقدي النهائي أو الاعتماد.',
      });
      entries.push({
        id: `fact_acceptance_${doc.id}`,
        statement: `القبول التعاقدي النهائي أو المطابقة الفنية لما سُلم بموجب "${doc.title}".`,
        status: 'disputed',
        sourceDocIds: [doc.id],
        assertedBy: [clientName],
        deniedBy: [opponentName],
        date: doc.date,
        rationale: 'التسليم المادي لا يثبت القبول التعاقدي تلقائيًا؛ الأمر محل نزاع ويفتقر لمحضر فحص وقبول نهائي.',
      });
    } else if (doc.denialOrForgeryClaim && doc.denialOrForgeryClaim !== 'none') {
      entries.push({
        id: `fact_disputed_${doc.id}`,
        statement: `صحة ونسبة التوقيع أو التفويض في "${doc.title}"${doc.date ? ` بتاريخ ${doc.date}` : ''}.`,
        status: 'disputed',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [opponentName],
        date: doc.date,
        rationale: 'المستند محل إنكار أو طعن بالتزوير أو منازعة في السلطة؛ فلا يُصنف كواقعة ثابتة قبل الفصل في الطعن.',
      });
    } else {
      entries.push({
        id: `fact_claimed_${doc.id}`,
        statement: `ما ورد في "${doc.title}" بوصفه سندًا غير حاسم أو غير موقع.`,
        status: 'claimed',
        sourceDocIds: [doc.id],
        assertedBy: [doc.authorOrIssuer],
        deniedBy: [],
        date: doc.date,
        rationale: 'الورقة من نوع ضعيف أو غير متحقق الحجية، فتبقى في مرتبة الادعاء المحتاج للتأييد.',
      });
    }

    // Check employee/recipient authority gap
    if (doc.signedBy && !doc.hasAuthorizationProof && doc.signerRole && !doc.signerRole.includes('الممثل القانوني')) {
      entries.push({
        id: `fact_auth_${doc.id}`,
        statement: `ثبوت سلطة (${doc.signedBy} - ${doc.signerRole}) في إلزام الجهة التابع لها قانونًا بموجب "${doc.title}".`,
        status: 'unknown',
        sourceDocIds: [doc.id],
        assertedBy: [],
        deniedBy: [],
        rationale: 'لا يوجد سند تفويض أو مستخرج سجل تجاري يثبت صلاحية التوقيع؛ والصفة الوظيفية وحدها لا تكفي.',
      });
    }
  }

  // Party narrative claims that are NOT backed by decisive documents stay 'claimed' or 'disputed'
  for (const party of input.parties) {
    for (let idx = 0; idx < party.statedDemands.length; idx++) {
      const demand = party.statedDemands[idx];
      const isOpponent = party.role === 'opponent';
      entries.push({
        id: `fact_party_claim_${party.id}_${idx}`,
        statement: `${isOpponent ? 'ادعاء الخصم' : 'ادعاء الموكل'} (${party.name}): ${demand}`,
        status: isOpponent ? 'disputed' : 'claimed',
        sourceDocIds: [],
        assertedBy: [party.name],
        deniedBy: isOpponent ? [clientName] : [opponentName],
        rationale: 'تصريح أو طلب صادر عن خصم في النزاع؛ لا يتحول إلى واقعة ثابتة إلا بدليل مستقل من الأوراق.',
      });
    }
  }

  // Missing known items become 'unknown'
  if (input.missingKnownItems) {
    input.missingKnownItems.forEach((item, idx) => {
      entries.push({
        id: `fact_missing_${idx}`,
        statement: item,
        status: 'unknown',
        sourceDocIds: [],
        assertedBy: [],
        deniedBy: [],
        rationale: 'معلومة أو مستند جوهري غير متاح في الملف الحالي.',
      });
    });
  }

  const counts = {
    proven: entries.filter((e) => e.status === 'proven').length,
    claimed: entries.filter((e) => e.status === 'claimed').length,
    disputed: entries.filter((e) => e.status === 'disputed').length,
    unknown: entries.filter((e) => e.status === 'unknown').length,
  };

  return { entries, counts };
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
      eventSummary: `${doc.title} — صادر عن ${doc.authorOrIssuer}`,
      docId: doc.id,
      docTitle: doc.title,
      actor: doc.signedBy ?? doc.authorOrIssuer,
    });
  }

  datedEvents.sort((a, b) => a.date.localeCompare(b.date));

  const anomalies: TimelineAnomaly[] = [];

  // Detect logical chronological inversions (e.g. delivery or invoice before contract, notice before breach)
  const contracts = datedEvents.filter((e) => {
    const doc = input.documents.find((d) => d.id === e.docId);
    return doc?.docType === 'contract';
  });
  const deliveries = datedEvents.filter((e) => {
    const doc = input.documents.find((d) => d.id === e.docId);
    return doc?.docType === 'delivery_receipt' || doc?.docType === 'invoice';
  });

  for (const c of contracts) {
    for (const d of deliveries) {
      if (d.date < c.date) {
        anomalies.push({
          id: `anom_pre_contract_${d.docId}_${c.docId}`,
          description: `تاريخ "${d.docTitle}" (${d.date}) يسبق تاريخ العقد "${c.docTitle}" (${c.date})؛ مما يثير تعارضًا زمنيًا يستوجب التفسير (هل وُجد اتفاق مسبق أم خطأ في التاريخ؟).`,
          involvedDocIds: [d.docId, c.docId],
          severity: 'high',
        });
      }
    }
  }

  // Check if same-dated or conflicting dates appear in document content vs header date
  for (const doc of input.documents) {
    if (!doc.date) continue;
    const contentDates = [...doc.content.matchAll(/(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
    for (const cd of contentDates) {
      if (cd !== doc.date && doc.content.includes(`بتاريخ ${cd}`) && doc.docType === 'contract') {
        anomalies.push({
          id: `anom_internal_date_${doc.id}`,
          description: `تباين تاريخي داخل "${doc.title}": تاريخ الصدور المسجل (${doc.date}) يختلف عن التاريخ المشار إليه في المتن (${cd}).`,
          involvedDocIds: [doc.id],
          severity: 'medium',
        });
      }
    }
    const amounts = extractMonetaryAmounts(doc.content);
    if (amounts.length > 1 && new Set(amounts).size > 1 && doc.docType === 'invoice') {
      anomalies.push({
        id: `anom_amt_multi_${doc.id}`,
        description: `تعدد المبالغ المالية داخل الفاتورة "${doc.title}" (${amounts.join(' / ')} جنيه).`,
        involvedDocIds: [doc.id],
        severity: 'medium',
      });
    }
  }

  return {
    events: datedEvents,
    anomalies,
    undatedDocIds,
  };
}

export function runPartyPositionRegisterEngine(input: CaseInput): PartyPositionRegisterResult {
  const positions: PartyPositionEntry[] = input.parties.map((party) => {
    const proceduralDefenses: string[] = [];
    const strongestCounterArgumentsAgainstClient: string[] = [];

    if (party.role === 'opponent') {
      strongestCounterArgumentsAgainstClient.push(...party.statedDefenses);
      if (input.documents.some((d) => d.docType === 'delivery_receipt' && d.authenticity === 'delivery_receipt_only')) {
        strongestCounterArgumentsAgainstClient.push(
          'الدفع بأن التسليم المادي أو توقيع المستلم لا يُعد قبولًا نهائيًا بالمواصفات أو اعترافًا بالمديونية.'
        );
      }
      if (input.documents.some((d) => d.signedBy && !d.hasAuthorizationProof)) {
        strongestCounterArgumentsAgainstClient.push(
          'الدفع بانتفاء صفة وتفويض الموقع على المحرر في إلزام الشركة أو الشخص الاعتباري (م 104 مدني وم 47 تجاري).'
        );
      }
      if (input.claimValueEgp !== undefined && input.claimValueEgp <= 100000) {
        proceduralDefenses.push('احتمال الدفع بعدم الاختصاص القيمي إذا رُفعت الدعوى أمام المحكمة الابتدائية بالمخالفة لنصاب المحكمة الجزئية.');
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
