import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Globe,
  Radar,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_TREND_SERIES } from '../data/demoData';
import { EnvironmentType } from '../types/testing';
import { EnvironmentDistributionChart, ExecutionTrendChart } from '../components/ui/Charts';
import { InfoTooltip } from '../components/ui/InfoTooltip';
import { StatCard } from '../components/ui/StatCard';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AnimatedCounter } from '../components/ui/AnimatedEffects';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    authSession,
    userProfile,
    projects,
    scans,
    testCases,
    executionRuns,
    dataMode,
    isLoadingData,
    dataError,
    refreshAllData,
  } = useApp();

  const firstName = useMemo(() => {
    const full = authSession.user?.name || userProfile.name || 'Engineer';
    return full.split(' ')[0];
  }, [authSession.user, userProfile.name]);

  const metrics = useMemo(() => {
    const totalProjects = projects.length;
    const websitesScanned = scans.length + projects.length;
    const testsCompleted = testCases.filter(
      (tc) => tc.status === 'Passed' || tc.status === 'Failed'
    ).length;
    const passedTests = testCases.filter((tc) => tc.status === 'Passed').length;
    const failedTests = testCases.filter((tc) => tc.status === 'Failed').length;
    const passRate = testsCompleted > 0 ? (passedTests / testsCompleted) * 100 : 0;

    return {
      totalProjects,
      websitesScanned,
      testsCompleted,
      passedTests,
      failedTests,
      passRate,
    };
  }, [projects, scans, testCases]);

  const environmentBreakdown = useMemo(() => {
    const environments: EnvironmentType[] = ['Production', 'Staging', 'Development'];
    return environments.map((environment) => {
      const scopedProjects = projects.filter((p) => (p.environment || 'Production') === environment);
      const avgPassRate =
        scopedProjects.length > 0
          ? scopedProjects.reduce((acc, p) => acc + p.passRate, 0) / scopedProjects.length
          : 0;
      return {
        environment,
        count: scopedProjects.length,
        passRate: avgPassRate,
      };
    });
  }, [projects]);

  const trendSeries = useMemo(() => {
    if (dataMode === 'demo') {
      return DEMO_TREND_SERIES;
    }
    return executionRuns.slice(0, 7).reverse().map((run) => ({
      label: new Date(run.startedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      passed: run.passed,
      failed: run.failed,
      skipped: run.skipped,
    }));
  }, [dataMode, executionRuns]);

  if (isLoadingData) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl border border-white/10 bg-[#161616]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-white/10 bg-[#161616]"
            />
          ))}
        </div>
        <TableSkeleton rows={4} cols={4} />
      </div>
    );
  }

  if (dataMode === 'live' && dataError) {
    return (
      <ErrorState
        title="Backend connection unavailable"
        message={dataError}
        onRetry={() => void refreshAllData()}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <section className="animate-red-glow relative overflow-hidden rounded-2xl border border-[#E11D2E]/45 bg-gradient-to-r from-[#141414] via-[#1C0B0E] to-[#111111] p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#E11D2E]">
              TestWeb Command Overview
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              Welcome back, {firstName}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-white/70">
              Monitor website scans, automated browser assertions, visual diffs, and release health across all registered websites in TestWeb.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/scanner')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_22px_rgba(225,29,46,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C] whitespace-nowrap"
            >
              <Radar className="h-4 w-4" />
              <span>Scan Website</span>
            </button>
          </div>
        </div>

        {/* Animated Testing Progress Indicator */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/70">
              Suite Pass Reliability ({metrics.passedTests} passed / {metrics.testsCompleted} completed)
            </span>
            <span className="font-mono font-bold text-white tabular-nums">
              <AnimatedCounter value={metrics.passRate} decimals={1} suffix="%" />
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, metrics.passRate))}%` }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="h-full rounded-full bg-[#E11D2E] shadow-[0_0_12px_rgba(225,29,46,0.75)]"
            />
          </div>
        </div>
      </section>

      {/* 4 Animated Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={metrics.totalProjects}
          detail="Active tracked targets"
          icon={FolderKanban}
          tone="white"
        />
        <StatCard
          label="Websites Scanned"
          value={metrics.websitesScanned}
          detail="Pages & controls mapped"
          icon={Globe}
          tone="white"
        />
        <StatCard
          label="Tests Completed"
          value={metrics.testsCompleted}
          detail="Assertions evaluated"
          icon={CheckCircle2}
          tone="white"
        />
        <StatCard
          label="Failed Tests"
          value={metrics.failedTests}
          detail={metrics.failedTests > 0 ? 'Requires attention' : 'Zero active failures'}
          icon={XCircle}
          tone="red"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-[#161616] p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-base font-semibold text-white">
                  Execution Stability Over Time
                </h3>
                <InfoTooltip text="Tracks passed vs failed assertions and overall pass percentage across recent test runs." />
              </div>
              <p className="text-xs text-white/55">
                Daily passed and failed checks{dataMode === 'demo' ? ' (Sample Data)' : ''}
              </p>
            </div>
          </div>
          <ExecutionTrendChart data={trendSeries} />
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#161616] p-6">
          <div className="mb-4">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-base font-semibold text-white">
                Environment Coverage
              </h3>
              <InfoTooltip text="Registered websites grouped across Production, Staging, and Development environments." />
            </div>
            <p className="text-xs text-white/55">Websites by deployment environment</p>
          </div>
          <EnvironmentDistributionChart items={environmentBreakdown} />
        </section>
      </div>

      {/* Recent Projects & Recent Testing Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-[#161616]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Recent Websites
              </h3>
              <p className="text-xs text-white/55">Tracked website regression suites</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D2E] hover:underline whitespace-nowrap"
            >
              <span>All Projects</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No websites scanned yet"
                description="Enter your website URL in the Website Scanner to detect errors and map pages."
                actionLabel="Scan Website"
                onAction={() => navigate('/scanner')}
              />
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {projects.slice(0, 4).map((project) => (
                <div
                  key={project.id}
                  onClick={() => navigate('/projects')}
                  className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-white/5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {project.name}
                    </p>
                    <p className="truncate text-xs text-white/55">
                      {project.environment || 'Production'} · {project.testCount} tests
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold text-white tabular-nums">
                      {project.passRate.toFixed(0)}% pass
                    </span>
                    <StatusBadge status={project.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#161616]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Recent Testing Activity
              </h3>
              <p className="text-xs text-white/55">Latest runs and pass/fail summaries</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D2E] hover:underline whitespace-nowrap"
            >
              <span>View Reports</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {executionRuns.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No activity yet"
                description="Run your tests to see recent results here."
                actionLabel="Run Tests"
                onAction={() => navigate('/execution')}
              />
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {executionRuns.slice(0, 4).map((run) => (
                <div
                  key={run.id}
                  onClick={() => navigate('/execution')}
                  className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-white/5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {run.projectName}
                    </p>
                    <p className="truncate text-xs text-white/55">
                      {run.passed} passed,{' '}
                      <span className={run.failed > 0 ? 'text-[#E11D2E] font-semibold' : ''}>
                        {run.failed} failed
                      </span>{' '}
                      · {new Date(run.startedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge status={run.failed > 0 ? 'Failed' : run.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
};
