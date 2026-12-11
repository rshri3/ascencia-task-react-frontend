import apiClient from './client';

export const authApi = {
  login: (payload) => apiClient.post('/login', payload),
  register: (payload) => apiClient.post('/register', payload),
  logout: () => apiClient.post('/logout'),
  me: () => apiClient.get('/user'),
  forgotPassword: (payload) => apiClient.post('/forgot-password', payload),
};

export const dashboardApi = {
  getStats: () => apiClient.get('/dashboard/stats'),
};

export const projectsApi = {
  list: (params) => apiClient.get('/projects', { params }),
  get: (id) => apiClient.get(`/projects/${id}`),
  create: (payload) => apiClient.post('/projects', payload),
  update: (id, payload) => apiClient.put(`/projects/${id}`, payload),
  remove: (id) => apiClient.delete(`/projects/${id}`),
  tasks: (id, params) => apiClient.get(`/projects/${id}/tasks`, { params }),
};

export const tasksApi = {
  list: (params) => apiClient.get('/tasks', { params }),
  get: (id) => apiClient.get(`/tasks/${id}`),
  create: (payload) => apiClient.post('/tasks', payload),
  update: (id, payload) => apiClient.put(`/tasks/${id}`, payload),
  remove: (id) => apiClient.delete(`/tasks/${id}`),
  close: (id, payload = {}) => apiClient.post(`/tasks/${id}/close`, payload),
};

export const myTasksApi = {
  list: (params) => apiClient.get('/my-tasks', { params }),
  get: (id) => apiClient.get(`/my-tasks/${id}`),
  updateStatus: (id, payload) => apiClient.patch(`/my-tasks/${id}/status`, payload),
};

export const usersApi = {
  list: (params) => apiClient.get('/users', { params }),
  get: (id) => apiClient.get(`/users/${id}`),
  create: (payload) => apiClient.post('/users', payload),
  update: (id, payload) => apiClient.put(`/users/${id}`, payload),
  toggleActive: (id) => apiClient.patch(`/users/${id}/toggle-active`),
};
