import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Radar,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildDemoScanResult } from '../data/demoData';
import { projectsApi, scannerApi } from '../services/apiService';
import { validateWebsiteUrl } from '../utils/urlValidation';

const SCAN_STAGES = [
  {
    id: 'availability',
    title: 'Checking Website Availability',
    detail: 'Validating public DNS and the website response.',
  },
  {
    id: 'discovery',
    title: 'Discovering Pages & Navigation Routes',
    detail: 'Following same-origin links, up to the backend page limit.',
  },
  {
    id: 'links',
    title: 'Recording Page Response Status',
    detail: 'Capturing status codes and reporting pages that cannot be fetched.',
  },
  {
    id: 'console',
    title: 'Discovering Interactive Controls',
    detail: 'Collecting links, buttons, forms, and input fields from page markup.',
  },
  {
    id: 'assets',
    title: 'Capturing Page Titles',
    detail: 'Recording page titles and discovered element details.',
  },
  {
    id: 'forms',
    title: 'Saving Scan Results',
    detail: 'Saving discovered pages, controls, and failed page details.',
  },
];

export const ScanningProgressPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { dataMode, setDataMode, setProjects, setScans, notify } = useApp();

  const stateUrl = (location.state as { url?: string } | null)?.url;
  const queryUrl = searchParams.get('url') || '';
  const targetUrl = (stateUrl || queryUrl).trim();

  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [progressPercent, setProgressPercent] = useState(8);
  const [stageMessage, setStageMessage] = useState(SCAN_STAGES[0].title);
  const [scanError, setScanError] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);

  const cancelledRef = useRef(false);

  const urlValidationError = targetUrl ? validateWebsiteUrl(targetUrl) : 'Missing URL';

  const runDemoPreview = useCallback(async () => {
    setScanError(null);
    setActiveStageIndex(0);
    setProgressPercent(10);
    setStageMessage(SCAN_STAGES[0].title);

    for (let i = 0; i < SCAN_STAGES.length; i += 1) {
      if (cancelledRef.current) return;
      setActiveStageIndex(i);
      setStageMessage(SCAN_STAGES[i].title);
      setProgressPercent(Math.round(((i + 1) / SCAN_STAGES.length) * 95));
      await new Promise((resolve) => window.setTimeout(resolve, 440));
    }

    if (cancelledRef.current) return;
    setProgressPercent(100);
    setStageMessage('Sample Scan Complete');

    const demoScan = buildDemoScanResult(targetUrl);
    setScans((prev) => [demoScan, ...prev.filter((s) => s.id !== demoScan.id)]);

    await new Promise((resolve) => window.setTimeout(resolve, 250));
    if (cancelledRef.current) return;

    navigate(`/scans/${encodeURIComponent(demoScan.id)}`, { replace: true });
  }, [navigate, setScans, targetUrl]);

  const executeScan = useCallback(async () => {
    if (!targetUrl || urlValidationError) return;
    cancelledRef.current = false;
    setScanError(null);
    setActiveStageIndex(0);
    setProgressPercent(10);
    setStageMessage(SCAN_STAGES[0].title);

    if (dataMode === 'demo') {
      await runDemoPreview();
      return;
    }

    // The FastAPI project scan endpoint runs synchronously and returns its persisted project ID.
    const stageTicker = window.setInterval(() => {
      setActiveStageIndex((prev) => {
        const next = Math.min(prev + 1, SCAN_STAGES.length - 1);
        setStageMessage((currentMsg) => currentMsg || SCAN_STAGES[next].title);
        return next;
      });
      setProgressPercent((prev) => Math.min(prev + 12, 88));
    }, 850);

    try {
      const startRes = await scannerApi.startScan({ url: targetUrl });
      let currentScan = startRes.data;

      if (currentScan.progressPercent) {
        setProgressPercent(currentScan.progressPercent);
      }
      if (currentScan.currentStage) {
        setStageMessage(currentScan.currentStage);
      }

      let attempts = 0;
      while (currentScan.status === 'Scanning' && attempts < 45) {
        if (cancelledRef.current) {
          window.clearInterval(stageTicker);
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
        attempts += 1;
        const pollRes = await scannerApi.getScanById(currentScan.id);
        currentScan = pollRes.data;
        if (typeof currentScan.progressPercent === 'number') {
          setProgressPercent(currentScan.progressPercent);
        }
        if (currentScan.currentStage) {
          setStageMessage(currentScan.currentStage);
        }
      }

      window.clearInterval(stageTicker);
      if (cancelledRef.current) return;

      if (currentScan.status === 'Failed') {
        throw new Error(
          currentScan.errorMessage || 'Backend reported that the website scan failed.'
        );
      }

      setProgressPercent(100);
      setActiveStageIndex(SCAN_STAGES.length - 1);
      setStageMessage('Scan Completed');
      if (currentScan.projectId) {
        const projectRes = await projectsApi.getById(currentScan.projectId);
        setProjects((prev) => [
          projectRes.data,
          ...prev.filter((project) => project.id !== projectRes.data.id),
        ]);
      }
      setScans((prev) => [currentScan, ...prev.filter((s) => s.id !== currentScan.id)]);

      notify({
        title: 'Website scan complete',
        message: `Checked ${currentScan.pagesDiscovered.length} pages on ${currentScan.url}`,
        variant: 'success',
      });

      navigate(`/scans/${encodeURIComponent(currentScan.id)}`, { replace: true });
    } catch (err) {
      window.clearInterval(stageTicker);
      if (cancelledRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the FastAPI project scan endpoint.';
      setScanError(message);
    }
  }, [dataMode, navigate, notify, runDemoPreview, setScans, targetUrl, urlValidationError]);

  useEffect(() => {
    cancelledRef.current = false;
    void executeScan();
    return () => {
      cancelledRef.current = true;
    };
  }, [executeScan, runKey]);

  if (!targetUrl || urlValidationError) {
    return <Navigate to="/scanner" replace />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-3xl space-y-6 py-4"
    >
      {/* Demo Mode Transparency Notice */}
      {dataMode === 'demo' && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E11D2E]/45 bg-[#E11D2E]/10 p-4 text-xs text-white/85">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
          <div>
            <p className="font-semibold text-white">
              Demo Mode Active — Backend Not Connected
            </p>
            <p className="mt-0.5 text-white/70">
              Simulating the TestWeb scanning workflow to preview sample error results. Live website inspection requires FastAPI Live mode.
            </p>
          </div>
        </div>
      )}

      {scanError ? (
        <section className="rounded-2xl border border-[#E11D2E]/60 bg-[#161616] p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E11D2E]/50 bg-[#E11D2E]/15 text-[#E11D2E]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold text-white">
                Website Scan Could Not Complete
              </h2>
              <p className="mt-1 font-mono text-xs text-white/65 break-all">{targetUrl}</p>
              <p className="mt-3 text-sm text-white/80">{scanError}</p>
              <p className="mt-2 text-xs text-white/55">
                TestWeb never fabricates live scan results when the backend scanner is unreachable. You can retry the live scan or switch to clearly labeled Demo Mode to preview sample results.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRunKey((k) => k + 1)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] hover:bg-[#B91C1C]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Live Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDataMode('demo');
                    setRunKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#111111] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#E11D2E] hover:text-[#E11D2E]"
                >
                  <span>Preview in Demo Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/scanner')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-white/75 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Website Scanner</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="animate-red-glow relative overflow-hidden rounded-2xl border border-[#E11D2E]/55 bg-[#141414] p-6 sm:p-8">
          {/* Animated Red Sweep Overlay */}
          <div className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#E11D2E]/35 via-[#E11D2E]/10 to-transparent" />

          <div className="relative space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#E11D2E]/60 bg-[#E11D2E]/15 text-[#E11D2E]">
                  <Radar className="h-7 w-7 animate-spin" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#E11D2E]">
                    {dataMode === 'demo' ? 'Demo Mode Preview' : 'Live Website Scanner'}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                    Scanning Website for Errors...
                  </h2>
                  <p className="mt-0.5 truncate font-mono text-xs text-white/75">
                    {targetUrl}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-left sm:text-right">
                <span className="font-display text-3xl font-extrabold text-[#E11D2E] tabular-nums">
                  {progressPercent}%
                </span>
                <p className="text-[11px] text-white/55">Scan Progress</p>
              </div>
            </div>

            {/* Red Progress Bar */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-white/85">{stageMessage}</span>
                <span className="font-mono text-white/55">
                  Stage {Math.min(activeStageIndex + 1, SCAN_STAGES.length)} / {SCAN_STAGES.length}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: '5%' }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#E11D2E] shadow-[0_0_16px_rgba(225,29,46,0.85)]"
                />
              </div>
            </div>

            {/* Stage Checklist */}
            <div className="grid grid-cols-1 gap-2.5 pt-2">
              {SCAN_STAGES.map((stage, idx) => {
                const isDone = idx < activeStageIndex || progressPercent === 100;
                const isCurrent = idx === activeStageIndex && progressPercent < 100;

                return (
                  <div
                    key={stage.id}
                    className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition-all ${
                      isCurrent
                        ? 'border-[#E11D2E]/70 bg-[#E11D2E]/10'
                        : isDone
                          ? 'border-white/15 bg-[#111111]'
                          : 'border-white/5 bg-[#111111]/60 opacity-55'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-white" />
                      ) : isCurrent ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#E11D2E]" />
                      ) : (
                        <span className="block h-4 w-4 rounded-full border border-white/25" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          isCurrent ? 'text-[#E11D2E]' : 'text-white'
                        }`}
                      >
                        {stage.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/55">{stage.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </motion.div>
  );
};
