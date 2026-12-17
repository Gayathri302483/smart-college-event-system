from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminRole
from apps.events.models import Category, Event
from apps.events.serializers import EventSerializer
from apps.registrations.models import Registration
from apps.registrations.serializers import RegistrationSerializer


class PublicStatsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                'total_events': Event.objects.filter(is_active=True).count(),
                'total_students': User.objects.filter(role=User.Role.STUDENT).count(),
                'total_registrations': Registration.objects.exclude(
                    status=Registration.Status.CANCELLED
                ).count(),
                'total_categories': Category.objects.count(),
            }
        )


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        active_events = Event.objects.filter(is_active=True)
        non_cancelled_regs = Registration.objects.exclude(status=Registration.Status.CANCELLED)

        summary = {
            'total_events': active_events.count(),
            'upcoming_events': active_events.filter(event_date__gte=timezone.now()).count(),
            'total_students': User.objects.filter(role=User.Role.STUDENT).count(),
            'verified_students': User.objects.filter(role=User.Role.STUDENT, is_verified=True).count(),
            'total_registrations': non_cancelled_regs.count(),
            'pending_registrations': non_cancelled_regs.filter(status=Registration.Status.PENDING).count(),
            'approved_registrations': non_cancelled_regs.filter(status=Registration.Status.APPROVED).count(),
            'rejected_registrations': non_cancelled_regs.filter(status=Registration.Status.REJECTED).count(),
            'present_count': non_cancelled_regs.filter(attendance=Registration.Attendance.PRESENT).count(),
        }

        events_by_category = list(
            Category.objects.annotate(
                count=Count('events', filter=Q(events__is_active=True))
            ).values('name', 'badge_color', 'count').order_by('-count', 'name')
        )

        registrations_by_event = list(
            active_events.annotate(
                registrations_count=Count(
                    'registrations',
                    filter=~Q(registrations__status=Registration.Status.CANCELLED),
                ),
                present_count=Count(
                    'registrations',
                    filter=Q(registrations__attendance=Registration.Attendance.PRESENT),
                ),
            ).values('id', 'title', 'seat_limit', 'available_seats', 'registrations_count', 'present_count').order_by('-registrations_count')
        )
        for row in registrations_by_event:
            row['registrations'] = row.pop('registrations_count')

        participation_by_department = list(
            non_cancelled_regs.values('student__student_profile__department')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        dept_formatted = [
            {
                'department': row['student__student_profile__department'] or 'Other',
                'count': row['count'],
            }
            for row in participation_by_department
        ]

        recent_registrations = (
            non_cancelled_regs.select_related('student', 'student__student_profile', 'event', 'event__category')
            .order_by('-registered_at')[:6]
        )

        return Response(
            {
                'summary': summary,
                'events_by_category': events_by_category,
                'registrations_by_event': registrations_by_event,
                'participation_by_department': dept_formatted,
                'recent_registrations': RegistrationSerializer(
                    recent_registrations, many=True, context={'request': request}
                ).data,
            }
        )


class ChatbotView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        query = (request.data.get('query') or '').strip()
        if not query:
            return Response(
                {'reply': 'Hello! Please ask me a question about college events.', 'has_events': False, 'events': []},
                status=status.HTTP_200_OK,
            )

        q = query.lower()
        matching_events = []

        categories = Category.objects.all()
        matched_cat = None
        for cat in categories:
            if cat.name.lower() in q or cat.slug.lower() in q:
                matched_cat = cat
                break

        if matched_cat:
            matching_events = list(
                Event.objects.filter(is_active=True, category=matched_cat).select_related('category')[:5]
            )
            reply = f"Here are the active **{matched_cat.name}** events in our campus calendar:"
        elif any(word in q for word in ('upcoming', 'events', 'show', 'list', 'calendar')):
            matching_events = list(
                Event.objects.filter(is_active=True, event_date__gte=timezone.now())
                .select_related('category')
                .order_by('event_date')[:5]
            )
            if not matching_events:
                matching_events = list(Event.objects.filter(is_active=True).select_related('category')[:5])
            reply = "Here are the top upcoming campus events:"
        elif any(word in q for word in ('register', 'apply', 'join', 'cancel')):
            reply = (
                "To register for any event:\n"
                "- **Sign in** to your verified Student Account.\n"
                "- Open **Explore Events** or click any event card.\n"
                "- Click **Register Now** to reserve your seat.\n"
                "- You can also cancel an upcoming registration from **My Registrations** if needed."
            )
        elif any(word in q for word in ('certificate', 'receipt', 'ticket', 'qr')):
            reply = (
                "Your **QR Ticket Slip** is available right after registration under **My Registrations**.\n"
                "Your **Participation Certificate** unlocks automatically once:\n"
                "- Your registration is **APPROVED**, and\n"
                "- Your attendance is marked **PRESENT** by the event coordinator."
            )
        elif any(word in q for word in ('help', 'support', 'contact', 'admin')):
            reply = (
                "Need coordinator assistance?\n"
                "- **Email**: admin@college.edu\n"
                "- **Office**: Academic Block A, Room 102\n"
                "- **Hours**: Mon-Fri, 9:00 AM - 5:00 PM"
            )
        elif any(word in q for word in ('hi', 'hello', 'hey')):
            reply = (
                "Hello! I am your **College Event Assistant**. Ask me about:\n"
                "- Upcoming events\n"
                "- Hackathons, Workshops, Seminars, or Cultural events\n"
                "- How to register or cancel\n"
                "- QR tickets & certificates"
            )
        else:
            reply = (
                "I can help you explore campus events! Try asking:\n"
                "- Show upcoming events\n"
                "- List all hackathons\n"
                "- How do I register?\n"
                "- How do I download my certificate?"
            )

        serialized_events = EventSerializer(matching_events, many=True, context={'request': request}).data
        return Response(
            {
                'reply': reply,
                'has_events': len(serialized_events) > 0,
                'events': serialized_events,
            }
        )
