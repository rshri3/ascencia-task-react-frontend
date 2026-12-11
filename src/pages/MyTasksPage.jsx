import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Lock, Play, Search } from 'lucide-react';
import { myTasksApi } from '../api/endpoints';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../utils/format';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'DONE', label: 'Done' },
  { key: 'OVERDUE', label: 'Overdue' },
];

export function MyTasksPage() {
  const { addToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchMyTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await myTasksApi.list({
        status: statusFilter || undefined,
        search: search.trim() || undefined,
        page,
        per_page: 10,
      });
      setTasks(response.data.data || []);
      setMeta(response.data.meta || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load your assigned tasks.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page, addToast]);

  useEffect(() => {
    const timer = window.setTimeout(fetchMyTasks, 200);
    return () => window.clearTimeout(timer);
  }, [fetchMyTasks]);

  const handleStatusUpdate = async (taskId, nextStatus) => {
    setUpdatingId(taskId);
    try {
      await myTasksApi.updateStatus(taskId, { status: nextStatus });
      addToast(`Task updated to ${nextStatus}.`, 'success');
      fetchMyTasks();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to update task status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Tasks</h1>
        <p className="text-sm text-slate-500">
          Track and progress tasks assigned directly to your account
        </p>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Task status filter">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key || 'ALL'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search your tasks..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading assigned tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No assigned tasks found"
          description="There are no tasks matching the selected filter."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Task</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const busy = updatingId === task.id;
                  return (
                    <tr key={task.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        <Link to={`/tasks/${task.id}`} className="hover:text-indigo-600">
                          {task.title}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {task.project && (
                          <Link
                            to={`/projects/${task.project.id}`}
                            className="hover:text-indigo-600"
                          >
                            {task.project.name}
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td
                        className={`px-5 py-3 ${
                          task.status === 'OVERDUE' ? 'font-medium text-rose-600' : 'text-slate-600'
                        }`}
                      >
                        {formatDateTime(task.due_date)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {task.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusUpdate(task.id, 'IN_PROGRESS')}
                              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Play className="h-3 w-3" />
                              Start
                            </button>
                          )}
                          {task.status === 'IN_PROGRESS' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusUpdate(task.id, 'DONE')}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Mark Done
                            </button>
                          )}
                          {(task.status === 'OVERDUE' || task.status === 'CLOSED') && (
                            <span
                              title="Only an administrator can close overdue tasks"
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500"
                            >
                              <Lock className="h-3 w-3" />
                              Locked
                            </span>
                          )}
                          <Link
                            to={`/tasks/${task.id}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View details & history"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
