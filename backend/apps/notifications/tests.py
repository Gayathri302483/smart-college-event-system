from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import StudentProfile, User
from apps.events.models import Category, Event
from apps.notifications.models import Notification
from apps.registrations.models import Registration


class NotificationsAndAnalyticsTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin_notif',
            email='admin_notif@college.edu',
            password='password123',
            full_name='Admin Notif',
            role=User.Role.ADMIN,
            is_verified=True,
        )
        self.student = User.objects.create_user(
            username='stu_notif@student.edu',
            email='stu_notif@student.edu',
            password='password123',
            full_name='Student Notif',
            role=User.Role.STUDENT,
            is_verified=True,
        )
        StudentProfile.objects.create(user=self.student, roll_number='IT2026005', department='Information Technology')
        cat = Category.objects.create(name='Seminar', badge_color='info')
        self.event = Event.objects.create(
            title='Cloud Computing Seminar',
            description='Cloud seminar.',
            category=cat,
            event_date=timezone.now() + timedelta(days=3),
            venue='Auditorium',
            seat_limit=40,
            available_seats=39,
            created_by=self.admin,
        )
        Registration.objects.create(
            student=self.student,
            event=self.event,
            status=Registration.Status.APPROVED,
            qr_code_token='REG-IT2026005-1-TEST01',
        )

    def test_admin_send_notification_and_student_read(self):
        self.client.force_authenticate(user=self.admin)
        send_resp = self.client.post(
            '/api/admin/notifications/',
            {
                'target_type': 'event_participants',
                'event_id': self.event.id,
                'title': 'Venue Update',
                'message': 'Please arrive 15 minutes early.',
                'notification_type': 'INFO',
            },
            format='json',
        )
        self.assertEqual(send_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(send_resp.data['sent_count'], 1)

        self.client.force_authenticate(user=self.student)
        inbox = self.client.get('/api/notifications/')
        self.assertEqual(inbox.status_code, status.HTTP_200_OK)
        self.assertEqual(inbox.data['unread_count'], 1)

        read_all = self.client.post('/api/notifications/read-all/')
        self.assertEqual(read_all.status_code, status.HTTP_200_OK)
        self.assertEqual(Notification.objects.filter(recipient=self.student, is_read=False).count(), 0)

    def test_public_stats_analytics_and_chatbot(self):
        stats = self.client.get('/api/public/stats/')
        self.assertEqual(stats.status_code, status.HTTP_200_OK)
        self.assertEqual(stats.data['total_events'], 1)

        chat = self.client.post('/api/chatbot/', {'query': 'upcoming events'}, format='json')
        self.assertEqual(chat.status_code, status.HTTP_200_OK)
        self.assertTrue(chat.data['has_events'])

        self.client.force_authenticate(user=self.admin)
        analytics = self.client.get('/api/admin/analytics/')
        self.assertEqual(analytics.status_code, status.HTTP_200_OK)
        self.assertEqual(analytics.data['summary']['approved_registrations'], 1)
