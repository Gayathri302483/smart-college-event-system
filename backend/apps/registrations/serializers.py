from django.utils import timezone
from rest_framework import serializers
from .models import Registration


class RegistrationSerializer(serializers.ModelSerializer):
    student_id = serializers.IntegerField(source='student.id', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_email = serializers.EmailField(source='student.email', read_only=True)
    student_roll = serializers.SerializerMethodField()
    student_department = serializers.SerializerMethodField()
    student_phone = serializers.SerializerMethodField()

    event_id = serializers.IntegerField(source='event.id', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    event_category = serializers.CharField(source='event.category.name', read_only=True)
    event_date = serializers.DateTimeField(source='event.event_date', read_only=True)
    event_venue = serializers.CharField(source='event.venue', read_only=True)
    event_poster = serializers.SerializerMethodField()

    certificate_unlocked = serializers.SerializerMethodField()
    certificate_code = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Registration
        fields = [
            'id',
            'student_id',
            'student_name',
            'student_email',
            'student_roll',
            'student_department',
            'student_phone',
            'event_id',
            'event_title',
            'event_category',
            'event_date',
            'event_venue',
            'event_poster',
            'status',
            'attendance',
            'qr_code_token',
            'certificate_unlocked',
            'certificate_code',
            'can_cancel',
            'registered_at',
            'attendance_marked_at',
        ]

    def get_student_roll(self, obj):
        profile = getattr(obj.student, 'student_profile', None)
        return profile.roll_number if profile else 'N/A'

    def get_student_department(self, obj):
        profile = getattr(obj.student, 'student_profile', None)
        return profile.department if profile else 'N/A'

    def get_student_phone(self, obj):
        profile = getattr(obj.student, 'student_profile', None)
        return profile.phone if profile else ''

    def get_event_poster(self, obj):
        request = self.context.get('request')
        if obj.event.poster_image:
            url = obj.event.poster_image.url
            return request.build_absolute_uri(url) if request else url
        return obj.event.poster_url

    def get_certificate_unlocked(self, obj):
        return obj.status == Registration.Status.APPROVED and obj.attendance == Registration.Attendance.PRESENT

    def get_certificate_code(self, obj):
        if not self.get_certificate_unlocked(obj):
            return None
        token_part = obj.qr_code_token.replace('REG-', '')[:8].upper()
        return f"CERT-{token_part}-{obj.id:04d}"

    def get_can_cancel(self, obj):
        return (
            obj.status in (Registration.Status.PENDING, Registration.Status.APPROVED)
            and obj.attendance != Registration.Attendance.PRESENT
            and obj.event.event_date > timezone.now()
        )
