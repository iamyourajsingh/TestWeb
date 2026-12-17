import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown, ChevronRight, Edit2, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { testCasesApi } from '../services/apiService';
import { TestCase, TestPriority, TestStatus } from '../types/testing';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews';
import { PriorityLabel, StatusBadge } from '../components/ui/StatusBadge';

const PRIORITIES: TestPriority[] = ['Critical', 'High', 'Medium', 'Low'];
const STATUSES: TestStatus[] = ['Passed', 'Failed', 'Pending', 'Skipped'];

interface TestCaseFormState {
  projectId: string;
  name: string;
  stepsText: string;
  expectedResult: string;
  priority: TestPriority;
  status: TestStatus;
}

export const TestCasesPage: React.FC = () => {
  const {
    projects,
    testCases,
    setTestCases,
    dataMode,
    isLoadingData,
    dataError,
    refreshAllData,
    notify,
  } = useApp();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TestPriority>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TestStatus>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [form, setForm] = useState<TestCaseFormState>({
    projectId: projects[0]?.id || '',
    name: '',
    stepsText: '',
    expectedResult: '',
    priority: 'High',
    status: 'Pending',
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof TestCaseFormState, string>>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TestCase | null>(null);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testCases.filter((tc) => {
      const matchesSearch =
        !q ||
        tc.name.toLowerCase().includes(q) ||
        tc.projectName.toLowerCase().includes(q) ||
        tc.expectedResult.toLowerCase().includes(q);
      const matchesPriority = priorityFilter === 'All' || tc.priority === priorityFilter;
      const matchesStatus = statusFilter === 'All' || tc.status === statusFilter;
      const matchesProject = projectFilter === 'All' || tc.projectId === projectFilter;
      return matchesSearch && matchesPriority && matchesStatus && matchesProject;
    });
  }, [testCases, search, priorityFilter, statusFilter, projectFilter]);

  const openCreateModal = () => {
    setEditingCase(null);
    setForm({
      projectId: projects[0]?.id || '',
      name: '',
      stepsText: '',
      expectedResult: '',
      priority: 'High',
      status: 'Pending',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (tc: TestCase) => {
    setEditingCase(tc);
    setForm({
      projectId: tc.projectId,
      name: tc.name,
      stepsText: tc.steps.join('\n'),
      expectedResult: tc.expectedResult,
      priority: tc.priority,
      status: tc.status,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = (): boolean => {
    const errors: Partial<Record<keyof TestCaseFormState, string>> = {};
    if (!form.projectId) {
      errors.projectId = 'Please select a project.';
    }
    if (!form.name.trim() || form.name.trim().length < 4) {
      errors.name = 'Test case name must be at least 4 characters.';
    }
    const steps = form.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (steps.length === 0) {
      errors.stepsText = 'Provide at least one test step (one step per line).';
    }
    if (!form.expectedResult.trim() || form.expectedResult.trim().length < 5) {
      errors.expectedResult = 'Please specify the expected result.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const steps = form.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const project = projects.find((p) => p.id === form.projectId);

    setIsSaving(true);
    try {
      if (dataMode === 'live') {
        if (editingCase) {
          const res = await testCasesApi.update(editingCase.id, {
            projectId: form.projectId,
            name: form.name.trim(),
            steps,
            expectedResult: form.expectedResult.trim(),
            priority: form.priority,
            status: form.status,
          });
          setTestCases((prev) =>
            prev.map((tc) => (tc.id === editingCase.id ? res.data : tc))
          );
          notify({ title: 'Test case updated', message: res.data.name, variant: 'success' });
        } else {
          const res = await testCasesApi.create({
            projectId: form.projectId,
            name: form.name.trim(),
            steps,
            expectedResult: form.expectedResult.trim(),
            priority: form.priority,
            status: form.status,
          });
          setTestCases((prev) => [res.data, ...prev]);
          notify({ title: 'Test case created', message: res.data.name, variant: 'success' });
        }
      } else {
        if (editingCase) {
          setTestCases((prev) =>
            prev.map((tc) =>
              tc.id === editingCase.id
                ? {
                    ...tc,
                    projectId: form.projectId,
                    projectName: project?.name || tc.projectName,
                    platform: project?.platform || tc.platform,
                    name: form.name.trim(),
                    steps,
                    expectedResult: form.expectedResult.trim(),
                    priority: form.priority,
                    status: form.status,
                    updatedAt: new Date().toISOString(),
                  }
                : tc
            )
          );
          notify({
            title: 'Sample test case updated',
            message: form.name.trim(),
            variant: 'success',
          });
        } else {
          const created: TestCase = {
            id: `tc-${Date.now()}`,
            projectId: form.projectId,
            projectName: project?.name || 'Custom Project',
            platform: project?.platform || 'Website',
            name: form.name.trim(),
            steps,
            expectedResult: form.expectedResult.trim(),
            priority: form.priority,
            status: form.status,
            lastDurationMs: 0,
            updatedAt: new Date().toISOString(),
          };
          setTestCases((prev) => [created, ...prev]);
          notify({
            title: 'Sample test case created',
            message: created.name,
            variant: 'success',
          });
        }
      }
      setModalOpen(false);
    } catch (err) {
      notify({
        title: 'Save failed',
        message: err instanceof Error ? err.message : 'Unable to save test case.',
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (dataMode === 'live') {
        await testCasesApi.remove(deleteTarget.id);
      }
      setTestCases((prev) => prev.filter((tc) => tc.id !== deleteTarget.id));
      notify({ title: 'Test case deleted', message: deleteTarget.name, variant: 'info' });
      setDeleteTarget(null);
    } catch (err) {
      notify({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete test case.',
        variant: 'error',
      });
    }
  };

  const handleGenerate = async () => {
    if (projectFilter === 'All') {
      notify({
        title: 'Select a project',
        message: 'Choose a scanned project in the project filter before generating tests.',
        variant: 'warning',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await testCasesApi.generate(projectFilter);
      setTestCases((previous) => [
        ...result.data.testCases.filter((item) => !previous.some((existing) => existing.id === item.id)),
        ...previous,
      ]);
      notify({
        title: 'Test generation completed',
        message: `${result.data.generatedCount} new test(s) generated from the project scan.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Test generation failed',
        message: err instanceof Error ? err.message : 'Unable to generate test cases.',
        variant: 'error',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            Test Cases
          </h2>
          <p className="mt-0.5 text-sm text-white/60">
            Author, prioritize, and inspect regression test steps and expected assertions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={isGenerating || dataMode === 'demo' || projectFilter === 'All'}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#161616] px-4 py-2 text-xs font-semibold text-white hover:border-[#E11D2E] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isGenerating ? 'Generating...' : 'Generate from Scan'}</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.4)] transition-all hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Create Test Case</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#161616] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search test cases by name or expected result..."
            className="w-full rounded-xl border border-white/20 bg-white py-2 pr-3 pl-9 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white"
          >
            <option value="All">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | TestPriority)}
            aria-label="Filter by priority"
            className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | TestStatus)}
            aria-label="Filter by status"
            className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoadingData ? (
        <TableSkeleton rows={6} cols={5} />
      ) : dataMode === 'live' && dataError ? (
        <ErrorState message={dataError} onRetry={() => void refreshAllData()} />
      ) : filteredCases.length === 0 ? (
        <EmptyState
          title="No test cases found"
          description="Create a new test case or clear active search filters."
          actionLabel="Create Test Case"
          onAction={openCreateModal}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161616]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-[#111111] text-xs font-medium text-white/60">
                <tr>
                  <th className="w-10 px-4 py-3" />
                  <th className="px-4 py-3">Test Case Name</th>
                  <th className="px-4 py-3">Website Project</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredCases.map((tc) => {
                  const isExpanded = expandedId === tc.id;
                  return (
                    <React.Fragment key={tc.id}>
                      <tr className="hover:bg-white/5">
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                            aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                            className="rounded p-1 text-white/55 hover:bg-white/10 hover:text-white"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-[#E11D2E]" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                            className="text-left font-medium text-white transition-colors hover:text-[#E11D2E]"
                          >
                            {tc.name}
                          </button>
                          <p className="mt-0.5 line-clamp-1 text-xs text-white/55">
                            {tc.steps.length} steps · Expected: {tc.expectedResult}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-xs font-medium text-white">{tc.projectName}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <PriorityLabel priority={tc.priority} />
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={tc.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-white/65 tabular-nums">
                          {tc.lastDurationMs > 0
                            ? `${(tc.lastDurationMs / 1000).toFixed(2)}s`
                            : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(tc)}
                              aria-label={`Edit ${tc.name}`}
                              className="rounded-lg p-1.5 text-white/55 hover:bg-white/10 hover:text-white"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(tc)}
                              aria-label={`Delete ${tc.name}`}
                              className="rounded-lg p-1.5 text-white/55 hover:bg-[#E11D2E]/20 hover:text-[#E11D2E]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#111111]">
                          <td colSpan={7} className="px-10 py-4">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                              <div>
                                <p className="text-xs font-semibold text-[#E11D2E]">
                                  Test Steps
                                </p>
                                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-white/80">
                                  {tc.steps.map((step, i) => (
                                    <li key={i}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-[#E11D2E]">
                                  Expected Result
                                </p>
                                <p className="mt-2 text-xs leading-relaxed text-white/80">
                                  {tc.expectedResult}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Test Case Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCase ? 'Edit Test Case' : 'Create Test Case'}
        subtitle="Define test steps, expected outcome, and priority."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/85">Project</label>
            <select
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.environment || 'Production'})
                </option>
              ))}
            </select>
            {formErrors.projectId && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.projectId}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/85">
              Test Case Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Checkout applies valid promo code discount"
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-white/85">Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as TestPriority })
                }
                className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/85">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as TestStatus })
                }
                className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/85">
              Test Steps (one step per line)
            </label>
            <textarea
              rows={4}
              value={form.stepsText}
              onChange={(e) => setForm({ ...form, stepsText: e.target.value })}
              placeholder={'Navigate to /checkout\nEnter shipping details\nClick Pay Now'}
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
            {formErrors.stepsText && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.stepsText}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/85">
              Expected Result
            </label>
            <textarea
              rows={2}
              value={form.expectedResult}
              onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
              placeholder="Order confirmation page renders with transaction ID."
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
            {formErrors.expectedResult && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.expectedResult}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : editingCase ? 'Save Changes' : 'Create Test Case'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Test Case"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-white/75">
          Delete test case{' '}
          <strong className="font-semibold text-white">{deleteTarget?.name}</strong>?
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-white/20 px-4 py-2 text-xs font-medium text-white hover:border-white/40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            Delete
          </button>
        </div>
      </Modal>
    </motion.div>
  );
};
