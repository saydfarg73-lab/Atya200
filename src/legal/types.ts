/**
 * ABQARYNO ATTYA — Corrective Phase 1 Structured Types
 * Strict Source Provenance, Anti-Hallucination Audit, Unverified Source Tagging, and Release Gate.
 */

export type FactStatus = 'proven' | 'claimed' | 'disputed' | 'unknown';

export type FactClassification =
  | 'document_content'
  | 'claimed_fact'
  | 'disputed_fact'
  | 'inference'
  | 'unknown_info';

export type AttributionVerificationStatus =
  | 'verified_author_and_signature'
  | 'unverified_attribution'
  | 'copy_unauthenticated'
  | 'signature_disputed'
  | 'no_document_source';

export type EvidenceWeight = 'decisive' | 'corroborating' | 'weak' | 'defective' | 'unverified';

export type DocumentAuthenticity =
  | 'official_instrument'
  | 'signed_private_instrument'
  | 'unsigned_or_draft'
  | 'electronic_record_unverified'
  | 'disputed_signature'
  | 'forgery_alleged'
  | 'delivery_receipt_only';

export type StatuteVerificationStatus =
  | 'VERIFIED_LEGAL_SOURCE'
  | 'UNVERIFIED_LEGAL_SOURCE'
  | 'TEMPORALLY_INAPPLICABLE'
  | 'FABRICATION_OR_ANOMALY_DETECTED';

export type PrecedentVerificationStatus =
  | 'VERIFIED_PRECEDENT'
  | 'UNVERIFIED_PRECEDENT'
  | 'FABRICATION_OR_ANOMALY_DETECTED';

export type VisualVerificationMethod =
  | 'original_visual_inspection'
  | 'certified_scan'
  | 'raw_text_or_ocr_unverified';

export type GateDecision =
  | 'REVIEW_REQUIRED'
  | 'ABSTAIN_INSUFFICIENT_EVIDENCE'
  | 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE'
  | 'APPROVED_WITH_VERIFIED_SOURCES';

export interface DocumentPage {
  pageNumber: number;
  text: string;
}

export interface CaseDocument {
  id: string;
  title: string;
  docType:
    | 'contract'
    | 'delivery_receipt'
    | 'invoice'
    | 'official_notice'
    | 'correspondence'
    | 'bank_record'
    | 'court_filing'
    | 'corporate_authority'
    | 'expert_report'
    | 'witness_statement'
    | 'other';
  date?: string;
  pageNumber?: number;
  pages?: DocumentPage[];
  isCopyOnly?: boolean;
  signatureVerified?: boolean;
  sourceVerificationMethod?: VisualVerificationMethod;
  currencyUnit?: 'EGP';
  authorOrIssuer: string;
  recipient?: string;
  signedBy?: string;
  signerRole?: string;
  hasOfficialDateProof?: boolean;
  hasAuthorizationProof?: boolean;
  authenticity: DocumentAuthenticity;
  content: string;
  claimedCitations?: string[];
  denialOrForgeryClaim?: 'none' | 'signature_denied' | 'forgery_claimed' | 'authority_denied';
}

export interface CaseParty {
  id: string;
  name: string;
  role: 'client' | 'opponent' | 'third_party';
  legalCapacity: 'natural_person' | 'company' | 'public_entity' | 'unknown';
  statedDemands: string[];
  statedDefenses: string[];
  narrativeSummary: string;
}

export interface ExternalVerifiedStatuteInput {
  lawName: string;
  lawNumber: string;
  articleNumber: string;
  verbatimText: string;
  officialSource: string;
  promulgationDate: string;
  publicationDate: string;
  effectiveDate: string;
  relevantAmendments: string;
  statusOnIncidentDate: 'سارٍ' | 'معدّل' | 'ملغى';
}

export interface ExternalVerifiedPrecedentInput {
  appealNumber: string;
  judicialYear: string;
  judgmentDate: string;
  chamber: string;
  publishedSource: string;
  verbatimExcerpt: string;
  applicabilityToCase: string;
}

