import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Download, Eye, FileBarChart2, Plus, Search, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { reportsApi } from '../services/apiService';
import { ReportRecord } from '../types/testing';
import { downloadReportAsPdf } from '../utils/pdfExport';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

export const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    projects,
    reports,
    setReports,
    executionRuns,
    dataMode,
    dataError,
    refreshAllData,
    notify,
  } = useApp();

  const [typeFilter, setTypeFilter] = useState<'All' | ReportRecord['type']>('All');
  const [runSearch, setRunSearch] = useState('');
  const [previewId, setPreviewId] = useState<string>(reports[0]?.id || '');

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [reportType, setReportType] = useState<ReportRecord['type']>('Execution Report');
  const [projectName, setProjectName] = useState(projects[0]?.name || 'All Projects');
  const [titleError, setTitleError] = useState<string | null>(null);

  useEffect(() => {
    if (projects.length > 0 && !projects.some((project) => project.name === projectName)) {
      setProjectName(projects[0].name);
    }
  }, [projects, projectName]);

  const filteredReports = useMemo(() => {
    if (typeFilter === 'All') return reports;
    return reports.filter((r) => r.type === typeFilter);
  }, [reports, typeFilter]);

  const previewReport = useMemo(
    () => filteredReports.find((r) => r.id === previewId) || filteredReports[0],
    [filteredReports, previewId]
  );

  const filteredRuns = useMemo(() => {
    const q = runSearch.trim().toLowerCase();
    if (!q) return executionRuns;
    return executionRuns.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.runLabel.toLowerCase().includes(q) ||
        r.projectName.toLowerCase().includes(q)
    );
  }, [executionRuns, runSearch]);

  const handleDownloadPdf = async (report: ReportRecord) => {
    try {
      if (dataMode === 'live') {
        await reportsApi.downloadPdf(report.id);
      } else {
        downloadReportAsPdf(report);
      }
      notify({
        title: 'PDF Report downloaded',
        message: `${report.id}-report.pdf saved to your device.`,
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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 4) {
      setTitleError('Enter a report title (at least 4 characters).');
      return;
    }
    setTitleError(null);

    const matchedProject = projects.find((p) => p.name === projectName);
    const websiteUrl = matchedProject?.baseUrl || 'https://app.testweb.io';

    try {
      if (dataMode === 'live') {
        const res = await reportsApi.generate({
          title: title.trim(),
          type: reportType,
          projectName,
          format: 'PDF',
        });
        setReports((prev) => [res.data, ...prev]);
        setPreviewId(res.data.id);
      } else {
        const created: ReportRecord = {
          id: `RPT-2026-${Math.floor(1000 + Math.random() * 8999)}`,
          title: title.trim(),
          type: reportType,
          projectName,
          websiteUrl,
          generatedAt: new Date().toISOString(),
          totalTests: 18,
          passedTests: 16,
          failedTests: 2,
          skippedTests: 0,
          passRate: 88.9,
          format: 'PDF',
          isSampleData: true,
          summary: `Sample ${reportType.toLowerCase()} generated for ${projectName} (${websiteUrl}).`,
          errors: [
            {
              testName: 'Checkout discount assertion',
              message: 'Sample error: Promo discount line item not updated in DOM.',
              severity: 'High',
            },
          ],
          failedCases: [
            {
              id: 'tc-sample-01',
              name: 'Checkout discount assertion',
              expected: 'Order total reduces by 10% after coupon submit.',
              actual: 'Order total remained unchanged.',
            },
          ],
          screenshotUrl: '/src/assets/images/visual_current_checkout_1796053778915.jpg',
          recommendations: [
            'Verify coupon state handler before release.',
            'Switch to FastAPI Live mode in the top bar for live execution report generation.',
          ],
        };
        setReports((prev) => [created, ...prev]);
        setPreviewId(created.id);
      }
      setModalOpen(false);
      setTitle('');
      notify({
        title: 'Report generated',
        message: `${title.trim()} is ready to view or export as PDF.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Report generation failed',
        message: err instanceof Error ? err.message : 'Unable to generate report.',
        variant: 'error',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            TestWeb Reports
          </h2>
          <p className="mt-0.5 text-sm text-white/60">
            Inspect TestWeb execution &amp; regression summaries, review errors, and export clean PDF reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Generate Report</span>
        </button>
      </div>

      {dataMode === 'live' && dataError && (
        <ErrorState message={dataError} onRetry={() => void refreshAllData()} />
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#161616] p-1 w-fit">
        {(['All', 'Website Scan Audit', 'Execution Report', 'Regression Report', 'Visual Audit'] as const).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab
                  ? 'bg-[#E11D2E] text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {/* Animated Report Quick Preview */}
      {previewReport && (
        <motion.section
          key={previewReport.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="animate-red-glow rounded-2xl border border-[#E11D2E]/45 bg-gradient-to-r from-[#161616] to-[#1D0D10] p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#E11D2E]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{previewReport.id}</span>
                </span>
                <span className="text-white/40">·</span>
                <span className="font-mono text-white/75 truncate">{previewReport.websiteUrl}</span>
                <span className="text-white/40">·</span>
                <span className="rounded border border-white/20 px-2 py-0.5 text-[11px] text-white/80">
                  {previewReport.isSampleData ? 'Sample Data' : 'Actual Test Results'}
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                {previewReport.title}
              </h3>
              <p className="mt-1 text-xs text-white/70">{previewReport.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => navigate(`/reports/${encodeURIComponent(previewReport.id)}`)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View Report</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadPdf(previewReport)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* Required Reports Table */}
      {filteredReports.length === 0 ? (
        <EmptyState
          icon={FileBarChart2}
          title="No reports found"
          description="Generate an execution or regression report to inspect and export results."
          actionLabel="Generate Report"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#161616]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
                <tr>
                  <th className="px-4 py-3.5">Report ID</th>
                  <th className="px-4 py-3.5">Website URL</th>
                  <th className="px-4 py-3.5">Test Date</th>
                  <th className="px-4 py-3.5 text-right">Total</th>
                  <th className="px-4 py-3.5 text-right">Passed</th>
                  <th className="px-4 py-3.5 text-right">Failed</th>
                  <th className="px-4 py-3.5 text-right">Skipped</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredReports.map((rep) => (
                  <tr
                    key={rep.id}
                    onClick={() => setPreviewId(rep.id)}
                    className={`cursor-pointer transition-colors ${
                      previewReport?.id === rep.id ? 'bg-[#E11D2E]/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-[#E11D2E] whitespace-nowrap">
                        {rep.id}
                      </div>
                      <div className="text-[11px] text-white/50">
                        {rep.isSampleData ? 'Sample' : 'Actual'} · {rep.type}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-white max-w-[230px] truncate">
                      {rep.websiteUrl}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-white/75 whitespace-nowrap tabular-nums">
                      {new Date(rep.generatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-white tabular-nums">
                      {rep.totalTests}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-white tabular-nums">
                      {rep.passedTests}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-bold text-[#E11D2E] tabular-nums">
                      {rep.failedTests}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-white/60 tabular-nums">
                      {rep.skippedTests}
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/reports/${encodeURIComponent(rep.id)}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-[#111111] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Report</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadPdf(rep)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#E11D2E] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Historical Executions Ledger with Unique Run IDs */}
      <section className="rounded-2xl border border-white/10 bg-[#161616]">
        <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-sm font-semibold text-white">
            Historical Test Executions (Run IDs)
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-black/45" />
            <input
              type="text"
              value={runSearch}
              onChange={(e) => setRunSearch(e.target.value)}
              placeholder="Filter by Run ID or project..."
              className="w-full rounded-xl border border-white/20 bg-white py-1.5 pr-3 pl-8 font-mono text-xs text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
              <tr>
                <th className="px-5 py-3">Run ID</th>
                <th className="px-5 py-3">Build Label</th>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Pass / Fail</th>
                <th className="px-5 py-3 text-right">Duration</th>
                <th className="px-5 py-3 text-right">Executed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredRuns.map((run) => (
                <tr key={run.id} className="hover:bg-white/5">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-[#E11D2E] tabular-nums">
                    {run.id}
                  </td>
                  <td className="px-5 py-3 font-medium text-white">{run.runLabel}</td>
                  <td className="px-5 py-3 text-xs text-white/70">{run.projectName}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={run.failed > 0 ? 'Failed' : run.status} />
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                    <span className="text-white">{run.passed}</span> /{' '}
                    <span className={run.failed > 0 ? 'text-[#E11D2E] font-bold' : 'text-white/60'}>
                      {run.failed}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-white/60 tabular-nums">
                    {(run.durationMs / 1000).toFixed(1)}s
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-white/60 tabular-nums">
                    {new Date(run.startedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Generate Regression Report"
        subtitle="Creates a structured PDF-ready summary report."
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/85">
              Report Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sprint 25 Release Audit"
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111]"
            />
            {titleError && <p className="mt-1 text-xs text-[#E11D2E]">{titleError}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-white/85">
                Report Type
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportRecord['type'])}
                className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white"
              >
                <option value="Execution Report">Execution Report</option>
                <option value="Regression Report">Regression Report</option>
                <option value="Visual Audit">Visual Audit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/85">
                Project Scope
              </label>
              <select
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white"
              >
                <option value="All Projects">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-medium text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              Generate Report
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};
