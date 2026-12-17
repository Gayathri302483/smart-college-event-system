import uuid
from django.conf import settings
from django.db import models
from apps.events.models import Event


def generate_qr_token(roll_number: str, event_id: int) -> str:
    clean_roll = (roll_number or 'STU').replace('/', '-').replace(' ', '').upper()[:12]
    suffix = uuid.uuid4().hex[:6].upper()
    return f"REG-{clean_roll}-{event_id}-{suffix}"


class Registration(models.Model):
    """Links a student to an event with approval status, attendance, and QR ticket token."""

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        CANCELLED = 'CANCELLED', 'Cancelled'

    class Attendance(models.TextChoices):
        ABSENT = 'ABSENT', 'Absent'
        PRESENT = 'PRESENT', 'Present'

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    attendance = models.CharField(max_length=20, choices=Attendance.choices, default=Attendance.ABSENT, db_index=True)
    qr_code_token = models.CharField(max_length=100, unique=True)
    registered_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    attendance_marked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-registered_at']
        constraints = [
            models.UniqueConstraint(fields=['student', 'event'], name='uq_student_event'),
        ]
        indexes = [
            models.Index(fields=['event', 'status']),
            models.Index(fields=['student', 'status']),
        ]

    def __str__(self):
        return f"{self.student.full_name} -> {self.event.title} ({self.status})"
