import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  PlayCircle,
  Plus,
} from 'lucide-react';
import { dashboardApi, tasksApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDate, formatDateTime } from '../utils/format';

export function AdminDashboardPage() {
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [closingTask, setClosingTask] = useState(null);
  const [closeRemarks, setCloseRemarks] = useState('');
  const [closingSubmitting, setClosingSubmitting] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data.data);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load dashboard statistics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleCloseOverdue = async () => {
    if (!closingTask) return;
    setClosingSubmitting(true);
    try {
      await tasksApi.close(closingTask.id, { remarks: closeRemarks.trim() || undefined });
      addToast('Overdue task closed successfully.', 'success');
      setClosingTask(null);
      setCloseRemarks('');
      await loadStats();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not close overdue task.'), 'error');
    } finally {
      setClosingSubmitting(false);
    }
  };

  if (loading || !stats) {
    return <LoadingSpinner label="Loading dashboard metrics..." />;
  }

  const { summary, status_breakdown, priority_breakdown, recent_projects, recent_tasks, overdue_task_list } = stats;

  const kpis = [
    {
      label: 'Total Projects',
      value: summary.total_projects,
      sub: `${summary.active_projects} active`,
      icon: FolderKanban,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Tasks',
      value: summary.total_tasks,
      sub: `${summary.closed_tasks} closed`,
      icon: ListTodo,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Pending Tasks',
      value: summary.pending_tasks,
      sub: 'Awaiting start',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'In Progress Tasks',
      value: summary.in_progress_tasks,
      sub: 'Active work',
      icon: PlayCircle,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Completed Tasks',
      value: summary.completed_tasks,
      sub: 'Done',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Overdue Tasks',
      value: summary.overdue_tasks,
      sub: 'Requires admin review',
      icon: AlertCircle,
      accent: 'bg-rose-50 text-rose-600',
    },
  ];

  const totalTasksForBars = Math.max(summary.total_tasks, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live project progress, task throughput, and overdue escalation overview
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View Projects
          </Link>
          <Link
            to="/tasks/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Task
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{item.label}</span>
                <div className={`rounded-lg p-2 ${item.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
              <p className="mt-0.5 text-xs text-slate-500">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Task Status Overview</h2>
          <div className="mt-4 space-y-3">
            {[
              { key: 'PENDING', label: 'Pending', bar: 'bg-slate-400' },
              { key: 'IN_PROGRESS', label: 'In Progress', bar: 'bg-blue-600' },
              { key: 'DONE', label: 'Done', bar: 'bg-emerald-600' },
              { key: 'OVERDUE', label: 'Overdue', bar: 'bg-rose-600' },
              { key: 'CLOSED', label: 'Closed', bar: 'bg-zinc-600' },
            ].map((row) => {
              const count = status_breakdown[row.key] || 0;
              const pct = Math.round((count / totalTasksForBars) * 100);
              return (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Task Priority Breakdown</h2>
          <div className="mt-4 space-y-3">
            {[
              { key: 'URGENT', label: 'Urgent', bar: 'bg-rose-600' },
              { key: 'HIGH', label: 'High', bar: 'bg-amber-500' },
              { key: 'MEDIUM', label: 'Medium', bar: 'bg-sky-500' },
              { key: 'LOW', label: 'Low', bar: 'bg-slate-400' },
            ].map((row) => {
              const count = priority_breakdown[row.key] || 0;
              const pct = Math.round((count / totalTasksForBars) * 100);
              return (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Overdue Tasks */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Overdue Task List</h2>
            <p className="text-xs text-slate-500">
              Tasks flagged by the overdue automation service awaiting administrator closure
            </p>
          </div>
          <Link to="/tasks?status=OVERDUE" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
            View all overdue
          </Link>
        </div>

        {overdue_task_list.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-500">No overdue tasks at the moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Task</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Assignee</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue_task_list.map((task) => (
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
                    <td className="px-5 py-3 text-rose-600">{formatDateTime(task.due_date)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/tasks/${task.id}`}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => setClosingTask(task)}
                          className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          Close Task
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Projects & Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Projects</h2>
            <Link to="/projects" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent_projects.map((proj) => (
              <Link
                key={proj.id}
                to={`/projects/${proj.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-medium text-slate-900">{proj.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatDate(proj.start_date)} – {formatDate(proj.end_date)} · {proj.tasks_count} tasks
                  </p>
                </div>
                <StatusBadge status={proj.status} />
              </Link>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Tasks</h2>
            <Link to="/tasks" className="text-xs font-medium text-indigo-600 hover:text-indigo-500">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent_tasks.map((task) => (
              <Link
                key={task.id}
                to={`/tasks/${task.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {task.project?.name} · {task.assignee?.name}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(closingTask)}
        onClose={() => {
          setClosingTask(null);
          setCloseRemarks('');
        }}
        onConfirm={handleCloseOverdue}
        title="Close Overdue Task"
        message={`Close "${closingTask?.title}"? Closed tasks cannot be reopened by users.`}
        confirmLabel="Close Task"
        loading={closingSubmitting}
      >
        <textarea
          rows={2}
          value={closeRemarks}
          onChange={(e) => setCloseRemarks(e.target.value)}
          placeholder="Optional closure remarks..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </ConfirmDialog>
    </div>
  );
}
