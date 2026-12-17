import api from './api';

export const analyticsService = {
  getPublicStats: () => api.get('/public/stats/').then((r) => r.data),
  getAdminAnalytics: () => api.get('/admin/analytics/').then((r) => r.data),
  askChatbot: (query) => api.post('/chatbot/', { query }).then((r) => r.data),
};
