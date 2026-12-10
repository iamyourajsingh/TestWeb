import { ReportRecord } from '../types/testing';

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars = 84): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function downloadReportAsPdf(report: ReportRecord): void {
  const lines: Array<{ text: string; size: number; bold?: boolean; red?: boolean }> = [
    { text: 'TESTWEB - UNIVERSAL WEBSITE REGRESSION REPORT', size: 15, bold: true, red: true },
    { text: 'Test Smarter. Build Better Websites.', size: 9, bold: true },
    { text: `Report ID: ${report.id}   |   Type: ${report.type}`, size: 10 },
    { text: `Project: ${report.projectName}`, size: 10 },
    { text: `Website URL: ${report.websiteUrl}`, size: 10 },
    { text: `Test Date: ${new Date(report.generatedAt).toLocaleString()}`, size: 10 },
    {
      text: `Data Source: ${
        report.isSampleData ? 'SAMPLE / DEMO DATA (Not Live Execution)' : 'ACTUAL BACKEND RESULTS'
      }`,
      size: 10,
      red: Boolean(report.isSampleData),
    },
    { text: '--------------------------------------------------------------------------', size: 10 },
    {
      text: `SUMMARY: Total: ${report.totalTests}  |  Passed: ${report.passedTests}  |  Failed: ${report.failedTests}  |  Skipped: ${report.skippedTests}  |  Pass Rate: ${report.passRate.toFixed(1)}%`,
      size: 10,
      bold: true,
    },
    ...wrapLine(report.summary).map((l) => ({ text: l, size: 10 })),
    { text: '', size: 10 },
    { text: 'FAILED TEST CASES & ERRORS', size: 12, bold: true, red: true },
  ];

  if (report.failedCases.length === 0 && report.errors.length === 0) {
    lines.push({ text: 'No failures or errors recorded in this report.', size: 10 });
  } else {
    report.failedCases.forEach((fc, idx) => {
      lines.push({ text: `${idx + 1}. ${fc.name}`, size: 10, bold: true, red: true });
      wrapLine(`   Expected: ${fc.expected}`).forEach((l) => lines.push({ text: l, size: 9 }));
      wrapLine(`   Actual:   ${fc.actual}`).forEach((l) => lines.push({ text: l, size: 9 }));
    });
    report.errors.forEach((err) => {
      wrapLine(`[${err.severity}] ${err.testName}: ${err.message}`).forEach((l) =>
        lines.push({ text: l, size: 9, red: true })
      );
    });
  }

  lines.push({ text: '', size: 10 });
  lines.push({ text: 'RECOMMENDATIONS', size: 12, bold: true });
  report.recommendations.forEach((rec, i) => {
    wrapLine(`${i + 1}. ${rec}`).forEach((l) => lines.push({ text: l, size: 10 }));
  });

  // Build valid PDF 1.4 content stream
  let y = 760;
  const ops: string[] = [];
  for (const line of lines) {
    if (y < 52) break;
    const fontKey = line.bold ? '/F2' : '/F1';
    const colorOp = line.red ? '0.88 0.11 0.18 rg' : '0.07 0.07 0.07 rg';
    if (line.text) {
      ops.push('BT');
      ops.push(`${fontKey} ${line.size} Tf`);
      ops.push(colorOp);
      ops.push(`48 ${y} Td`);
      ops.push(`(${escapePdfText(line.text)}) Tj`);
      ops.push('ET');
    }
    y -= line.size + 6;
  }

  const streamContent = ops.join('\n');
  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${report.id.toLowerCase()}-report.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
