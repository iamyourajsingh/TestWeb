import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Columns2,
  GitCompareArrows,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { regressionApi } from '../services/apiService';
import { RegressionCategory, RegressionComparison, RegressionTestDiff } from '../types/testing';
import { RegressionDeltaBar } from '../components/ui/Charts';
import { EmptyState, ErrorState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

type DiffCategoryTab = 'all' | RegressionCategory;

export const RegressionAnalysisPage: React.FC = () => {
  const { executionRuns, dataMode, dataError, refreshAllData, notify } = useApp();

  const [currentRunId, setCurrentRunId] = useState<string>(executionRuns[0]?.id || '');
  const [previousRunId, setPreviousRunId] = useState<string>(
    executionRuns[1]?.id || executionRuns[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<DiffCategoryTab>('all');
  const [liveComparison, setLiveComparison] = useState<RegressionComparison | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  useEffect(() => {
    if (executionRuns.length > 0 && !currentRunId) {
      setCurrentRunId(executionRuns[0].id);
      setPreviousRunId(executionRuns[1]?.id || executionRuns[0].id);
    }
  }, [executionRuns, currentRunId]);

  const comparison: RegressionComparison | null = useMemo(() => {
    if (dataMode === 'live' && liveComparison) return liveComparison;
    const prevRun = executionRuns.find((r) => r.id === previousRunId);
    const currRun = executionRuns.find((r) => r.id === currentRunId);
    if (!prevRun || !currRun) return null;

    const items: RegressionTestDiff[] = [];

    currRun.results.forEach((currRes) => {
      const prevRes = prevRun.results.find((p) => p.testCaseId === currRes.testCaseId);
      const prevStatus = prevRes?.status || 'Passed';
      let category: RegressionCategory = 'unchanged';
      let notes = 'Test status remained consistent between executions.';

      if (prevStatus !== 'Failed' && currRes.status === 'Failed') {
        category = 'new_failure';
        notes = currRes.errorMessage || 'Regression detected: passed previously, failed in current run.';
      } else if (prevStatus === 'Failed' && currRes.status === 'Passed') {
        category = 'fixed_failure';
        notes = 'Previously failing test now passes cleanly.';
      } else if (prevStatus === 'Failed' && currRes.status === 'Failed') {
        category = 'persistent_failure';
        notes = currRes.errorMessage || 'Failed in both previous and current executions.';
      }

      items.push({
        testCaseId: currRes.testCaseId,
        testName: currRes.testCaseName,
        projectName: currRun.projectName,
        platform: currRun.platform,
        previousStatus: prevStatus,
        currentStatus: currRes.status,
        category,
        durationDeltaMs: currRes.durationMs - (prevRes?.durationMs ?? currRes.durationMs),
        notes,
      });
    });

    const newFailuresCount = items.filter((i) => i.category === 'new_failure').length;
    const fixedFailuresCount = items.filter((i) => i.category === 'fixed_failure').length;
    const persistentFailuresCount = items.filter((i) => i.category === 'persistent_failure').length;
    const unchangedCount = items.filter((i) => i.category === 'unchanged').length;

    const prevRate = prevRun.totalTests > 0 ? (prevRun.passed / prevRun.totalTests) * 100 : 0;
    const currRate = currRun.totalTests > 0 ? (currRun.passed / currRun.totalTests) * 100 : 0;

    return {
      previousRunId: prevRun.id,
      currentRunId: currRun.id,
      previousRunLabel: prevRun.runLabel,
      currentRunLabel: currRun.runLabel,
      newFailuresCount,
      fixedFailuresCount,
      persistentFailuresCount,
      unchangedCount,
      passRateDelta: Math.round((currRate - prevRate) * 10) / 10,
      items,
    };
  }, [dataMode, liveComparison, executionRuns, previousRunId, currentRunId]);

  const handleCompare = async () => {
    if (!previousRunId || !currentRunId) return;
    if (previousRunId === currentRunId) {
      notify({
        title: 'Select two different runs',
        message: 'Choose distinct baseline and current Run IDs to compare.',
        variant: 'warning',
      });
      return;
    }

    if (dataMode === 'live') {
      setIsComparing(true);
      try {
        const res = await regressionApi.compareRuns(previousRunId, currentRunId);
        setLiveComparison(res.data);
        notify({ title: 'Regression comparison updated', variant: 'success' });
      } catch (err) {
        notify({
          title: 'Comparison endpoint unavailable',
          message:
            err instanceof Error
              ? `${err.message} Showing client-side diff from loaded runs.`
              : 'Showing client-side diff.',
          variant: 'warning',
        });
      } finally {
        setIsComparing(false);
      }
    } else {
      notify({
        title: 'Regression comparison refreshed',
        message: `Comparing ${previousRunId} vs ${currentRunId}.`,
        variant: 'info',
      });
    }
  };

  const filteredItems = useMemo(() => {
    if (!comparison) return [];
    if (activeTab === 'all') return comparison.items;
    return comparison.items.filter((i) => i.category === activeTab);
  }, [comparison, activeTab]);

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
            Regression Comparison
          </h2>
          <p className="mt-0.5 text-sm text-white/60">
            Compare previous and current executions to isolate new failures, fixed failures, persistent failures, and unchanged tests.
          </p>
        </div>

        <Link
          to="/results"
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#161616] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap shrink-0"
        >
          <Columns2 className="h-4 w-4 text-[#E11D2E]" />
          <span>Inspect Evidence</span>
        </Link>
      </div>

      {dataMode === 'live' && dataError && (
        <ErrorState message={dataError} onRetry={() => void refreshAllData()} />
      )}

      {/* Run ID Selector */}
      <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-white/85">
              Previous Run (Baseline)
            </label>
            <select
              value={previousRunId}
              onChange={(e) => setPreviousRunId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 font-mono text-xs text-white"
            >
              {executionRuns.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.runLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-white/85">
              Current Run (Target)
            </label>
            <select
              value={currentRunId}
              onChange={(e) => setCurrentRunId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 font-mono text-xs text-white"
            >
              {executionRuns.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.runLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={isComparing || executionRuns.length < 2}
              onClick={() => void handleCompare()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(225,29,46,0.4)] transition-all hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap"
            >
              <GitCompareArrows className="h-4 w-4" />
              <span>{isComparing ? 'Comparing...' : 'Compare'}</span>
            </button>
          </div>
        </div>
      </div>

      {!comparison ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No executions available to compare"
          description="Run at least two test suites to inspect regression deltas."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E11D2E]/50 bg-[#161616] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/60">New Failures</span>
                <XCircle className="h-4 w-4 text-[#E11D2E]" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-[#E11D2E] tabular-nums">
                {comparison.newFailuresCount}
              </p>
              <p className="mt-1 text-xs text-white/55">Passed previously, failed now</p>
            </div>

            <div className="rounded-2xl border border-[#E11D2E]/30 bg-[#161616] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/60">
                  Persistent Failures
                </span>
                <AlertTriangle className="h-4 w-4 text-[#E11D2E]" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {comparison.persistentFailuresCount}
              </p>
              <p className="mt-1 text-xs text-white/55">Failing across both runs</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#161616] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/60">Fixed Failures</span>
                <CheckCircle2 className="h-4 w-4 text-white" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {comparison.fixedFailuresCount}
              </p>
              <p className="mt-1 text-xs text-white/55">Failed previously, passed now</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/60">Unchanged Tests</span>
                <MinusCircle className="h-4 w-4 text-white/60" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                {comparison.unchangedCount}
              </p>
              <p className="mt-1 text-xs text-white/55">
                Pass rate delta: {comparison.passRateDelta > 0 ? '+' : ''}
                {comparison.passRateDelta}%
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
            <h3 className="mb-3 font-display text-sm font-semibold text-white">
              Regression Breakdown
            </h3>
            <RegressionDeltaBar
              newFailures={comparison.newFailuresCount}
              fixedFailures={comparison.fixedFailuresCount}
              persistentFailures={comparison.persistentFailuresCount}
              unchanged={comparison.unchangedCount}
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161616]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#111111] p-1">
                {(
                  [
                    { id: 'all', label: `All (${comparison.items.length})` },
                    { id: 'new_failure', label: `New Failures (${comparison.newFailuresCount})` },
                    { id: 'persistent_failure', label: `Persistent (${comparison.persistentFailuresCount})` },
                    { id: 'fixed_failure', label: `Fixed (${comparison.fixedFailuresCount})` },
                    { id: 'unchanged', label: `Unchanged (${comparison.unchangedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-[#E11D2E] text-white'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-white/55">
                No tests matched this comparison category.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
                    <tr>
                      <th className="px-5 py-3">Test Case</th>
                      <th className="px-5 py-3">Status Transition</th>
                      <th className="px-5 py-3">Classification</th>
                      <th className="px-5 py-3 text-right">Duration Delta</th>
                      <th className="px-5 py-3">Diagnostic Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredItems.map((item) => (
                      <tr key={item.testCaseId} className="hover:bg-white/5">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-white">{item.testName}</div>
                          <div className="text-xs text-white/55">
                            {item.projectName}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="inline-flex items-center gap-2">
                            <StatusBadge status={item.previousStatus} />
                            <ArrowRight className="h-3.5 w-3.5 text-white/45" />
                            <StatusBadge status={item.currentStatus} />
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap">
                          {item.category === 'new_failure' && (
                            <span className="text-[#E11D2E]">New Failure</span>
                          )}
                          {item.category === 'persistent_failure' && (
                            <span className="text-[#E11D2E]/85">Persistent Failure</span>
                          )}
                          {item.category === 'fixed_failure' && (
                            <span className="text-white">Fixed Failure</span>
                          )}
                          {item.category === 'unchanged' && (
                            <span className="text-white/55">Unchanged</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-white/75 tabular-nums">
                          {item.durationDeltaMs > 0 ? '+' : ''}
                          {item.durationDeltaMs}ms
                        </td>
                        <td className="px-5 py-3.5 text-xs text-white/65">{item.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </motion.div>
  );
};
