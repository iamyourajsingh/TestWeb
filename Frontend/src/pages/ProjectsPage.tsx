import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Edit2, Eye, FolderPlus, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { projectsApi } from '../services/apiService';
import { EnvironmentType, Project, ProjectStatus } from '../types/testing';
import { validateWebsiteUrl } from '../utils/urlValidation';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';

const ENVIRONMENTS: EnvironmentType[] = ['Development', 'Staging', 'Production'];
const STATUSES: ProjectStatus[] = ['Active', 'Paused', 'Draft'];

interface ProjectFormState {
  name: string;
  description: string;
  environment: EnvironmentType;
  status: ProjectStatus;
  baseUrl: string;
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  description: '',
  environment: 'Production',
  status: 'Active',
  baseUrl: '',
};

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    setProjects,
    dataMode,
    featureSources,
    isLoadingData,
    dataError,
    refreshAllData,
    notify,
  } = useApp();

  const [search, setSearch] = useState('');
  const [environmentFilter, setEnvironmentFilter] = useState<'All' | EnvironmentType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof ProjectFormState, string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [inspectedProject, setInspectedProject] = useState<Project | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.baseUrl.toLowerCase().includes(q);
      const matchesEnv =
        environmentFilter === 'All' || (p.environment || 'Production') === environmentFilter;
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      return matchesSearch && matchesEnv && matchesStatus;
    });
  }, [projects, search, environmentFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description,
      environment: project.environment || 'Production',
      status: project.status,
      baseUrl: project.baseUrl,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleInspectProject = async (project: Project) => {
    setInspectedProject(project);
    if (dataMode === 'live') {
      setIsInspecting(true);
      try {
        const res = await projectsApi.getById(project.id);
        setInspectedProject(res.data);
      } catch (err) {
        notify({
          title: 'Failed to retrieve project details',
          message: err instanceof Error ? err.message : 'Unable to fetch GET /api/projects/{project_id}',
          variant: 'error',
        });
      } finally {
        setIsInspecting(false);
      }
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof ProjectFormState, string>> = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = 'Website name must be at least 2 characters.';
    }
    const urlError = validateWebsiteUrl(form.baseUrl, projects, editingProject?.id);
    if (urlError) {
      errors.baseUrl = urlError;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      if (dataMode === 'live') {
        if (editingProject) {
          const res = await projectsApi.update(editingProject.id, {
            name: form.name.trim(),
            description: form.description.trim(),
            environment: form.environment,
            status: form.status,
            baseUrl: form.baseUrl.trim(),
          });
          setProjects((prev) =>
            prev.map((p) => (p.id === editingProject.id ? res.data : p))
          );
          notify({ title: 'Website project updated via FastAPI', message: res.data.name, variant: 'success' });
        } else {
          const res = await projectsApi.create({
            name: form.name.trim(),
            description: form.description.trim(),
            environment: form.environment,
            status: form.status,
            baseUrl: form.baseUrl.trim(),
          });
          setProjects((prev) => [res.data, ...prev]);
          notify({
            title: 'Website project created via FastAPI',
            message: `${res.data.name} (ID: ${res.data.id})`,
            variant: 'success',
          });
        }
      } else {
        if (editingProject) {
          setProjects((prev) =>
            prev.map((p) =>
              p.id === editingProject.id
                ? {
                    ...p,
                    name: form.name.trim(),
                    description: form.description.trim(),
                    environment: form.environment,
                    status: form.status,
                    baseUrl: form.baseUrl.trim(),
                  }
                : p
            )
          );
          notify({
            title: 'Sample website updated',
            message: form.name.trim(),
            variant: 'success',
          });
        } else {
          const generatedId =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? `proj-${crypto.randomUUID().slice(0, 8)}`
              : `proj-${Date.now().toString(36)}`;
          const created: Project = {
            id: generatedId,
            name: form.name.trim(),
            description: form.description.trim() || `${form.environment} website regression suite`,
            platform: 'Website',
            environment: form.environment,
            status: form.status,
            baseUrl: form.baseUrl.trim(),
            testCount: 0,
            lastRunAt: null,
            passRate: 0,
            createdAt: new Date().toISOString(),
          };
          setProjects((prev) => [created, ...prev]);
          notify({
            title: 'Sample website added',
            message: `${created.name} (${created.id})`,
            variant: 'success',
          });
        }
      }
      setModalOpen(false);
    } catch (err) {
      notify({
        title: 'Save failed',
        message: err instanceof Error ? err.message : 'Unable to save website project.',
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (dataMode === 'live') {
        await projectsApi.remove(deleteTarget.id);
      }
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      notify({
        title: dataMode === 'live' ? 'Project deleted via FastAPI' : 'Sample project deleted',
        message: `${deleteTarget.name} (${deleteTarget.id})`,
        variant: 'info',
      });
      setDeleteTarget(null);
    } catch (err) {
      notify({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unable to delete project.',
        variant: 'error',
      });
    } finally {
      setIsDeleting(false);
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
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              My Projects
            </h2>
            <span className="font-mono text-[11px] text-[#E11D2E]">
              {featureSources.projects === 'fastapi' ? '· Live FastAPI' : '· Sample Workspace'}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-white/60">
            Create, inspect, and manage registered website projects with unique Project IDs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void refreshAllData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#161616] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:text-[#E11D2E] whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.4)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#161616] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Project ID, website name, or URL..."
            className="w-full rounded-xl border border-white/20 bg-white py-2 pr-3 pl-9 text-sm text-[#111111] placeholder:text-black/45 focus:border-[#E11D2E] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111111] p-1">
            {(['All', ...ENVIRONMENTS] as const).map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => setEnvironmentFilter(env)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  environmentFilter === env
                    ? 'bg-[#E11D2E] text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {env}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ProjectStatus)}
            aria-label="Filter by project status"
            className="rounded-xl border border-white/15 bg-[#111111] px-3 py-1.5 text-xs font-medium text-white focus:border-[#E11D2E] focus:outline-none"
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

      {/* Content */}
      {isLoadingData ? (
        <TableSkeleton rows={4} cols={5} />
      ) : dataMode === 'live' && dataError ? (
        <ErrorState message={dataError} onRetry={() => void refreshAllData()} />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create a new project or adjust your search filters."
          actionLabel="New Project"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161616] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E11D2E]/60 hover:shadow-[0_0_24px_rgba(225,29,46,0.16)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                      <span className="font-mono text-[11px]">{project.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#E11D2E]">
                        {project.environment || 'Production'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <StatusBadge status={project.status} />
                    </div>
                    <h3 className="mt-2 font-display text-base font-semibold text-white truncate">
                      {project.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleInspectProject(project)}
                      aria-label={`Inspect ${project.name}`}
                      className="rounded-lg p-1.5 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      aria-label={`Edit ${project.name}`}
                      className="rounded-lg p-1.5 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Delete ${project.name}`}
                      className="rounded-lg p-1.5 text-white/55 transition-colors hover:bg-[#E11D2E]/20 hover:text-[#E11D2E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-white/65">
                  {project.description || 'No project description provided.'}
                </p>

                <p className="mt-3 truncate font-mono text-xs text-white/50">
                  {project.baseUrl}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-white/60 tabular-nums">
                <span>
                  <strong className="font-semibold text-white">{project.testCount}</strong>{' '}
                  test cases
                </span>
                <span>
                  Pass rate:{' '}
                  <strong className="font-semibold text-white">
                    {project.passRate.toFixed(1)}%
                  </strong>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Inspect Project Details Modal */}
      <Modal
        isOpen={Boolean(inspectedProject)}
        onClose={() => setInspectedProject(null)}
        title={inspectedProject?.name || 'Website Project Details'}
        subtitle={inspectedProject ? `Project ID: ${inspectedProject.id}` : undefined}
      >
        {isInspecting ? (
          <div className="flex items-center gap-2 py-6 text-sm text-white/65">
            <Loader2 className="h-4 w-4 animate-spin text-[#E11D2E]" />
            <span>Retrieving project from FastAPI...</span>
          </div>
        ) : (
          inspectedProject && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#111111] p-4">
                <div>
                  <p className="text-xs text-white/50">Project ID</p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-white">
                    {inspectedProject.id}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/50">Status</p>
                  <div className="mt-0.5">
                    <StatusBadge status={inspectedProject.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-white/50">Environment</p>
                  <p className="mt-0.5 font-medium text-white">
                    {inspectedProject.environment || 'Production'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/50">Created</p>
                  <p className="mt-0.5 font-mono text-xs text-white/75 tabular-nums">
                    {new Date(inspectedProject.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-white/55">Website URL</p>
                <p className="mt-1 font-mono text-xs text-[#E11D2E]">
                  {inspectedProject.baseUrl}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-white/55">Description</p>
                <p className="mt-1 text-white/80">
                  {inspectedProject.description || 'No description provided.'}
                </p>
              </div>
            </div>
          )
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? 'Edit Website Project' : 'New Website Project'}
        subtitle="Creates or updates a website project record via /api/projects/ in Live mode."
      >
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/85">
              Website Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. ScaleSync Storefront"
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/85">
              Website URL
            </label>
            <input
              type="url"
              value={form.baseUrl}
              onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
              placeholder="https://example.com"
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 font-mono text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
            {formErrors.baseUrl && (
              <p className="mt-1 text-xs text-[#E11D2E]">{formErrors.baseUrl}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-white/85">
                Environment
              </label>
              <select
                value={form.environment}
                onChange={(e) =>
                  setForm({ ...form, environment: e.target.value as EnvironmentType })
                }
                className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E11D2E] focus:outline-none"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/85">
                Project Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ProjectStatus })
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
              Project Description <span className="font-normal text-white/45">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the website flows and regression coverage..."
              className="mt-1.5 w-full rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm text-[#111111] focus:border-[#E11D2E] focus:outline-none"
            />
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
              {isSaving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Website Project"
        subtitle={deleteTarget ? `Project ID: ${deleteTarget.id}` : undefined}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-white/75">
          Are you sure you want to delete{' '}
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
            disabled={isDeleting}
            onClick={() => void handleDelete()}
            className="rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete Project'}
          </button>
        </div>
      </Modal>
    </motion.div>
  );
};
