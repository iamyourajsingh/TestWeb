import { apiRequest } from './apiClient';
import { getStoredApiBaseUrl } from './apiConfig';
import {
  ApiResponse,
  EnvironmentType,
  Project,
  ProjectStatus,
  RegressionCategory,
  RegressionComparison,
  RegressionTestDiff,
  ReportRecord,
  TestCase,
  TestExecutionRun,
  TestPriority,
  TestStatus,
  VisualComparisonItem,
  WebsiteScan,
} from '../types/testing';

interface RawProject {
  id: string;
  name: string;
  website_url: string;
  description?: string | null;
  environment?: EnvironmentType;
  status?: ProjectStatus;
  created_at: string;
  test_count?: number;
  last_run_at?: string | null;
  pass_rate?: number;
}

interface RawPage {
  id: string;
  url: string;
  title?: string | null;
  status_code?: number | null;
}

interface RawElement {
  id: string;
  page_id: string;
  element_type: string;
  tag_name: string;
  text?: string | null;
  element_name?: string | null;
  element_id?: string | null;
  element_type_attribute?: string | null;
  target_url?: string | null;
}

interface RawScanSummary {
  project_id: string;
  website: string;
  status: string;
  pages_discovered: number;
  elements_discovered: number;
  failed_pages: Array<{ url: string; reason: string }>;
}

interface RawTestCase {
  id: string;
  project_id: string;
  project_name: string;
  test_name: string;
  test_description?: string | null;
  test_type: string;
  test_steps: string;
  expected_result: string;
  priority?: TestPriority;
  status: string;
  created_at: string;
  last_duration_ms?: number;
}

interface RawRun {
  run_id: string;
  project_id: string;
  execution_status: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests?: number;
  started_at: string;
  completed_at?: string | null;
}

interface RawRunResult {
  result_id: string;
  test_case_id: string;
  test_name?: string | null;
  execution_status: string;
  error_message?: string | null;
  execution_time?: number | null;
  screenshot_path?: string | null;
}

interface RawRunReport {
  report_id: string;
  project_id: string;
  execution_status: string;
  started_at: string;
  completed_at?: string | null;
  summary: {
    total_tests: number;
    passed_tests: number;
    failed_tests: number;
    skipped_tests: number;
    pass_percentage: number;
  };
  test_results: Array<{
    result_id: string;
    test_case_id: string;
    test_name?: string | null;
    status: string;
    error_message?: string | null;
    screenshot_path?: string | null;
  }>;
}

function response<T>(data: T): ApiResponse<T> {
  return { data, isDemoData: false, timestamp: new Date().toISOString() };
}

function backendUrl(path: string): string {
  const configuredOrigin = getStoredApiBaseUrl().trim().replace(/\/+$/, '').replace(/\/api$/, '');
  return `${configuredOrigin}${path}`;
}

function normalizeProject(raw: RawProject): Project {
  return {
    id: String(raw.id),
    name: raw.name,
    description: raw.description || '',
    platform: 'Website',
    environment: raw.environment || 'Production',
    status: raw.status || 'Active',
    baseUrl: raw.website_url,
    testCount: raw.test_count ?? 0,
    lastRunAt: raw.last_run_at ?? null,
    passRate: raw.pass_rate ?? 0,
    createdAt: raw.created_at,
  };
}

function normalizeTestStatus(status: string): TestStatus {
  switch (status.toUpperCase()) {
    case 'PASSED':
      return 'Passed';
    case 'FAILED':
      return 'Failed';
    case 'SKIPPED':
      return 'Skipped';
    case 'RUNNING':
      return 'Running';
    default:
      return 'Pending';
  }
}

function normalizeTestCase(raw: RawTestCase): TestCase {
  return {
    id: raw.id,
    projectId: raw.project_id,
    projectName: raw.project_name,
    name: raw.test_name,
    steps: raw.test_steps.split(/\r?\n/).filter(Boolean),
    expectedResult: raw.expected_result,
    priority: raw.priority || 'Medium',
    status: normalizeTestStatus(raw.status),
    platform: 'Website',
    lastDurationMs: raw.last_duration_ms ?? 0,
    updatedAt: raw.created_at,
  };
}