export interface CaseInput {
  caseId: string;
  title: string;
  clientSide: 'plaintiff' | 'defendant' | 'appellant' | 'appellee' | 'advisory_requester';
  incidentDate?: string;
  filingDate?: string;
  claimValueEgp?: number;
  domainHint?: 'civil_contract' | 'commercial' | 'real_estate' | 'labor' | 'tort' | 'unknown';
  parties: CaseParty[];
  documents: CaseDocument[];
  missingKnownItems?: string[];
  claimedLegalReferences?: string[];
  proceduralNotes?: string[];
  priorDraftReportText?: string;
  attachedVerifiedStatutes?: ExternalVerifiedStatuteInput[];
  attachedVerifiedPrecedents?: ExternalVerifiedPrecedentInput[];
}

// 1. Case Understanding Engine
export interface LegalRelationship {
  fromParty: string;
  toParty: string;
  nature: string;
  basisDocumentIds: string[];
  status: 'established' | 'alleged' | 'disputed';
}

export interface CaseUnderstandingResult {
  caseId: string;
  title: string;
  clientSide: CaseInput['clientSide'];
  disputeSubject: string;
  legalRelationships: LegalRelationship[];
  coreQuestions: string[];
  partyDemandsSummary: Array<{ partyName: string; role: CaseParty['role']; demands: string[] }>;
  indexedDocumentsCount: number;
  initialCompletenessWarnings: string[];
}

// 2. Fact Ledger + Mandatory Fact Source Record
export interface FactSourceRecord {
  factId: string;
  docId: string; // رقم المستند أو NONE
  pageNumber: string; // رقم الصفحة أو غير متاح
  exactExcerpt: string; // موضع النص أو مقتطفه الحرفي
  extractedText: string; // النص المستخرج من المستند
  classification: FactClassification;
  extractionConfidence: number; // 0..1
  confidenceReason: string;
  attributionVerificationStatus: AttributionVerificationStatus;
  sourceVerificationMethod: VisualVerificationMethod;
}

export interface FactLedgerEntry {
  id: string;
  statement: string;
  status: FactStatus;
  sourceDocIds: string[];
  assertedBy: string[];
  deniedBy: string[];
  date?: string;
  rationale: string;
  sourceRecord: FactSourceRecord;
}

export interface EntityAttributionEntry {
  id: string;
  literalText: string;
  category: 'person' | 'company' | 'entity' | 'role_or_authority';
  docRef: string;
  pageRef: string;
  verificationStatus: 'VERIFIED_FROM_ORIGINAL' | 'UNVERIFIED';
  reason: string;
}

export interface FactLedgerResult {
  entries: FactLedgerEntry[];
  counts: Record<FactStatus, number>;
  classificationCounts: Record<FactClassification, number>;
  proofStandardNote: string;
  entityAttributionRegister: EntityAttributionEntry[];
}

export interface FourLevelDocumentAnalysis {
  existsInCaseFile: string;
  apparentContent: string;
  authenticityAndSignatureStatus: string;
  probativeEffectAndLimits: string;
}

// 3. Evidence Matrix
export interface EvidenceMatrixEntry {
  docId: string;
  title: string;
  docType: CaseDocument['docType'];
  authenticity: DocumentAuthenticity;
  isCopyOnly: boolean;
  signatureVerified: boolean;
  weight: EvidenceWeight;
  provesWhat: string[];
  cannotProve: string[];
  objections: string[];
  fourLevelSeparation: FourLevelDocumentAnalysis;
  distinctStages: {
    physicalDelivery: 'established' | 'not_established' | 'disputed';
    quantitativeReceipt: 'established' | 'not_established' | 'disputed';
    technicalInspection: 'established' | 'not_established' | 'disputed';
    contractualAcceptance: 'established' | 'not_established' | 'disputed';
    financialApproval: 'established' | 'not_established' | 'disputed';
    priceEntitlement: 'established' | 'not_established' | 'disputed';
  };
}

export interface EvidenceMatrixResult {
  items: EvidenceMatrixEntry[];
  decisiveCount: number;
  defectiveOrUnverifiedCount: number;
}

// 4. Timeline Reconstruction
export interface TimelineEvent {
  id: string;
  date: string;
  datePrecision: 'exact' | 'month_only' | 'undated';
  eventSummary: string;
  docId: string;
  docTitle: string;
  actor: string;
}

export interface TimelineAnomaly {
  id: string;
  description: string;
  involvedDocIds: string[];
  severity: 'high' | 'medium';
}

export interface TimelineReconstructionResult {
  events: TimelineEvent[];
  anomalies: TimelineAnomaly[];
  undatedDocIds: string[];
}

