import { apiRequest } from './apiClient';
import {
  ApiResponse,
  EnvironmentType,
  Project,
  ProjectStatus,
  RegressionComparison,
  ReportRecord,
  TestCase,
  TestExecutionRun,
  TestPriority,
  TestStatus,
  VisualComparisonItem,
  WebsiteScan,
} from '../types/testing';

// Flexible FastAPI Project DTO normalizer (handles snake_case or camelCase)
interface RawFastApiProject {
  id?: string | number;
  project_id?: string | number;
  name: string;
  description?: string;
  environment?: EnvironmentType;
  status?: ProjectStatus;
  base_url?: string;
  baseUrl?: string;
  url?: string;
  test_count?: number;
  testCount?: number;
  last_run_at?: string | null;
  lastRunAt?: string | null;
  pass_rate?: number;
  passRate?: number;
  created_at?: string;
  createdAt?: string;
}

function normalizeProject(raw: RawFastApiProject): Project {
  const resolvedId = raw.project_id ?? raw.id ?? '';
  return {
    id: String(resolvedId),
    name: raw.name,
    description: raw.description || '',
    platform: 'Website',
    environment: raw.environment || 'Production',
    status: raw.status || 'Active',
    baseUrl: raw.base_url || raw.baseUrl || raw.url || '',
    testCount: raw.test_count ?? raw.testCount ?? 0,
    lastRunAt: raw.last_run_at ?? raw.lastRunAt ?? null,
    passRate: raw.pass_rate ?? raw.passRate ?? 0,
    createdAt: raw.created_at || raw.createdAt || new Date().toISOString(),
  };
}

