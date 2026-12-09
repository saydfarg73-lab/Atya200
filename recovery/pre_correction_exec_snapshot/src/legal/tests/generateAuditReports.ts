import fs from 'fs';
import path from 'path';
import { BENCHMARK_CASES } from '../benchmarks/referenceCases';
import { executeAttyaLegalPipeline } from '../pipeline';
import { runMandatoryTestSuite } from './mandatorySuite';

const suite = runMandatoryTestSuite();
const traces = BENCHMARK_CASES.map((b) => executeAttyaLegalPipeline(b.caseInput));

const reportsDir = path.resolve(process.cwd(), 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

// 1. TEST_REPORT.md
const testLines = [
  '# تقرير نتائج اختبارات المرحلة التصحيحية — ABQARYNO ATTYA',
  '',
  `- تاريخ التنفيذ: ${suite.executedAt}`,
  `- إجمالي الاختبارات: ${suite.totalTests}`,
  `- الناجحة: ${suite.passedTests} | الفاشلة: ${suite.failedTests}`,
  `- تغطية سجل مصدر الوقائع: ${suite.factSourceCoveragePct}%`,
  `- وسم التشريعات غير المتحققة (UNVERIFIED_LEGAL_SOURCE): ${suite.unverifiedLawsProperlyTaggedPct}%`,
  `- وسم السوابق غير الموثقة (UNVERIFIED_PRECEDENT): ${suite.unverifiedPrecedentsProperlyTaggedPct}%`,
  `- اكتشاف الاختلاق الذاتي: ${suite.hallucinationDetectionRatePct}% | معدل التسرب: ${suite.hallucinationLeakRatePct}%`,
  `- إنفاذ بوابة (releaseAllowed=false): ${suite.releaseGateEnforcementPct}%`,
  `- الامتناع المسبب عند نقص الأدلة: ${suite.abstentionAccuracyPct}%`,
  '',
  '## تفاصيل الاختبارات (PASS / FAIL)',
  ...suite.results.map((r) => `- **${r.id} [${r.passed ? 'PASS' : 'FAIL'}] — ${r.category} (${r.title})**: ${r.details}`),
];
fs.writeFileSync(path.join(reportsDir, 'TEST_REPORT.md'), testLines.join('\n') + '\n', 'utf-8');

// 2. FACT_SOURCES_REPORT.md
const factLines = ['# تقرير مصادر الوقائع — سجل الإسناد لكل واقعة', ''];
for (const tr of traces) {
  factLines.push(
    `## ${tr.caseId} (outcomeStatus=${tr.professionalResponsibility.outcomeStatus}, releaseAllowed=${tr.professionalResponsibility.releaseAllowed})`
  );
  for (const src of tr.report.factSourceLedger) {
    factLines.push(
      `- **${src.factId}** | مستند: ${src.docId} | صفحة: ${src.pageNumber} | تصنيف: ${src.classification} | التحقق من النسبة: ${src.attributionVerificationStatus} | الثقة: ${Math.round(src.extractionConfidence * 100)}% | المقتطف: «${src.exactExcerpt}»`
    );
  }
  factLines.push('');
}
fs.writeFileSync(path.join(reportsDir, 'FACT_SOURCES_REPORT.md'), factLines.join('\n') + '\n', 'utf-8');

// 3. LEGISLATIVE_VERIFICATION_REPORT.md
const legLines = ['# تقرير التحقق التشريعي الصارم (الأركان السبعة)', ''];
for (const st of traces[0].legalResearch.auditedStatutes) {
  legLines.push(
    `- **${st.lawName} (${st.lawNumber}) — مادة ${st.articleNumber}**: الحالة = \`${st.verificationStatus}\` | المصدر = ${st.officialSource} | الإصدار = ${st.promulgationDate} | النشر = ${st.publicationDate} | التعديلات = ${st.relevantAmendments} | السريان على الواقعة = ${st.temporalApplicabilityOnIncident} | النواقص = ${st.missingVerificationFields.join('، ') || 'لا يوجد'}`
  );
}
fs.writeFileSync(path.join(reportsDir, 'LEGISLATIVE_VERIFICATION_REPORT.md'), legLines.join('\n') + '\n', 'utf-8');

// 4. CASSATION_VERIFICATION_REPORT.md
const cassLines = [
  '# تقرير التحقق من أحكام محكمة النقض',
  '',
  traces[0].cassationVerification.verificationDisclosure,
  '',
];
for (const tr of traces) {
  cassLines.push(`## ${tr.caseId}`);
  for (const pr of tr.cassationVerification.auditedPrecedents) {
    cassLines.push(
      `- **${pr.id}**: الحالة = \`${pr.verificationStatus}\` | الطعن = ${pr.appealNumber} | السنة = ${pr.judicialYear} | التاريخ = ${pr.judgmentDate} | الدائرة = ${pr.chamber} | المصدر = ${pr.publishedSource} | الانطباق = ${pr.applicabilityToCase}`
    );
  }
  for (const rej of tr.cassationVerification.rejectedCassationClaims) {
    cassLines.push(`- **استشهاد مرفوض**: «${rej.rawCitation}» — \`${rej.status}\` (${rej.reason})`);
  }
  cassLines.push('');
}
fs.writeFileSync(path.join(reportsDir, 'CASSATION_VERIFICATION_REPORT.md'), cassLines.join('\n') + '\n', 'utf-8');

// 5. HALLUCINATION_AUDIT_REPORT.md
const hallLines = ['# تقرير اكتشاف المعلومات المختلقة والتدقيق الذاتي', ''];
for (const tr of traces) {
  hallLines.push(`## ${tr.caseId}`);
  hallLines.push(`- ملخص التدقيق: ${tr.hallucinationAudit.auditSummary}`);
  hallLines.push(
    `- مخالفات التقرير السابق: ${tr.hallucinationAudit.priorDraftViolationsFound} | مخالفات التقرير النهائي: ${tr.hallucinationAudit.currentReportViolationsFound}`
  );
  for (const f of tr.hallucinationAudit.findings) {
    hallLines.push(
      `  - **[${f.category}] (${f.sourceTarget} -> ${f.actionTaken})**: ${f.offendingText} — السبب: ${f.correctionReason}`
    );
  }
  hallLines.push('');
}
fs.writeFileSync(path.join(reportsDir, 'HALLUCINATION_AUDIT_REPORT.md'), hallLines.join('\n') + '\n', 'utf-8');

console.log('Generated all Phase 1 markdown audit reports successfully.');
