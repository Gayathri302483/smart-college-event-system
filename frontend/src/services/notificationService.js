import api from './api';

export const notificationService = {
  getMyNotifications: () => api.get('/notifications/').then((r) => r.data),
  markAsRead: (id) => api.post(`/notifications/${id}/read/`).then((r) => r.data),
  markAllAsRead: () => api.post('/notifications/read-all/').then((r) => r.data),
  getAdminNotifications: () => api.get('/admin/notifications/').then((r) => r.data),
  sendNotification: (payload) => api.post('/admin/notifications/', payload).then((r) => r.data),
};
