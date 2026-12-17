from datetime import timedelta
import random
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    """Custom user model supporting Student and Administrator roles."""

    class Role(models.TextChoices):
        STUDENT = 'STUDENT', 'Student'
        ADMIN = 'ADMIN', 'Administrator'

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT, db_index=True)
    is_verified = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.full_name or self.username} ({self.role})"


class StudentProfile(models.Model):
    """Extended academic details for student accounts."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    roll_number = models.CharField(max_length=30, unique=True)
    department = models.CharField(max_length=80, db_index=True)
    phone = models.CharField(max_length=20, blank=True, default='')
    year_of_study = models.CharField(max_length=30, blank=True, default='3rd Year')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.full_name} - {self.roll_number}"


class OTPVerification(models.Model):
    """Stores time-limited 6-digit OTP codes for account verification and password reset."""

    class Purpose(models.TextChoices):
        VERIFY_EMAIL = 'VERIFY_EMAIL', 'Verify Email'
        RESET_PASSWORD = 'RESET_PASSWORD', 'Reset Password'

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='otp_codes')
    code = models.CharField(max_length=6)
    purpose = models.CharField(max_length=20, choices=Purpose.choices, default=Purpose.VERIFY_EMAIL)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    @classmethod
    def create_otp_for_user(cls, user, purpose=Purpose.VERIFY_EMAIL, valid_minutes=10):
        """Invalidate prior unused OTPs for the same purpose and generate a new 6-digit OTP."""
        cls.objects.filter(user=user, purpose=purpose, is_used=False).update(is_used=True)
        code = f"{random.randint(100000, 999999)}"
        return cls.objects.create(
            user=user,
            code=code,
            purpose=purpose,
            expires_at=timezone.now() + timedelta(minutes=valid_minutes),
        )

    def is_valid(self):
        return (not self.is_used) and (self.expires_at > timezone.now())

    def __str__(self):
        return f"OTP({self.user.email}, {self.purpose})"
