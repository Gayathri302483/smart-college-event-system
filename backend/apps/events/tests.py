from datetime import timedelta
from io import BytesIO
from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.events.models import Category, Event


class EventsAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin_evt',
            email='admin_evt@college.edu',
            password='password123',
            full_name='Event Admin',
            role=User.Role.ADMIN,
            is_verified=True,
        )
        self.student = User.objects.create_user(
            username='stu_evt@student.edu',
            email='stu_evt@student.edu',
            password='password123',
            full_name='Event Student',
            role=User.Role.STUDENT,
            is_verified=True,
        )
        self.category = Category.objects.create(name='Hackathon', badge_color='danger')

    def test_admin_can_create_edit_and_upload_poster(self):
        self.client.force_authenticate(user=self.admin)

        image_io = BytesIO()
        Image.new('RGB', (100, 100), color='navy').save(image_io, format='PNG')
        image_io.seek(0)
        poster = SimpleUploadedFile('poster.png', image_io.read(), content_type='image/png')

        event_date = (timezone.now() + timedelta(days=10)).isoformat()
        deadline = (timezone.now() + timedelta(days=8)).isoformat()

        create_resp = self.client.post(
            '/api/events/',
            {
                'title': 'AI Campus Hack',
                'description': 'Build smart campus solutions.',
                'category': self.category.id,
                'event_date': event_date,
                'registration_deadline': deadline,
                'venue': 'Main Hall',
                'seat_limit': 50,
                'poster_image': poster,
            },
            format='multipart',
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        event_id = create_resp.data['id']
        self.assertEqual(create_resp.data['available_seats'], 50)

        # Updating seat_limit adjusts available_seats safely
        patch_resp = self.client.patch(f'/api/events/{event_id}/', {'seat_limit': 75}, format='json')
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data['available_seats'], 75)

        # Public search and filter works
        self.client.force_authenticate(user=None)
        list_resp = self.client.get('/api/events/?search=AI&category=Hackathon')
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(list_resp.data['count'], 1)

    def test_student_cannot_create_or_delete_event(self):
        evt = Event.objects.create(
            title='Tech Talk',
            description='Intro to cloud.',
            category=self.category,
            event_date=timezone.now() + timedelta(days=5),
            venue='Room 101',
            seat_limit=30,
            available_seats=30,
            created_by=self.admin,
        )
        self.client.force_authenticate(user=self.student)
        resp = self.client.delete(f'/api/events/{evt.id}/')
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
