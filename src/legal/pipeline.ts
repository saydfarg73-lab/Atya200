/**
 * ABQARYNO ATTYA — Corrective Phase 1 Master Pipeline
 * Orchestrates all engines + Fact Source Ledger + Sentence-by-Sentence Hallucination Auditor + Release Gate.
 */

import { buildAuditedSentenceList, runHallucinationAuditor } from './engines/hallucinationAuditor';
import {
  runCaseUnderstandingEngine,
  runEvidenceMatrixEngine,
  runFactLedgerEngine,
  runPartyPositionRegisterEngine,
  runTimelineReconstructionEngine,
} from './engines/intakeAndFacts';
import {
  runCassationVerificationEngine,
  runEgyptianLegalResearchEngine,
  runLegalQualificationEngine,
  runProceduralReviewEngine,
} from './engines/lawAndProcedure';
import {
  runArabicLegalQualityGate,
  runConsistencyValidatorEngine,
  runLegalReasoningEngine,
  runProfessionalResponsibilityGuard,
} from './engines/reasoningAndGates';
import {
  runAlternativeHypothesesEngine,
  runContradictionDetectorEngine,
  runInferenceGuardEngine,
} from './engines/truthAndAdversarial';
import type { CaseInput, ConsultationPipelineTrace, LegalConsultationReport } from './types';

export function executeAttyaLegalPipeline(input: CaseInput): ConsultationPipelineTrace {
  const caseUnderstanding = runCaseUnderstandingEngine(input);
  const evidenceMatrix = runEvidenceMatrixEngine(input);
  const factLedger = runFactLedgerEngine(input, evidenceMatrix);
  const timeline = runTimelineReconstructionEngine(input);
  const partyPositions = runPartyPositionRegisterEngine(input);

  const inferenceGuard = runInferenceGuardEngine(input, evidenceMatrix);
  const contradictions = runContradictionDetectorEngine(input, timeline);
  const alternativeHypotheses = runAlternativeHypothesesEngine(input, factLedger, contradictions);

  const legalResearch = runEgyptianLegalResearchEngine(input);
  const cassationVerification = runCassationVerificationEngine(input);
  const legalQualification = runLegalQualificationEngine(input, factLedger, inferenceGuard);
  const proceduralReview = runProceduralReviewEngine(input);

  const legalReasoning = runLegalReasoningEngine({
    input,
    factLedger,
    evidenceMatrix,
    inferenceGuard,
    contradictions,
    alternativeHypotheses,
    legalResearch,
    cassation: cassationVerification,
    qualification: legalQualification,
    procedural: proceduralReview,
    partyPositions,
  });

  const opponentLikelyDefenses = [
    ...partyPositions.positions.flatMap((p) => p.strongestCounterArgumentsAgainstClient),
    ...proceduralReview.possibleFormalDefenses,
  ];

  // Build preliminary report to run Sentence-by-Sentence Hallucination Auditor
  const draftReport: LegalConsultationReport = {
    disputeSummary: `${caseUnderstanding.title} — ${caseUnderstanding.legalRelationships.map((r) => `${r.fromParty} ضد ${r.toParty}: ${r.nature}`).join(' | ')}`,
    provenFacts: factLedger.entries.filter((e) => e.status === 'proven').map((e) => e.statement),
    proofStandardNote: factLedger.proofStandardNote,
    claimedAndDisputedFacts: factLedger.entries
      .filter((e) => e.status === 'claimed' || e.status === 'disputed')
      .map((e) => `[${e.status === 'disputed' ? 'متنازع عليها' : 'مدعاة'}] ${e.statement}`),
    factSourceLedger: factLedger.entries.map((e) => e.sourceRecord),
    entityAttributionRegister: factLedger.entityAttributionRegister,
    evidenceTable: evidenceMatrix.items,
    partyDemandsAndDefenses: partyPositions.positions,
    legalIssues: caseUnderstanding.coreQuestions,
    auditedStatutes: legalResearch.auditedStatutes,
    auditedPrecedents: cassationVerification.auditedPrecedents,
    legalQualification,
    analysisStrengthsAndWeaknesses: {
      steps: legalReasoning.steps,
      strengths: legalReasoning.strengths,
      weaknesses: legalReasoning.weaknesses,
    },
    opponentLikelyDefenses: [...new Set(opponentLikelyDefenses)],
    prevailingOutcomeAndReasons: {
      outcome: legalReasoning.prevailingConclusion,
      reasons: legalReasoning.steps.map((s) => `${s.issue}: ${s.reasonedConclusion}`),
      abstentionRequired: legalReasoning.abstentionRequired,
      source_refs: legalReasoning.source_refs,
      reasoning_steps: legalReasoning.reasoning_steps,
      limitations: legalReasoning.limitations,
      confidence_basis: legalReasoning.confidence_basis,
      amountBreakdown: legalReasoning.amountBreakdown,
      visualFidelityStatus: legalReasoning.visualFidelityStatus,
    },
    risksAndAlternatives: [
      ...legalReasoning.risksAndAlternatives,
      ...alternativeHypotheses.hypotheses.map((h) => `${h.label}: ${h.summary}`),
    ],
    missingDocuments: [...(input.missingKnownItems ?? [])],
    recommendedActions: [],
    certaintyAndBoundaries: {
      certaintyLevel: 'قيد الفحص النهائي',
      disclosure: '',
      outcomeStatus: 'REVIEW_REQUIRED',
      releaseAllowed: false,
    },
  };

  const hallucinationAudit = runHallucinationAuditor({
    input,
    factLedger,
    reportSentences: buildAuditedSentenceList(draftReport),
  });

  const consistencyValidation = runConsistencyValidatorEngine({
    factLedger,
    inferenceGuard,
    legalResearch,
    cassation: cassationVerification,
    reasoning: legalReasoning,
    hallucinationAudit,
  });

  const arabicQualityGate = runArabicLegalQualityGate({
    qualification: legalQualification,
    reasoning: legalReasoning,
  });

  const professionalResponsibility = runProfessionalResponsibilityGuard({
    input,
    factLedger,
    evidenceMatrix,
    legalResearch,
    cassation: cassationVerification,
    reasoning: legalReasoning,
    hallucinationAudit,
    consistency: consistencyValidation,
    arabicQuality: arabicQualityGate,
    procedural: proceduralReview,
  });

  const report: LegalConsultationReport = {
    ...draftReport,
    missingDocuments: professionalResponsibility.missingDocumentsRequired,
    recommendedActions: professionalResponsibility.recommendedNextSteps,
    certaintyAndBoundaries: {
      certaintyLevel: professionalResponsibility.certaintyLevel,
      disclosure: professionalResponsibility.opinionBoundariesDisclosure,
      outcomeStatus: professionalResponsibility.outcomeStatus,
      releaseAllowed: professionalResponsibility.releaseAllowed,
    },
  };

  return {
    caseId: input.caseId,
    executedAt: new Date().toISOString(),
    portalStatus: 'FAIL_CLOSED_INTERNAL_ONLY',
    caseUnderstanding,
    factLedger,
    evidenceMatrix,
    timeline,
    partyPositions,
    inferenceGuard,
    contradictions,
    alternativeHypotheses,
    legalResearch,
    cassationVerification,
    legalQualification,
    proceduralReview,
    legalReasoning,
    hallucinationAudit,
    consistencyValidation,
    arabicQualityGate,
    professionalResponsibility,
    report,
  };
}