function normalizePagePath(url: string, projectUrl: string): string {
  try {
    const page = new URL(url);
    const base = new URL(projectUrl);
    return page.origin === base.origin ? `${page.pathname}${page.search}` : url;
  } catch {
    return url;
  }
}

function toScan(
  project: Project,
  pages: RawPage[],
  elements: RawElement[],
  failedPages: Array<{ url: string; reason: string }> = []
): WebsiteScan {
  const pageById = new Map(pages.map((page) => [page.id, page]));
  const normalizedElements = elements
    .filter((element) => ['link', 'button', 'form'].includes(element.element_type))
    .map((element) => {
      const page = pageById.get(element.page_id);
      const type = element.element_type as 'link' | 'button' | 'form';
      const selector = element.element_id
        ? `${element.tag_name}#${element.element_id}`
        : element.element_name
          ? `${element.tag_name}[name="${element.element_name}"]`
          : element.tag_name;
      return {
        id: element.id,
        pageId: element.page_id,
        pagePath: page ? normalizePagePath(page.url, project.baseUrl) : '',
        type,
        label: element.text || element.element_id || element.element_name || element.tag_name,
        selector,
        targetOrAction: element.target_url || element.element_type_attribute || '',
        isInteractive: true,
      };
    });
  const errors = failedPages.map((failure, index) => ({
    id: `failure-${index + 1}`,
    errorType: 'Page Loading Problem',
    affectedUrl: failure.url,
    description: failure.reason,
    severity: 'High' as const,
    suggestedSolution: 'Check the page response and confirm that the page is publicly reachable.',
  }));
  const linksCheckedCount = normalizedElements.filter((element) => element.type === 'link').length;
  const warningsCount = errors.filter((error) => error.severity === 'Warning').length;

  return {
    id: project.id,
    projectId: project.id,
    url: project.baseUrl,
    status: 'Completed',
    startedAt: new Date().toISOString(),
    durationMs: 0,
    linksCheckedCount,
    passedChecksCount: pages.length,
    failedChecksCount: errors.length,
    warningsCount,
    criticalErrorsCount: 0,
    isSampleData: false,
    pagesDiscovered: pages.map((page) => ({
      id: page.id,
      path: normalizePagePath(page.url, project.baseUrl),
      title: page.title || '',
      statusCode: page.status_code || 0,
      loadTimeMs: 0,
      linksCount: elements.filter((element) => element.page_id === page.id && element.element_type === 'link').length,
      buttonsCount: elements.filter((element) => element.page_id === page.id && element.element_type === 'button').length,
      formsCount: elements.filter((element) => element.page_id === page.id && element.element_type === 'form').length,
    })),
    elements: normalizedElements,
    errors,
  };
}

function normalizeRun(
  raw: RawRun,
  project: Project,
  results: RawRunResult[]
): TestExecutionRun {
  const mappedResults = results.map((item) => {
    const status = normalizeTestStatus(item.execution_status);
    return {
      testCaseId: item.test_case_id,
      testCaseName: item.test_name || item.test_case_id,
      status: status === 'Passed' || status === 'Failed' ? status : 'Skipped',
      durationMs: Math.round((item.execution_time || 0) * 1000),
      errorMessage: item.error_message || undefined,
      screenshotUrl: item.screenshot_path
        ? backendUrl(`/api/projects/results/${encodeURIComponent(item.result_id)}/screenshot`)
        : undefined,
    };
  });
  const passed = mappedResults.filter((item) => item.status === 'Passed').length;
  const failed = mappedResults.filter((item) => item.status === 'Failed').length;
  const skipped = mappedResults.length - passed - failed;
  const logs = mappedResults.map((item, index) => ({
    id: `${raw.run_id}-${index}`,
    timestamp: raw.started_at,
    level: item.status === 'Failed' ? 'error' as const : item.status === 'Passed' ? 'success' as const : 'warn' as const,
    testCaseName: item.testCaseName,
    message: item.errorMessage || `${item.status} in ${item.durationMs}ms`,
  }));

  return {
    id: raw.run_id,
    runLabel: `Run ${new Date(raw.started_at).toLocaleString()}`,
    projectId: project.id,
    projectName: project.name,
    platform: 'Website',
    trigger: 'Manual',
    status: raw.execution_status === 'COMPLETED' ? 'Completed' : 'Failed',
    totalTests: raw.total_tests,
    passed,
    failed,
    skipped,
    durationMs: mappedResults.reduce((sum, item) => sum + item.durationMs, 0),
    startedAt: raw.started_at,
    isSampleData: false,
    logs,
    results: mappedResults,
  };
}

