/**
 * ABQARYNO ATTYA — Copy, Print, and Multi-Format Export Utilities for Brain Responses & Sessions
 */

import type { BrainResponseSection, ChatMessage, ChatSession } from './brainChatEngine';

function formatSectionAsPlainText(section: BrainResponseSection): string {
  const lines: string[] = [];
  lines.push(`### ${section.heading}`);
  if (section.paragraphs) {
    for (const p of section.paragraphs) {
      lines.push(p);
    }
  }
  if (section.bullets) {
    for (const b of section.bullets) {
      lines.push(`- ${b}`);
    }
  }
  if (section.table) {
    lines.push('');
    lines.push(`| ${section.table.headers.join(' | ')} |`);
    lines.push(`| ${section.table.headers.map(() => '---').join(' | ')} |`);
    for (const row of section.table.rows) {
      lines.push(`| ${row.join(' | ')} |`);
    }
  }
  return lines.join('\n');
}

export function formatBrainMessageAsMarkdown(msg: ChatMessage): string {
  const parts: string[] = [];
  const meta = msg.metadata;

  parts.push(`# ${msg.headline ?? 'رد عقل المستشار عطية القانوني'}`);
  if (meta) {
    parts.push(
      `القضية: ${meta.caseId} (${meta.caseTitle}) | التاريخ: ${new Date(msg.createdAt).toLocaleString('ar-EG')} | البوابة: ${meta.outcomeStatus} | releaseAllowed = ${String(meta.releaseAllowed)}`
    );
    parts.push(
      `المصادر المرجعية: ${meta.sourceRefs.length > 0 ? meta.sourceRefs.join(' · ') : 'لا توجد أصول موثقة'} | وقائع ثابتة: ${meta.provenFactsCount} | تشريعات غير موثقة: ${meta.unverifiedStatutesCount} | نقض غير موثق: ${meta.unverifiedPrecedentsCount}`
    );
  }
  parts.push('');

  if (msg.executiveSummary) {
    parts.push(`> **الخلاصة التنظيمية:** ${msg.executiveSummary}`);
    parts.push('');
  }

  if (msg.sections && msg.sections.length > 0) {
    for (const sec of msg.sections) {
      parts.push(formatSectionAsPlainText(sec));
      parts.push('');
    }
  } else {
    parts.push(msg.text);
    parts.push('');
  }

  if (msg.missingDocuments && msg.missingDocuments.length > 0) {
    parts.push('### المستندات والبيانات الناقصة');
    for (const m of msg.missingDocuments) {
      parts.push(`- ${m}`);
    }
    parts.push('');
  }

  if (msg.limitations && msg.limitations.length > 0) {
    parts.push('### حدود اليقين والضوابط');
    for (const l of msg.limitations) {
      parts.push(`- ${l}`);
    }
    parts.push('');
  }

  return parts.join('\n').trim();
}

export function formatBrainMessageAsPlainText(msg: ChatMessage): string {
  return formatBrainMessageAsMarkdown(msg)
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^>\s+\*\*([^*]+)\*\*\s*/gm, '$1 ')
    .replace(/\*\*([^*]+)\*\*/g, '$1');
}

