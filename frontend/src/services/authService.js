import api from './api';

export const authService = {
  register: (payload) => api.post('/auth/register/', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login/', payload).then((r) => r.data),
  verifyOtp: (payload) => api.post('/auth/verify-otp/', payload).then((r) => r.data),
  resendOtp: (payload) => api.post('/auth/resend-otp/', payload).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password/', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password/', payload).then((r) => r.data),
  getProfile: () => api.get('/auth/profile/').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile/', payload).then((r) => r.data),
  getAdminStudents: (params) => api.get('/admin/students/', { params }).then((r) => r.data),
};
