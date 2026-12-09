/**
 * ABQARYNO ATTYA — Core Structured Types for the 16 Interconnected Legal Intelligence Engines
 * Principle: Truth First, Then Law, Then Disciplined Consultation.
 */

export type FactStatus = 'proven' | 'claimed' | 'disputed' | 'unknown';

export type EvidenceWeight = 'decisive' | 'corroborating' | 'weak' | 'defective' | 'unverified';

export type DocumentAuthenticity =
  | 'official_instrument'
  | 'signed_private_instrument'
  | 'unsigned_or_draft'
  | 'electronic_record_unverified'
  | 'disputed_signature'
  | 'forgery_alleged'
  | 'delivery_receipt_only';

export type CitationVerificationStatus =
  | 'VERIFIED_IN_REGISTRY'
  | 'TEMPORALLY_INAPPLICABLE'
  | 'UNVERIFIED_EXTERNAL_CLAIM'
  | 'FABRICATION_OR_ANOMALY_DETECTED';

export type GateDecision =
  | 'FAIL_CLOSED_READY_FOR_LAWYER_REVIEW'
  | 'ABSTAIN_INSUFFICIENT_EVIDENCE'
  | 'BLOCKED_UNVERIFIED_OR_CONTRADICTORY_CORE';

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
  date?: string; // ISO YYYY-MM-DD or partial
  authorOrIssuer: string;
  recipient?: string;
  signedBy?: string;
  signerRole?: string;
  hasOfficialDateProof?: boolean; // ثبوت التاريخ
  hasAuthorizationProof?: boolean; // سند وكالة أو تفويض توقيع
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

export interface CaseInput {
  caseId: string;
  title: string;
  clientSide: 'plaintiff' | 'defendant' | 'appellant' | 'appellee' | 'advisory_requester';
  incidentDate?: string; // ISO date used for temporal law applicability
  filingDate?: string;
  claimValueEgp?: number;
  domainHint?: 'civil_contract' | 'commercial' | 'real_estate' | 'labor' | 'tort' | 'unknown';
  parties: CaseParty[];
  documents: CaseDocument[];
  missingKnownItems?: string[];
  claimedLegalReferences?: string[];
  proceduralNotes?: string[];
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

// 2. Fact Ledger
export interface FactLedgerEntry {
  id: string;
  statement: string;
  status: FactStatus;
  sourceDocIds: string[];
  assertedBy: string[];
  deniedBy: string[];
  date?: string;
  rationale: string;
}

export interface FactLedgerResult {
  entries: FactLedgerEntry[];
  counts: Record<FactStatus, number>;
}

// 3. Evidence Matrix
export interface EvidenceMatrixEntry {
  docId: string;
  title: string;
  docType: CaseDocument['docType'];
  authenticity: DocumentAuthenticity;
  weight: EvidenceWeight;
  provesWhat: string[];
  cannotProve: string[];
  objections: string[];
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
  | 'SEMANTIC_MATCH_NOT_VERIFICATION';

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
  allNineRulesEnforced: boolean;
}

// 7. Contradiction Detector
export interface ContradictionItem {
  id: string;
  type: 'date_conflict' | 'amount_conflict' | 'signature_or_authority_conflict' | 'narrative_vs_document' | 'denial_contradiction';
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

// 9. Egyptian Legal Research Engine
export interface VerifiedStatuteEntry {
  lawName: string;
  lawNumber: string;
  articleNumber: string;
  enactedDate: string;
  effectiveDate: string;
  summaryText: string;
  amendmentNotes?: string;
  applicableThresholds?: Array<{ fromDate: string; toDate?: string; rule: string }>;
  temporalStatus: 'APPLICABLE_AT_INCIDENT_DATE' | 'SUPERSEDED_OR_NOT_YET_IN_FORCE' | 'DATE_UNKNOWN_CANNOT_CONFIRM';
  verificationStatus: CitationVerificationStatus;
  sourceNote: string;
}

export interface RejectedClaimedCitation {
  rawCitation: string;
  status: CitationVerificationStatus;
  reason: string;
}

export interface EgyptianLegalResearchResult {
  referenceDateUsed?: string;
  verifiedStatutes: VerifiedStatuteEntry[];
  rejectedOrUnverifiedCitations: RejectedClaimedCitation[];
  temporalWarnings: string[];
}

// 10. Cassation Verification Engine
export interface VerifiedCassationPrinciple {
  id: string;
  chamber: string;
  principleTitle: string;
  principleSummary: string;
  factualContext: string;
  applicabilityToCase: 'directly_applicable' | 'conditional_on_missing_facts' | 'distinguishable';
  verificationNote: string;
  verificationStatus: CitationVerificationStatus;
}

export interface CassationVerificationResult {
  verifiedPrinciples: VerifiedCassationPrinciple[];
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
  dimension: 'qualitative_jurisdiction' | 'value_jurisdiction' | 'territorial_jurisdiction' | 'standing' | 'legal_interest' | 'limitation_and_deadlines' | 'formal_prerequisites';
  labelAr: string;
  status: 'clear' | 'risk_or_defect' | 'cannot_verify_missing_data';
  detail: string;
}

export interface ProceduralReviewResult {
  checks: ProceduralCheckItem[];
  possibleFormalDefenses: string[];
  criticalProceduralRisks: string[];
}

// 13. Legal Reasoning Engine
export interface ReasoningStep {
  stepNumber: number;
  issue: string;
  provenPremise: string;
  legalRule: string;
  opponentCounterPoint: string;
  reasonedConclusion: string;
}

export interface LegalReasoningResult {
  steps: ReasoningStep[];
  prevailingConclusion: string;
  strengths: string[];
  weaknesses: string[];
  risksAndAlternatives: string[];
  abstentionRequired: boolean;
  abstentionReason?: string;
}

// 14. Consistency Validator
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

// 15. Arabic Legal Quality Gate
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

// 16. Professional Responsibility Guard
export interface ProfessionalResponsibilityResult {
  passed: boolean;
  gateDecision: GateDecision;
  portalDeploymentMode: 'FAIL_CLOSED_INTERNAL_ONLY';
  obligationsVerified: string[];
  missingDocumentsRequired: string[];
  recommendedNextSteps: string[];
  certaintyLevel: 'راجح بدرجة معقولة مشروطًا' | 'متعذر الجزم لنقص الأدلة الجوهرية' | 'محجوب لوجود ادعاءات أو مراجع غير متحققة';
  opinionBoundariesDisclosure: string;
}

// Section 5: 16-Section Legal Consultation Report
export interface LegalConsultationReport {
  disputeSummary: string;
  provenFacts: string[];
  claimedAndDisputedFacts: string[];
  evidenceTable: EvidenceMatrixEntry[];
  partyDemandsAndDefenses: PartyPositionEntry[];
  legalIssues: string[];
  verifiedStatutes: VerifiedStatuteEntry[];
  verifiedCassationPrinciples: VerifiedCassationPrinciple[];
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
  };
  risksAndAlternatives: string[];
  missingDocuments: string[];
  recommendedActions: string[];
  certaintyAndBoundaries: {
    certaintyLevel: string;
    disclosure: string;
    gateDecision: GateDecision;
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
  consistencyValidation: ConsistencyValidatorResult;
  arabicQualityGate: ArabicLegalQualityResult;
  professionalResponsibility: ProfessionalResponsibilityResult;
  report: LegalConsultationReport;
}
