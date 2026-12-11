import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit2, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { projectsApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDate } from '../utils/format';

export function ProjectsListPage() {
  const { isAdmin } = useAuth();
  const { addToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const response = await projectsApi.list({
        search: search.trim() || undefined,
        status: status || undefined,
        page,
        per_page: 9,
      });
      setProjects(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load projects.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, status, page, addToast]);

  useEffect(() => {
    const timer = window.setTimeout(fetchProjects, 200);
    return () => window.clearTimeout(timer);
  }, [fetchProjects]);

  const handleDelete = async () => {
    if (!deletingProject) return;
    setDeleteSubmitting(true);
    try {
      await projectsApi.remove(deletingProject.id);
      addToast('Project deleted successfully.', 'success');
      setDeletingProject(null);
      fetchProjects();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to delete project.'), 'error');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="text-sm text-slate-500">
            {isAdmin
              ? 'Create, manage, and track project schedules and task workloads'
              : 'Projects linked to tasks assigned to your account'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search projects by name or description..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description={
            isAdmin
              ? 'Adjust your filters or create a new project to get started.'
              : 'No projects are currently associated with your assigned tasks.'
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      <Link to={`/projects/${project.id}`} className="hover:text-indigo-600">
                        {project.name}
                      </Link>
                    </h2>
                    <StatusBadge status={project.status} />
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {formatDate(project.start_date)} – {formatDate(project.end_date)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <span className="block font-bold text-slate-900">{project.tasks_count ?? 0}</span>
                      <span className="text-[11px] text-slate-500">Total</span>
                    </div>
                    <div>
                      <span className="block font-bold text-blue-700">
                        {project.in_progress_tasks_count ?? 0}
                      </span>
                      <span className="text-[11px] text-slate-500">Active</span>
                    </div>
                    <div>
                      <span className="block font-bold text-emerald-700">
                        {project.done_tasks_count ?? 0}
                      </span>
                      <span className="text-[11px] text-slate-500">Done</span>
                    </div>
                    <div>
                      <span className="block font-bold text-rose-700">
                        {project.overdue_tasks_count ?? 0}
                      </span>
                      <span className="text-[11px] text-slate-500">Overdue</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500"
                  >
                    <Eye className="h-4 w-4" />
                    View Details
                  </Link>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(project);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Edit project"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </>
      )}

      {isAdmin && (
        <>
          <ProjectFormModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            project={editingProject}
            onSaved={fetchProjects}
          />

          <ConfirmDialog
            open={Boolean(deletingProject)}
            onClose={() => setDeletingProject(null)}
            onConfirm={handleDelete}
            title="Delete Project"
            message={`Are you sure you want to delete "${deletingProject?.name}"? Projects with existing tasks cannot be deleted until tasks are removed.`}
            confirmLabel="Delete Project"
            loading={deleteSubmitting}
          />
        </>
      )}
    </div>
  );
}