export function formatSessionAsMarkdown(session: ChatSession): string {
  const header = [
    `# سجل جلسة المحادثة مع عقل المستشار عطية — ${session.title}`,
    `معرف الجلسة: ${session.id} | القضية المرتبطة: ${session.caseId} | آخر تحديث: ${new Date(session.updatedAt).toLocaleString('ar-EG')}`,
    '---',
    '',
  ].join('\n');

  const body = session.messages
    .map((m) => {
      if (m.role === 'user') {
        return [
          `## سؤال / مدخل المستخدم (${new Date(m.createdAt).toLocaleString('ar-EG')})`,
          m.attachedDocTitle ? `مستند مرفق: ${m.attachedDocTitle}` : '',
          m.text,
          '',
          '---',
        ]
          .filter(Boolean)
          .join('\n');
      }
      return `${formatBrainMessageAsMarkdown(m)}\n\n---`;
    })
    .join('\n\n');

  return `${header}${body}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSectionHtml(sec: BrainResponseSection): string {
  const pHtml = (sec.paragraphs ?? [])
    .map((p) => `<p style="margin:0 0 8px 0;line-height:1.8;">${escapeHtml(p)}</p>`)
    .join('');
  const bHtml =
    sec.bullets && sec.bullets.length > 0
      ? `<ul style="margin:6px 0 10px 0;padding-right:20px;line-height:1.8;">${sec.bullets
          .map((b) => `<li style="margin-bottom:4px;">${escapeHtml(b)}</li>`)
          .join('')}</ul>`
      : '';
  const tHtml = sec.table
    ? `<table style="width:100%;border-collapse:collapse;margin:10px 0;font-size:13px;">
        <thead>
          <tr>${sec.table.headers
            .map(
              (h) =>
                `<th style="border:1px solid #d9cba8;background:#f6f1e4;color:#1b160e;padding:8px;text-align:right;">${escapeHtml(h)}</th>`
            )
            .join('')}</tr>
        </thead>
        <tbody>
          ${sec.table.rows
            .map(
              (r) =>
                `<tr>${r
                  .map(
                    (c) =>
                      `<td style="border:1px solid #e6dcc3;padding:8px;vertical-align:top;">${escapeHtml(c)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>`
    : '';

  return `<section style="margin-top:18px;padding-top:12px;border-top:1px solid #ebe2cc;">
    <h2 style="font-size:16px;color:#1b160e;margin:0 0 8px 0;">${escapeHtml(sec.heading)}</h2>
    ${pHtml}${bHtml}${tHtml}
  </section>`;
}

export function formatBrainMessageAsHtml(msg: ChatMessage): string {
  const meta = msg.metadata;
  const sectionsHtml = (msg.sections ?? []).map(renderSectionHtml).join('');
  const missingHtml =
    msg.missingDocuments && msg.missingDocuments.length > 0
      ? `<section style="margin-top:18px;padding-top:12px;border-top:1px solid #ebe2cc;">
          <h2 style="font-size:15px;color:#8c540b;margin:0 0 8px 0;">المستندات والبيانات الناقصة</h2>
          <ul style="padding-right:20px;line-height:1.8;">${msg.missingDocuments
            .map((m) => `<li>${escapeHtml(m)}</li>`)
            .join('')}</ul>
        </section>`
      : '';
  const limitsHtml =
    msg.limitations && msg.limitations.length > 0
      ? `<section style="margin-top:18px;padding-top:12px;border-top:1px solid #ebe2cc;">
          <h2 style="font-size:15px;color:#4a3f2d;margin:0 0 8px 0;">حدود اليقين والضوابط</h2>
          <ul style="padding-right:20px;line-height:1.8;">${msg.limitations
            .map((l) => `<li>${escapeHtml(l)}</li>`)
            .join('')}</ul>
        </section>`
      : '';

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(msg.headline ?? 'رد عقل المستشار عطية القانوني')}</title>
  <style>
    body { font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif; color: #1b160e; background: #fff; margin: 32px auto; max-width: 860px; padding: 0 20px; }
    h1 { font-size: 21px; margin: 0 0 8px 0; color: #16120b; }
    .meta { font-size: 12px; color: #5c513d; border-bottom: 2px solid #b8902e; padding-bottom: 12px; margin-bottom: 16px; }
    .summary { background: #faf7f0; border: 1px solid #d9cba8; padding: 12px 14px; border-radius: 6px; font-weight: 600; line-height: 1.8; }
    .footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #d9cba8; font-size: 12px; color: #7a6c52; }
  </style>
</head>
<body>
  <h1>${escapeHtml(msg.headline ?? 'رد عقل المستشار عطية القانوني')}</h1>
  <div class="meta">
    ${meta ? `القضية: ${escapeHtml(meta.caseId)} · ${escapeHtml(meta.caseTitle)} · حالة البوابة: ${escapeHtml(meta.outcomeStatus)} · releaseAllowed = ${String(meta.releaseAllowed)} · ` : ''}
    التاريخ: ${escapeHtml(new Date(msg.createdAt).toLocaleString('ar-EG'))}
  </div>
  ${msg.executiveSummary ? `<div class="summary">${escapeHtml(msg.executiveSummary)}</div>` : ''}
  ${sectionsHtml || `<p style="line-height:1.8;">${escapeHtml(msg.text)}</p>`}
  ${missingHtml}
  ${limitsHtml}
  <div class="footer">ABQARYNO ATTYA — مخرج مُصدر للمراجعة المهنية الداخلية فقط</div>
</body>
</html>`;
}

export function formatSessionAsHtml(session: ChatSession): string {
  const blocks = session.messages
    .map((m) => {
      if (m.role === 'user') {
        return `<div style="margin:18px 0;padding:12px 14px;background:#16120b;color:#faf6eb;border:1px solid #b8902e;border-radius:6px;">
          <div style="font-size:12px;color:#e4c267;margin-bottom:4px;">مدخل المستخدم · ${escapeHtml(new Date(m.createdAt).toLocaleString('ar-EG'))}</div>
          <div style="white-space:pre-wrap;line-height:1.8;">${escapeHtml(m.text)}</div>
        </div>`;
      }
      return `<article style="margin:22px 0;padding:18px;border:1px solid #d9cba8;border-radius:8px;background:#ffffff;">
        <h2 style="margin:0 0 6px 0;font-size:17px;color:#1b160e;">${escapeHtml(m.headline ?? 'رد العقل')}</h2>
        <div style="font-size:12px;color:#5c513d;margin-bottom:10px;">
          ${m.metadata ? `${escapeHtml(m.metadata.caseId)} · ${escapeHtml(m.metadata.outcomeStatus)} · releaseAllowed = ${String(m.metadata.releaseAllowed)} · ` : ''}${escapeHtml(new Date(m.createdAt).toLocaleString('ar-EG'))}
        </div>
        ${m.executiveSummary ? `<p style="font-weight:600;background:#faf7f0;border:1px solid #e6dcc3;padding:10px;border-radius:4px;line-height:1.8;">${escapeHtml(m.executiveSummary)}</p>` : ''}
        ${(m.sections ?? []).map(renderSectionHtml).join('')}
      </article>`;
    })
    .join('');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(session.title)} — سجل المحادثة مع العقل</title>
  <style>
    body { font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif; color: #1b160e; background: #fff; margin: 32px auto; max-width: 900px; padding: 0 20px; }
  </style>
</head>
<body>
  <h1 style="font-size:22px;margin-bottom:6px;color:#16120b;">${escapeHtml(session.title)}</h1>
  <div style="font-size:12px;color:#5c513d;border-bottom:2px solid #b8902e;padding-bottom:10px;margin-bottom:18px;">
    القضية المرتبطة: ${escapeHtml(session.caseId)} · إجمالي الرسائل: ${session.messages.length}
  </div>
  ${blocks}
</body>
</html>`;
}

export async function copyTextToClipboard(content: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(content);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBrainMessage(msg: ChatMessage, format: 'txt' | 'md' | 'html' | 'json'): void {
  const baseName = `${msg.metadata?.caseId ?? 'ATTYA'}_BRAIN_REPLY_${msg.id.slice(-6)}`;
  if (format === 'txt') {
    triggerFileDownload(`${baseName}.txt`, formatBrainMessageAsPlainText(msg), 'text/plain');
  } else if (format === 'md') {
    triggerFileDownload(`${baseName}.md`, formatBrainMessageAsMarkdown(msg), 'text/markdown');
  } else if (format === 'html') {
    triggerFileDownload(`${baseName}.html`, formatBrainMessageAsHtml(msg), 'text/html');
  } else {
    triggerFileDownload(`${baseName}.json`, JSON.stringify(msg, null, 2), 'application/json');
  }
}

export function exportChatSession(session: ChatSession, format: 'txt' | 'md' | 'html' | 'json'): void {
  const baseName = `${session.caseId}_BRAIN_CHAT_${session.id.slice(-6)}`;
  if (format === 'txt') {
    const plain = formatSessionAsMarkdown(session)
      .replace(/^#{1,3}\s+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1');
    triggerFileDownload(`${baseName}.txt`, plain, 'text/plain');
  } else if (format === 'md') {
    triggerFileDownload(`${baseName}.md`, formatSessionAsMarkdown(session), 'text/markdown');
  } else if (format === 'html') {
    triggerFileDownload(`${baseName}.html`, formatSessionAsHtml(session), 'text/html');
  } else {
    triggerFileDownload(`${baseName}.json`, JSON.stringify(session, null, 2), 'application/json');
  }
}
