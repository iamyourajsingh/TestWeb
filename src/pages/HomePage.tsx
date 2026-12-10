import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Columns2,
  FileBarChart2,
  GitCompareArrows,
  Globe,
  Menu,
  Play,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { FuturisticBackdrop } from '../components/ui/AnimatedEffects';

type PreviewTab = 'workflow' | 'visual' | 'scanner';

const WORKFLOW_NODES = [
  {
    step: '01',
    title: 'Scan Target Website URL',
    detail: 'Crawl pages, links, buttons & forms',
    icon: Globe,
  },
  {
    step: '02',
    title: 'Execute Browser Suites',
    detail: 'Automated Playwright website test runs',
    icon: Play,
  },
  {
    step: '03',
    title: 'Detect Regressions',
    detail: 'Isolate new failures & visual shifts',
    icon: GitCompareArrows,
  },
  {
    step: '04',
    title: 'Export PDF Audit',
    detail: 'Share errors, screenshots & fixes',
    icon: FileBarChart2,
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { authSession } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('workflow');

  useEffect(() => {
    document.title = 'TestWeb – Universal Website Regression Testing Framework';
  }, []);

  const handleStartTesting = () => {
    if (authSession.isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="relative min-h-screen overflow-x-hidden bg-[#111111] text-white">
      <FuturisticBackdrop />

      {/* Header Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111111]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-white/75"
            aria-label="Main navigation"
          >
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="transition-colors hover:text-[#E11D2E] whitespace-nowrap shrink-0"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="transition-colors hover:text-[#E11D2E] whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="transition-colors hover:text-[#E11D2E] whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="transition-colors hover:text-[#E11D2E] whitespace-nowrap shrink-0"
            >
              About
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {authSession.isAuthenticated ? (
              <Link
                to="/dashboard"
                className="hidden md:inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden md:inline-flex items-center rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="hidden md:inline-flex items-center rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
                >
                  Sign Up
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg p-2 text-white/80 hover:bg-white/10 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#111111] px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-2 text-sm font-medium">
              <button
                type="button"
                onClick={() => scrollToSection('top')}
                className="rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/5 hover:text-[#E11D2E]"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/5 hover:text-[#E11D2E]"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/5 hover:text-[#E11D2E]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/5 hover:text-[#E11D2E]"
              >
                About
              </button>
              {authSession.isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2.5 text-center text-xs font-semibold text-white"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-center text-xs font-semibold text-white"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-[#E11D2E] px-4 py-2.5 text-center text-xs font-semibold text-white"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative border-b border-white/10">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/40 bg-[#E11D2E]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#E11D2E] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Universal Website Regression Testing Framework</span>
              </div>

              <h1 className="mt-5 font-display text-[clamp(2.25rem,4.3vw,3.75rem)] font-extrabold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
                TEST SMARTER.{' '}
                <span className="text-[#E11D2E]">BUILD BETTER WEBSITES.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                TestWeb protects your websites and web applications from silent breakages—automatically discovering pages, checking links, forms, and buttons, detecting visual diffs, and generating actionable PDF reports.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartTesting}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#E11D2E] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(225,29,46,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B91C1C] hover:shadow-[0_0_36px_rgba(225,29,46,0.75)] whitespace-nowrap"
                >
                  <span>Start Testing</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#161616] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
                >
                  Explore Features
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/55">
                <span>Website Page Discovery</span>
                <span className="text-[#E11D2E]" aria-hidden="true">•</span>
                <span>Link &amp; Form Checks</span>
                <span className="text-[#E11D2E]" aria-hidden="true">•</span>
                <span>Visual Diff Guard</span>
                <span className="text-[#E11D2E]" aria-hidden="true">•</span>
                <span>One-Click PDF Reports</span>
              </div>
            </motion.div>

            {/* Animated Futuristic Workflow Illustration Card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="animate-red-glow relative overflow-hidden rounded-2xl border border-[#E11D2E]/40 bg-[#151515] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E11D2E]" />
                    <span className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                      TestWeb Engine Preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111111] p-1">
                    {(
                      [
                        { id: 'workflow', label: 'Workflow' },
                        { id: 'visual', label: 'Visual Diff' },
                        { id: 'scanner', label: 'Site Scan' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          previewTab === tab.id
                            ? 'bg-[#E11D2E] text-white'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {previewTab === 'workflow' && (
                  <div className="mt-5 space-y-3">
                    {WORKFLOW_NODES.map((node, index) => {
                      const Icon = node.icon;
                      return (
                        <motion.div
                          key={node.step}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.35, delay: 0.15 + index * 0.09 }}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111111] px-4 py-3 transition-colors hover:border-[#E11D2E]/60"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E11D2E]/40 bg-[#E11D2E]/15 text-[#E11D2E]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                <span className="mr-2 font-mono text-xs text-[#E11D2E]">
                                  {node.step}
                                </span>
                                {node.title}
                              </p>
                              <p className="text-xs text-white/55 truncate">{node.detail}</p>
                            </div>
                          </div>
                          <motion.span
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              delay: index * 0.4,
                            }}
                            className="h-2 w-2 shrink-0 rounded-full bg-[#E11D2E]"
                          />
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {previewTab === 'visual' && (
                  <div className="mt-5 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/15 bg-[#111111] p-3">
                        <p className="mb-2 text-[11px] font-medium text-white/60">
                          Baseline Capture
                        </p>
                        <div className="space-y-2 rounded-lg border border-white/10 bg-[#181818] p-3">
                          <div className="h-2.5 w-2/3 rounded bg-white/25" />
                          <div className="h-8 rounded bg-white/10" />
                          <div className="h-7 w-full rounded bg-white text-center text-[11px] font-bold leading-7 text-[#111111]">
                            Pay Now
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#E11D2E]/60 bg-[#111111] p-3">
                        <div className="mb-2 flex items-center justify-between text-[11px]">
                          <span className="font-medium text-white/60">Current Build</span>
                          <span className="font-mono font-semibold text-[#E11D2E] tabular-nums">
                            14.8% diff
                          </span>
                        </div>
                        <div className="space-y-2 rounded-lg border border-white/10 bg-[#181818] p-3">
                          <div className="h-2.5 w-2/3 rounded bg-white/25" />
                          <div className="h-8 rounded bg-white/10" />
                          <div className="h-7 w-full rounded border border-[#E11D2E] bg-[#E11D2E]/25 text-center text-[11px] font-bold leading-7 text-[#E11D2E]">
                            Shifted CTA
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-[#E11D2E]/30 bg-[#E11D2E]/10 px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 text-white">
                        <ShieldAlert className="h-4 w-4 text-[#E11D2E]" />
                        <span>Pixel drift detected above 2.0% threshold</span>
                      </span>
                      <span className="font-mono font-semibold text-[#E11D2E]">FLAGGED</span>
                    </div>
                  </div>
                )}

                {previewTab === 'scanner' && (
                  <div className="mt-5 space-y-3">
                    <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-white">
                          Discovered Website Elements
                        </span>
                        <span className="font-mono text-[#E11D2E]">HTTP 200 OK</span>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-white/15 bg-[#161616] p-3">
                          <p className="text-xs font-semibold text-white">/checkout · Forms &amp; CTAs</p>
                          <p className="mt-1 text-[11px] text-white/60">
                            2 forms · 4 buttons · 6 links verified
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#E11D2E]/45 bg-[#161616] p-3">
                          <p className="text-xs font-semibold text-white">/pricing · Promo Toggle</p>
                          <p className="mt-1 text-[11px] text-[#E11D2E]">
                            Regression assertion flagged
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111111] px-4 py-2.5 text-xs text-white/75">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-white" />
                        <span>https://store.scalesync.example.com · 4 pages mapped</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#E11D2E]">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
            Three clear stages from target URL to verified release
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
            Engineered for immediate clarity—paste a URL, trigger automated runs, and review highlighted regressions without noise.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Scan Your Website',
              desc: 'Enter your HTTP or HTTPS website URL in the TestWeb Website Scanner. TestWeb crawls pages, links, forms, console logs, and assets automatically.',
            },
            {
              step: '02',
              title: 'Execute Regression Suites',
              desc: 'Trigger full-suite or individual automated flows with real-time execution logs, progress tracking, and failure capture.',
            },
            {
              step: '03',
              title: 'Inspect & Export Reports',
              desc: 'Compare previous and current runs side by side, review visual diffs, and download structured PDF reports.',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              className="group rounded-2xl border border-white/10 bg-[#161616] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#E11D2E]/60 hover:shadow-[0_0_28px_rgba(225,29,46,0.16)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E11D2E]/50 bg-[#E11D2E]/15 font-mono text-xs font-bold text-[#E11D2E]">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Feature Cards */}
      <section
        id="features"
        className="relative border-y border-white/10 bg-[#0C0C0C] py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#E11D2E]">
              Core Capabilities
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Built to catch every regression before production
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Globe,
                title: 'Website Discovery Scanner',
                desc: 'Crawl target URLs to uncover active pages, links, interactive buttons, and forms—converting discovered controls into test cases in one click.',
                wide: true,
              },
              {
                icon: Play,
                title: 'Automated Test Execution',
                desc: 'Run full regression suites or single scenarios with live execution telemetry, duration tracking, and error diagnostics.',
              },
              {
                icon: GitCompareArrows,
                title: 'Regression Comparison',
                desc: 'Pinpoint newly broken checks, fixed failures, persistent bugs, and unchanged coverage between any two builds.',
              },
              {
                icon: Columns2,
                title: 'Visual Diff Inspector',
                desc: 'Compare baseline and current screenshots with interactive split sliders and highlighted bounding regions.',
              },
              {
                icon: Globe,
                title: 'Link, Button & Form Checks',
                desc: 'Automatically inspect discovered navigation links, interactive buttons, and submission forms across every website route.',
              },
              {
                icon: FileBarChart2,
                title: 'Detailed PDF Reports',
                desc: 'Inspect full failure summaries, stack errors, screenshots, and recommendations—then export clean PDF reports instantly.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className={`group rounded-2xl border border-white/10 bg-[#161616] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#E11D2E]/65 hover:shadow-[0_0_28px_rgba(225,29,46,0.18)] ${
                    feat.wide ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E11D2E]/40 bg-[#E11D2E]/15 text-[#E11D2E] transition-colors group-hover:bg-[#E11D2E] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    {feat.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* About & CTA */}
      <section id="about" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="animate-red-glow rounded-2xl border border-[#E11D2E]/50 bg-gradient-to-br from-[#1A1112] via-[#111111] to-[#26090D] p-8 sm:p-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#E11D2E]">
                About TestWeb
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
                Test Smarter. Build Better Websites.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
                TestWeb separates clean visual clarity from backend complexity. Use the built-in Demo Workspace to evaluate website scanning and regression workflows immediately, or switch to FastAPI Live mode to connect your Playwright backend at any time.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,46,0.5)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
              >
                <span>Create Account</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-white/25 bg-[#111111] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/10 bg-[#0A0A0A] py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <BrandLogo size="sm" />
            <p className="mt-2 text-xs text-white/55">
              TestWeb – Universal Website Regression Testing Framework · Test Smarter. Build Better Websites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-white/65">
            <button type="button" onClick={() => scrollToSection('top')} className="hover:text-[#E11D2E]">
              Home
            </button>
            <button type="button" onClick={() => scrollToSection('features')} className="hover:text-[#E11D2E]">
              Features
            </button>
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#E11D2E]">
              How It Works
            </button>
            <button type="button" onClick={() => scrollToSection('about')} className="hover:text-[#E11D2E]">
              About
            </button>
            <Link to="/login" className="hover:text-[#E11D2E]">
              Login
            </Link>
            <Link to="/signup" className="hover:text-[#E11D2E]">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
