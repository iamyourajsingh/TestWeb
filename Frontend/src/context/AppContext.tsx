import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  DEFAULT_PROJECT_SETTINGS,
  DEFAULT_USER_PROFILE,
  DEMO_EXECUTION_RUNS,
  DEMO_PROJECTS,
  DEMO_REPORTS,
  DEMO_SCANS,
  DEMO_TEST_CASES,
  DEMO_VISUAL_COMPARISONS,
} from '../data/demoData';
import {
  getStoredApiBaseUrl,
  getStoredDataMode,
  getStoredTheme,
  setStoredApiBaseUrl,
  setStoredDataMode,
  setStoredTheme,
  STORAGE_KEYS,
} from '../services/apiConfig';
import {
  executionApi,
  projectsApi,
  reportsApi,
  scannerApi,
  testCasesApi,
  visualComparisonApi,
} from '../services/apiService';
import { getSupabaseClient, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  AuthSession,
  DataSourceMode,
  Project,
  ProjectSettings,
  ReportRecord,
  TestCase,
  TestExecutionRun,
  ThemePreference,
  ToastNotification,
  UserProfile,
  VisualComparisonItem,
  WebsiteScan,
} from '../types/testing';

const DEMO_AUTH_STORAGE_KEY = 'testweb_demo_session';
const LEGACY_AUTH_STORAGE_KEY = 'testweb_auth_session';

export type FeatureKey =
  | 'projects'
  | 'scanner'
  | 'testCases'
  | 'executions'
  | 'evidence'
  | 'reports';

export type FeatureSourceMap = Record<FeatureKey, 'fastapi' | 'mock' | 'unavailable'>;

interface AppContextValue {
  // Auth (Supabase Auth + explicit Demo Preview)
  authSession: AuthSession;
  authLoading: boolean;
  isSupabaseReady: boolean;
  passwordRecoveryPending: boolean;
  clearPasswordRecovery: () => void;
  login: (params: { email: string; password: string }) => Promise<void>;
  loginAsDemo: (email?: string, name?: string) => void;
  signup: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{ requiresEmailConfirmation: boolean }>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  logout: () => Promise<void>;

  // Configuration & Theme
  dataMode: DataSourceMode;
  setDataMode: (mode: DataSourceMode) => void;
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => void;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;

  // Profile & Settings
  userProfile: UserProfile;
  setUserProfile: (profile: UserProfile) => void;
  projectSettings: ProjectSettings;
  setProjectSettings: (settings: ProjectSettings) => void;

  // Notifications
  notifications: ToastNotification[];
  notify: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissNotification: (id: string) => void;

  // Shared Domain Data + Loading/Error States
  projects: Project[];
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  testCases: TestCase[];
  setTestCases: React.Dispatch<React.SetStateAction<TestCase[]>>;
  scans: WebsiteScan[];
  setScans: React.Dispatch<React.SetStateAction<WebsiteScan[]>>;
  executionRuns: TestExecutionRun[];
  setExecutionRuns: React.Dispatch<React.SetStateAction<TestExecutionRun[]>>;
  visualComparisons: VisualComparisonItem[];
  setVisualComparisons: React.Dispatch<React.SetStateAction<VisualComparisonItem[]>>;
  reports: ReportRecord[];
  setReports: React.Dispatch<React.SetStateAction<ReportRecord[]>>;

  featureSources: FeatureSourceMap;
  isLoadingData: boolean;
  dataError: string | null;
  refreshAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadDemoSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(DEMO_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.isDemoSession && parsed.isAuthenticated ? parsed : null;
  } catch {
    return null;
  }
}

function sessionToAuthState(session: Session): AuthSession {
  const email = session.user.email || '';
  const metaName =
    (session.user.user_metadata?.full_name as string | undefined) ||
    (session.user.user_metadata?.name as string | undefined);
  const fallbackName = email
    ? email
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .split(' ')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(' ')
    : 'TestWeb User';

  return {
    isAuthenticated: true,
    isDemoSession: false,
    user: {
      name: metaName?.trim() || fallbackName,
      email,
      role: 'Supabase Authenticated',
    },
  };
}

const UNAUTHENTICATED_SESSION: AuthSession = {
  isAuthenticated: false,
  isDemoSession: false,
  user: null,
};

const ALL_MOCK_SOURCES: FeatureSourceMap = {
  projects: 'mock',
  scanner: 'mock',
  testCases: 'mock',
  executions: 'mock',
  evidence: 'mock',
  reports: 'mock',
};

