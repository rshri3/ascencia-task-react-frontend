const STATUS_STYLES = {
  PENDING: 'bg-slate-100 text-slate-700 ring-slate-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 ring-blue-200',
  DONE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  OVERDUE: 'bg-rose-50 text-rose-700 ring-rose-200',
  CLOSED: 'bg-zinc-200 text-zinc-800 ring-zinc-300',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  COMPLETED: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  ON_HOLD: 'bg-amber-50 text-amber-700 ring-amber-200',
  ADMIN: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  USER: 'bg-slate-100 text-slate-700 ring-slate-200',
};

const LABELS = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
  OVERDUE: 'Overdue',
  CLOSED: 'Closed',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
  ADMIN: 'Admin',
  USER: 'User',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
  const label = LABELS[status] || status;

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
}
