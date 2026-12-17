import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  FormInput,
  Globe,
  ImageOff,
  Link2Off,
  Network,
  Radar,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { validateWebsiteUrl } from '../utils/urlValidation';

const CHECK_CATEGORIES = [
  { label: 'Public website URL and HTTP/HTTPS validation', icon: Globe },
  { label: 'Website DNS resolution', icon: Network },
  { label: 'Page response status codes', icon: ShieldAlert },
  { label: 'Same-origin page discovery (up to 10 pages)', icon: Radar },
  { label: 'Internal link discovery', icon: Link2Off },
  { label: 'Button discovery', icon: Terminal },
  { label: 'Form discovery', icon: FormInput },
  { label: 'Input, textarea, and select discovery', icon: FileCode2 },
  { label: 'Page title capture', icon: AlertTriangle },
  { label: 'Failed page reporting', icon: ImageOff },
];

export const WebsiteScannerPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as { url?: string } | null;
  const { dataMode, scans } = useApp();

  const [urlInput, setUrlInput] = useState(routeState?.url || '');
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    if (routeState?.url) {
      setUrlInput(routeState.url);
    }
  }, [routeState]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateWebsiteUrl(urlInput);
    if (error) {
      setUrlError(error);
      return;
    }
    setUrlError(null);
    const trimmed = urlInput.trim();
    navigate(`/scanning?url=${encodeURIComponent(trimmed)}`, {
      state: { url: trimmed },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-4xl space-y-8 py-4"
    >
      {/* Focused Scanner Header */}
      <div className="text-center space-y-3">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/45 bg-[#E11D2E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#E11D2E]">
          <Radar className="h-3.5 w-3.5 animate-pulse" />
          <span>Universal Website Error Detection</span>
        </div>

        <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
          TestWeb Website Scanner
        </h2>
        <p className="mx-auto max-w-xl text-sm text-white/70 sm:text-base">
          Scan your website. Detect errors. Improve performance.
        </p>
      </div>

      {/* Scanner Input Card — ONLY Website URL input + Scan My Website button */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="animate-red-glow relative overflow-hidden rounded-2xl border border-[#E11D2E]/50 bg-gradient-to-br from-[#161616] via-[#121212] to-[#1D0B0E] p-6 sm:p-8"
      >
        <div className="space-y-4">
          <label
            htmlFor="website-scanner-url"
            className="block text-xs font-semibold uppercase tracking-wider text-white/80"
          >
            Website URL
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-black/50" />
              <input
                id="website-scanner-url"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://example.com"
                autoComplete="url"
                className="w-full rounded-xl border border-white/25 bg-white py-3.5 pr-4 pl-11 font-mono text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,46,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B91C1C] hover:shadow-[0_0_32px_rgba(225,29,46,0.75)] whitespace-nowrap shrink-0"
            >
              <Radar className="h-4 w-4" />
              <span>Scan My Website</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {urlError ? (
            <p className="text-xs font-medium text-[#E11D2E]">{urlError}</p>
          ) : (
            <p className="text-xs text-white/50">
              Example: <span className="font-mono text-white/75">https://example.com</span> · Public HTTP and HTTPS websites only.
            </p>
          )}
        </div>

        {dataMode === 'demo' && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 bg-[#111111]/80 px-3.5 py-2.5 text-xs text-white/70">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />
            <span>
              <strong className="text-white">Demo Mode Active:</strong> Scanning previews the animated workflow with clearly labeled sample diagnostics. Switch to{' '}
              <strong className="text-[#E11D2E]">FastAPI Live</strong> in the header to scan real websites through <code className="font-mono text-white">POST /api/projects/{'{project_id}'}/scan</code>.
            </span>
          </div>
        )}
      </form>

      {/* Automated Checks Coverage */}
      <section className="rounded-2xl border border-white/10 bg-[#161616] p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              What TestWeb Checks Automatically
            </h3>
            <p className="mt-0.5 text-xs text-white/55">
              The backend discovers public pages and page controls, and reports page fetch failures.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CHECK_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#111111] px-3.5 py-2.5 text-xs text-white/85"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#E11D2E]" />
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Scan Results Quick Jump */}
      {scans.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-[#161616] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-white">
              Recent Website Scans
            </h3>
            <span className="text-xs text-white/50">{scans.length} recorded</span>
          </div>
          <div className="mt-3 divide-y divide-white/10">
            {scans.slice(0, 3).map((scan) => (
              <div
                key={scan.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-white">
                    {scan.url}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/55">
                    {scan.pagesDiscovered.length} pages ·{' '}
                    <span className={scan.failedChecksCount > 0 ? 'text-[#E11D2E] font-semibold' : ''}>
                      {scan.failedChecksCount} failed checks
                    </span>{' '}
                    · {scan.isSampleData ? 'Demo Sample' : 'Live Backend'}
                  </p>
                </div>
                <Link
                  to={`/scans/${encodeURIComponent(scan.id)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
                >
                  <span>View Scan Results</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
