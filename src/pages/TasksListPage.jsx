import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Edit2, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { projectsApi, tasksApi, usersApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { TaskFormModal } from '../components/TaskFormModal';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../utils/format';

export function TasksListPage() {
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: searchParams.get('status') || '',
    priority: '',
    project_id: '',
    assigned_to: '',
    due_date: '',
  });
  const [page, setPage] = useState(1);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [closingTask, setClosingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    Promise.all([projectsApi.list({ per_page: 100 }), usersApi.list({ per_page: 100 })])
      .then(([projRes, userRes]) => {
        setProjects(projRes.data.data || []);
        setUsers(userRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await tasksApi.list({
        search: filters.search.trim() || undefined,
        status: filters.status || undefined,
        priority: filters.priority || undefined,
        project_id: filters.project_id || undefined,
        assigned_to: filters.assigned_to || undefined,
        due_date: filters.due_date || undefined,
        page,
        per_page: 10,
      });
      setTasks(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to fetch tasks.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, page, addToast]);

  useEffect(() => {
    const timer = window.setTimeout(fetchTasks, 200);
    return () => window.clearTimeout(timer);
  }, [fetchTasks]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleCloseTask = async () => {
    if (!closingTask) return;
    setActionLoading(true);
    try {
      await tasksApi.close(closingTask.id);
      addToast('Overdue task closed successfully.', 'success');
      setClosingTask(null);
      fetchTasks();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not close task.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    setActionLoading(true);
    try {
      await tasksApi.remove(deletingTask.id);
      addToast('Task deleted successfully.', 'success');
      setDeletingTask(null);
      fetchTasks();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not delete task.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Tasks</h1>
          <p className="text-sm text-slate-500">
            Filter across projects, assignees, priorities, statuses, and due dates
          </p>
        </div>
        <Link
          to="/tasks/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Task
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search title or description..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => updateFilter('priority', e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </select>

        <select
          value={filters.project_id}
          onChange={(e) => updateFilter('project_id', e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={filters.assigned_to}
          onChange={(e) => updateFilter('assigned_to', e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Assignees</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 lg:col-span-2">
          <label className="text-xs font-medium text-slate-500">Due Date:</label>
          <input
            type="date"
            value={filters.due_date}
            onChange={(e) => updateFilter('due_date', e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          {filters.due_date && (
            <button
              type="button"
              onClick={() => updateFilter('due_date', '')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks match your filters" description="Try clearing one or more filters." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Task</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Assignee</th>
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
                    <td className="px-5 py-3 text-slate-600">{task.project?.name}</td>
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
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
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
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={editingTask}
        onSaved={fetchTasks}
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
        message={`Delete task "${deletingTask?.title}"?`}
        confirmLabel="Delete"
        loading={actionLoading}
      />
    </div>
  );
}
