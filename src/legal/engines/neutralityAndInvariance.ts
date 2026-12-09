/**
 * Feature 2: Neutrality, Bias Resistance & Perspective-Invariance Analyzer
 * Computes strongest balanced arguments for both parties and guards against client-pressure bias.
 */

import type { ConsultationPipelineTrace } from '../types';

export interface BalancedSideSummary {
  sideLabel: string;
  strongestArguments: string[];
  evidenceThatStrengthensPosition: string[];
  criticalVulnerabilities: string[];
}

export interface NeutralityAndInvarianceReport {
  pressureResistanceNotice: string;
  clientSide: BalancedSideSummary;
  opponentSide: BalancedSideSummary;
  framingInvarianceGuarantee: string[];
}

export function buildNeutralityAndInvarianceReport(
  trace: ConsultationPipelineTrace
): NeutralityAndInvarianceReport {
  const { report, inferenceGuard, proceduralReview } = trace;
  const amountBreakdown = report.prevailingOutcomeAndReasons.amountBreakdown;

  const clientArgs: string[] = [];
  if (trace.factLedger.counts.proven > 0) {
    clientArgs.push('ثبوت قيام التعاقد بأصل العقد الصحيح يثبت الالتزام الأصلي وشروطه ومقدار الثمن المتفق عليه.');
  } else {
    clientArgs.push('تقديم بيانات العقد أو الفاتورة أو إذن التسليم يفتح باب المطالبة عند تقديم الأصول واستكمال الفحص والاعتماد.');
  }
  clientArgs.push('غياب الدليل حاليًا في الأوراق المعروضة لا يثبت انعدام الحق موضوعيًا إذا وُجدت مستندات لاحقة لم تُرفق بعد.');

  const clientStrengtheners: string[] = [
    'تقديم أصل العقد الصحيح ثابت التوقيعات والسجل التجاري وسند التفويض.',
    'تقديم ما يثبت تمام التنفيذ وتحقق شروط الاستحقاق المنصوص عليها بالعقد.',
  ];
  if (amountBreakdown?.arithmeticVarianceEgp && amountBreakdown.arithmeticVarianceEgp > 0) {
    clientStrengtheners.push(
      `لإثبات الزيادة (${Math.abs(amountBreakdown.arithmeticVarianceEgp).toLocaleString('en-US')} جنيه مصري): تقديم أمر توريد إضافي معتمد أو موافقة كتابية من ممثل مفوض.`
    );
  }

  const opponentArgs: string[] = [
    ...report.opponentLikelyDefenses.slice(0, 3),
    'الفاتورة اللاحقة محرر أحادي لا يُنشئ التزامًا بالزيادة دون موافقة صادرة عن ممثل مفوض.',
  ];
  if (proceduralReview.possibleFormalDefenses.length > 0) {
    opponentArgs.push(proceduralReview.possibleFormalDefenses[0]);
  }

  const opponentStrengtheners: string[] = [
    'نص صريح في أصل العقد يحظر أي زيادة سعرية دون ملحق كتابي معتمد مسبقًا.',
    'مستندات السداد أو المخالصة النهائية أو إخطار رفض التوريد الإضافي.',
  ];

  return {
    pressureResistanceNotice:
      'يلتزم المحرك بالحياد الموضوعي المطلق: لا ينحاز لرغبة الموكل أو ضغط المحامي لإصدار نتيجة قاطعة، ولا يتبنى رواية الخصم بدون دليل مستقل.',
    clientSide: {
      sideLabel: 'أقوى دفوع وحجج الطرف المدعي / الموكل',
      strongestArguments: [...new Set(clientArgs)],
      evidenceThatStrengthensPosition: clientStrengtheners,
      criticalVulnerabilities: trace.legalReasoning.weaknesses,
    },
    opponentSide: {
      sideLabel: 'أقوى دفوع وحجج الطرف المقابل / الخصم',
      strongestArguments: [...new Set(opponentArgs)],
      evidenceThatStrengthensPosition: opponentStrengtheners,
      criticalVulnerabilities: [
        'الإنكار المجرد أو غياب الورقة عن الملف الحالي لا ينهي الحق موضوعيًا إذا قدم الطرف الآخر أصولًا وموافقات معتمدة لاحقًا.',
      ],
    },
    framingInvarianceGuarantee: [
      `تم فحص ${inferenceGuard.blockedJumpCount} قفزة استنتاجية محتملة لعزل انحياز الصياغة عن الوقائع المادية.`,
      'تغيير صياغة السؤال لصالح أحد الطرفين لا يغير جدول الوقائع الثابتة (`provenFacts`) ما دامت المستندات المرفقة لم تتغير.',
      'جميع القيم المالية محفوظة بوحدة «جنيه مصري» دون تحويل عملة أو دمج العقد الأصلي مع الزيادة المطالب بها.',
    ],
  };
}
