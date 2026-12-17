from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import OTPVerification, StudentProfile, User


@override_settings(DEBUG=True)
class AccountsAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin_test',
            email='admin_test@college.edu',
            password='adminpassword',
            full_name='Admin Tester',
            role=User.Role.ADMIN,
            is_verified=True,
        )

    def test_student_registration_otp_and_login_flow(self):
        reg_resp = self.client.post(
            '/api/auth/register/',
            {
                'email': 'newstudent@student.edu',
                'password': 'password123',
                'confirm_password': 'password123',
                'full_name': 'New Student',
                'roll_number': 'CS2026999',
                'department': 'Computer Science',
                'phone': '9998887776',
            },
            format='json',
        )
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(reg_resp.data['requires_verification'])
        otp_code = reg_resp.data['simulated_otp']

        # Unverified student cannot get tokens yet on login
        login_unverified = self.client.post(
            '/api/auth/login/',
            {'identifier': 'newstudent@student.edu', 'password': 'password123', 'login_type': 'student'},
            format='json',
        )
        self.assertEqual(login_unverified.status_code, status.HTTP_200_OK)
        self.assertTrue(login_unverified.data['requires_verification'])
        latest_otp = login_unverified.data['simulated_otp']

        # Verify OTP
        verify_resp = self.client.post(
            '/api/auth/verify-otp/',
            {'email': 'newstudent@student.edu', 'otp': latest_otp},
            format='json',
        )
        self.assertEqual(verify_resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', verify_resp.data['tokens'])

        # Profile update
        token = verify_resp.data['tokens']['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        prof_resp = self.client.put(
            '/api/auth/profile/',
            {
                'full_name': 'Updated Student Name',
                'roll_number': 'CS2026999',
                'department': 'Information Technology',
                'phone': '9876500000',
            },
            format='json',
        )
        self.assertEqual(prof_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(prof_resp.data['user']['full_name'], 'Updated Student Name')
        self.assertEqual(prof_resp.data['user']['student_profile']['department'], 'Information Technology')

    def test_forgot_and_reset_password_flow(self):
        student = User.objects.create_user(
            username='reset@student.edu',
            email='reset@student.edu',
            password='oldpassword',
            full_name='Reset User',
            role=User.Role.STUDENT,
            is_verified=True,
        )
        StudentProfile.objects.create(user=student, roll_number='ME2026001', department='Mechanical')

        forgot_resp = self.client.post('/api/auth/forgot-password/', {'email': 'reset@student.edu'}, format='json')
        self.assertEqual(forgot_resp.status_code, status.HTTP_200_OK)
        otp = forgot_resp.data['simulated_otp']

        reset_resp = self.client.post(
            '/api/auth/reset-password/',
            {'email': 'reset@student.edu', 'otp': otp, 'new_password': 'newpassword123'},
            format='json',
        )
        self.assertEqual(reset_resp.status_code, status.HTTP_200_OK)

        login_resp = self.client.post(
            '/api/auth/login/',
            {'identifier': 'reset@student.edu', 'password': 'newpassword123', 'login_type': 'student'},
            format='json',
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn('tokens', login_resp.data)

    def test_admin_students_list_rbac(self):
        student = User.objects.create_user(
            username='stu@student.edu',
            email='stu@student.edu',
            password='password123',
            full_name='Stu One',
            role=User.Role.STUDENT,
            is_verified=True,
        )
        StudentProfile.objects.create(user=student, roll_number='EC2026001', department='Electronics')

        # Student forbidden from admin students endpoint
        self.client.force_authenticate(user=student)
        forbidden = self.client.get('/api/admin/students/')
        self.assertEqual(forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Admin allowed
        self.client.force_authenticate(user=self.admin)
        allowed = self.client.get('/api/admin/students/')
        self.assertEqual(allowed.status_code, status.HTTP_200_OK)
        self.assertEqual(allowed.data['count'], 1)
