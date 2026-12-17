import api from './api';

export const eventService = {
  getCategories: () => api.get('/categories/').then((r) => r.data),
  createCategory: (payload) => api.post('/categories/', payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/categories/${id}/`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/categories/${id}/`),

  getEvents: (params) => api.get('/events/', { params }).then((r) => r.data),
  getEventById: (id) => api.get(`/events/${id}/`).then((r) => r.data),
  createEvent: (formData) => api.post('/events/', formData).then((r) => r.data),
  updateEvent: (id, formData) => api.patch(`/events/${id}/`, formData).then((r) => r.data),
  deleteEvent: (id) => api.delete(`/events/${id}/`),
};
