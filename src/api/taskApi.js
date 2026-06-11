import api from './client';

export const taskApi = {
  search: (params) => api.get('/tasks', { params }).then(r => r.data),
  getById: (id) => api.get(`/tasks/${id}`).then(r => r.data),
  create: (data) => api.post('/tasks', data).then(r => r.data),
  update: (id, data) => api.put(`/tasks/${id}`, data).then(r => r.data),
  changeStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }).then(r => r.data),
  delete: (id) => api.delete(`/tasks/${id}`),
  getHistory: (id) => api.get(`/tasks/${id}/history`).then(r => r.data),
  getComments: (id) => api.get(`/tasks/${id}/comments`).then(r => r.data),
  addComment: (id, message) => api.post(`/tasks/${id}/comments`, { message }).then(r => r.data),
  editComment: (commentId, message) => api.put(`/comments/${commentId}`, { message }).then(r => r.data),
  deleteComment: (commentId) => api.delete(`/comments/${commentId}`),
};
