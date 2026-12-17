from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole, IsVerifiedStudent
from apps.events.models import Event
from apps.events.serializers import EventSerializer
from apps.notifications.models import Notification
from .models import Registration, generate_qr_token
from .serializers import RegistrationSerializer


class RegisterForEventView(APIView):
    permission_classes = [IsVerifiedStudent]

    @transaction.atomic
    def post(self, request):
        event_id = request.data.get('event_id')
        if not event_id:
            return Response({'detail': 'event_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            event = Event.objects.select_for_update().get(pk=event_id, is_active=True)
        except Event.DoesNotExist:
            return Response({'detail': 'Event not found or inactive.'}, status=status.HTTP_404_NOT_FOUND)

        now = timezone.now()
        if event.event_date <= now:
            return Response({'detail': 'This event has already started or concluded.'}, status=status.HTTP_400_BAD_REQUEST)
        if event.registration_deadline and now > event.registration_deadline:
            return Response({'detail': 'The registration deadline for this event has passed.'}, status=status.HTTP_400_BAD_REQUEST)

        existing = Registration.objects.filter(student=request.user, event=event).first()
        if existing and existing.status != Registration.Status.CANCELLED:
            return Response(
                {'detail': 'You have already registered for this event.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if event.available_seats <= 0:
            return Response(
                {'detail': 'Sorry! Registration is closed because all seats are booked.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        roll = getattr(getattr(request.user, 'student_profile', None), 'roll_number', 'STU')
        token = generate_qr_token(roll, event.id)

        event.available_seats -= 1
        event.save(update_fields=['available_seats'])

        if existing and existing.status == Registration.Status.CANCELLED:
            existing.status = Registration.Status.PENDING
            existing.attendance = Registration.Attendance.ABSENT
            existing.qr_code_token = token
            existing.attendance_marked_at = None
            existing.save()
            registration = existing
        else:
            registration = Registration.objects.create(
                student=request.user,
                event=event,
                status=Registration.Status.PENDING,
                attendance=Registration.Attendance.ABSENT,
                qr_code_token=token,
            )

        Notification.objects.create(
            recipient=request.user,
            title='Event Registration Submitted',
            message=f'You registered for "{event.title}". Your registration is pending coordinator approval.',
            notification_type=Notification.Type.INFO,
        )

        return Response(
            {
                'message': f'Successfully registered for "{event.title}"! Pending coordinator approval.',
                'registration': RegistrationSerializer(registration, context={'request': request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MyRegistrationsView(generics.ListAPIView):
    permission_classes = [IsVerifiedStudent]
    serializer_class = RegistrationSerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Registration.objects.filter(student=self.request.user)
            .select_related('student', 'student__student_profile', 'event', 'event__category')
            .order_by('-registered_at')
        )


class RegistrationDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        registration = get_object_or_404(
            Registration.objects.select_related('student', 'student__student_profile', 'event', 'event__category'),
            pk=pk,
        )
        is_admin = request.user.role == 'ADMIN' or request.user.is_superuser
        if not is_admin and registration.student_id != request.user.id:
            return Response({'detail': 'You do not have permission to view this registration.'}, status=status.HTTP_403_FORBIDDEN)

        return Response(RegistrationSerializer(registration, context={'request': request}).data)


class CancelRegistrationView(APIView):
    permission_classes = [IsVerifiedStudent]

    @transaction.atomic
    def post(self, request, pk):
        registration = get_object_or_404(
            Registration.objects.select_for_update().select_related('event'),
            pk=pk,
            student=request.user,
        )

        if registration.status not in (Registration.Status.PENDING, Registration.Status.APPROVED):
            return Response(
                {'detail': f'Cannot cancel a registration with status {registration.status}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if registration.attendance == Registration.Attendance.PRESENT:
            return Response(
                {'detail': 'Cannot cancel registration after attendance has been marked present.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if registration.event.event_date <= timezone.now():
            return Response(
                {'detail': 'Cannot cancel registration after the event has started.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event = Event.objects.select_for_update().get(pk=registration.event_id)
        if event.available_seats < event.seat_limit:
            event.available_seats += 1
            event.save(update_fields=['available_seats'])

        registration.status = Registration.Status.CANCELLED
        registration.save(update_fields=['status', 'updated_at'])

        Notification.objects.create(
            recipient=request.user,
            title='Registration Cancelled',
            message=f'Your registration for "{event.title}" has been cancelled and your seat was released.',
            notification_type=Notification.Type.WARNING,
        )

        return Response(
            {
                'message': 'Registration cancelled successfully.',
                'registration': RegistrationSerializer(registration, context={'request': request}).data,
            }
        )


class AdminRegistrationListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = RegistrationSerializer
    pagination_class = None

    def get_queryset(self):
        queryset = Registration.objects.select_related(
            'student', 'student__student_profile', 'event', 'event__category'
        ).order_by('-registered_at')

        event_id = self.request.query_params.get('event_id', '').strip()
        reg_status = self.request.query_params.get('status', '').strip().upper()
        attendance = self.request.query_params.get('attendance', '').strip().upper()
        search = self.request.query_params.get('search', '').strip()

        if event_id.isdigit():
            queryset = queryset.filter(event_id=int(event_id))
        if reg_status and reg_status != 'ALL':
            queryset = queryset.filter(status=reg_status)
        if attendance and attendance != 'ALL':
            queryset = queryset.filter(attendance=attendance)
        if search:
            queryset = queryset.filter(
                Q(student__full_name__icontains=search)
                | Q(student__email__icontains=search)
                | Q(student__student_profile__roll_number__icontains=search)
                | Q(event__title__icontains=search)
                | Q(qr_code_token__icontains=search)
            )
        return queryset


class AdminRegistrationStatusView(APIView):
    permission_classes = [IsAdminRole]

    @transaction.atomic
    def patch(self, request, pk):
        new_status = (request.data.get('status') or '').strip().upper()
        if new_status not in (Registration.Status.APPROVED, Registration.Status.REJECTED):
            return Response({'detail': 'Status must be APPROVED or REJECTED.'}, status=status.HTTP_400_BAD_REQUEST)

        registration = get_object_or_404(
            Registration.objects.select_for_update().select_related('event', 'student'),
            pk=pk,
        )
        old_status = registration.status
        event = Event.objects.select_for_update().get(pk=registration.event_id)

        if old_status == new_status:
            return Response(
                {
                    'message': f'Registration is already {new_status.lower()}.',
                    'registration': RegistrationSerializer(registration, context={'request': request}).data,
                }
            )

        # Seat inventory management
        if new_status == Registration.Status.REJECTED and old_status in (
            Registration.Status.PENDING,
            Registration.Status.APPROVED,
        ):
            if event.available_seats < event.seat_limit:
                event.available_seats += 1
                event.save(update_fields=['available_seats'])
            registration.attendance = Registration.Attendance.ABSENT
            registration.attendance_marked_at = None
        elif old_status in (Registration.Status.REJECTED, Registration.Status.CANCELLED) and new_status == Registration.Status.APPROVED:
            if event.available_seats <= 0:
                return Response(
                    {'detail': 'No available seats remain to re-approve this registration.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            event.available_seats -= 1
            event.save(update_fields=['available_seats'])

        registration.status = new_status
        registration.save(update_fields=['status', 'attendance', 'attendance_marked_at', 'updated_at'])

        if new_status == Registration.Status.APPROVED:
            notif_msg = f'Your registration for "{event.title}" has been APPROVED! View your QR ticket slip in My Registrations.'
            notif_type = Notification.Type.SUCCESS
        else:
            notif_msg = f'Your registration for "{event.title}" has been REJECTED by the coordinator.'
            notif_type = Notification.Type.ALERT

        Notification.objects.create(
            recipient=registration.student,
            title=f'Registration {new_status.title()}',
            message=notif_msg,
            notification_type=notif_type,
        )

        return Response(
            {
                'message': f'Registration {new_status.lower()} successfully.',
                'registration': RegistrationSerializer(registration, context={'request': request}).data,
            }
        )


class AdminAttendanceUpdateView(APIView):
    permission_classes = [IsAdminRole]

    @transaction.atomic
    def patch(self, request, pk):
        new_attendance = (request.data.get('attendance') or '').strip().upper()
        if new_attendance not in (Registration.Attendance.PRESENT, Registration.Attendance.ABSENT):
            return Response({'detail': 'Attendance must be PRESENT or ABSENT.'}, status=status.HTTP_400_BAD_REQUEST)

        registration = get_object_or_404(
            Registration.objects.select_for_update().select_related('event', 'student'),
            pk=pk,
        )

        if registration.status != Registration.Status.APPROVED:
            return Response(
                {'detail': 'Attendance can only be marked for APPROVED registrations.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        registration.attendance = new_attendance
        registration.attendance_marked_at = timezone.now() if new_attendance == Registration.Attendance.PRESENT else None
        registration.save(update_fields=['attendance', 'attendance_marked_at', 'updated_at'])

        if new_attendance == Registration.Attendance.PRESENT:
            Notification.objects.create(
                recipient=registration.student,
                title='Certificate Unlocked',
                message=(
                    f'Attendance marked PRESENT for "{registration.event.title}". '
                    f'Your participation certificate is now ready to download!'
                ),
                notification_type=Notification.Type.SUCCESS,
            )

        return Response(
            {
                'message': f'Attendance marked as {new_attendance.lower()} successfully.',
                'registration': RegistrationSerializer(registration, context={'request': request}).data,
            }
        )


class AdminVerifyQRAttendanceView(APIView):
    permission_classes = [IsAdminRole]

    @transaction.atomic
    def post(self, request):
        token = (request.data.get('qr_code_token') or '').strip()
        mark_present = bool(request.data.get('mark_present', True))

        if not token:
            return Response({'detail': 'QR ticket token is required.'}, status=status.HTTP_400_BAD_REQUEST)

        registration = (
            Registration.objects.select_for_update()
            .select_related('student', 'student__student_profile', 'event', 'event__category')
            .filter(qr_code_token__iexact=token)
            .first()
        )
        if not registration:
            return Response({'detail': 'Invalid ticket token. No registration matches this QR code.'}, status=status.HTTP_404_NOT_FOUND)

        if registration.status != Registration.Status.APPROVED:
            return Response(
                {
                    'detail': f'Ticket is not valid for entry (current status: {registration.status}).',
                    'registration': RegistrationSerializer(registration, context={'request': request}).data,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        already_present = registration.attendance == Registration.Attendance.PRESENT
        if mark_present and not already_present:
            registration.attendance = Registration.Attendance.PRESENT
            registration.attendance_marked_at = timezone.now()
            registration.save(update_fields=['attendance', 'attendance_marked_at', 'updated_at'])
            Notification.objects.create(
                recipient=registration.student,
                title='Gate Entry Verified & Certificate Unlocked',
                message=f'Your QR ticket for "{registration.event.title}" was verified and attendance marked PRESENT.',
                notification_type=Notification.Type.SUCCESS,
            )
            msg = 'Ticket verified and attendance marked PRESENT!'
        elif already_present:
            msg = 'Ticket is valid. Attendance was already marked PRESENT.'
        else:
            msg = 'Ticket verified as valid for entry.'

        return Response(
            {
                'verified': True,
                'message': msg,
                'registration': RegistrationSerializer(registration, context={'request': request}).data,
            }
        )


class AdminEventParticipantsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request, event_id):
        event = get_object_or_404(Event.objects.select_related('category', 'created_by'), pk=event_id)
        registrations = (
            Registration.objects.filter(event=event)
            .exclude(status=Registration.Status.CANCELLED)
            .select_related('student', 'student__student_profile', 'event', 'event__category')
            .order_by('-registered_at')
        )
        return Response(
            {
                'event': EventSerializer(event, context={'request': request}).data,
                'participants': RegistrationSerializer(registrations, many=True, context={'request': request}).data,
            }
        )