// 1. Projects API (FastAPI + SQLite REST Endpoints)
export const projectsApi = {
  async list(): Promise<ApiResponse<Project[]>> {
    const rawList = await apiRequest<RawFastApiProject[]>('/api/projects/', {
      method: 'GET',
    });
    return {
      data: Array.isArray(rawList) ? rawList.map(normalizeProject) : [],
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async getById(projectId: string): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawFastApiProject>(
      `/api/projects/${encodeURIComponent(projectId)}`,
      { method: 'GET' }
    );
    return {
      data: normalizeProject(raw),
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async create(payload: {
    name: string;
    description: string;
    environment?: EnvironmentType;
    status?: ProjectStatus;
    baseUrl: string;
  }): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawFastApiProject>('/api/projects/', {
      method: 'POST',
      data: {
        name: payload.name,
        description: payload.description,
        platform: 'Website',
        environment: payload.environment || 'Production',
        status: payload.status || 'Active',
        base_url: payload.baseUrl,
        baseUrl: payload.baseUrl,
      },
    });
    return {
      data: normalizeProject(raw),
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async update(
    projectId: string,
    payload: Partial<Pick<Project, 'name' | 'description' | 'environment' | 'status' | 'baseUrl'>>
  ): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawFastApiProject>(
      `/api/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        data: {
          ...payload,
          platform: 'Website',
          ...(payload.baseUrl ? { base_url: payload.baseUrl } : {}),
        },
      }
    );
    return {
      data: normalizeProject(raw),
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async remove(projectId: string): Promise<void> {
    await apiRequest<void>(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    });
  },
};

// 2. Website Scanner & Error Detection API
interface RawScanResponse {
  id?: string | number;
  scan_id?: string | number;
  project_id?: string | number;
  projectId?: string | number;
  url: string;
  status?: WebsiteScan['status'];
  started_at?: string;
  startedAt?: string;
  duration_ms?: number;
  durationMs?: number;
  links_checked_count?: number;
  linksCheckedCount?: number;
  passed_checks_count?: number;
  passedChecksCount?: number;
  failed_checks_count?: number;
  failedChecksCount?: number;
  warnings_count?: number;
  warningsCount?: number;
  critical_errors_count?: number;
  criticalErrorsCount?: number;
  progress_percent?: number;
  progressPercent?: number;
  current_stage?: string;
  currentStage?: string;
  pages_discovered?: WebsiteScan['pagesDiscovered'];
  pagesDiscovered?: WebsiteScan['pagesDiscovered'];
  elements?: WebsiteScan['elements'];
  errors?: Array<{
    id?: string;
    error_type?: string;
    errorType?: string;
    affected_url?: string;
    affectedUrl?: string;
    description: string;
    severity?: WebsiteScan['errors'][number]['severity'];
    suggested_solution?: string;
    suggestedSolution?: string;
  }>;
  error_message?: string;
  errorMessage?: string;
}

function normalizeScan(raw: RawScanResponse): WebsiteScan {
  const errors = (raw.errors || []).map((err, idx) => ({
    id: err.id || `err-${idx + 1}`,
    errorType: err.errorType || err.error_type || 'HTTP Error',
    affectedUrl: err.affectedUrl || err.affected_url || raw.url,
    description: err.description,
    severity: err.severity || 'Medium',
    suggestedSolution:
      err.suggestedSolution ||
      err.suggested_solution ||
      'Inspect the affected endpoint or asset and verify server response.',
  }));

  const pages = raw.pagesDiscovered || raw.pages_discovered || [];
  const elements = raw.elements || [];
  const criticalCount =
    raw.criticalErrorsCount ??
    raw.critical_errors_count ??
    errors.filter((e) => e.severity === 'Critical').length;
  const warningsCount =
    raw.warningsCount ??
    raw.warnings_count ??
    errors.filter((e) => e.severity === 'Warning' || e.severity === 'Medium').length;
  const failedChecksCount =
    raw.failedChecksCount ?? raw.failed_checks_count ?? errors.length;
  const linksCheckedCount =
    raw.linksCheckedCount ??
    raw.links_checked_count ??
    pages.reduce((acc, p) => acc + (p.linksCount || 0), 0);
  const passedChecksCount =
    raw.passedChecksCount ??
    raw.passed_checks_count ??
    Math.max(0, pages.length * 4 + linksCheckedCount - failedChecksCount);

  return {
    id: String(raw.scan_id ?? raw.id ?? `scan-${Date.now()}`),
    projectId: raw.projectId || raw.project_id ? String(raw.projectId ?? raw.project_id) : undefined,
    url: raw.url,
    status: raw.status || 'Completed',
    startedAt: raw.startedAt || raw.started_at || new Date().toISOString(),
    durationMs: raw.durationMs ?? raw.duration_ms ?? 0,
    linksCheckedCount,
    passedChecksCount,
    failedChecksCount,
    warningsCount,
    criticalErrorsCount: criticalCount,
    progressPercent: raw.progressPercent ?? raw.progress_percent,
    currentStage: raw.currentStage || raw.current_stage,
    isSampleData: false,
    pagesDiscovered: pages,
    elements,
    errors,
    errorMessage: raw.errorMessage || raw.error_message,
  };
}

export const scannerApi = {
  async getScans(): Promise<ApiResponse<WebsiteScan[]>> {
    const rawList = await apiRequest<RawScanResponse[]>('/api/scans', { method: 'GET' });
    return {
      data: Array.isArray(rawList) ? rawList.map(normalizeScan) : [],
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async startScan(payload: {
    url: string;
    projectId?: string;
  }): Promise<ApiResponse<WebsiteScan>> {
    const raw = await apiRequest<RawScanResponse>('/api/scan', {
      method: 'POST',
      data: {
        url: payload.url,
        ...(payload.projectId ? { project_id: payload.projectId } : {}),
      },
      timeout: 30000,
    });
    return {
      data: normalizeScan(raw),
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },

  async getScanById(scanId: string): Promise<ApiResponse<WebsiteScan>> {
    const raw = await apiRequest<RawScanResponse>(
      `/api/scans/${encodeURIComponent(scanId)}`,
      { method: 'GET', timeout: 15000 }
    );
    return {
      data: normalizeScan(raw),
      isDemoData: false,
      timestamp: new Date().toISOString(),
    };
  },
};

// 3. Test Cases API (Upcoming FastAPI endpoints)
export const testCasesApi = {
  async list(projectId?: string): Promise<ApiResponse<TestCase[]>> {
    const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
    const data = await apiRequest<TestCase[]>(`/api/test-cases/${query}`, { method: 'GET' });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async create(payload: {
    projectId: string;
    name: string;
    steps: string[];
    expectedResult: string;
    priority: TestPriority;
    status?: TestStatus;
  }): Promise<ApiResponse<TestCase>> {
    const data = await apiRequest<TestCase>('/api/test-cases/', {
      method: 'POST',
      data: {
        ...payload,
        project_id: payload.projectId,
      },
    });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async update(
    id: string,
    payload: Partial<Pick<TestCase, 'name' | 'steps' | 'expectedResult' | 'priority' | 'status' | 'projectId'>>
  ): Promise<ApiResponse<TestCase>> {
    const data = await apiRequest<TestCase>(`/api/test-cases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: payload,
    });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async remove(id: string): Promise<void> {
    await apiRequest<void>(`/api/test-cases/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

// 4. Test Execution API (Upcoming FastAPI endpoints)
export const executionApi = {
  async getRuns(): Promise<ApiResponse<TestExecutionRun[]>> {
    const data = await apiRequest<TestExecutionRun[]>('/api/executions/', { method: 'GET' });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async runAll(projectId?: string): Promise<ApiResponse<TestExecutionRun>> {
    const data = await apiRequest<TestExecutionRun>('/api/executions/run-all', {
      method: 'POST',
      data: { project_id: projectId },
      timeout: 60000,
    });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async runSingle(testCaseId: string): Promise<ApiResponse<TestExecutionRun>> {
    const data = await apiRequest<TestExecutionRun>(
      `/api/executions/run/${encodeURIComponent(testCaseId)}`,
      { method: 'POST', timeout: 30000 }
    );
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },
};

// 5. Regression Comparison API (Upcoming FastAPI endpoints)
export const regressionApi = {
  async compareRuns(
    previousRunId: string,
    currentRunId: string
  ): Promise<ApiResponse<RegressionComparison>> {
    const data = await apiRequest<RegressionComparison>(
      `/api/regression/compare?previous_run_id=${encodeURIComponent(previousRunId)}&current_run_id=${encodeURIComponent(currentRunId)}`,
      { method: 'GET' }
    );
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },
};

// 6. Test Results & Evidence / Visual Comparison API
export const visualComparisonApi = {
  async list(): Promise<ApiResponse<VisualComparisonItem[]>> {
    const data = await apiRequest<VisualComparisonItem[]>('/api/evidence/', {
      method: 'GET',
    });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async approveBaseline(id: string): Promise<ApiResponse<VisualComparisonItem>> {
    const data = await apiRequest<VisualComparisonItem>(
      `/api/evidence/${encodeURIComponent(id)}/approve`,
      { method: 'POST' }
    );
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },
};

// 7. Reports & History API
export const reportsApi = {
  async list(): Promise<ApiResponse<ReportRecord[]>> {
    const data = await apiRequest<ReportRecord[]>('/api/reports/', { method: 'GET' });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },

  async generate(payload: {
    title: string;
    type: ReportRecord['type'];
    projectName: string;
    format: ReportRecord['format'];
  }): Promise<ApiResponse<ReportRecord>> {
    const data = await apiRequest<ReportRecord>('/api/reports/', {
      method: 'POST',
      data: payload,
    });
    return { data, isDemoData: false, timestamp: new Date().toISOString() };
  },
};
