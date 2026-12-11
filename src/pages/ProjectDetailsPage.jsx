import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { myTasksApi, projectsApi, tasksApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { StatusBadge } from '../components/StatusBadge';
import { TaskFormModal } from '../components/TaskFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDate, formatDateTime } from '../utils/format';

export function ProjectDetailsPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { addToast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [closingTask, setClosingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, tasksRes] = await Promise.all([
        projectsApi.get(id),
        isAdmin
          ? projectsApi.tasks(id, { page, per_page: 10 })
          : myTasksApi.list({ project_id: id, page, per_page: 10 }),
      ]);
      setProject(projRes.data.data);
      setTasks(tasksRes.data.data || []);
      setMeta(tasksRes.data.meta || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load project details.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, page, addToast]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleCloseTask = async () => {
    if (!closingTask) return;
    setActionLoading(true);
    try {
      await tasksApi.close(closingTask.id);
      addToast('Overdue task closed.', 'success');
      setClosingTask(null);
      fetchDetails();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to close task.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    setActionLoading(true);
    try {
      await tasksApi.remove(deletingTask.id);
      addToast('Task deleted.', 'success');
      setDeletingTask(null);
      fetchDetails();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to delete task.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !project) {
    return <LoadingSpinner label="Loading project..." />;
  }

  if (!project) {
    return (
      <EmptyState
        title="Project unavailable"
        description="You may not have access to this project or it no longer exists."
        action={
          <Link to="/projects" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
            Return to projects
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setProjectModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit2 className="h-4 w-4" />
              Edit Project
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          </div>
        )}
      </div>

      {/* Project Summary Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <StatusBadge status={project.status} />
            </div>
            <p className="mt-2 max-w-3xl text-sm text-slate-600">
              {project.description || 'No description provided.'}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>
              <strong>Start:</strong> {formatDate(project.start_date)} &nbsp;|&nbsp;{' '}
              <strong>End:</strong> {formatDate(project.end_date)}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total Tasks', value: project.tasks_count ?? 0 },
            { label: 'Pending', value: project.pending_tasks_count ?? 0 },
            { label: 'In Progress', value: project.in_progress_tasks_count ?? 0 },
            { label: 'Done', value: project.done_tasks_count ?? 0 },
            { label: 'Overdue', value: project.overdue_tasks_count ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="text-lg font-bold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Project Task Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isAdmin ? 'Project Tasks' : 'Your Assigned Tasks in This Project'}
          </h2>
        </div>

        {tasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No tasks in this project yet"
              description={isAdmin ? 'Create a task to assign work to team members.' : undefined}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Task Title</th>
                    <th className="px-5 py-3">Assigned User</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Due Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        <Link to={`/tasks/${task.id}`} className="hover:text-indigo-600">
                          {task.title}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{task.assignee?.name}</td>
                      <td className="px-5 py-3">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-5 py-3 text-slate-600">{formatDateTime(task.due_date)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View task details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(task);
                                  setTaskModalOpen(true);
                                }}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                title="Edit task"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              {task.status === 'OVERDUE' && (
                                <button
                                  type="button"
                                  onClick={() => setClosingTask(task)}
                                  className="rounded-md bg-rose-600 px-2 py-1 text-xs font-medium text-white hover:bg-rose-700"
                                >
                                  Close
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeletingTask(task)}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                title="Delete task"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </section>

      {isAdmin && (
        <>
          <ProjectFormModal
            open={projectModalOpen}
            onClose={() => setProjectModalOpen(false)}
            project={project}
            onSaved={fetchDetails}
          />
          <TaskFormModal
            open={taskModalOpen}
            onClose={() => setTaskModalOpen(false)}
            task={editingTask}
            defaultProjectId={project.id}
            onSaved={fetchDetails}
          />
          <ConfirmDialog
            open={Boolean(closingTask)}
            onClose={() => setClosingTask(null)}
            onConfirm={handleCloseTask}
            title="Close Overdue Task"
            message={`Close overdue task "${closingTask?.title}"?`}
            confirmLabel="Close Task"
            loading={actionLoading}
          />
          <ConfirmDialog
            open={Boolean(deletingTask)}
            onClose={() => setDeletingTask(null)}
            onConfirm={handleDeleteTask}
            title="Delete Task"
            message={`Permanently delete task "${deletingTask?.title}"?`}
            confirmLabel="Delete Task"
            loading={actionLoading}
          />
        </>
      )}
    </div>
  );
}
