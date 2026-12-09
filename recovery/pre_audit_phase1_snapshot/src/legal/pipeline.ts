/**
 * ABQARYNO ATTYA — Master 16-Engine Orchestration Pipeline
 * Executes the 14-step case processing sequence and produces the 16-section Legal Consultation Report.
 */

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
  // Steps 1-4: Intake, Fact Ledger, Evidence Matrix, Timeline, Party Positions
  const caseUnderstanding = runCaseUnderstandingEngine(input);
  const evidenceMatrix = runEvidenceMatrixEngine(input);
  const factLedger = runFactLedgerEngine(input, evidenceMatrix);
  const timeline = runTimelineReconstructionEngine(input);
  const partyPositions = runPartyPositionRegisterEngine(input);

  // Steps 5 & 10: Inference Guard, Contradiction Detector, Alternative Hypotheses
  const inferenceGuard = runInferenceGuardEngine(input, evidenceMatrix);
  const contradictions = runContradictionDetectorEngine(input, timeline);
  const alternativeHypotheses = runAlternativeHypothesesEngine(input, factLedger, contradictions);

  // Steps 6-9: Qualification, Temporal Egyptian Legislation, Cassation Verification, Procedural Review
  const legalResearch = runEgyptianLegalResearchEngine(input);
  const cassationVerification = runCassationVerificationEngine(input);
  const legalQualification = runLegalQualificationEngine(input, factLedger, inferenceGuard);
  const proceduralReview = runProceduralReviewEngine(input);

  // Steps 11-14: Legal Reasoning, Consistency Validator, Arabic Legal Quality Gate, Professional Responsibility Guard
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

  const consistencyValidation = runConsistencyValidatorEngine({
    factLedger,
    inferenceGuard,
    legalResearch,
    cassation: cassationVerification,
    reasoning: legalReasoning,
  });

  const arabicQualityGate = runArabicLegalQualityGate({
    qualification: legalQualification,
    reasoning: legalReasoning,
    procedural: proceduralReview,
  });

  const professionalResponsibility = runProfessionalResponsibilityGuard({
    input,
    factLedger,
    legalResearch,
    cassation: cassationVerification,
    reasoning: legalReasoning,
    consistency: consistencyValidation,
    arabicQuality: arabicQualityGate,
    procedural: proceduralReview,
  });

  // Assemble the 16-section Consultation Report (Section 5 standard)
  const opponentLikelyDefenses = [
    ...partyPositions.positions.flatMap((p) => p.strongestCounterArgumentsAgainstClient),
    ...proceduralReview.possibleFormalDefenses,
  ];

  const report: LegalConsultationReport = {
    disputeSummary: `${caseUnderstanding.title} — ${caseUnderstanding.legalRelationships.map((r) => `${r.fromParty} ضد ${r.toParty}: ${r.nature}`).join(' | ')}`,
    provenFacts: factLedger.entries.filter((e) => e.status === 'proven').map((e) => e.statement),
    claimedAndDisputedFacts: factLedger.entries
      .filter((e) => e.status === 'claimed' || e.status === 'disputed')
      .map((e) => `[${e.status === 'disputed' ? 'متنازع عليها' : 'مدعاة'}] ${e.statement}`),
    evidenceTable: evidenceMatrix.items,
    partyDemandsAndDefenses: partyPositions.positions,
    legalIssues: caseUnderstanding.coreQuestions,
    verifiedStatutes: legalResearch.verifiedStatutes,
    verifiedCassationPrinciples: cassationVerification.verifiedPrinciples,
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
    },
    risksAndAlternatives: [
      ...legalReasoning.risksAndAlternatives,
      ...alternativeHypotheses.hypotheses.map((h) => `${h.label}: ${h.summary}`),
    ],
    missingDocuments: professionalResponsibility.missingDocumentsRequired,
    recommendedActions: professionalResponsibility.recommendedNextSteps,
    certaintyAndBoundaries: {
      certaintyLevel: professionalResponsibility.certaintyLevel,
      disclosure: professionalResponsibility.opinionBoundariesDisclosure,
      gateDecision: professionalResponsibility.gateDecision,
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
    consistencyValidation,
    arabicQualityGate,
    professionalResponsibility,
    report,
  };
}
