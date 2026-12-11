import { useEffect, useState } from 'react';
import { projectsApi } from '../api/endpoints';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, extractValidationErrors } from '../utils/format';
import { Modal } from './Modal';

const INITIAL_FORM = {
  name: '',
  description: '',
  start_date: '',
  end_date: '',
  status: 'ACTIVE',
};

export function ProjectFormModal({ open, onClose, project = null, onSaved }) {
  const { addToast } = useToast();
  const isEditing = Boolean(project);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (project) {
      setForm({
        name: project.name || '',
        description: project.description || '',
        start_date: project.start_date || '',
        end_date: project.end_date || '',
        status: project.status || 'ACTIVE',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, project]);

  const validateClient = () => {
    const next = {};
    if (!form.name.trim()) next.name = ['Project name is required.'];
    if (!form.start_date) next.start_date = ['Start date is required.'];
    if (!form.end_date) next.end_date = ['End date is required.'];
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      next.end_date = ['End date must be on or after the start date.'];
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const response = isEditing
        ? await projectsApi.update(project.id, form)
        : await projectsApi.create(form);

      addToast(
        isEditing ? 'Project updated successfully.' : 'Project created successfully.',
        'success'
      );
      onSaved(response.data.data);
      onClose();
    } catch (err) {
      const validation = extractValidationErrors(err);
      if (Object.keys(validation).length > 0) {
        setErrors(validation);
      } else {
        addToast(extractErrorMessage(err, 'Unable to save project.'), 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-slate-700">Project Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder="e.g. Student Admissions Portal"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name[0]}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder="Outline the scope and deliverables..."
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description[0]}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Start Date *</label>
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.start_date && (
              <p className="mt-1 text-xs text-rose-600">{errors.start_date[0]}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">End Date *</label>
            <input
              type="date"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.end_date && (
              <p className="mt-1 text-xs text-rose-600">{errors.end_date[0]}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
          </select>
          {errors.status && <p className="mt-1 text-xs text-rose-600">{errors.status[0]}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : isEditing ? 'Update Project' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
