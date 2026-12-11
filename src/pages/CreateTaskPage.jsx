import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { projectsApi, tasksApi, usersApi } from '../api/endpoints';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, extractValidationErrors } from '../utils/format';

export function CreateTaskPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [form, setForm] = useState({
    project_id: '',
    title: '',
    description: '',
    assigned_to: '',
    priority: 'MEDIUM',
    due_date: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      projectsApi.list({ per_page: 100 }),
      usersApi.list({ per_page: 100, is_active: true }),
    ])
      .then(([projRes, userRes]) => {
        setProjects(projRes.data.data || []);
        setUsers(userRes.data.data || []);
      })
      .catch(() => {
        addToast('Failed to load projects or active users.', 'error');
      })
      .finally(() => setLoadingOptions(false));
  }, [addToast]);

  const validate = () => {
    const next = {};
    if (!form.project_id) next.project_id = ['Please select a project.'];
    if (!form.title.trim()) next.title = ['Task title is required.'];
    if (!form.assigned_to) next.assigned_to = ['Please select a user to assign.'];
    if (!form.priority) next.priority = ['Please select a priority.'];
    if (!form.due_date) next.due_date = ['Please select a due date and time.'];
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await tasksApi.create({
        project_id: Number(form.project_id),
        assigned_to: Number(form.assigned_to),
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        due_date: new Date(form.due_date).toISOString(),
      });
      const created = response.data.data;
      addToast('Task created and assigned successfully.', 'success');
      navigate(`/tasks/${created.id}`);
    } catch (err) {
      const validation = extractValidationErrors(err);
      if (Object.keys(validation).length > 0) {
        setErrors(validation);
      } else {
        addToast(extractErrorMessage(err, 'Failed to create task.'), 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return <LoadingSpinner label="Preparing task form..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Tasks
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-900">Create Task</h1>
          <p className="mt-1 text-sm text-slate-500">
            New tasks are initialized with PENDING status and recorded in the audit history.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-slate-700">Select Project *</label>
            <select
              value={form.project_id}
              onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Choose a project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </option>
              ))}
            </select>
            {errors.project_id && (
              <p className="mt-1 text-xs text-rose-600">{errors.project_id[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Task Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="Enter clear task deliverable"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title[0]}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="Provide detailed instructions, acceptance criteria, or links..."
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Assign User *</label>
              <select
                value={form.assigned_to}
                onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Choose an active user...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
              {errors.assigned_to && (
                <p className="mt-1 text-xs text-rose-600">{errors.assigned_to[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Priority *</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
              {errors.priority && (
                <p className="mt-1 text-xs text-rose-600">{errors.priority[0]}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Due Date &amp; Time *</label>
            <input
              type="datetime-local"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.due_date && (
              <p className="mt-1 text-xs text-rose-600">{errors.due_date[0]}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Link
              to="/tasks"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
