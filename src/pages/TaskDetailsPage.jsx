import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit2,
  Lock,
  Play,
  Trash2,
} from 'lucide-react';
import { myTasksApi, tasksApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PriorityBadge } from '../components/PriorityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { TaskFormModal } from '../components/TaskFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../utils/format';

export function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();
  const { addToast } = useToast();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    try {
      const response = isAdmin ? await tasksApi.get(id) : await myTasksApi.get(id);
      setTask(response.data.data);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to load task details.'), 'error');
      setTask(null);
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, addToast]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleUserTransition = async (targetStatus) => {
    setSubmitting(true);
    try {
      const response = await myTasksApi.updateStatus(task.id, {
        status: targetStatus,
        remarks: remarks.trim() || undefined,
      });
      setTask(response.data.data);
      setRemarks('');
      addToast(`Task moved to ${targetStatus}.`, 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not update task status.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseOverdue = async () => {
    setSubmitting(true);
    try {
      const response = await tasksApi.close(task.id, {
        remarks: remarks.trim() || undefined,
      });
      setTask(response.data.data);
      setRemarks('');
      setCloseDialogOpen(false);
      addToast('Overdue task closed successfully.', 'success');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not close overdue task.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async () => {
    setSubmitting(true);
    try {
      await tasksApi.remove(task.id);
      addToast('Task deleted successfully.', 'success');
      navigate('/tasks', { replace: true });
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to delete task.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading task details..." />;
  }

  if (!task) {
    return (
      <EmptyState
        title="Task not found"
        description="This task does not exist or is not assigned to your account."
        action={
          <Link
            to={isAdmin ? '/tasks' : '/my-tasks'}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            Back to tasks
          </Link>
        }
      />
    );
  }

  const isAssignee = Number(task.assigned_to) === Number(user?.id);
  const canMoveToInProgress = isAssignee && task.status === 'PENDING';
  const canMoveToDone = isAssignee && task.status === 'IN_PROGRESS';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isAdmin ? '/tasks' : '/my-tasks'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {isAdmin ? 'All Tasks' : 'My Tasks'}
        </Link>

        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit2 className="h-4 w-4" />
              Edit / Reassign
            </button>
            {task.status === 'OVERDUE' && (
              <button
                type="button"
                onClick={() => setCloseDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                <Lock className="h-4 w-4" />
                Close Overdue Task
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Main Details Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{task.title}</h1>
              {task.project && (
                <Link
                  to={`/projects/${task.project.id}`}
                  className="mt-1 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Project: {task.project.name}
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={task.priority} />
              <StatusBadge status={task.status} />
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
              {task.description || 'No description provided for this task.'}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Assigned To</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {task.assignee?.name} ({task.assignee?.email})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Due Date</dt>
              <dd
                className={`mt-0.5 font-medium ${
                  task.status === 'OVERDUE' ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatDateTime(task.due_date)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Completed At</dt>
              <dd className="mt-0.5 text-slate-700">{formatDateTime(task.completed_at)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Closed At / By</dt>
              <dd className="mt-0.5 text-slate-700">
                {task.closed_at
                  ? `${formatDateTime(task.closed_at)}${
                      task.closed_by_user ? ` by ${task.closed_by_user.name}` : ''
                    }`
                  : '—'}
              </dd>
            </div>
          </dl>

          {/* Status Transition Controls for Assignee */}
          {!isAdmin && isAssignee && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h2 className="text-sm font-semibold text-slate-900">Update Task Status</h2>

              {task.status === 'OVERDUE' && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    This task is <strong>OVERDUE</strong>. Users cannot move overdue tasks back to
                    In Progress or close them. Please contact an administrator.
                  </span>
                </div>
              )}

              {task.status === 'CLOSED' && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-zinc-300 bg-zinc-100 p-3 text-sm text-zinc-800">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>This task has been closed by an administrator and cannot be reopened.</span>
                </div>
              )}

              {task.status === 'DONE' && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>This task is completed.</span>
                </div>
              )}

              {(canMoveToInProgress || canMoveToDone) && (
                <div className="mt-3 space-y-3">
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional status update remarks..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    {canMoveToInProgress && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleUserTransition('IN_PROGRESS')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Play className="h-4 w-4" />
                        Start Task (In Progress)
                      </button>
                    )}
                    {canMoveToDone && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleUserTransition('DONE')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark as Done
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Status History Timeline */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Status History</h2>
          </div>

          {!task.status_histories || task.status_histories.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No status changes recorded.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {task.status_histories.map((entry) => (
                <li key={entry.id} className="relative border-l-2 border-slate-200 pl-4">
                  <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {entry.old_status && (
                      <>
                        <StatusBadge status={entry.old_status} />
                        <span className="text-slate-400">→</span>
                      </>
                    )}
                    <StatusBadge status={entry.new_status} />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700">
                    {entry.remarks || 'Status updated.'}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {entry.changed_by_user
                      ? entry.changed_by_user.name
                      : 'Automated Overdue Scheduler'}{' '}
                    · {formatDateTime(entry.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {isAdmin && (
        <>
          <TaskFormModal
            open={editModalOpen}
            onClose={() => setEditModalOpen(false)}
            task={task}
            onSaved={setTask}
          />
          <ConfirmDialog
            open={closeDialogOpen}
            onClose={() => setCloseDialogOpen(false)}
            onConfirm={handleCloseOverdue}
            title="Close Overdue Task"
            message={`Close "${task.title}"? Once closed, it cannot be reopened by users.`}
            confirmLabel="Close Task"
            loading={submitting}
          >
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional closure remarks..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </ConfirmDialog>
          <ConfirmDialog
            open={deleteDialogOpen}
            onClose={() => setDeleteDialogOpen(false)}
            onConfirm={handleDeleteTask}
            title="Delete Task"
            message={`Permanently delete "${task.title}"?`}
            confirmLabel="Delete Task"
            loading={submitting}
          />
        </>
      )}
    </div>
  );
}