async function fetchRun(project: Project, raw: RawRun): Promise<TestExecutionRun> {
  const results = await apiRequest<RawRunResult[]>(
    `/api/projects/runs/${encodeURIComponent(raw.run_id)}/results`,
    { method: 'GET' }
  );
  return normalizeRun(raw, project, results);
}

// Project CRUD is backed by the existing project-scoped API.
export const projectsApi = {
  async list(): Promise<ApiResponse<Project[]>> {
    const projects = await apiRequest<RawProject[]>('/api/projects/', { method: 'GET' });
    return response(projects.map(normalizeProject));
  },

  async getById(projectId: string): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawProject>(
      `/api/projects/${encodeURIComponent(projectId)}`,
      { method: 'GET' }
    );
    return response(normalizeProject(raw));
  },

  async create(payload: {
    name: string;
    description: string;
    environment?: EnvironmentType;
    status?: ProjectStatus;
    baseUrl: string;
  }): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawProject>('/api/projects/', {
      method: 'POST',
      data: {
        name: payload.name,
        website_url: payload.baseUrl,
        description: payload.description,
        environment: payload.environment,
        status: payload.status,
      },
    });
    return response(normalizeProject(raw));
  },

  async update(
    projectId: string,
    payload: Partial<Pick<Project, 'name' | 'description' | 'environment' | 'status' | 'baseUrl'>>
  ): Promise<ApiResponse<Project>> {
    const raw = await apiRequest<RawProject>(
      `/api/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        data: {
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          ...(payload.environment !== undefined ? { environment: payload.environment } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.baseUrl !== undefined ? { website_url: payload.baseUrl } : {}),
        },
      }
    );
    return response(normalizeProject(raw));
  },

  async remove(projectId: string): Promise<void> {
    await apiRequest<void>(`/api/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
  },
};

export const scannerApi = {
  async getScans(): Promise<ApiResponse<WebsiteScan[]>> {
    const { data: projects } = await projectsApi.list();
    const scans = await Promise.all(
      projects.map(async (project) => {
        const [pages, elements] = await Promise.all([
          apiRequest<RawPage[]>(`/api/projects/${encodeURIComponent(project.id)}/pages`, { method: 'GET' }),
          apiRequest<RawElement[]>(`/api/projects/${encodeURIComponent(project.id)}/elements`, { method: 'GET' }),
        ]);
        return pages.length > 0 ? toScan(project, pages, elements) : null;
      })
    );
    return response(scans.filter((scan): scan is WebsiteScan => scan !== null));
  },

  async startScan(payload: { url: string; projectId?: string }): Promise<ApiResponse<WebsiteScan>> {
    let project: Project;
    if (payload.projectId) {
      project = (await projectsApi.getById(payload.projectId)).data;
    } else {
      const { data: projects } = await projectsApi.list();
      const existing = projects.find((item) => {
        try {
          return new URL(item.baseUrl).origin === new URL(payload.url).origin;
        } catch {
          return false;
        }
      });
      project = existing
        ? existing
        : (await projectsApi.create({
            name: new URL(payload.url).hostname,
            description: 'Website scan project',
            baseUrl: payload.url,
          })).data;
    }

    const scan = await apiRequest<RawScanSummary>(
      `/api/projects/${encodeURIComponent(project.id)}/scan`,
      { method: 'POST', timeout: 120000 }
    );
    const [pages, elements] = await Promise.all([
      apiRequest<RawPage[]>(`/api/projects/${encodeURIComponent(project.id)}/pages`, { method: 'GET' }),
      apiRequest<RawElement[]>(`/api/projects/${encodeURIComponent(project.id)}/elements`, { method: 'GET' }),
    ]);
    return response(toScan(project, pages, elements, scan.failed_pages || []));
  },

  async getScanById(projectId: string): Promise<ApiResponse<WebsiteScan>> {
    const project = (await projectsApi.getById(projectId)).data;
    const [pages, elements] = await Promise.all([
      apiRequest<RawPage[]>(`/api/projects/${encodeURIComponent(projectId)}/pages`, { method: 'GET' }),
      apiRequest<RawElement[]>(`/api/projects/${encodeURIComponent(projectId)}/elements`, { method: 'GET' }),
    ]);
    return response(toScan(project, pages, elements));
  },
};

