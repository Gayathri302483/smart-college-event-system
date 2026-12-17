from django.urls import path
from .views import (
    AdminSendNotificationView,
    MarkAllNotificationsReadView,
    MarkNotificationReadView,
    MyNotificationsView,
)

urlpatterns = [
    path('notifications/', MyNotificationsView.as_view(), name='my-notifications'),
    path('notifications/<int:pk>/read/', MarkNotificationReadView.as_view(), name='mark-notification-read'),
    path('notifications/read-all/', MarkAllNotificationsReadView.as_view(), name='mark-all-notifications-read'),
    path('admin/notifications/', AdminSendNotificationView.as_view(), name='admin-notifications'),
]
