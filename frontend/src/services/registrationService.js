import api from './api';

export const registrationService = {
  registerForEvent: (eventId) => api.post('/registrations/register/', { event_id: eventId }).then((r) => r.data),
  getMyRegistrations: () => api.get('/registrations/my/').then((r) => r.data),
  getRegistrationById: (id) => api.get(`/registrations/${id}/`).then((r) => r.data),
  cancelRegistration: (id) => api.post(`/registrations/${id}/cancel/`).then((r) => r.data),

  getAdminRegistrations: (params) => api.get('/admin/registrations/', { params }).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/admin/registrations/${id}/status/`, { status }).then((r) => r.data),
  updateAttendance: (id, attendance) =>
    api.patch(`/admin/registrations/${id}/attendance/`, { attendance }).then((r) => r.data),
  verifyQrTicket: (qrCodeToken, markPresent = true) =>
    api.post('/admin/registrations/verify-qr/', { qr_code_token: qrCodeToken, mark_present: markPresent }).then((r) => r.data),
  getEventParticipants: (eventId) => api.get(`/admin/events/${eventId}/participants/`).then((r) => r.data),
};