const ALL_UNAVAILABLE_SOURCES: FeatureSourceMap = {
  projects: 'unavailable',
  scanner: 'unavailable',
  testCases: 'unavailable',
  executions: 'unavailable',
  evidence: 'unavailable',
  reports: 'unavailable',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authSession, setAuthSession] = useState<AuthSession>(
    () => loadDemoSession() || UNAUTHENTICATED_SESSION
  );
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [passwordRecoveryPending, setPasswordRecoveryPending] = useState<boolean>(false);

  const [dataMode, setDataModeState] = useState<DataSourceMode>(() => getStoredDataMode());
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(() => getStoredApiBaseUrl());
  const [theme, setThemeState] = useState<ThemePreference>(() => getStoredTheme());

  const [userProfile, setUserProfileState] = useState<UserProfile>(() =>
    loadStoredJson(STORAGE_KEYS.USER_PROFILE, DEFAULT_USER_PROFILE)
  );
  const [projectSettings, setProjectSettingsState] = useState<ProjectSettings>(() =>
    loadStoredJson(STORAGE_KEYS.PROJECT_SETTINGS, DEFAULT_PROJECT_SETTINGS)
  );

  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  const [projects, setProjects] = useState<Project[]>(() =>
    dataMode === 'demo' ? DEMO_PROJECTS : []
  );
  const [testCases, setTestCases] = useState<TestCase[]>(() =>
    dataMode === 'demo' ? DEMO_TEST_CASES : []
  );
  const [scans, setScans] = useState<WebsiteScan[]>(() =>
    dataMode === 'demo' ? DEMO_SCANS : []
  );
  const [executionRuns, setExecutionRuns] = useState<TestExecutionRun[]>(() =>
    dataMode === 'demo' ? DEMO_EXECUTION_RUNS : []
  );
  const [visualComparisons, setVisualComparisons] = useState<VisualComparisonItem[]>(() =>
    dataMode === 'demo' ? DEMO_VISUAL_COMPARISONS : []
  );
  const [reports, setReports] = useState<ReportRecord[]>(() =>
    dataMode === 'demo' ? DEMO_REPORTS : []
  );

  const [featureSources, setFeatureSources] = useState<FeatureSourceMap>(() =>
    dataMode === 'demo' ? ALL_MOCK_SOURCES : ALL_UNAVAILABLE_SOURCES
  );
  const [isLoadingData, setIsLoadingData] = useState<boolean>(dataMode === 'live');
  const [dataError, setDataError] = useState<string | null>(null);

  const isDemoSessionRef = useRef<boolean>(authSession.isDemoSession);
  useEffect(() => {
    isDemoSessionRef.current = authSession.isDemoSession;
  }, [authSession.isDemoSession]);

  // Clean up any legacy manual auth storage keys
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
      sessionStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setUserProfile = useCallback((profile: UserProfile) => {
    setUserProfileState(profile);
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
    } catch {
      // Ignore storage failures
    }
  }, []);

  const applySupabaseSession = useCallback(
    (session: Session | null) => {
      if (session) {
        const nextAuth = sessionToAuthState(session);
        setAuthSession(nextAuth);
        try {
          sessionStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
        } catch {
          // Ignore
        }
        if (nextAuth.user) {
          setUserProfile({
            ...DEFAULT_USER_PROFILE,
            name: nextAuth.user.name,
            email: nextAuth.user.email,
            role: nextAuth.user.role,
          });
        }
      } else if (!isDemoSessionRef.current) {
        setAuthSession(UNAUTHENTICATED_SESSION);
      }
    },
    [setUserProfile]
  );

  // Restore & listen to Supabase Auth session across page refreshes
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        applySupabaseSession(data.session);
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryPending(true);
      }
      if (event === 'SIGNED_OUT') {
        setPasswordRecoveryPending(false);
        try {
          sessionStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
        } catch {
          // Ignore
        }
        setAuthSession(UNAUTHENTICATED_SESSION);
        return;
      }
      applySupabaseSession(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applySupabaseSession]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldDark = theme === 'dark' || (theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    setStoredTheme(next);
  }, []);

  const setApiBaseUrl = useCallback((url: string) => {
    setApiBaseUrlState(url);
    setStoredApiBaseUrl(url);
  }, []);

  const setProjectSettings = useCallback((settings: ProjectSettings) => {
    setProjectSettingsState(settings);
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECT_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage failures
    }
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastNotification, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        dismissNotification(id);
      }, 4500);
    },
    [dismissNotification]
  );

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryPending(false);
  }, []);

  const loginAsDemo = useCallback(
    (email?: string, name?: string) => {
      const displayName =
        name?.trim() ||
        (email ? email.split('@')[0].replace(/[._]/g, ' ') : DEFAULT_USER_PROFILE.name);
      const formattedName = displayName
        .split(' ')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(' ');
      const resolvedEmail = email?.trim() || DEFAULT_USER_PROFILE.email;

      const session: AuthSession = {
        isAuthenticated: true,
        isDemoSession: true,
        user: {
          name: formattedName,
          email: resolvedEmail,
          role: 'Local Demo Preview',
        },
      };
      setAuthSession(session);
      try {
        sessionStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage errors
      }
      setUserProfile({
        ...userProfile,
        name: formattedName,
        email: resolvedEmail,
        role: 'Local Demo Preview',
      });
      setDataModeState('demo');
      setStoredDataMode('demo');
    },
    [setUserProfile, userProfile]
  );

  const login = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      const client = getSupabaseClient();
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        throw new Error(error.message);
      }
      if (data.session) {
        applySupabaseSession(data.session);
      }
    },
    [applySupabaseSession]
  );

  const signup = useCallback(
    async ({
      name,
      email,
      password,
    }: {
      name: string;
      email: string;
      password: string;
    }): Promise<{ requiresEmailConfirmation: boolean }> => {
      const client = getSupabaseClient();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) {
        throw new Error(error.message);
      }
      if (data.session) {
        applySupabaseSession(data.session);
        return { requiresEmailConfirmation: false };
      }
      return { requiresEmailConfirmation: true };
    },
    [applySupabaseSession]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = getSupabaseClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
    setPasswordRecoveryPending(false);
  }, []);

  const logout = useCallback(async () => {
    if (supabase && !isDemoSessionRef.current) {
      await supabase.auth.signOut();
    }
    setPasswordRecoveryPending(false);
    setAuthSession(UNAUTHENTICATED_SESSION);
    setUserProfileState(DEFAULT_USER_PROFILE);
    try {
      sessionStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    } catch {
      // Ignore storage errors
    }
    notify({ title: 'Logged out successfully', variant: 'info' });
  }, [notify]);

  const refreshAllData = useCallback(async () => {
    if (dataMode === 'demo') {
      setIsLoadingData(true);
      setDataError(null);
      window.setTimeout(() => {
        setProjects(DEMO_PROJECTS);
        setTestCases(DEMO_TEST_CASES);
        setScans(DEMO_SCANS);
        setExecutionRuns(DEMO_EXECUTION_RUNS);
        setVisualComparisons(DEMO_VISUAL_COMPARISONS);
        setReports(DEMO_REPORTS);
        setFeatureSources(ALL_MOCK_SOURCES);
        setIsLoadingData(false);
      }, 180);
      return;
    }

    setIsLoadingData(true);
    setDataError(null);

    try {
      const projRes = await projectsApi.list();
      setProjects(projRes.data);

      const [tcRes, scanRes, execRes, visRes, repRes] = await Promise.allSettled([
        testCasesApi.list(),
        scannerApi.getScans(),
        executionApi.getRuns(),
        visualComparisonApi.list(),
        reportsApi.list(),
      ]);

      const failures = [
        ['test cases', tcRes],
        ['website scans', scanRes],
        ['test runs', execRes],
        ['visual evidence', visRes],
        ['reports', repRes],
      ].filter((entry) => entry[1].status === 'rejected') as Array<
        [string, PromiseRejectedResult]
      >;
      const nextSources: FeatureSourceMap = {
        projects: 'fastapi',
        scanner: scanRes.status === 'fulfilled' ? 'fastapi' : 'unavailable',
        testCases: tcRes.status === 'fulfilled' ? 'fastapi' : 'unavailable',
        executions: execRes.status === 'fulfilled' ? 'fastapi' : 'unavailable',
        evidence: 'unavailable',
        reports: repRes.status === 'fulfilled' ? 'fastapi' : 'unavailable',
      };

      setFeatureSources(nextSources);
      setTestCases(tcRes.status === 'fulfilled' ? tcRes.value.data : []);
      setScans(scanRes.status === 'fulfilled' ? scanRes.value.data : []);
      setExecutionRuns(execRes.status === 'fulfilled' ? execRes.value.data : []);
      setVisualComparisons(
        visRes.status === 'fulfilled' ? visRes.value.data : []
      );
      setReports(repRes.status === 'fulfilled' ? repRes.value.data : []);
      if (failures.length > 0) {
        setDataError(
          failures
            .map(([feature, result]) => `${feature}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`)
            .join(' · ')
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to connect to FastAPI backend at /api/projects/.';
      setDataError(message);
      setProjects([]);
      setTestCases([]);
      setScans([]);
      setExecutionRuns([]);
      setVisualComparisons([]);
      setReports([]);
      setFeatureSources(ALL_UNAVAILABLE_SOURCES);
    } finally {
      setIsLoadingData(false);
    }
  }, [dataMode]);

  const setDataMode = useCallback((mode: DataSourceMode) => {
    setDataModeState(mode);
    setStoredDataMode(mode);
  }, []);

  useEffect(() => {
    void refreshAllData();
  }, [dataMode, refreshAllData]);

  return (
    <AppContext.Provider
      value={{
        authSession,
        authLoading,
        isSupabaseReady: isSupabaseConfigured,
        passwordRecoveryPending,
        clearPasswordRecovery,
        login,
        loginAsDemo,
        signup,
        requestPasswordReset,
        updatePassword,
        logout,
        dataMode,
        setDataMode,
        apiBaseUrl,
        setApiBaseUrl,
        theme,
        setTheme,
        userProfile,
        setUserProfile,
        projectSettings,
        setProjectSettings,
        notifications,
        notify,
        dismissNotification,
        projects,
        setProjects,
        testCases,
        setTestCases,
        scans,
        setScans,
        executionRuns,
        setExecutionRuns,
        visualComparisons,
        setVisualComparisons,
        reports,
        setReports,
        featureSources,
        isLoadingData,
        dataError,
        refreshAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
