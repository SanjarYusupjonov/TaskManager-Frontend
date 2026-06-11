import api from './client';

export const userApi = {
  getAll: () => api.get('/users').then(r => r.data),
  getById: (id) => api.get(`/users/${id}`).then(r => r.data),
  // Creating users goes through /auth/register (no POST /users endpoint in backend)
  create: (data) => api.post('/auth/register', data).then(r => r.data),
  update: (id, data) => api.put(`/users/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/users/${id}`),
  assignRole: (id, role) => api.patch(`/users/${id}/role`, { role }).then(r => r.data),
};
