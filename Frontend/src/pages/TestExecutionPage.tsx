import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  MinusCircle,
  Play,
  PlayCircle,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { executionApi } from '../services/apiService';
import { ExecutionLogEntry, TestCase, TestExecutionRun } from '../types/testing';
import { EmptyState, ErrorState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

export const TestExecutionPage: React.FC = () => {
  const {
    projects,
    testCases,
    setTestCases,
    executionRuns,
    setExecutionRuns,
    dataMode,
    dataError,
    refreshAllData,
    notify,
  } = useApp();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('All');
  const [activeRunId, setActiveRunId] = useState<string>(executionRuns[0]?.id || '');
  const [isExecuting, setIsExecuting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [runningLabel, setRunningLabel] = useState('');
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | ExecutionLogEntry['level']>('all');

  const scopedTests = useMemo(() => {
    if (selectedProjectId === 'All') return testCases;
    return testCases.filter((tc) => tc.projectId === selectedProjectId);
  }, [testCases, selectedProjectId]);

  const activeRun: TestExecutionRun | undefined = useMemo(
    () => executionRuns.find((r) => r.id === activeRunId) || executionRuns[0],
    [executionRuns, activeRunId]
  );

  const filteredLogs = useMemo(() => {
    if (!activeRun) return [];
    if (logLevelFilter === 'all') return activeRun.logs;
    return activeRun.logs.filter((l) => l.level === logLevelFilter);
  }, [activeRun, logLevelFilter]);

  const executeDemoBatch = async (targets: TestCase[], label: string) => {
    setIsExecuting(true);
    setProgress(8);
    setRunningLabel(label);

    const logs: ExecutionLogEntry[] = [
      {
        id: `lg-${Date.now()}-init`,
        timestamp: new Date().toTimeString().slice(0, 8),
        level: 'info',
        testCaseName: 'Sample Runner',
        message: `Starting sample UI execution preview for ${targets.length} test(s). Switch to FastAPI Live mode in the top bar for real Playwright browser execution.`,
      },
    ];

    const results: TestExecutionRun['results'] = [];

    for (let i = 0; i < targets.length; i++) {
      const tc = targets[i];
      await new Promise((r) => window.setTimeout(r, 260));
      setProgress(Math.round(((i + 1) / targets.length) * 100));

      const status = tc.status === 'Pending' ? 'Passed' : tc.status;
      const resolvedStatus: 'Passed' | 'Failed' | 'Skipped' =
        status === 'Failed' ? 'Failed' : status === 'Skipped' ? 'Skipped' : 'Passed';
      const durationMs = tc.lastDurationMs > 0 ? tc.lastDurationMs : 1450 + i * 210;

      results.push({
        testCaseId: tc.id,
        testCaseName: tc.name,
        status: resolvedStatus,
        durationMs,
        errorMessage:
          resolvedStatus === 'Failed'
            ? 'Sample assertion mismatch recorded in Sample Mode'
            : undefined,
      });

      logs.push({
        id: `lg-${Date.now()}-${i}`,
        timestamp: new Date().toTimeString().slice(0, 8),
        level:
          resolvedStatus === 'Passed'
            ? 'success'
            : resolvedStatus === 'Failed'
            ? 'error'
            : 'warn',
        testCaseName: tc.name,
        message:
          resolvedStatus === 'Passed'
            ? `Sample check passed in ${durationMs}ms`
            : resolvedStatus === 'Failed'
            ? `Sample check failed in ${durationMs}ms — assertion mismatch`
            : 'Test skipped in current run configuration',
      });
    }

    const passed = results.filter((r) => r.status === 'Passed').length;
    const failed = results.filter((r) => r.status === 'Failed').length;
    const skipped = results.filter((r) => r.status === 'Skipped').length;
    const totalDuration = results.reduce((sum, r) => sum + r.durationMs, 0);

    const newRun: TestExecutionRun = {
      id: `run-${Date.now()}`,
      runLabel: `${label} (Sample Preview)`,
      projectId: selectedProjectId === 'All' ? 'all' : selectedProjectId,
      projectName:
        selectedProjectId === 'All'
          ? 'All Projects'
          : projects.find((p) => p.id === selectedProjectId)?.name || 'Selected Project',
      platform: targets[0]?.platform || 'Website',
      trigger: 'Manual',
      status: 'Completed',
      totalTests: results.length,
      passed,
      failed,
      skipped,
      durationMs: totalDuration,
      startedAt: new Date().toISOString(),
      isSampleData: true,
      logs,
      results,
    };

    setExecutionRuns((prev) => [newRun, ...prev]);
    setActiveRunId(newRun.id);
    setTestCases((prev) =>
      prev.map((tc) => {
        const match = results.find((r) => r.testCaseId === tc.id);
        return match ? { ...tc, status: match.status, lastDurationMs: match.durationMs } : tc;
      })
    );
    setIsExecuting(false);
    setProgress(100);
    notify({
      title: 'Sample execution finished',
      message: `${passed} passed, ${failed} failed, ${skipped} skipped (Sample Data).`,
      variant: failed > 0 ? 'warning' : 'success',
    });
  };

  const handleRunAll = async () => {
    if (scopedTests.length === 0) {
      notify({
        title: 'No tests to execute',
        message: 'Add test cases or adjust your project filter first.',
        variant: 'warning',
      });
      return;
    }

    if (dataMode === 'demo') {
      await executeDemoBatch(scopedTests, `Run #${executionRuns.length + 1} · Full Suite`);
      return;
    }

    setIsExecuting(true);
    setProgress(5);
    setRunningLabel('Dispatching suite to backend runner...');
    try {
      const targetProjects =
        selectedProjectId === 'All'
          ? projects.filter((project) => scopedTests.some((test) => test.projectId === project.id))
          : projects.filter((project) => project.id === selectedProjectId);
      const runs: TestExecutionRun[] = [];
      for (const project of targetProjects) {
        setRunningLabel(`Running tests for ${project.name}...`);
        const res = await executionApi.runAll(project.id);
        runs.push(res.data);
        setProgress(Math.round((runs.length / targetProjects.length) * 100));
      }
      setExecutionRuns((prev) => [...runs, ...prev]);
      if (runs[0]) setActiveRunId(runs[0].id);
      const results = runs.flatMap((run) => run.results);
      setTestCases((prev) =>
        prev.map((test) => {
          const result = results.find((item) => item.testCaseId === test.id);
          return result
            ? { ...test, status: result.status, lastDurationMs: result.durationMs }
            : test;
        })
      );
      const passed = runs.reduce((total, run) => total + run.passed, 0);
      const failed = runs.reduce((total, run) => total + run.failed, 0);
      setProgress(100);
      notify({
        title: 'Suite execution completed',
        message: `${passed} passed, ${failed} failed across ${runs.length} project(s)`,
        variant: failed > 0 ? 'warning' : 'success',
      });
    } catch (err) {
      notify({
        title: 'Execution failed',
        message: err instanceof Error ? err.message : 'Unable to reach execution engine.',
        variant: 'error',
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleRunSingle = async (tc: TestCase) => {
    if (dataMode === 'demo') {
      await executeDemoBatch([tc], `Single Test · ${tc.name}`);
      return;
    }

    setIsExecuting(true);
    setProgress(40);
    setRunningLabel(`Running ${tc.name}...`);
    try {
      const res = await executionApi.runSingle(tc.projectId, tc.id);
      setExecutionRuns((prev) => [res.data, ...prev]);
      setActiveRunId(res.data.id);
      const result = res.data.results[0];
      if (result) {
        setTestCases((prev) =>
          prev.map((test) =>
            test.id === result.testCaseId
              ? { ...test, status: result.status, lastDurationMs: result.durationMs }
              : test
          )
        );
      }
      setProgress(100);
      notify({
        title: 'Test executed',
        message: `${tc.name} completed.`,
        variant: res.data.failed > 0 ? 'warning' : 'success',
      });
    } catch (err) {
      notify({
        title: 'Execution failed',
        message: err instanceof Error ? err.message : 'Unable to run test case.',
        variant: 'error',
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCopyLogs = async () => {
    if (!activeRun) return;
    const text = activeRun.logs
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.testCaseName}: ${l.message}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify({ title: 'Logs copied to clipboard', variant: 'info' });
    } catch {
      notify({ title: 'Unable to copy logs', variant: 'error' });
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
            Run Tests
          </h2>
          <p className="mt-0.5 text-sm text-white/60">
            Trigger full regression suites or individual scenarios and inspect real-time execution logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Filter test execution by project"
            className="rounded-xl border border-white/15 bg-[#161616] px-3 py-2 text-xs font-medium text-white"
          >
            <option value="All">All Projects ({testCases.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isExecuting}
            onClick={() => void handleRunAll()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
          >
            {isExecuting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Executing...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Run All Tests ({scopedTests.length})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {dataMode === 'live' && dataError && (
        <ErrorState message={dataError} onRetry={() => void refreshAllData()} />
      )}

      {/* Animated Execution Progress Bar */}
      {isExecuting && (
        <div className="animate-red-glow rounded-2xl border border-[#E11D2E]/50 bg-[#161616] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span>{runningLabel}</span>
            <span className="font-mono text-[#E11D2E] tabular-nums">{progress}%</span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#E11D2E] shadow-[0_0_16px_rgba(225,29,46,0.8)] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Active Run Summary */}
      {activeRun && (
        <div className="rounded-2xl border border-white/10 bg-[#161616] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                <StatusBadge status={activeRun.failed > 0 ? 'Failed' : activeRun.status} />
                <span aria-hidden="true">·</span>
                <span>{activeRun.projectName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {(activeRun.durationMs / 1000).toFixed(1)}s
                </span>
                {activeRun.isSampleData && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#E11D2E]">
                      Sample Run Data
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                {activeRun.runLabel}
              </h3>
            </div>

            <select
              value={activeRun.id}
              onChange={(e) => setActiveRunId(e.target.value)}
              aria-label="Select execution run"
              className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white"
            >
              {executionRuns.map((run) => (
                <option key={run.id} value={run.id}>
                  {run.runLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-white" />
              <div>
                <p className="text-xs text-white/55">Passed</p>
                <p className="font-display text-lg font-bold text-white tabular-nums">
                  {activeRun.passed}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <XCircle className="h-5 w-5 text-[#E11D2E]" />
              <div>
                <p className="text-xs text-white/55">Failed</p>
                <p className="font-display text-lg font-bold text-[#E11D2E] tabular-nums">
                  {activeRun.failed}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <MinusCircle className="h-5 w-5 text-white/50" />
              <div>
                <p className="text-xs text-white/55">Skipped</p>
                <p className="font-display text-lg font-bold text-white/80 tabular-nums">
                  {activeRun.skipped}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Split View: Individual Tests + Execution Logs */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-white/10 bg-[#161616] xl:col-span-7">
          <div className="border-b border-white/10 px-5 py-3.5">
            <h3 className="font-display text-sm font-semibold text-white">
              Individual Test Cases
            </h3>
          </div>

          {scopedTests.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No test cases in scope"
                description="Select another project or create test cases to run."
              />
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {scopedTests.map((tc) => (
                <div
                  key={tc.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white/5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{tc.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/55">
                      <span>{tc.projectName}</span>
                      <span aria-hidden="true">·</span>
                      <StatusBadge status={tc.status} />
                      {tc.lastDurationMs > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {(tc.lastDurationMs / 1000).toFixed(2)}s
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isExecuting}
                    onClick={() => void handleRunSingle(tc)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span>Run</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Execution Logs Console */}
        <section className="flex flex-col rounded-2xl border border-[#E11D2E]/30 bg-[#0B0B0B] text-white xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#E11D2E]" />
              <h3 className="font-display text-sm font-semibold text-white">
                Execution Logs
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={logLevelFilter}
                onChange={(e) =>
                  setLogLevelFilter(e.target.value as 'all' | ExecutionLogEntry['level'])
                }
                aria-label="Filter log severity"
                className="rounded-lg border border-white/15 bg-[#161616] px-2 py-1 text-xs text-white"
              >
                <option value="all">All Levels</option>
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warn">Warn</option>
                <option value="error">Error</option>
              </select>
              <button
                type="button"
                onClick={() => void handleCopyLogs()}
                aria-label="Copy logs"
                className="rounded-lg border border-white/15 bg-[#161616] p-1.5 text-white/75 hover:border-[#E11D2E] hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-[460px] flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
            {filteredLogs.length === 0 ? (
              <p className="text-white/45">No log entries for the selected run.</p>
            ) : (
              <div className="space-y-2">
                {filteredLogs.map((log) => {
                  const levelColor =
                    log.level === 'error'
                      ? 'text-[#E11D2E]'
                      : log.level === 'success'
                      ? 'text-white'
                      : log.level === 'warn'
                      ? 'text-white/75'
                      : 'text-white/55';

                  return (
                    <div key={log.id} className="border-b border-white/10 pb-2 last:border-0">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-white/45 tabular-nums">{log.timestamp}</span>
                        <span className={`font-semibold uppercase ${levelColor}`}>
                          {log.level}
                        </span>
                        <span className="truncate text-white/60">{log.testCaseName}</span>
                      </div>
                      <p className="mt-0.5 text-white/90">{log.message}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
};
