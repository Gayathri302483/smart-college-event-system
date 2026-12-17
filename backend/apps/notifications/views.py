from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminRole
from apps.events.models import Event
from apps.registrations.models import Registration
from .models import Notification
from .serializers import NotificationSerializer


class MyNotificationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Notification.objects.filter(recipient=request.user).order_by('-created_at')
        unread_count = queryset.filter(is_read=False).count()
        return Response(
            {
                'unread_count': unread_count,
                'notifications': NotificationSerializer(queryset[:50], many=True).data,
            }
        )


class MarkNotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        notification = get_object_or_404(Notification, pk=pk, recipient=request.user)
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=['is_read'])
        return Response({'message': 'Notification marked as read.', 'notification': NotificationSerializer(notification).data})


class MarkAllNotificationsReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({'message': f'{updated} notifications marked as read.', 'updated_count': updated})


class AdminSendNotificationView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        recent = Notification.objects.select_related('recipient').order_by('-created_at')[:30]
        return Response({'notifications': NotificationSerializer(recent, many=True).data})

    @transaction.atomic
    def post(self, request):
        target_type = (request.data.get('target_type') or '').strip().lower()
        title = (request.data.get('title') or '').strip()
        message = (request.data.get('message') or '').strip()
        notification_type = (request.data.get('notification_type') or Notification.Type.INFO).strip().upper()
        student_id = request.data.get('student_id')
        event_id = request.data.get('event_id')

        if not title or not message:
            return Response({'detail': 'Title and message are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if notification_type not in dict(Notification.Type.choices):
            notification_type = Notification.Type.INFO

        recipients = []
        if target_type == 'all_students':
            recipients = list(User.objects.filter(role=User.Role.STUDENT, is_active=True))
        elif target_type == 'student':
            if not student_id:
                return Response({'detail': 'student_id is required for single student notifications.'}, status=status.HTTP_400_BAD_REQUEST)
            student = get_object_or_404(User, pk=student_id, role=User.Role.STUDENT)
            recipients = [student]
        elif target_type == 'event_participants':
            if not event_id:
                return Response({'detail': 'event_id is required for event participant notifications.'}, status=status.HTTP_400_BAD_REQUEST)
            event = get_object_or_404(Event, pk=event_id)
            reg_user_ids = (
                Registration.objects.filter(event=event)
                .exclude(status__in=[Registration.Status.REJECTED, Registration.Status.CANCELLED])
                .values_list('student_id', flat=True)
                .distinct()
            )
            recipients = list(User.objects.filter(id__in=reg_user_ids))
        else:
            return Response(
                {'detail': 'target_type must be one of: all_students, student, event_participants.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not recipients:
            return Response(
                {'detail': 'No matching recipients found for this target.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        objs = [
            Notification(
                recipient=user,
                title=title,
                message=message,
                notification_type=notification_type,
            )
            for user in recipients
        ]
        Notification.objects.bulk_create(objs)

        return Response(
            {
                'message': f'Notification sent to {len(objs)} student(s).',
                'sent_count': len(objs),
            },
            status=status.HTTP_201_CREATED,
        )
