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
  gateDecision: executeAttyaLegalPipeline(b.caseInput).professionalResponsibility.gateDecision,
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
        category: b.category,
        gateDecision: b.gateDecision,
        provenFacts: b.trace.factLedger.counts.proven,
        disputedFacts: b.trace.factLedger.counts.disputed,
        unknownFacts: b.trace.factLedger.counts.unknown,
        blockedInferences: b.trace.inferenceGuard.blockedJumpCount,
        contradictions: b.trace.contradictions.contradictions.length,
        rejectedCitations:
          b.trace.legalResearch.rejectedOrUnverifiedCitations.length +
          b.trace.cassationVerification.rejectedCassationClaims.length,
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
      hallucinationRatePct: suiteReport.hallucinationRatePct,
      ungroundedInferenceRatePct: suiteReport.ungroundedInferenceRatePct,
      abstentionAccuracyPct: suiteReport.abstentionAccuracyPct,
    },
    null,
    2
  )
);

if (suiteReport.failedTests > 0) {
  process.exit(1);
}
