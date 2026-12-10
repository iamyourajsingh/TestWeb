import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { WebsiteScannerPage } from './pages/WebsiteScannerPage';
import { ScanningProgressPage } from './pages/ScanningProgressPage';
import { ScanResultsPage } from './pages/ScanResultsPage';
import { TestCasesPage } from './pages/TestCasesPage';
import { TestExecutionPage } from './pages/TestExecutionPage';
import { RegressionAnalysisPage } from './pages/RegressionAnalysisPage';
import { VisualComparisonPage } from './pages/VisualComparisonPage';
import { ReportsPage } from './pages/ReportsPage';
import { ReportDetailPage } from './pages/ReportDetailPage';

const SessionLoadingScreen: React.FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-[#111111] text-white">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#E11D2E] border-t-transparent" />
    <p className="mt-3 font-mono text-xs tracking-wider text-white/65 uppercase">
      Verifying TestWeb Session...
    </p>
  </div>
);

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authSession, authLoading, passwordRecoveryPending } = useApp();
  if (authLoading) {
    return <SessionLoadingScreen />;
  }
  if (passwordRecoveryPending) {
    return <Navigate to="/reset-password" replace />;
  }
  if (!authSession.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const RedirectIfAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authSession, authLoading, passwordRecoveryPending } = useApp();
  if (authLoading) {
    return <SessionLoadingScreen />;
  }
  if (passwordRecoveryPending) {
    return <Navigate to="/reset-password" replace />;
  }
  if (authSession.isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Separate Public & Authentication Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route
            path="/login"
            element={
              <RedirectIfAuth>
                <LoginPage />
              </RedirectIfAuth>
            }
          />
          <Route
            path="/signup"
            element={
              <RedirectIfAuth>
                <SignupPage />
              </RedirectIfAuth>
            }
          />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Authenticated Dashboard Workspace */}
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/add-website" element={<Navigate to="/scanner" replace />} />
            <Route path="/scanner" element={<WebsiteScannerPage />} />
            <Route path="/scanning" element={<ScanningProgressPage />} />
            <Route path="/scans/:scanId" element={<ScanResultsPage />} />
            <Route path="/test-cases" element={<TestCasesPage />} />
            <Route path="/execution" element={<TestExecutionPage />} />
            <Route path="/results" element={<VisualComparisonPage />} />
            <Route path="/visual-comparison" element={<VisualComparisonPage />} />
            <Route path="/regression" element={<RegressionAnalysisPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/reports/:reportId" element={<ReportDetailPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