// 5. Party Position Register
export interface PartyPositionEntry {
  partyId: string;
  partyName: string;
  role: CaseParty['role'];
  coreNarrative: string;
  demands: string[];
  substantiveDefenses: string[];
  proceduralDefenses: string[];
  strongestCounterArgumentsAgainstClient: string[];
}

export interface PartyPositionRegisterResult {
  positions: PartyPositionEntry[];
}

// 6. Inference Guard
export type TruthRuleCode =
  | 'OPPONENT_CLAIM_NOT_PROVEN_FACT'
  | 'DENIAL_NOT_PROOF_OF_OPPOSITE'
  | 'ABSENCE_OF_PROOF_NOT_NON_OCCURRENCE'
  | 'DELIVERY_NOT_CONTRACTUAL_ACCEPTANCE'
  | 'RECEIPT_NOT_REPRESENTATION_AUTHORITY'
  | 'EMPLOYEE_TITLE_NOT_SIGNING_AUTHORITY'
  | 'DOCUMENT_DENIAL_NOT_FORGERY'
  | 'NO_FABRICATED_CITATION'
  | 'SEMANTIC_MATCH_NOT_VERIFICATION'
  | 'COPY_OR_STATEMENT_NOT_SELF_PROVING'
  | 'NO_CONTAINER_CONTENT_INFERENCE';

export interface InferenceGuardFlag {
  id: string;
  ruleCode: TruthRuleCode;
  ruleTitleAr: string;
  triggeredByDocId?: string;
  blockedInference: string;
  correctLegalStance: string;
  severity: 'critical' | 'warning';
}

export interface InferenceGuardResult {
  flags: InferenceGuardFlag[];
  blockedJumpCount: number;
  allRulesEnforced: boolean;
}

// 7. Contradiction Detector & Amount Variance Classification
export interface ContradictionItem {
  id: string;
  type:
    | 'date_conflict'
    | 'amount_conflict'
    | 'amount_variance'
    | 'signature_or_authority_conflict'
    | 'narrative_vs_document'
    | 'denial_contradiction';
  description: string;
  docIds: string[];
  severity: 'high' | 'medium';
  impactOnOutcome: string;
}

export interface ContradictionDetectorResult {
  contradictions: ContradictionItem[];
  hasMaterialContradictions: boolean;
}

// 8. Alternative Hypotheses Engine
export interface AlternativeHypothesis {
  id: string;
  label: string;
  proponent: 'client' | 'opponent' | 'neutral_missing_proof';
  summary: string;
  supportingFactIds: string[];
  weaknesses: string[];
  requiredEvidenceToConfirm: string[];
  plausibility: 'high' | 'moderate' | 'low' | 'undetermined';
}

export interface AlternativeHypothesesResult {
  hypotheses: AlternativeHypothesis[];
}

// 9. Egyptian Legal Research Engine (Strict 7-Field Verification)
export interface AuditedStatuteEntry {
  lawName: string;
  lawNumber: string;
  articleNumber: string;
  verbatimText: string; // Empty or explicit disclosure if UNVERIFIED_LEGAL_SOURCE
  officialSource: string; // e.g., الجريدة الرسمية / غير متوفر بالبيئة المحلية
  promulgationDate: string;
  publicationDate: string;
  relevantAmendments: string;
  temporalApplicabilityOnIncident: string;
  lifecycleStatus: 'سارٍ' | 'معدّل' | 'ملغى' | 'غير متحقق من المصدر الرسمي';
  verificationStatus: StatuteVerificationStatus;
  missingVerificationFields: string[];
}

export interface RejectedClaimedCitation {
  rawCitation: string;
  status: StatuteVerificationStatus | PrecedentVerificationStatus;
  reason: string;
}

export interface EgyptianLegalResearchResult {
  referenceDateUsed?: string;
  auditedStatutes: AuditedStatuteEntry[];
  verifiedStatutesCount: number;
  unverifiedStatutesCount: number;
  rejectedOrUnverifiedCitations: RejectedClaimedCitation[];
  temporalWarnings: string[];
}

// 10. Cassation Verification Engine (Strict 7-Field Precedent Standard)
export interface AuditedCassationPrecedent {
  id: string;
  appealNumber: string; // رقم الطعن أو 'غير متوفر'
  judicialYear: string; // السنة القضائية أو 'غير متوفر'
  judgmentDate: string; // تاريخ الحكم أو 'غير متوفر'
  chamber: string; // الدائرة
  publishedSource: string; // مصدر النشر أو 'غير متوفر'
  verbatimExcerpt: string; // النص أو المقتطف الحرفي أو وصف غير موثق
  applicabilityToCase: string;
  verificationStatus: PrecedentVerificationStatus;
  missingVerificationFields: string[];
}