export const testCasesApi = {
  async list(projectId?: string): Promise<ApiResponse<TestCase[]>> {
    const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
    const items = await apiRequest<RawTestCase[]>(`/api/test-cases/${query}`, { method: 'GET' });
    return response(items.map(normalizeTestCase));
  },

  async generate(projectId: string): Promise<ApiResponse<{ generatedCount: number; testCases: TestCase[] }>> {
    const result = await apiRequest<{ new_test_cases_generated: number }>(
      `/api/projects/${encodeURIComponent(projectId)}/generate-tests`,
      { method: 'POST' }
    );
    const { data: testCases } = await this.list(projectId);
    return response({ generatedCount: result.new_test_cases_generated, testCases });
  },

  async create(payload: {
    projectId: string;
    name: string;
    steps: string[];
    expectedResult: string;
    priority: TestPriority;
    status?: TestStatus;
    pageId?: string;
    testType?: string;
  }): Promise<ApiResponse<TestCase>> {
    const raw = await apiRequest<RawTestCase>('/api/test-cases/', {
      method: 'POST',
      data: {
        project_id: payload.projectId,
        test_name: payload.name,
        test_steps: payload.steps.join('\n'),
        expected_result: payload.expectedResult,
        priority: payload.priority,
        status: payload.status || 'Pending',
        ...(payload.pageId ? { page_id: payload.pageId } : {}),
        ...(payload.testType ? { test_type: payload.testType } : {}),
      },
    });
    return response(normalizeTestCase(raw));
  },

  async update(
    id: string,
    payload: Partial<Pick<TestCase, 'name' | 'steps' | 'expectedResult' | 'priority' | 'status' | 'projectId'>>
  ): Promise<ApiResponse<TestCase>> {
    const raw = await apiRequest<RawTestCase>(`/api/test-cases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: {
        ...(payload.projectId !== undefined ? { project_id: payload.projectId } : {}),
        ...(payload.name !== undefined ? { test_name: payload.name } : {}),
        ...(payload.steps !== undefined ? { test_steps: payload.steps.join('\n') } : {}),
        ...(payload.expectedResult !== undefined ? { expected_result: payload.expectedResult } : {}),
        ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
        ...(payload.status !== undefined ? { status: payload.status } : {}),
      },
    });
    return response(normalizeTestCase(raw));
  },

  async remove(id: string): Promise<void> {
    await apiRequest<void>(`/api/test-cases/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export const executionApi = {
  async getRuns(): Promise<ApiResponse<TestExecutionRun[]>> {
    const { data: projects } = await projectsApi.list();
    const grouped = await Promise.all(
      projects.map(async (project) => {
        const runs = await apiRequest<RawRun[]>(
          `/api/projects/${encodeURIComponent(project.id)}/runs`,
          { method: 'GET' }
        );
        return Promise.all(runs.map((run) => fetchRun(project, run)));
      })
    );
    return response(grouped.flat().sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  },

  async runAll(projectId: string): Promise<ApiResponse<TestExecutionRun>> {
    const raw = await apiRequest<RawRun>(
      `/api/projects/${encodeURIComponent(projectId)}/execute`,
      { method: 'POST', timeout: 120000 }
    );
    const project = (await projectsApi.getById(projectId)).data;
    return response(await fetchRun(project, raw));
  },

  async runSingle(projectId: string, testCaseId: string): Promise<ApiResponse<TestExecutionRun>> {
    const raw = await apiRequest<RawRun>(
      `/api/projects/${encodeURIComponent(projectId)}/tests/${encodeURIComponent(testCaseId)}/execute`,
      { method: 'POST', timeout: 120000 }
    );
    const project = (await projectsApi.getById(projectId)).data;
    return response(await fetchRun(project, raw));
  },
};

export const regressionApi = {
  async compareRuns(
    previousRunId: string,
    currentRunId: string
  ): Promise<ApiResponse<RegressionComparison>> {
    const result = await apiRequest<{
      baseline_run_id: string;
      current_run_id: string;
      summary: Record<string, number>;
      details: Record<string, string[]>;
    }>(
      `/api/projects/compare/${encodeURIComponent(previousRunId)}/${encodeURIComponent(currentRunId)}`,
      { method: 'GET' }
    );
    const allRuns = (await executionApi.getRuns()).data;
    const previous = allRuns.find((run) => run.id === result.baseline_run_id);
    const current = allRuns.find((run) => run.id === result.current_run_id);
    if (!previous || !current) {
      throw new Error('Compared runs were not returned by the backend run history.');
    }

    const categoryById = new Map<string, RegressionCategory>();
    for (const id of result.details.new_failures || []) categoryById.set(id, 'new_failure');
    for (const id of result.details.fixed_tests || []) categoryById.set(id, 'fixed_failure');
    for (const id of result.details.stable_failures || []) categoryById.set(id, 'persistent_failure');
    for (const id of [...(result.details.stable_passes || []), ...(result.details.new_tests || [])]) {
      categoryById.set(id, 'unchanged');
    }
    const items: RegressionTestDiff[] = current.results.map((item) => {
      const old = previous.results.find((candidate) => candidate.testCaseId === item.testCaseId);
      const category = categoryById.get(item.testCaseId) || 'unchanged';
      return {
        testCaseId: item.testCaseId,
        testName: item.testCaseName,
        projectName: current.projectName,
        platform: current.platform,
        previousStatus: old?.status || 'Skipped',
        currentStatus: item.status,
        category,
        durationDeltaMs: item.durationMs - (old?.durationMs || 0),
        notes: item.errorMessage || category.replace(/_/g, ' '),
      };
    });
    return response({
      previousRunId: previous.id,
      currentRunId: current.id,
      previousRunLabel: previous.runLabel,
      currentRunLabel: current.runLabel,
      newFailuresCount: result.summary.new_failures || 0,
      fixedFailuresCount: result.summary.fixed_tests || 0,
      persistentFailuresCount: result.summary.stable_failures || 0,
      unchangedCount: (result.summary.stable_passes || 0) + (result.summary.new_tests || 0),
      passRateDelta:
        Math.round(
          ((current.totalTests ? current.passed / current.totalTests : 0) -
            (previous.totalTests ? previous.passed / previous.totalTests : 0)) *
            1000
        ) / 10,
      items,
    });
  },
};

export const visualComparisonApi = {
  async list(): Promise<ApiResponse<VisualComparisonItem[]>> {
    return response([]);
  },

  async approveBaseline(_id: string): Promise<ApiResponse<VisualComparisonItem>> {
    throw new Error('Visual baseline approval is not available in the FastAPI backend yet.');
  },
};

function toReport(raw: RawRunReport, project: Project): ReportRecord {
  const errors = raw.test_results
    .filter((result) => result.status === 'FAILED')
    .map((result) => ({
      testName: result.test_name || result.test_case_id,
      message: result.error_message || 'Test failed without an error message.',
      severity: 'High' as const,
    }));
  const screenshotResult = raw.test_results.find((result) => result.screenshot_path);
  return {
    id: raw.report_id,
    title: `Execution Report — ${project.name}`,
    type: 'Execution Report',
    projectName: project.name,
    websiteUrl: project.baseUrl,
    generatedAt: raw.completed_at || raw.started_at,
    totalTests: raw.summary.total_tests,
    passedTests: raw.summary.passed_tests,
    failedTests: raw.summary.failed_tests,
    skippedTests: raw.summary.skipped_tests,
    passRate: raw.summary.pass_percentage,
    format: 'PDF',
    isSampleData: false,
    summary: `${raw.summary.passed_tests} passed, ${raw.summary.failed_tests} failed, ${raw.summary.skipped_tests} skipped.`,
    errors,
    failedCases: errors.map((error, index) => ({
      id: `${raw.report_id}-${index}`,
      name: error.testName,
      expected: 'The test should pass.',
      actual: error.message,
    })),
    screenshotUrl: screenshotResult
      ? backendUrl(`/api/projects/results/${encodeURIComponent(screenshotResult.result_id)}/screenshot`)
      : undefined,
    recommendations: errors.length ? ['Review failed test details and re-run the affected suite.'] : [],
  };
}

export const reportsApi = {
  async list(): Promise<ApiResponse<ReportRecord[]>> {
    const { data: projects } = await projectsApi.list();
    const reports = await Promise.all(
      projects.map(async (project) => {
        const runs = await apiRequest<RawRun[]>(
          `/api/projects/${encodeURIComponent(project.id)}/runs`,
          { method: 'GET' }
        );
        return Promise.all(
          runs.map(async (run) => {
            const raw = await apiRequest<RawRunReport>(
              `/api/projects/runs/${encodeURIComponent(run.run_id)}/report`,
              { method: 'GET' }
            );
            return toReport(raw, project);
          })
        );
      })
    );
    return response(reports.flat().sort((a, b) => b.generatedAt.localeCompare(a.generatedAt)));
  },

  async generate(payload: {
    title: string;
    type: ReportRecord['type'];
    projectName: string;
    format: ReportRecord['format'];
  }): Promise<ApiResponse<ReportRecord>> {
    if (payload.type !== 'Execution Report') {
      throw new Error(
        'The FastAPI backend currently generates execution reports only. Run the tests and choose Execution Report, or use Demo Preview for other report types.'
      );
    }
    const { data: projects } = await projectsApi.list();
    const scopedProjects =
      payload.projectName === 'All Projects'
        ? projects
        : projects.filter((item) => item.name === payload.projectName);
    if (scopedProjects.length === 0) {
      throw new Error('Select a project with an existing test execution before generating a report.');
    }
    const scopedRuns = await Promise.all(
      scopedProjects.map(async (project) => {
        const runs = await apiRequest<RawRun[]>(
          `/api/projects/${encodeURIComponent(project.id)}/runs`,
          { method: 'GET' }
        );
        return runs.map((run) => ({ project, run }));
      })
    );
    const latest = scopedRuns.flat().sort((a, b) => b.run.started_at.localeCompare(a.run.started_at))[0];
    if (!latest) {
      throw new Error('Run the project tests before generating an execution report.');
    }
    const raw = await apiRequest<RawRunReport>(
      `/api/projects/runs/${encodeURIComponent(latest.run.run_id)}/report`,
      { method: 'GET' }
    );
    return response({
      ...toReport(raw, latest.project),
      title: payload.title,
      type: payload.type,
    });
  },

  async downloadPdf(reportId: string): Promise<void> {
    const blob = await apiRequest<Blob>(
      `/api/projects/runs/${encodeURIComponent(reportId)}/pdf`,
      { method: 'GET', responseType: 'blob' }
    );
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `TestWeb_Report_${reportId}.pdf`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  },
};
