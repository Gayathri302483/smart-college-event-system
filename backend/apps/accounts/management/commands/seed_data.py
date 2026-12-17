from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import StudentProfile, User
from apps.events.models import Category, Event
from apps.notifications.models import Notification
from apps.registrations.models import Registration


class Command(BaseCommand):
    help = 'Seed initial admin, sample students, categories, events, registrations, and notifications.'

    @transaction.atomic
    def handle(self, *args, **options):
        # 1. Admin account
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@college.edu',
                'full_name': 'Prof. Rajesh Kumar',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_verified': True,
            },
        )
        if created:
            admin_user.set_password('admin123')
            admin_user.save()

        # 2. Sample students
        students_spec = [
            ('amit.sharma@student.edu', 'Amit Sharma', 'CS2023001', 'Computer Science', '9876543210', '3rd Year', True),
            ('priya.patel@student.edu', 'Priya Patel', 'EC2023042', 'Electronics', '9876543211', '2nd Year', True),
            ('rohan.das@student.edu', 'Rohan Das', 'ME2023015', 'Mechanical', '9876543212', '4th Year', True),
            ('sneha.sen@student.edu', 'Sneha Sen', 'IT2023009', 'Information Technology', '9876543213', '1st Year', False),
        ]
        student_objs = {}
        for email, full_name, roll, dept, phone, year, verified in students_spec:
            student, s_created = User.objects.get_or_create(
                email=email,
                defaults={
                    'username': email,
                    'full_name': full_name,
                    'role': User.Role.STUDENT,
                    'is_verified': verified,
                },
            )
            if s_created:
                student.set_password('password123')
                student.save()
            StudentProfile.objects.get_or_create(
                user=student,
                defaults={
                    'roll_number': roll,
                    'department': dept,
                    'phone': phone,
                    'year_of_study': year,
                },
            )
            student_objs[email] = student

        # 3. Categories
        categories_spec = [
            ('Hackathon', 'danger', 'Multi-hour coding and innovation challenges.'),
            ('Technical', 'primary', 'Coding contests, robotics, and engineering competitions.'),
            ('Workshop', 'success', 'Hands-on skill-building bootcamps and labs.'),
            ('Seminar', 'info', 'Expert guest lectures and research symposiums.'),
            ('Cultural', 'warning', 'Music, dance, drama, and campus arts festivals.'),
        ]
        cat_objs = {}
        for name, color, desc in categories_spec:
            cat, _ = Category.objects.get_or_create(
                name=name,
                defaults={'badge_color': color, 'description': desc},
            )
            cat_objs[name] = cat

        # 4. Events (scheduled relative to now so upcoming & registration deadlines are active)
        now = timezone.now()
        events_spec = [
            (
                'Inter-College Hackathon 2026',
                'A 36-hour campus hackathon solving real-world problems in smart cities, healthcare, and education. Exciting cash prizes and mentorship!',
                'Hackathon',
                now + timedelta(days=14),
                now + timedelta(days=12),
                'Main Auditorium & CS Labs',
                120,
                119,
                'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60',
            ),
            (
                'National Seminar on AI Ethics',
                'Join industry pioneers and academic researchers discussing AI alignment, safety frameworks, and responsible governance.',
                'Seminar',
                now + timedelta(days=20),
                now + timedelta(days=18),
                'Seminar Hall 3',
                80,
                80,
                'https://images.unsplash.com/photo-1591453089816-0fbb971b454c?w=800&auto=format&fit=crop&q=60',
            ),
            (
                'Full-Stack Django & React Bootcamp',
                'Hands-on intensive workshop covering REST APIs with Django REST Framework, MySQL data modeling, and responsive Bootstrap 5 UIs with React.',
                'Workshop',
                now + timedelta(days=25),
                now + timedelta(days=23),
                'IT Center, Lab 2',
                45,
                44,
                'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=60',
            ),
            (
                'Rhythm 2026 - Cultural Festival',
                'Annual college cultural evening featuring classical dance, fusion music, battle of bands, and stage drama.',
                'Cultural',
                now + timedelta(days=32),
                now + timedelta(days=30),
                'Open Air Theatre',
                500,
                499,
                'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=60',
            ),
            (
                'RoboQuest: Autonomous Rover Challenge',
                'Design, build, and program an autonomous rover to navigate a complex obstacle track in record time.',
                'Technical',
                now + timedelta(days=40),
                now + timedelta(days=38),
                'Robotics Innovation Center',
                30,
                30,
                'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=60',
            ),
        ]
        event_objs = {}
        for title, desc, cat_name, e_date, deadline, venue, limit, avail, poster in events_spec:
            evt, _ = Event.objects.get_or_create(
                title=title,
                defaults={
                    'description': desc,
                    'category': cat_objs[cat_name],
                    'event_date': e_date,
                    'registration_deadline': deadline,
                    'venue': venue,
                    'seat_limit': limit,
                    'available_seats': avail,
                    'poster_url': poster,
                    'created_by': admin_user,
                },
            )
            event_objs[title] = evt

        # 5. Seed registrations
        amit = student_objs['amit.sharma@student.edu']
        priya = student_objs['priya.patel@student.edu']
        rohan = student_objs['rohan.das@student.edu']

        Registration.objects.get_or_create(
            student=amit,
            event=event_objs['Inter-College Hackathon 2026'],
            defaults={
                'status': Registration.Status.APPROVED,
                'attendance': Registration.Attendance.PRESENT,
                'qr_code_token': 'REG-CS2023001-1-AMIT01',
                'attendance_marked_at': timezone.now(),
            },
        )
        Registration.objects.get_or_create(
            student=priya,
            event=event_objs['Full-Stack Django & React Bootcamp'],
            defaults={
                'status': Registration.Status.APPROVED,
                'attendance': Registration.Attendance.ABSENT,
                'qr_code_token': 'REG-EC2023042-3-PRIYA3',
            },
        )
        Registration.objects.get_or_create(
            student=rohan,
            event=event_objs['Rhythm 2026 - Cultural Festival'],
            defaults={
                'status': Registration.Status.PENDING,
                'attendance': Registration.Attendance.ABSENT,
                'qr_code_token': 'REG-ME2023015-4-ROHAN4',
            },
        )

        # 6. Seed notifications if none exist yet
        if not Notification.objects.exists():
            Notification.objects.bulk_create([
                Notification(
                    recipient=amit,
                    title='Welcome to Smart College Event Hub',
                    message='Complete your profile and explore upcoming campus events.',
                    notification_type=Notification.Type.INFO,
                    is_read=True,
                ),
                Notification(
                    recipient=amit,
                    title='Certificate Unlocked',
                    message='Your attendance for "Inter-College Hackathon 2026" is marked PRESENT. Claim your certificate now!',
                    notification_type=Notification.Type.SUCCESS,
                    is_read=False,
                ),
                Notification(
                    recipient=priya,
                    title='Registration Approved',
                    message='Your registration for "Full-Stack Django & React Bootcamp" has been APPROVED! Present your QR ticket at the venue.',
                    notification_type=Notification.Type.SUCCESS,
                    is_read=False,
                ),
                Notification(
                    recipient=rohan,
                    title='Registration Pending Review',
                    message='Your registration for "Rhythm 2026 - Cultural Festival" is awaiting coordinator approval.',
                    notification_type=Notification.Type.INFO,
                    is_read=False,
                ),
            ])

        self.stdout.write(self.style.SUCCESS('Successfully seeded Smart College Event Management data.'))