export interface CassationVerificationResult {
  auditedPrecedents: AuditedCassationPrecedent[];
  verifiedPrecedentsCount: number;
  unverifiedPrecedentsCount: number;
  rejectedCassationClaims: RejectedClaimedCitation[];
  verificationDisclosure: string;
}

// 11. Legal Qualification Engine
export interface QualificationElement {
  elementName: string;
  status: 'satisfied' | 'disputed' | 'missing_proof';
  linkedFactOrDoc: string;
}

export interface LegalQualificationResult {
  primaryQualification: string;
  legalBasisSummary: string;
  rejectedAlternativeQualifications: Array<{ qualification: string; whyRejected: string }>;
  elementsChecklist: QualificationElement[];
  confidence: 'high' | 'moderate' | 'low_insufficient_evidence';
}

// 12. Procedural Review Engine
export interface ProceduralCheckItem {
  dimension:
    | 'qualitative_jurisdiction'
    | 'value_jurisdiction'
    | 'territorial_jurisdiction'
    | 'standing'
    | 'legal_interest'
    | 'limitation_and_deadlines'
    | 'formal_prerequisites';
  labelAr: string;
  status: 'clear' | 'risk_or_defect' | 'cannot_verify_missing_data';
  detail: string;
}

export interface ProceduralReviewResult {
  checks: ProceduralCheckItem[];
  possibleFormalDefenses: string[];
  criticalProceduralRisks: string[];
}

// 13. Legal Reasoning Engine (Mandatory Provenance Fields per Conclusion)
export interface ReasoningStep {
  stepNumber: number;
  issue: string;
  provenPremise: string;
  legalRule: string;
  opponentCounterPoint: string;
  reasonedConclusion: string;
  source_refs: string[];
  reasoning_steps: string[];
  limitations: string[];
  confidence_basis: string;
}

export interface AmountBreakdownSummary {
  currencyLabelAr: 'جنيه مصري';
  contractAmountEgp?: number;
  invoiceAmountEgp?: number;
  arithmeticVarianceEgp?: number;
  varianceClassification: 'NO_VARIANCE' | 'AMOUNT_VARIANCE';
  varianceDescription: string;
  contractPrincipalEntitlementStatus: string;
  additionalVarianceEntitlementStatus: string;
}

export interface VisualFidelityStatus {
  guaranteedMatchToOriginal: boolean;
  verificationMethod: VisualVerificationMethod;
  reason: string;
}

export interface LegalReasoningResult {
  steps: ReasoningStep[];
  prevailingConclusion: string;
  source_refs: string[];
  reasoning_steps: string[];
  limitations: string[];
  confidence_basis: string;
  strengths: string[];
  weaknesses: string[];
  risksAndAlternatives: string[];
  abstentionRequired: boolean;
  abstentionReason?: string;
  amountBreakdown?: AmountBreakdownSummary;
  visualFidelityStatus: VisualFidelityStatus;
}

// 14. Hallucination Auditor (Sentence-by-Sentence Audit)
export type HallucinationFindingCategory =
  | 'UNGROUNDED_PERSON_NAME'
  | 'UNGROUNDED_ROLE_OR_AUTHORITY'
  | 'UNGROUNDED_SIGNER_ATTRIBUTION'
  | 'UNGROUNDED_AMOUNT_OR_DATE'
  | 'INFERENCE_PRESENTED_AS_FACT'
  | 'DECISIVE_WEIGHT_WITHOUT_PROOF'
  | 'UNVERIFIED_LAW_OR_PRECEDENT_CLAIMED_VERIFIED'
  | 'CURRENCY_UNIT_CORRUPTION'
  | 'NO_CONTAINER_CONTENT_INFERENCE'
  | 'CONTEXT_CONTAMINATION';

export interface HallucinationFinding {
  id: string;
  category: HallucinationFindingCategory;
  offendingText: string;
  sourceTarget: 'prior_draft_report' | 'document_metadata_mismatch' | 'generated_report_sentence';
  actionTaken: 'REMOVED_OR_QUARANTINED' | 'DOWNGRADED_TO_UNVERIFIED';
  correctionReason: string;
}

