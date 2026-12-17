import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Columns2,
  Eye,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { visualComparisonApi } from '../services/apiService';
import { EmptyState, ErrorState } from '../components/ui/StateViews';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusBadge } from '../components/ui/StatusBadge';

type EvidenceTab = 'failures' | 'screenshots' | 'logs';
type ViewMode = 'side-by-side' | 'slider';

export const VisualComparisonPage: React.FC = () => {
  const {
    executionRuns,
    visualComparisons,
    setVisualComparisons,
    dataMode,
    dataError,
    refreshAllData,
    notify,
  } = useApp();

  const [evidenceTab, setEvidenceTab] = useState<EvidenceTab>('failures');
  const [selectedId, setSelectedId] = useState<string>(visualComparisons[0]?.id || '');
  const [viewMode, setViewMode] = useState<ViewMode>('side-by-side');
  const [showDiffOverlay, setShowDiffOverlay] = useState(true);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);

  const activeItem = useMemo(
    () => visualComparisons.find((v) => v.id === selectedId) || visualComparisons[0],
    [visualComparisons, selectedId]
  );

  const failedResults = useMemo(() => {
    return executionRuns.flatMap((run) =>
      run.results
        .filter((r) => r.status === 'Failed')
        .map((r) => ({
          ...r,
          runId: run.id,
          runLabel: run.runLabel,
          projectName: run.projectName,
          startedAt: run.startedAt,
        }))
    );
  }, [executionRuns]);

  const allLogs = useMemo(() => {
    return executionRuns.flatMap((run) =>
      run.logs.map((log) => ({
        ...log,
        runId: run.id,
        projectName: run.projectName,
      }))
    );
  }, [executionRuns]);

  const handleApproveBaseline = async () => {
    if (!activeItem) return;
    try {
      if (dataMode === 'live') {
        const res = await visualComparisonApi.approveBaseline(activeItem.id);
        setVisualComparisons((prev) =>
          prev.map((item) => (item.id === activeItem.id ? res.data : item))
        );
      } else {
        setVisualComparisons((prev) =>
          prev.map((item) =>
            item.id === activeItem.id ? { ...item, status: 'Approved' } : item
          )
        );
      }
      notify({
        title: 'Baseline approved',
        message: `${activeItem.title} marked as approved baseline.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Approval failed',
        message: err instanceof Error ? err.message : 'Unable to approve baseline.',
        variant: 'error',
      });
    }
  };

  if (dataMode === 'live' && dataError) {
    return <ErrorState message={dataError} onRetry={() => void refreshAllData()} />;
  }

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
            Test Results &amp; Evidence
          </h2>
          <p className="mt-0.5 text-sm text-white/60">
            Inspect failed tests, error diagnostics, execution logs, and visual screenshot diffs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#161616] p-1">
          {(
            [
              { id: 'failures', label: `Failed Tests (${failedResults.length})` },
              { id: 'screenshots', label: `Screenshot Evidence (${visualComparisons.length})` },
              { id: 'logs', label: `Execution Logs (${allLogs.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEvidenceTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                evidenceTab === tab.id
                  ? 'bg-[#E11D2E] text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Failed Tests & Error Messages */}
      {evidenceTab === 'failures' && (
        <div className="space-y-4">
          {failedResults.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No failed tests recorded"
              description="All evaluated test cases passed in the recorded execution runs."
            />
          ) : (
            <div className="space-y-3">
              {failedResults.map((fail, idx) => (
                <article
                  key={`${fail.runId}-${fail.testCaseId}-${idx}`}
                  className="rounded-2xl border border-[#E11D2E]/45 bg-[#161616] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                        <StatusBadge status="Failed" />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{fail.runId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{fail.projectName}</span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-semibold text-white">
                        {fail.testCaseName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEvidenceTab('screenshots')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E]"
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                      <span>View Screenshot Evidence</span>
                    </button>
                  </div>

                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E11D2E]/50 bg-[#E11D2E]/10 p-3 font-mono text-xs text-white">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
                    <span>{fail.errorMessage || 'Assertion failed during test execution.'}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Screenshot Evidence & Visual Diff */}
      {evidenceTab === 'screenshots' &&
        (dataMode === 'live' ? (
          failedResults.some((result) => result.screenshotUrl) ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {failedResults
                .filter((result) => result.screenshotUrl)
                .map((result) => (
                  <article
                    key={`${result.runId}-${result.testCaseId}`}
                    className="rounded-2xl border border-white/10 bg-[#161616] p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-semibold text-white">
                          {result.testCaseName}
                        </h3>
                        <p className="mt-1 truncate font-mono text-xs text-white/55">
                          {result.projectName} · {result.runId}
                        </p>
                      </div>
                      <StatusBadge status="Failed" />
                    </div>
                    <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0B0B0B]">
                      <SafeImage
                        src={result.screenshotUrl || ''}
                        alt={`Failure screenshot for ${result.testCaseName}`}
                        className="max-h-[460px] w-full object-contain"
                      />
                    </div>
                    <p className="mt-3 text-xs text-white/70">
                      {result.errorMessage || 'Assertion failed during test execution.'}
                    </p>
                  </article>
                ))}
            </div>
          ) : (
            <EmptyState
              icon={Columns2}
              title="No failure screenshots captured"
              description="Screenshots are saved when a live browser test fails. Visual baseline comparisons are not available in the FastAPI backend yet."
            />
          )
        ) : !activeItem ? (
          <EmptyState
            icon={Columns2}
            title="No screenshot evidence captured"
            description="Run visual regression checks on your websites to inspect screenshot diffs."
          />
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={activeItem.id}
                    onChange={(e) => {
                      setSelectedId(e.target.value);
                      setSelectedRegionId(null);
                    }}
                    aria-label="Select visual comparison snapshot"
                    className="rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm font-medium text-white"
                  >
                    {visualComparisons.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({item.projectName})
                      </option>
                    ))}
                  </select>

                  <StatusBadge status={activeItem.status} />

                  <span className="text-xs text-white/55">
                    {activeItem.viewport} · {activeItem.pagePath}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs">
                    <span className="text-white/55">Difference:</span>
                    <strong
                      className={`font-mono text-sm tabular-nums ${
                        activeItem.differencePercentage > activeItem.thresholdPercentage
                          ? 'text-[#E11D2E]'
                          : 'text-white'
                      }`}
                    >
                      {activeItem.differencePercentage.toFixed(1)}%
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowDiffOverlay((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      showDiffOverlay
                        ? 'border-[#E11D2E] bg-[#E11D2E]/15 text-white'
                        : 'border-white/20 bg-[#111111] text-white/75'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 text-[#E11D2E]" />
                    <span>{showDiffOverlay ? 'Diff Highlights On' : 'Diff Highlights Off'}</span>
                  </button>

                  <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111111] p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('side-by-side')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        viewMode === 'side-by-side'
                          ? 'bg-[#E11D2E] text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                      <span>Side by Side</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('slider')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        viewMode === 'slider'
                          ? 'bg-[#E11D2E] text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>Split Slider</span>
                    </button>
                  </div>

                  {activeItem.status === 'Mismatch' && (
                    <button
                      type="button"
                      onClick={() => void handleApproveBaseline()}
                      className="rounded-xl bg-[#E11D2E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap"
                    >
                      Approve Baseline
                    </button>
                  )}
                </div>
              </div>
            </div>

            {viewMode === 'side-by-side' ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#161616] p-4">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Previous Baseline Screenshot
                    </span>
                    <span className="font-mono text-white/50">Baseline</span>
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0B0B0B]">
                    <SafeImage
                      src={activeItem.baselineUrl}
                      alt={`Previous baseline screenshot of ${activeItem.title}`}
                      className="max-h-[460px] w-full object-contain"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E11D2E]/40 bg-[#161616] p-4">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Current Capture Screenshot
                    </span>
                    <span className="font-mono font-semibold text-[#E11D2E]">
                      {activeItem.differencePercentage.toFixed(1)}% diff
                    </span>
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0B0B0B]">
                    <SafeImage
                      src={activeItem.currentUrl}
                      alt={`Current screenshot of ${activeItem.title}`}
                      className="max-h-[460px] w-full object-contain"
                    />
                    {showDiffOverlay &&
                      activeItem.diffRegions.map((reg) => {
                        const isSelected = selectedRegionId === reg.id;
                        return (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => setSelectedRegionId(isSelected ? null : reg.id)}
                            title={reg.label}
                            style={{
                              left: `${reg.xPercent}%`,
                              top: `${reg.yPercent}%`,
                              width: `${reg.widthPercent}%`,
                              height: `${reg.heightPercent}%`,
                            }}
                            className={`absolute rounded border-2 transition-colors ${
                              isSelected
                                ? 'border-white bg-[#E11D2E]/40'
                                : 'border-[#E11D2E] bg-[#E11D2E]/25 hover:bg-[#E11D2E]/35'
                            }`}
                          >
                            <span className="sr-only">{reg.label}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
                <div className="mb-3 flex items-center justify-between gap-4 text-xs">
                  <span className="font-medium text-white/75">
                    Left: Previous Baseline · Right: Current Capture
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-white/60 tabular-nums">
                      Split {sliderPosition}%
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={sliderPosition}
                      onChange={(e) => setSliderPosition(Number(e.target.value))}
                      aria-label="Comparison split slider"
                      className="w-36 accent-[#E11D2E]"
                    />
                  </div>
                </div>

                <div className="relative mx-auto max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-[#0B0B0B]">
                  <SafeImage
                    src={activeItem.currentUrl}
                    alt="Current screenshot"
                    className="block max-h-[500px] w-full object-contain"
                  />
                  <div
                    className="absolute inset-y-0 left-0 overflow-hidden"
                    style={{ width: `${sliderPosition}%` }}
                  >
                    <SafeImage
                      src={activeItem.baselineUrl}
                      alt="Previous baseline screenshot"
                      className="block h-full w-full max-w-none object-cover object-left"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#E11D2E] shadow-[0_0_10px_#E11D2E]"
                    style={{ left: `${sliderPosition}%` }}
                  />
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
              <h3 className="font-display text-sm font-semibold text-white">
                Visual Diff Regions ({activeItem.diffRegions.length})
              </h3>
              {activeItem.diffRegions.length === 0 ? (
                <p className="mt-2 text-sm text-white/55">
                  No visual anomalies exceeded the {activeItem.thresholdPercentage}% threshold.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-white/10">
                  {activeItem.diffRegions.map((reg) => (
                    <div
                      key={reg.id}
                      onClick={() => setSelectedRegionId(reg.id)}
                      className={`flex cursor-pointer flex-col gap-1 rounded-xl px-3 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                        selectedRegionId === reg.id
                          ? 'bg-[#E11D2E]/15'
                          : 'hover:bg-white/5'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{reg.label}</p>
                        <p className="text-xs text-white/60">{reg.description}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          reg.severity === 'High' ? 'text-[#E11D2E]' : 'text-white/75'
                        }`}
                      >
                        {reg.severity} Severity
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

      {/* Tab 3: Execution Logs */}
      {evidenceTab === 'logs' && (
        <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#0B0B0B] p-5 text-white">
          <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-3">
            <Terminal className="h-4 w-4 text-[#E11D2E]" />
            <h3 className="font-display text-sm font-semibold text-white">
              Consolidated Execution Logs
            </h3>
          </div>
          {allLogs.length === 0 ? (
            <p className="text-xs text-white/50">No execution logs available.</p>
          ) : (
            <div className="max-h-[520px] space-y-2 overflow-y-auto font-mono text-xs">
              {allLogs.map((log, i) => (
                <div
                  key={`${log.runId}-${log.id}-${i}`}
                  className="border-b border-white/10 pb-2 last:border-0"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                    <span className="tabular-nums">{log.timestamp}</span>
                    <span>[{log.runId}]</span>
                    <span
                      className={`font-semibold uppercase ${
                        log.level === 'error'
                          ? 'text-[#E11D2E]'
                          : log.level === 'success'
                          ? 'text-white'
                          : 'text-white/70'
                      }`}
                    >
                      {log.level}
                    </span>
                    <span>{log.testCaseName}</span>
                  </div>
                  <p className="mt-0.5 text-white/90">{log.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
