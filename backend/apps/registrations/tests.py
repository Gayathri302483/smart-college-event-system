from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import StudentProfile, User
from apps.events.models import Category, Event
from apps.registrations.models import Registration


class RegistrationsAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin_reg',
            email='admin_reg@college.edu',
            password='password123',
            full_name='Admin Reg',
            role=User.Role.ADMIN,
            is_verified=True,
        )
        self.student = User.objects.create_user(
            username='stu_reg@student.edu',
            email='stu_reg@student.edu',
            password='password123',
            full_name='Amit Test',
            role=User.Role.STUDENT,
            is_verified=True,
        )
        StudentProfile.objects.create(user=self.student, roll_number='CS2026010', department='Computer Science')
        self.category = Category.objects.create(name='Workshop', badge_color='success')
        self.event = Event.objects.create(
            title='Django REST Lab',
            description='Hands-on lab.',
            category=self.category,
            event_date=timezone.now() + timedelta(days=7),
            registration_deadline=timezone.now() + timedelta(days=5),
            venue='Lab 1',
            seat_limit=2,
            available_seats=2,
            created_by=self.admin,
        )

    def test_full_registration_approval_qr_attendance_and_cancel_workflow(self):
        self.client.force_authenticate(user=self.student)

        # Register
        reg_resp = self.client.post('/api/registrations/register/', {'event_id': self.event.id}, format='json')
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        reg_id = reg_resp.data['registration']['id']
        qr_token = reg_resp.data['registration']['qr_code_token']
        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 1)

        # Duplicate prevented
        dup_resp = self.client.post('/api/registrations/register/', {'event_id': self.event.id}, format='json')
        self.assertEqual(dup_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Admin approves and verifies via QR
        self.client.force_authenticate(user=self.admin)
        approve_resp = self.client.patch(
            f'/api/admin/registrations/{reg_id}/status/', {'status': 'APPROVED'}, format='json'
        )
        self.assertEqual(approve_resp.status_code, status.HTTP_200_OK)

        qr_resp = self.client.post(
            '/api/admin/registrations/verify-qr/', {'qr_code_token': qr_token, 'mark_present': True}, format='json'
        )
        self.assertEqual(qr_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(qr_resp.data['verified'])
        self.assertTrue(qr_resp.data['registration']['certificate_unlocked'])

        # Student cannot cancel after PRESENT
        self.client.force_authenticate(user=self.student)
        cancel_blocked = self.client.post(f'/api/registrations/{reg_id}/cancel/')
        self.assertEqual(cancel_blocked.status_code, status.HTTP_400_BAD_REQUEST)

    def test_student_cancel_and_admin_reject_restores_seat(self):
        self.client.force_authenticate(user=self.student)
        reg_resp = self.client.post('/api/registrations/register/', {'event_id': self.event.id}, format='json')
        reg_id = reg_resp.data['registration']['id']

        cancel_resp = self.client.post(f'/api/registrations/{reg_id}/cancel/')
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 2)

        # Re-register after cancel works cleanly
        rereg_resp = self.client.post('/api/registrations/register/', {'event_id': self.event.id}, format='json')
        self.assertEqual(rereg_resp.status_code, status.HTTP_201_CREATED)
        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 1)

        # Admin reject restores seat
        self.client.force_authenticate(user=self.admin)
        reject_resp = self.client.patch(
            f'/api/admin/registrations/{reg_id}/status/', {'status': 'REJECTED'}, format='json'
        )
        self.assertEqual(reject_resp.status_code, status.HTTP_200_OK)
        self.event.refresh_from_db()
        self.assertEqual(self.event.available_seats, 2)
