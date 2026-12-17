import logging
from django.conf import settings
from django.core.mail import send_mail
from django.db.models import Count, Q
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.notifications.models import Notification
from .models import OTPVerification, User
from .permissions import IsAdminRole
from .serializers import (
    AdminStudentListSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    StudentRegistrationSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)


def _issue_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def _dispatch_otp(user, purpose):
    otp = OTPVerification.create_otp_for_user(user, purpose=purpose)
    subject = (
        'Verify your Smart College Event Portal account'
        if purpose == OTPVerification.Purpose.VERIFY_EMAIL
        else 'Password Reset OTP - Smart College Event Portal'
    )
    message = (
        f"Hello {user.full_name},\n\n"
        f"Your 6-digit verification code is: {otp.code}\n"
        f"This code expires in 10 minutes.\n\n"
        f"Smart College Event Management System"
    )
    try:
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)
    except Exception as exc:
        logger.warning("Email dispatch fallback logged for %s: %s", user.email, exc)
    return otp


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = StudentRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        otp = _dispatch_otp(user, OTPVerification.Purpose.VERIFY_EMAIL)
        Notification.objects.create(
            recipient=user,
            title='Welcome to Smart College Event Hub',
            message=f"Welcome {user.full_name}! Please complete your email verification with the OTP code.",
            notification_type=Notification.Type.INFO,
        )

        payload = {
            'message': 'Registration successful! Please verify your email using the 6-digit OTP.',
            'requires_verification': True,
            'email': user.email,
            'user': UserSerializer(user).data,
        }
        if settings.DEBUG:
            payload['simulated_otp'] = otp.code
        return Response(payload, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        if user.role == User.Role.STUDENT and not user.is_verified:
            otp = _dispatch_otp(user, OTPVerification.Purpose.VERIFY_EMAIL)
            payload = {
                'message': 'Your account is not verified yet. A new OTP has been generated.',
                'requires_verification': True,
                'email': user.email,
                'user': UserSerializer(user).data,
            }
            if settings.DEBUG:
                payload['simulated_otp'] = otp.code
            return Response(payload, status=status.HTTP_200_OK)

        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                'message': 'Login successful.',
                'requires_verification': False,
                'tokens': tokens,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        code = (request.data.get('otp') or '').strip()

        if not email or len(code) != 6:
            return Response(
                {'detail': 'A valid email and 6-digit OTP code are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({'detail': 'Student account not found.'}, status=status.HTTP_404_NOT_FOUND)

        otp_record = OTPVerification.objects.filter(
            user=user,
            code=code,
            purpose=OTPVerification.Purpose.VERIFY_EMAIL,
            is_used=False,
        ).first()

        if not otp_record or not otp_record.is_valid():
            return Response({'detail': 'Invalid or expired OTP code.'}, status=status.HTTP_400_BAD_REQUEST)

        otp_record.is_used = True
        otp_record.save(update_fields=['is_used'])
        user.is_verified = True
        user.save(update_fields=['is_verified'])

        Notification.objects.create(
            recipient=user,
            title='Email Verified',
            message='Your account has been verified! You can now register for campus events.',
            notification_type=Notification.Type.SUCCESS,
        )

        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                'message': 'Email verified successfully! Welcome to the portal.',
                'tokens': tokens,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class ResendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        purpose = request.data.get('purpose', OTPVerification.Purpose.VERIFY_EMAIL)
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({'detail': 'No account found with that email.'}, status=status.HTTP_404_NOT_FOUND)

        otp = _dispatch_otp(user, purpose)
        payload = {'message': 'A new 6-digit OTP code has been sent.'}
        if settings.DEBUG:
            payload['simulated_otp'] = otp.code
        return Response(payload, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        if not email:
            return Response({'detail': 'Email address is required.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({'detail': 'Email address is not registered.'}, status=status.HTTP_404_NOT_FOUND)

        otp = _dispatch_otp(user, OTPVerification.Purpose.RESET_PASSWORD)
        payload = {'message': 'Password reset OTP generated. Check your email or test helper.'}
        if settings.DEBUG:
            payload['simulated_otp'] = otp.code
        return Response(payload, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        otp_code = (request.data.get('otp') or '').strip()
        new_password = request.data.get('new_password') or ''

        if not email or len(otp_code) != 6 or len(new_password) < 6:
            return Response(
                {'detail': 'Email, 6-digit OTP, and a new password (min 6 characters) are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({'detail': 'Account not found.'}, status=status.HTTP_404_NOT_FOUND)

        otp_record = OTPVerification.objects.filter(
            user=user,
            code=otp_code,
            purpose=OTPVerification.Purpose.RESET_PASSWORD,
            is_used=False,
        ).first()

        if not otp_record or not otp_record.is_valid():
            return Response({'detail': 'Invalid or expired reset OTP.'}, status=status.HTTP_400_BAD_REQUEST)

        otp_record.is_used = True
        otp_record.save(update_fields=['is_used'])
        user.set_password(new_password)
        user.save(update_fields=['password'])

        return Response({'message': 'Password reset successfully! You can now sign in.'}, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def put(self, request):
        serializer = ProfileUpdateSerializer(
            instance=request.user,
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        updated_user = serializer.save()

        Notification.objects.create(
            recipient=updated_user,
            title='Profile Updated',
            message='Your account profile details were updated successfully.',
            notification_type=Notification.Type.INFO,
        )
        return Response(
            {
                'message': 'Profile updated successfully!',
                'user': UserSerializer(updated_user).data,
            }
        )

    def patch(self, request):
        return self.put(request)


class AdminStudentListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = AdminStudentListSerializer

    def get_queryset(self):
        queryset = (
            User.objects.filter(role=User.Role.STUDENT)
            .select_related('student_profile')
            .annotate(registrations_count=Count('registrations', filter=Q(registrations__status__in=['PENDING', 'APPROVED'])))
            .order_by('-date_joined')
        )
        search = self.request.query_params.get('search', '').strip()
        department = self.request.query_params.get('department', '').strip()
        verified = self.request.query_params.get('verified', '').strip().lower()

        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(student_profile__roll_number__icontains=search)
            )
        if department and department.lower() != 'all':
            queryset = queryset.filter(student_profile__department__iexact=department)
        if verified in ('true', '1'):
            queryset = queryset.filter(is_verified=True)
        elif verified in ('false', '0'):
            queryset = queryset.filter(is_verified=False)

        return queryset
