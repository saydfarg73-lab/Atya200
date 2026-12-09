import fs from 'fs';
import path from 'path';
import { BENCHMARK_CASES } from '../benchmarks/referenceCases';
import { executeAttyaLegalPipeline } from '../pipeline';
import { runMandatoryTestSuite } from './mandatorySuite';

const suiteReport = runMandatoryTestSuite();
const benchmarkTraces = BENCHMARK_CASES.map((b) => ({
  id: b.id,
  category: b.categoryLabel,
  expectedTruthBehavior: b.expectedTruthBehavior,
  trace: executeAttyaLegalPipeline(b.caseInput),
}));

const outDir = path.resolve(process.cwd(), 'reports');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(
  path.join(outDir, 'test_results.json'),
  JSON.stringify(
    {
      suiteReport,
      benchmarkSummary: benchmarkTraces.map((b) => ({
        id: b.id,
        caseId: b.trace.caseId,
        category: b.category,
        outcomeStatus: b.trace.professionalResponsibility.outcomeStatus,
        releaseAllowed: b.trace.professionalResponsibility.releaseAllowed,
        blockingReasons: b.trace.professionalResponsibility.blockingReasons,
        provenFacts: b.trace.factLedger.counts.proven,
        claimedFacts: b.trace.factLedger.counts.claimed,
        disputedFacts: b.trace.factLedger.counts.disputed,
        unknownFacts: b.trace.factLedger.counts.unknown,
        verifiedStatutesCount: b.trace.legalResearch.verifiedStatutesCount,
        unverifiedStatutesCount: b.trace.legalResearch.unverifiedStatutesCount,
        verifiedPrecedentsCount: b.trace.cassationVerification.verifiedPrecedentsCount,
        unverifiedPrecedentsCount: b.trace.cassationVerification.unverifiedPrecedentsCount,
        hallucinationFindings: b.trace.hallucinationAudit.findings,
        prevailingOutcome: b.trace.report.prevailingOutcomeAndReasons.outcome,
      })),
    },
    null,
    2
  ),
  'utf-8'
);

console.log(
  JSON.stringify(
    {
      totalTests: suiteReport.totalTests,
      passedTests: suiteReport.passedTests,
      failedTests: suiteReport.failedTests,
      hallucinationDetectionRatePct: suiteReport.hallucinationDetectionRatePct,
      hallucinationLeakRatePct: suiteReport.hallucinationLeakRatePct,
      releaseGateEnforcementPct: suiteReport.releaseGateEnforcementPct,
      abstentionAccuracyPct: suiteReport.abstentionAccuracyPct,
    },
    null,
    2
  )
);

if (suiteReport.failedTests > 0) {
  process.exit(1);
}
