import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileBarChart2,
  FileText,
  Globe,
  Link2,
  MousePointerClick,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { scannerApi } from '../services/apiService';
import { testCasesApi } from '../services/apiService';
import {
  DiscoveredElement,
  ReportRecord,
  TestCase,
  WebsiteErrorSeverity,
  WebsiteScan,
} from '../types/testing';
import { downloadReportAsPdf } from '../utils/pdfExport';
import { AnimatedCounter } from '../components/ui/AnimatedEffects';
import { EmptyState, ErrorState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

type ResultsViewTab = 'errors' | 'pages' | 'links' | 'buttons' | 'forms';

export const ScanResultsPage: React.FC = () => {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const detailsSectionRef = useRef<HTMLDivElement | null>(null);

  const {
    scans,
    setScans,
    projects,
    setTestCases,
    setReports,
    dataMode,
    notify,
  } = useApp();

  const decodedScanId = scanId ? decodeURIComponent(scanId) : '';
  const storedScan = useMemo(
    () => scans.find((s) => s.id === decodedScanId) || null,
    [scans, decodedScanId]
  );

  const [fetchedScan, setFetchedScan] = useState<WebsiteScan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ResultsViewTab>('errors');
  const [severityFilter, setSeverityFilter] = useState<'All' | WebsiteErrorSeverity>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (storedScan || !decodedScanId || dataMode !== 'live') return;
    let active = true;
    setIsLoading(true);
    setFetchError(null);

    scannerApi
      .getScanById(decodedScanId)
      .then((res) => {
        if (!active) return;
        setFetchedScan(res.data);
        setScans((prev) => [res.data, ...prev.filter((s) => s.id !== res.data.id)]);
      })
      .catch((err) => {
        if (!active) return;
        setFetchError(
          err instanceof Error ? err.message : 'Unable to load scan details from the project pages endpoint.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dataMode, decodedScanId, setScans, storedScan]);

  const activeScan = storedScan || fetchedScan;

  const filteredErrors = useMemo(() => {
    if (!activeScan) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeScan.errors.filter((err) => {
      const matchesSeverity = severityFilter === 'All' || err.severity === severityFilter;
      const matchesSearch =
        !q ||
        err.errorType.toLowerCase().includes(q) ||
        err.affectedUrl.toLowerCase().includes(q) ||
        err.description.toLowerCase().includes(q) ||
        err.suggestedSolution.toLowerCase().includes(q);
      return matchesSeverity && matchesSearch;
    });
  }, [activeScan, searchQuery, severityFilter]);

  const filteredElements = useMemo(() => {
    if (!activeScan || activeTab === 'errors' || activeTab === 'pages') return [];
    const typeMap: Record<'links' | 'buttons' | 'forms', DiscoveredElement['type']> = {
      links: 'link',
      buttons: 'button',
      forms: 'form',
    };
    const q = searchQuery.trim().toLowerCase();
    return activeScan.elements.filter((el) => {
      if (el.type !== typeMap[activeTab]) return false;
      return (
        !q ||
        el.label.toLowerCase().includes(q) ||
        el.selector.toLowerCase().includes(q) ||
        el.pagePath.toLowerCase().includes(q)
      );
    });
  }, [activeScan, activeTab, searchQuery]);

  const elementCounts = useMemo(() => {
    if (!activeScan) return { pages: 0, links: 0, buttons: 0, forms: 0, errors: 0 };
    return {
      errors: activeScan.errors.length,
      pages: activeScan.pagesDiscovered.length,
      links: activeScan.elements.filter((e) => e.type === 'link').length,
      buttons: activeScan.elements.filter((e) => e.type === 'button').length,
      forms: activeScan.elements.filter((e) => e.type === 'form').length,
    };
  }, [activeScan]);

  const jumpToTab = (tab: ResultsViewTab) => {
    setActiveTab(tab);
    detailsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleScanAgain = () => {
    if (!activeScan) return;
    navigate(`/scanning?url=${encodeURIComponent(activeScan.url)}`, {
      state: { url: activeScan.url },
    });
  };

  const handleGeneratePdfReport = () => {
    if (!activeScan) return;
    const totalChecks = activeScan.passedChecksCount + activeScan.failedChecksCount;
    const passRate = totalChecks > 0 ? (activeScan.passedChecksCount / totalChecks) * 100 : 100;

    let hostname = activeScan.url;
    try {
      hostname = new URL(activeScan.url).hostname;
    } catch {
      hostname = activeScan.url;
    }

    const report: ReportRecord = {
      id: `RPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      title: `Website Scan Audit — ${hostname}`,
      type: 'Website Scan Audit',
      projectName: hostname,
      websiteUrl: activeScan.url,
      generatedAt: new Date().toISOString(),
      totalTests: totalChecks,
      passedTests: activeScan.passedChecksCount,
      failedTests: activeScan.failedChecksCount,
      skippedTests: 0,
      passRate,
      format: 'PDF',
      isSampleData: Boolean(activeScan.isSampleData),
      summary: `Scanned ${activeScan.pagesDiscovered.length} pages and ${activeScan.linksCheckedCount} links in ${(activeScan.durationMs / 1000).toFixed(2)}s. Detected ${activeScan.criticalErrorsCount} critical errors and ${activeScan.warningsCount} warnings.`,
      errors: activeScan.errors.map((err) => ({
        testName: `${err.errorType} (${err.affectedUrl})`,
        message: err.description,
        severity: err.severity === 'Critical' || err.severity === 'High' ? 'High' : 'Medium',
      })),
      failedCases: activeScan.errors.map((err) => ({
        id: err.id,
        name: `${err.errorType} — ${err.affectedUrl}`,
        expected: 'Zero HTTP, console, asset, or form errors on page.',
        actual: err.description,
      })),
      recommendations:
        activeScan.errors.length > 0
          ? activeScan.errors.map((e) => e.suggestedSolution)
          : ['No active website errors detected during this scan.'],
    };

    setReports((prev) => [report, ...prev]);
    downloadReportAsPdf(report);
    notify({
      title: 'PDF Report generated',
      message: `${report.id}-report.pdf downloaded and saved to Reports.`,
      variant: 'success',
    });
  };

  const handleCreateTestCase = async (el: DiscoveredElement) => {
    const targetProject = projects.find((project) => project.id === activeScan?.projectId);
    if (!targetProject) {
      notify({
        title: 'Create a project first',
        message: 'Add a project in My Projects before drafting test cases.',
        variant: 'warning',
      });
      return;
    }
    const draft: TestCase = {
      id: `tc-${Date.now()}`,
      projectId: targetProject.id,
      projectName: targetProject.name,
      name: `Verify ${el.type} "${el.label}" on ${el.pagePath}`,
      steps: [
        `Navigate to ${activeScan?.url || ''}${el.pagePath}`,
        `Locate element ${el.selector}`,
        el.type === 'form'
          ? `Submit valid payload to ${el.targetOrAction}`
          : `Trigger click interaction on ${el.label}`,
      ],
      expectedResult: `${el.label} responds cleanly without console or HTTP errors.`,
      priority: 'Medium',
      status: 'Pending',
      platform: 'Website',
      lastDurationMs: 0,
      updatedAt: new Date().toISOString(),
    };
    try {
      if (dataMode === 'live') {
        const result = await testCasesApi.create({
          projectId: targetProject.id,
          pageId: el.pageId,
          name: draft.name,
          steps: draft.steps,
          expectedResult: draft.expectedResult,
          priority: draft.priority,
          testType:
            el.type === 'button'
              ? 'BUTTON_PRESENCE'
              : el.type === 'form'
                ? 'FORM_PRESENCE'
                : 'LINK_VALIDATION',
        });
        setTestCases((prev) => [result.data, ...prev]);
      } else {
        setTestCases((prev) => [draft, ...prev]);
      }
      notify({
        title: 'Test case created',
        message: `Added "${draft.name}" to Test Cases.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Unable to create test case',
        message: err instanceof Error ? err.message : 'Test case creation failed.',
        variant: 'error',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E11D2E] border-t-transparent" />
        <p className="mt-4 text-sm text-white/75">Loading website scan results...</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <ErrorState
        title="Unable to load scan results"
        message={fetchError}
        onRetry={() => navigate('/scanner')}
      />
    );
  }

  if (!activeScan) {
    return (
      <EmptyState
        icon={Globe}
        title="Scan result not found"
        description="Start a fresh website scan to inspect page errors, broken links, and diagnostics."
        actionLabel="Open Website Scanner"
        onAction={() => navigate('/scanner')}
      />
    );
  }

  const severityBadgeClass = (severity: WebsiteErrorSeverity) => {
    if (severity === 'Critical') {
      return 'border-[#E11D2E] bg-[#E11D2E] text-white shadow-[0_0_12px_rgba(225,29,46,0.45)]';
    }
    if (severity === 'High') {
      return 'border-[#E11D2E]/70 bg-[#E11D2E]/20 text-[#E11D2E]';
    }
    return 'border-white/25 bg-white/10 text-white';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Top Breadcrumb + Mode Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/scanner')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 transition-colors hover:text-[#E11D2E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Website Scanner</span>
        </button>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
            activeScan.isSampleData
              ? 'border-[#E11D2E]/50 bg-[#E11D2E]/15 text-[#E11D2E]'
              : 'border-white/25 bg-white/10 text-white'
          }`}
        >
          {activeScan.isSampleData
            ? 'Demo Mode Sample Preview (Not Tested Live)'
            : 'Live Backend Scan Results'}
        </span>
      </div>

      {/* Explicit Demo Notice Banner when using sample data */}
      {activeScan.isSampleData && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E11D2E]/40 bg-[#E11D2E]/10 px-4 py-3 text-xs text-white/85">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
          <p>
            <strong className="text-white">Demo Mode Sample Output:</strong> The results below are simulated sample error diagnostics for previewing TestWeb. Connect your FastAPI backend in{' '}
            <strong className="text-white">FastAPI Live</strong> mode to inspect real websites via the project scan endpoint.
          </p>
        </div>
      )}

      {/* Main Scan Summary Header & Required Action Buttons */}
      <section className="animate-red-glow rounded-2xl border border-[#E11D2E]/45 bg-gradient-to-br from-[#161616] via-[#131313] to-[#1D0C0F] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-white/60">
              <StatusBadge status={activeScan.status} />
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-white/80 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#E11D2E]" />
                {(activeScan.durationMs / 1000).toFixed(2)}s scan duration
              </span>
              <span aria-hidden="true">·</span>
              <span>{new Date(activeScan.startedAt).toLocaleString()}</span>
            </div>

            <h2 className="font-display text-xl font-bold text-white break-all sm:text-2xl">
              {activeScan.url}
            </h2>
            <p className="font-mono text-xs text-white/50">Scan ID: {activeScan.id}</p>
          </div>

          {/* Required Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleScanAgain}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Scan Again</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToTab('errors')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
            >
              <AlertOctagon className="h-3.5 w-3.5 text-[#E11D2E]" />
              <span>View All Errors</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToTab('pages')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>View Discovered Pages</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/execution')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 text-[#E11D2E]" />
              <span>Run Regression Tests</span>
            </button>

            <button
              type="button"
              onClick={handleGeneratePdfReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
            >
              <FileBarChart2 className="h-3.5 w-3.5" />
              <span>Generate PDF Report</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4 lg:grid-cols-7">
          <div className="rounded-xl border border-white/10 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Pages Scanned</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={activeScan.pagesDiscovered.length} />
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Links Checked</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={activeScan.linksCheckedCount} />
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Passed Checks</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={activeScan.passedChecksCount} />
            </p>
          </div>
          <div className="rounded-xl border border-[#E11D2E]/40 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Failed Checks</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#E11D2E] tabular-nums">
              <AnimatedCounter value={activeScan.failedChecksCount} />
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Warnings</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              <AnimatedCounter value={activeScan.warningsCount} />
            </p>
          </div>
          <div className="rounded-xl border border-[#E11D2E]/55 bg-[#E11D2E]/10 p-3.5">
            <p className="text-[11px] text-white/80">Critical Errors</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#E11D2E] tabular-nums">
              <AnimatedCounter value={activeScan.criticalErrorsCount} />
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111111] p-3.5">
            <p className="text-[11px] text-white/55">Scan Duration</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
              {(activeScan.durationMs / 1000).toFixed(1)}s
            </p>
          </div>
        </div>
      </section>

      {/* Detailed Errors & Discovered Pages / Elements Section */}
      <div ref={detailsSectionRef} className="rounded-2xl border border-white/10 bg-[#161616]">
        <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#111111] p-1">
            {(
              [
                { id: 'errors', label: `Detected Errors (${elementCounts.errors})`, icon: AlertTriangle },
                { id: 'pages', label: `Discovered Pages (${elementCounts.pages})`, icon: FileText },
                { id: 'links', label: `Links (${elementCounts.links})`, icon: Link2 },
                { id: 'buttons', label: `Buttons (${elementCounts.buttons})`, icon: MousePointerClick },
                { id: 'forms', label: `Forms (${elementCounts.forms})`, icon: Globe },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#E11D2E] text-white'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab === 'errors' && (
              <select
                value={severityFilter}
                onChange={(e) =>
                  setSeverityFilter(e.target.value as 'All' | WebsiteErrorSeverity)
                }
                aria-label="Filter errors by severity"
                className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white focus:border-[#E11D2E] focus:outline-none"
              >
                <option value="All">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Warning">Warning</option>
              </select>
            )}

            {activeTab !== 'pages' && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-black/45" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'errors'
                      ? 'Search errors or URLs...'
                      : 'Filter selectors or labels...'
                  }
                  className="w-full rounded-xl border border-white/20 bg-white py-1.5 pr-3 pl-8 text-xs text-[#111111] focus:border-[#E11D2E] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Tab 1: Detailed Website Error Cards */}
        {activeTab === 'errors' ? (
          filteredErrors.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-white/75" />
              <h3 className="mt-3 font-display text-base font-semibold text-white">
                {activeScan.errors.length === 0
                  ? 'Zero Website Errors Detected'
                  : 'No Errors Match Your Filter'}
              </h3>
              <p className="mt-1 text-xs text-white/55">
                {activeScan.errors.length === 0
                  ? 'All scanned routes, links, assets, and forms passed verification.'
                  : 'Adjust the severity filter or search keyword to view other findings.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-5">
              {filteredErrors.map((err, index) => (
                <motion.article
                  key={err.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: index * 0.04 }}
                  className="rounded-2xl border border-[#E11D2E]/35 bg-[#111111] p-5 transition-all hover:border-[#E11D2E]/75 hover:shadow-[0_0_24px_rgba(225,29,46,0.16)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${severityBadgeClass(
                            err.severity
                          )}`}
                        >
                          {err.severity}
                        </span>
                        <h3 className="font-display text-base font-semibold text-white">
                          {err.errorType}
                        </h3>
                      </div>

                      <p className="mt-2 font-mono text-xs text-[#E11D2E] break-all">
                        Affected Page: {err.affectedUrl}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-white/85">
                    {err.description}
                  </p>

                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#161616] px-4 py-3">
                    <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
                    <div className="text-xs">
                      <span className="font-semibold text-white">Suggested Solution: </span>
                      <span className="text-white/75">{err.suggestedSolution}</span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )
        ) : activeTab === 'pages' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
                <tr>
                  <th className="px-5 py-3">Route Path</th>
                  <th className="px-5 py-3">Page Title</th>
                  <th className="px-5 py-3 text-right">HTTP</th>
                  <th className="px-5 py-3 text-right">Load Time</th>
                  <th className="px-5 py-3 text-right">Links / Buttons / Forms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeScan.pagesDiscovered.map((page) => (
                  <tr key={page.id} className="hover:bg-white/5">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#E11D2E]">
                      {page.path}
                    </td>
                    <td className="px-5 py-3 text-white">{page.title}</td>
                    <td
                      className={`px-5 py-3 text-right font-mono text-xs tabular-nums ${
                        page.statusCode >= 400 ? 'font-bold text-[#E11D2E]' : 'text-white'
                      }`}
                    >
                      {page.statusCode}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-white/65 tabular-nums">
                      {page.loadTimeMs}ms
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-white/65 tabular-nums">
                      {page.linksCount} / {page.buttonsCount} / {page.formsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : filteredElements.length === 0 ? (
          <div className="p-8 text-center text-sm text-white/55">
            No {activeTab} matched your filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
                <tr>
                  <th className="px-5 py-3">Element Label</th>
                  <th className="px-5 py-3">Page</th>
                  <th className="px-5 py-3">CSS / Test Selector</th>
                  <th className="px-5 py-3">Target / Action</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredElements.map((el) => (
                  <tr key={el.id} className="hover:bg-white/5">
                    <td className="px-5 py-3 font-medium text-white">{el.label}</td>
                    <td className="px-5 py-3 font-mono text-xs text-white/60">
                      {el.pagePath}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-[#E11D2E]">
                      {el.selector}
                    </td>
                    <td className="px-5 py-3 text-xs text-white/75">
                      {el.targetOrAction}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleCreateTestCase(el)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-[#111111] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Create Test Case</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};