export interface HallucinationAuditResult {
  auditedSentencesCount: number;
  findings: HallucinationFinding[];
  passedZeroUngroundedClaims: boolean;
  priorDraftViolationsFound: number;
  currentReportViolationsFound: number;
  auditSummary: string;
}

// 15. Consistency Validator
export interface ConsistencyCheck {
  checkName: string;
  passed: boolean;
  detail: string;
}

export interface ConsistencyValidatorResult {
  allPassed: boolean;
  checks: ConsistencyCheck[];
  blockingIssues: string[];
}

// 16. Arabic Legal Quality Gate & Professional Responsibility Guard
export interface TerminologyAuditItem {
  termUsed: string;
  precisionCheck: 'accurate' | 'requires_clarification';
  note: string;
}

export interface ArabicLegalQualityResult {
  passed: boolean;
  auditedTerms: TerminologyAuditItem[];
  meaningReversalRisks: string[];
}

export interface ProfessionalResponsibilityResult {
  passed: boolean;
  outcomeStatus: GateDecision;
  releaseAllowed: boolean;
  blockingReasons: string[];
  portalDeploymentMode: 'FAIL_CLOSED_INTERNAL_ONLY';
  obligationsVerified: string[];
  missingDocumentsRequired: string[];
  recommendedNextSteps: string[];
  certaintyLevel:
    | 'مراجعة بشرية مطلوبة — مصادر أو حجية غير مستوفاة (REVIEW_REQUIRED)'
    | 'متعذر الجزم لنقص الأدلة الجوهرية (ABSTAIN_INSUFFICIENT_EVIDENCE)'
    | 'مستند إلى مصادر موثقة كاملة (مشروط بفحص الأصول)';
  opinionBoundariesDisclosure: string;
}

// 16-Section Legal Consultation Report
export interface LegalConsultationReport {
  disputeSummary: string;
  provenFacts: string[];
  proofStandardNote: string;
  claimedAndDisputedFacts: string[];
  factSourceLedger: FactSourceRecord[];
  entityAttributionRegister: EntityAttributionEntry[];
  evidenceTable: EvidenceMatrixEntry[];
  partyDemandsAndDefenses: PartyPositionEntry[];
  legalIssues: string[];
  auditedStatutes: AuditedStatuteEntry[];
  auditedPrecedents: AuditedCassationPrecedent[];
  legalQualification: LegalQualificationResult;
  analysisStrengthsAndWeaknesses: {
    steps: ReasoningStep[];
    strengths: string[];
    weaknesses: string[];
  };
  opponentLikelyDefenses: string[];
  prevailingOutcomeAndReasons: {
    outcome: string;
    reasons: string[];
    abstentionRequired: boolean;
    source_refs: string[];
    reasoning_steps: string[];
    limitations: string[];
    confidence_basis: string;
    amountBreakdown?: AmountBreakdownSummary;
    visualFidelityStatus: VisualFidelityStatus;
  };
  risksAndAlternatives: string[];
  missingDocuments: string[];
  recommendedActions: string[];
  certaintyAndBoundaries: {
    certaintyLevel: string;
    disclosure: string;
    outcomeStatus: GateDecision;
    releaseAllowed: boolean;
  };
}

export interface ConsultationPipelineTrace {
  caseId: string;
  executedAt: string;
  portalStatus: 'FAIL_CLOSED_INTERNAL_ONLY';
  caseUnderstanding: CaseUnderstandingResult;
  factLedger: FactLedgerResult;
  evidenceMatrix: EvidenceMatrixResult;
  timeline: TimelineReconstructionResult;
  partyPositions: PartyPositionRegisterResult;
  inferenceGuard: InferenceGuardResult;
  contradictions: ContradictionDetectorResult;
  alternativeHypotheses: AlternativeHypothesesResult;
  legalResearch: EgyptianLegalResearchResult;
  cassationVerification: CassationVerificationResult;
  legalQualification: LegalQualificationResult;
  proceduralReview: ProceduralReviewResult;
  legalReasoning: LegalReasoningResult;
  hallucinationAudit: HallucinationAuditResult;
  consistencyValidation: ConsistencyValidatorResult;
  arabicQualityGate: ArabicLegalQualityResult;
  professionalResponsibility: ProfessionalResponsibilityResult;
  report: LegalConsultationReport;
}
