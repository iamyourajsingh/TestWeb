export type PlatformType = 'Website';

export type EnvironmentType = 'Development' | 'Staging' | 'Production';

export type ProjectStatus = 'Active' | 'Paused' | 'Draft';

export type TestPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TestStatus = 'Passed' | 'Failed' | 'Pending' | 'Skipped' | 'Running';

export type DataSourceMode = 'demo' | 'live';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Project {
  id: string;
  name: string;
  description: string;
  platform: PlatformType;
  environment: EnvironmentType;
  status: ProjectStatus;
  baseUrl: string;
  testCount: number;
  lastRunAt: string | null;
  passRate: number;
  createdAt: string;
}

export interface DiscoveredPage {
  id: string;
  path: string;
  title: string;
  statusCode: number;
  loadTimeMs: number;
  linksCount: number;
  buttonsCount: number;
  formsCount: number;
}

export interface DiscoveredElement {
  id: string;
  pageId?: string;
  pagePath: string;
  type: 'link' | 'button' | 'form';
  label: string;
  selector: string;
  targetOrAction: string;
  isInteractive: boolean;
}

export type WebsiteErrorSeverity = 'Critical' | 'High' | 'Medium' | 'Warning';

export type WebsiteErrorType =
  | 'Website Availability'
  | 'Broken Link'
  | 'HTTP Error'
  | 'JavaScript Console Error'
  | 'Failed Network Request'
  | 'Missing Image'
  | 'CSS/JS Loading Failure'
  | 'Page Loading Problem'
  | 'Navigation Error'
  | 'Form Functionality';

export interface WebsiteScanError {
  id: string;
  errorType: WebsiteErrorType | string;
  affectedUrl: string;
  description: string;
  severity: WebsiteErrorSeverity;
  suggestedSolution: string;
}

export interface WebsiteScan {
  id: string;
  projectId?: string;
  url: string;
  status: 'Completed' | 'Scanning' | 'Failed';
  startedAt: string;
  durationMs: number;
  linksCheckedCount: number;
  passedChecksCount: number;
  failedChecksCount: number;
  warningsCount: number;
  criticalErrorsCount: number;
  progressPercent?: number;
  currentStage?: string;
  isSampleData?: boolean;
  pagesDiscovered: DiscoveredPage[];
  elements: DiscoveredElement[];
  errors: WebsiteScanError[];
  errorMessage?: string;
}

export interface TestCase {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  steps: string[];
  expectedResult: string;
  priority: TestPriority;
  status: TestStatus;
  platform: PlatformType;
  lastDurationMs: number;
  updatedAt: string;
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  testCaseName: string;
  message: string;
}

export interface TestExecutionRun {
  id: string;
  runLabel: string;
  projectId: string;
  projectName: string;
  platform: PlatformType;
  trigger: 'Manual' | 'Scheduled' | 'CI Pipeline';
  status: 'Completed' | 'Running' | 'Failed';
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
  startedAt: string;
  isSampleData?: boolean;
  logs: ExecutionLogEntry[];
  results: Array<{
    testCaseId: string;
    testCaseName: string;
    status: 'Passed' | 'Failed' | 'Skipped';
    durationMs: number;
    errorMessage?: string;
    screenshotUrl?: string;
  }>;
}

export type RegressionCategory =
  | 'new_failure'
  | 'fixed_failure'
  | 'persistent_failure'
  | 'unchanged';

export interface RegressionTestDiff {
  testCaseId: string;
  testName: string;
  projectName: string;
  platform: PlatformType;
  previousStatus: 'Passed' | 'Failed' | 'Skipped';
  currentStatus: 'Passed' | 'Failed' | 'Skipped';
  category: RegressionCategory;
  durationDeltaMs: number;
  notes: string;
}

export interface RegressionComparison {
  previousRunId: string;
  currentRunId: string;
  previousRunLabel: string;
  currentRunLabel: string;
  newFailuresCount: number;
  fixedFailuresCount: number;
  persistentFailuresCount: number;
  unchangedCount: number;
  passRateDelta: number;
  items: RegressionTestDiff[];
}

export interface VisualDiffRegion {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  severity: 'High' | 'Medium' | 'Low';
  description: string;
}

export interface VisualComparisonItem {
  id: string;
  title: string;
  projectName: string;
  pagePath: string;
  viewport: string;
  capturedAt: string;
  baselineUrl: string;
  currentUrl: string;
  differencePercentage: number;
  thresholdPercentage: number;
  status: 'Mismatch' | 'Approved' | 'Within Threshold';
  diffRegions: VisualDiffRegion[];
}

export interface ReportRecord {
  id: string;
  title: string;
  type: 'Execution Report' | 'Regression Report' | 'Visual Audit' | 'Website Scan Audit';
  projectName: string;
  websiteUrl: string;
  generatedAt: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  passRate: number;
  format: 'PDF' | 'JSON' | 'CSV' | 'HTML';
  isSampleData?: boolean;
  summary: string;
  errors: Array<{
    testName: string;
    message: string;
    severity: 'High' | 'Medium';
  }>;
  failedCases: Array<{
    id: string;
    name: string;
    expected: string;
    actual: string;
  }>;
  screenshotUrl?: string;
  recommendations: string[];
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  organization: string;
  avatarUrl: string;
}

export interface ProjectSettings {
  defaultTimeoutMs: number;
  retryAttempts: number;
  visualDiffThreshold: number;
  captureScreenshotsOnFailure: boolean;
  parallelWorkers: number;
}

export interface ToastNotification {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}

export interface ApiResponse<T> {
  data: T;
  isDemoData: boolean;
  timestamp: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  isDemoSession: boolean;
  token?: string;
  user: {
    name: string;
    email: string;
    role: string;
  } | null;
}
