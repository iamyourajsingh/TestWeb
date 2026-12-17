import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileBarChart2,
  FileSearch,
  FolderKanban,
  Globe,
  Info,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Play,
  Radar,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../ui/BrandLogo';
import { SafeImage } from '../ui/SafeImage';
import { Modal } from '../ui/Modal';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/scanner', label: 'Website Scanner', icon: Globe },
  { to: '/test-cases', label: 'Test Cases', icon: ListChecks },
  { to: '/execution', label: 'Run Tests', icon: Play },
  { to: '/results', label: 'Test Results', icon: FileSearch },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/projects': 'My Projects',
  '/scanner': 'Website Scanner',
  '/scanning': 'Scanning Website',
  '/test-cases': 'Test Cases',
  '/execution': 'Run Tests',
  '/results': 'Test Results & Evidence',
  '/visual-comparison': 'Test Results & Evidence',
  '/regression': 'Regression Comparison',
  '/reports': 'Reports',
};

export const AppShell: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const {
    authSession,
    dataMode,
    setDataMode,
    userProfile,
    notifications,
    dismissNotification,
    dataError,
    refreshAllData,
    featureSources,
    logout,
  } = useApp();

  const currentTitle = location.pathname.startsWith('/reports/')
    ? 'Detailed Report'
    : location.pathname.startsWith('/scans/')
      ? 'Scan Results'
      : ROUTE_TITLES[location.pathname] || 'TestWeb';

  useEffect(() => {
    document.title = `${currentTitle} | TestWeb`;
  }, [currentTitle]);

  const displayName = authSession.user?.name || userProfile.name || 'Workspace User';
  const displayEmail = authSession.user?.email || userProfile.email || '';

  const requestLogout = () => {
    setSidebarOpen(false);
    setLogoutModalOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutModalOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderNavLinks = (onSelect?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onSelect}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'border border-[#E11D2E]/50 bg-[#E11D2E] text-white shadow-[0_0_20px_rgba(225,29,46,0.35)]'
                      : 'border border-transparent text-white/70 hover:translate-x-1 hover:border-[#E11D2E]/30 hover:bg-[#1A1A1A] hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            </li>
          );
        })}

        <li className="pt-2 mt-2 border-t border-white/10">
          <button
            type="button"
            onClick={requestLogout}
            className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-sm font-medium text-white/75 transition-all duration-200 hover:translate-x-1 hover:border-[#E11D2E]/50 hover:bg-[#E11D2E]/15 hover:text-[#E11D2E] hover:shadow-[0_0_18px_rgba(225,29,46,0.2)] whitespace-nowrap"
          >
            <LogOut className="h-4 w-4 shrink-0 text-[#E11D2E] transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:scale-110" />
            <span>Logout</span>
          </button>
        </li>
      </ul>
    </nav>
  );

  const renderUserCard = () => (
    <div className="border-t border-white/10 p-4 space-y-2.5">
      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#131313] p-2.5">
        <SafeImage
          src={userProfile.avatarUrl}
          alt={displayName}
          className="h-9 w-9 shrink-0 rounded-full border border-[#E11D2E]/50 object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-white">{displayName}</p>
          {displayEmail && (
            <p className="truncate text-[11px] text-white/60">{displayEmail}</p>
          )}
          <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-wider text-[#E11D2E]">
            {authSession.isDemoSession ? 'Local Demo Preview' : 'Supabase Auth'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-[11px] text-white/55">
        <Link to="/" className="hover:text-[#E11D2E] transition-colors">
          Public Home
        </Link>
        <span className="text-white/40">
          {dataMode === 'live' ? 'FastAPI Live' : 'Sample Data'}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#111111] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-white/10 bg-[#0A0A0A]">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/dashboard" className="transition-opacity hover:opacity-90">
            <BrandLogo size="sm" />
          </Link>
        </div>

        {renderNavLinks()}
        {renderUserCard()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/80"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#0A0A0A] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
                <BrandLogo size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-white/65 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            {renderUserCard()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#111111]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#111111]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-white/75 hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-semibold text-white/50 sm:inline whitespace-nowrap">
                TestWeb
              </span>
              <span className="hidden text-[#E11D2E] sm:inline">/</span>
              <h1 className="font-display text-base font-semibold text-white truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center rounded-xl border border-white/15 bg-[#181818] p-0.5">
              <button
                type="button"
                onClick={() => setDataMode('demo')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  dataMode === 'demo'
                    ? 'bg-white text-[#111111] font-semibold'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Sample Data
              </button>
              <button
                type="button"
                onClick={() => setDataMode('live')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  dataMode === 'live'
                    ? 'bg-[#E11D2E] text-white font-semibold'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                FastAPI Live
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/scanner')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#161616] px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
            >
              <Radar className="h-3.5 w-3.5" />
              <span>Scan Website</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/execution')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Tests</span>
            </button>
          </div>
        </header>

        {/* Data Source Transparency Bar */}
        {dataMode === 'demo' ? (
          <div className="border-b border-white/10 bg-[#151515] px-4 py-2 text-xs text-white/70 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />
                <span>
                  <strong className="text-white">Sample Workspace Mode:</strong> Displaying sample preview data. Connect your FastAPI backend on{' '}
                  <code className="font-mono text-white">/api/projects/</code> for live test persistence.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDataMode('live')}
                className="font-semibold text-[#E11D2E] hover:underline whitespace-nowrap"
              >
                Connect FastAPI
              </button>
            </div>
          </div>
        ) : dataError ? (
          <div className="border-b border-[#E11D2E]/50 bg-[#E11D2E]/15 px-4 py-2 text-xs text-white sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-[#E11D2E]">Backend Unreachable:</strong> {dataError}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void refreshAllData()}
                  className="font-semibold underline underline-offset-2 whitespace-nowrap"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setDataMode('demo')}
                  className="font-semibold text-[#E11D2E] underline underline-offset-2 whitespace-nowrap"
                >
                  Switch to Sample Data
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-b border-white/15 bg-[#151515] px-4 py-1.5 text-xs text-white/80 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-white">FastAPI Live:</strong> Synced via{' '}
                <code className="font-mono text-[#E11D2E]">/api/projects/</code>. Features without backend support are shown as unavailable in Live mode.
              </span>
              <span className="font-mono text-[11px] text-white/60">
                Projects: {featureSources.projects.toUpperCase()} · Executions: {featureSources.executions.toUpperCase()}
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Confirm Logout"
        subtitle="Your active session will be cleared and you will return to the Home page."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-[#E11D2E]/35 bg-[#E11D2E]/10 p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
            <div className="min-w-0 text-xs leading-relaxed text-white/85">
              <p className="font-semibold text-white">
                Signing out of {displayName}
              </p>
              {displayEmail && (
                <p className="mt-0.5 truncate text-white/65">{displayEmail}</p>
              )}
              <p className="mt-1.5 text-white/70">
                Any unsaved form edits will be discarded. You can log back in anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLogoutModalOpen(false)}
              className="rounded-xl border border-white/20 bg-[#111111] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmLogout}
              className="group inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.45)] transition-all hover:bg-[#B91C1C]"
            >
              <LogOut className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Yes, Logout</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {notifications.map((toast) => {
          const isError = toast.variant === 'error' || toast.variant === 'warning';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-[#161616] p-4 shadow-xl ${
                isError ? 'border-[#E11D2E]/60' : 'border-white/20'
              }`}
            >
              {isError ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">{toast.title}</p>
                {toast.message && (
                  <p className="mt-0.5 text-xs text-white/65">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
