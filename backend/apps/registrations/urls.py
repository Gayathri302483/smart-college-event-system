from django.urls import path
from .views import (
    AdminAttendanceUpdateView,
    AdminEventParticipantsView,
    AdminRegistrationListView,
    AdminRegistrationStatusView,
    AdminVerifyQRAttendanceView,
    CancelRegistrationView,
    MyRegistrationsView,
    RegisterForEventView,
    RegistrationDetailView,
)

urlpatterns = [
    path('registrations/register/', RegisterForEventView.as_view(), name='register-event'),
    path('registrations/my/', MyRegistrationsView.as_view(), name='my-registrations'),
    path('registrations/<int:pk>/', RegistrationDetailView.as_view(), name='registration-detail'),
    path('registrations/<int:pk>/cancel/', CancelRegistrationView.as_view(), name='cancel-registration'),
    path('admin/registrations/', AdminRegistrationListView.as_view(), name='admin-registrations'),
    path('admin/registrations/<int:pk>/status/', AdminRegistrationStatusView.as_view(), name='admin-registration-status'),
    path('admin/registrations/<int:pk>/attendance/', AdminAttendanceUpdateView.as_view(), name='admin-registration-attendance'),
    path('admin/registrations/verify-qr/', AdminVerifyQRAttendanceView.as_view(), name='admin-verify-qr'),
    path('admin/events/<int:event_id>/participants/', AdminEventParticipantsView.as_view(), name='admin-event-participants'),
]
