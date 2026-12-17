import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadReportAsPdf } from '../utils/pdfExport';
import { reportsApi } from '../services/apiService';
import { EmptyState } from '../components/ui/StateViews';
import { SafeImage } from '../components/ui/SafeImage';

export const ReportDetailPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const { reports, dataMode, notify } = useApp();

  const report = useMemo(
    () => reports.find((r) => r.id === decodeURIComponent(reportId || '')),
    [reports, reportId]
  );

  if (!report) {
    return (
      <EmptyState
        icon={FileText}
        title="Report not found"
        description="The requested report ID could not be located in the current workspace."
        actionLabel="Back to Reports"
        onAction={() => navigate('/reports')}
      />
    );
  }

  const handleDownloadPdf = async () => {
    try {
      if (dataMode === 'live') {
        await reportsApi.downloadPdf(report.id);
      } else {
        downloadReportAsPdf(report);
      }
      notify({
        title: 'PDF downloaded',
        message: `${report.id}-report.pdf saved.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'PDF download failed',
        message: err instanceof Error ? err.message : 'Unable to download report.',
        variant: 'error',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => navigate('/reports')}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/20 bg-[#161616] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Reports</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#161616] px-3.5 py-2 text-xs font-semibold text-white hover:border-white/40"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Header Overview */}
      <section className="rounded-2xl border border-[#E11D2E]/40 bg-[#161616] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-bold text-[#E11D2E]">{report.id}</span>
          <span className="text-white/40">·</span>
          <span className="font-medium text-white">{report.type}</span>
          <span className="text-white/40">·</span>
          <span className="rounded border border-white/25 px-2 py-0.5 text-[11px] font-semibold text-white">
            {report.isSampleData ? 'Sample Data Preview' : 'Actual Test Results'}
          </span>
        </div>

        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
          {report.title}
        </h2>
        <p className="mt-1 font-mono text-xs text-white/65">
          Website URL: {report.websiteUrl} · Project: {report.projectName} · Tested{' '}
          {new Date(report.generatedAt).toLocaleString()}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-white/85">{report.summary}</p>

        {/* Summary Numbers */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-5">
          <div>
            <p className="text-xs text-white/55">Total Tests</p>
            <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
              {report.totalTests}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/55">Passed</p>
            <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
              {report.passedTests}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/55">Failed</p>
            <p className="mt-1 font-display text-xl font-bold text-[#E11D2E] tabular-nums">
              {report.failedTests}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/55">Skipped</p>
            <p className="mt-1 font-display text-xl font-bold text-white/75 tabular-nums">
              {report.skippedTests}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/55">Pass Rate</p>
            <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
              {report.passRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </section>

      {/* Errors & Failed Cases */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E11D2E]/45 bg-[#161616] p-6">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4.5 w-4.5 text-[#E11D2E]" />
            <h3 className="font-display text-base font-semibold text-white">
              Detected Errors ({report.errors.length})
            </h3>
          </div>

          {report.errors.length === 0 ? (
            <p className="mt-4 text-sm text-white/60">
              No runtime or assertion errors recorded in this report.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {report.errors.map((err, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E11D2E]/50 bg-[#E11D2E]/10 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{err.testName}</span>
                    <span className="font-mono text-[11px] font-bold uppercase text-[#E11D2E]">
                      {err.severity}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-white/85">{err.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#161616] p-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4.5 w-4.5 text-[#E11D2E]" />
            <h3 className="font-display text-base font-semibold text-white">
              Failed Test Cases ({report.failedCases.length})
            </h3>
          </div>

          {report.failedCases.length === 0 ? (
            <p className="mt-4 text-sm text-white/60">
              Zero failed test cases in this run.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {report.failedCases.map((fc) => (
                <div
                  key={fc.id}
                  className="rounded-xl border border-white/10 bg-[#111111] p-4 space-y-1.5"
                >
                  <p className="text-sm font-semibold text-white">
                    <span className="mr-2 font-mono text-xs text-[#E11D2E]">{fc.id}</span>
                    {fc.name}
                  </p>
                  <p className="text-xs text-white/65">
                    <strong className="text-white">Expected:</strong> {fc.expected}
                  </p>
                  <p className="text-xs text-[#E11D2E]">
                    <strong>Actual:</strong> {fc.actual}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Screenshot Evidence & Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {report.screenshotUrl && (
          <section className="rounded-2xl border border-white/10 bg-[#161616] p-6 lg:col-span-6">
            <h3 className="font-display text-base font-semibold text-white">
              Captured Screenshot Evidence
            </h3>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#E11D2E]/40 bg-[#0B0B0B]">
              <SafeImage
                src={report.screenshotUrl}
                alt={`Screenshot evidence for ${report.title}`}
                className="max-h-80 w-full object-contain"
              />
            </div>
          </section>
        )}

        <section
          className={`rounded-2xl border border-white/10 bg-[#161616] p-6 ${
            report.screenshotUrl ? 'lg:col-span-6' : 'lg:col-span-12'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#E11D2E]" />
            <h3 className="font-display text-base font-semibold text-white">
              Recommendations
            </h3>
          </div>
          {report.recommendations.length === 0 ? (
            <p className="mt-3 text-sm text-white/60">No recommendations recorded.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {report.recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white/85"
                >
                  <span className="mt-0.5 font-mono text-xs font-bold text-[#E11D2E]">
                    0{idx + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </motion.div>
  );
};
