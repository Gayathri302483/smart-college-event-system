# Migration Report: Smart College Event Management System

**From:** Java (JDK 11, JEE Servlets, JSP, JDBC, Apache Tomcat, Maven)  
**To:** Python Django + Django REST Framework + React.js + Bootstrap 5 + MySQL  
**Repository:** https://github.com/Gayathri302483/smart-college-event-system  
**Migration Branch:** `django-react-migration` (Original preserved in `backup-java-version` and `main`)

---

## 1. Existing Architecture

The legacy application follows a monolithic server-rendered **Model-View-Controller (MVC)** pattern packaged as a Maven `.war` (`pom.xml`, `web.xml`) for Apache Tomcat 9/10:

- **Controller Layer (`src/main/java/com/collegeevent/controller/`)**:
  - `AuthController` (`/auth/*`): Student login, Admin login, student registration, OTP verification, forgot-password reset, logout.
  - `StudentController` (`/student/*`): Profile updates, event registration, mark-all-notifications-read.
  - `AdminController` (`/admin/*`): Event create/update/delete, registration status approval/rejection, attendance marking.
  - `EventApiServlet` (`/api/events`): Public JSON endpoint using Gson for paginated event search/filter.
  - `ChatbotServlet` (`/chatbot`): Keyword-based assistant returning event recommendations and help text.
- **Security Filter (`src/main/java/com/collegeevent/filter/AuthFilter.java`)**:
  - Intercepts `/views/student/*`, `/views/admin/*`, `/student/*`, `/admin/*` using `HttpSession` attributes (`currentStudent`, `currentAdmin`) and enforces `isVerified` for students.
- **Data Access Layer (`src/main/java/com/collegeevent/dao/`)**:
  - `AdminDAO`, `StudentDAO`, `EventDAO`, `RegistrationDAO`, `NotificationDAO` executing raw JDBC queries via `DBConnection` (`src/main/resources/db.properties`).
- **Model Layer (`src/main/java/com/collegeevent/model/`)**:
  - POJOs: `Admin`, `Student`, `Event`, `Registration`, `Notification`.
- **View Layer (`src/main/webapp/`)**:
  - JSP pages (`index.jsp`, `views/auth/*`, `views/student/*`, `views/admin/*`, `views/common/*`) embedding Java scriptlets, JSTL, Bootstrap 5.3.2, Bootstrap Icons, Chart.js, QRCode.js, `style.css`, `app.js`, and `chatbot.js`.
- **Database (`schema.sql`)**:
  - MySQL `college_event_db` with 5 tables: `admins`, `students`, `events`, `registrations`, `notifications`.

---

## 2. Existing Functionality

### Public / Landing Features
- Hero banner with search bar and category dropdown.
- Live statistics cards (Total Active Events, Enrolled Students, Total Registrations).
- Event catalog grid with category pills (`Technical`, `Cultural`, `Workshop`, `Seminar`, `Hackathon`) and seat availability counters.
- Light/Dark theme toggle (`localStorage`) and floating Event Assistant chatbot widget.

### Student Module
- Student registration with Roll Number, Department, Phone, Email, and simulated 6-digit OTP verification (`verify-otp.jsp`).
- Tabbed Student/Admin login (`login.jsp`) and password reset (`forgot-password.jsp`).
- Student dashboard with registration summary counters, recent registrations table, unread notification preview, and featured upcoming events.
- Paginated event catalog with keyword search and category filtering, duplicate registration prevention, and transactional seat decrement.
- Registered Events list with printable QR Ticket Slip (`receipt.jsp`) and printable Participation Certificate (`certificate.jsp`, unlocked only when `status = APPROVED` and `attendance = PRESENT`).
- Profile management (update name, roll number, department, phone) and Notifications center (view alerts, mark all as read).

### Admin Module
- Admin login and Overview Console with 4 aggregate KPI cards and 3 Chart.js analytics visualizations (Registrations by Event, Events by Category, Participation by Department).
- Event Manager CRUD (create, edit, delete events with title, category, date/time, venue, seat limit, poster URL, description).
- Registration Approvals & Attendance table (approve/reject registrations with atomic seat release/re-allocation, mark Present/Absent).
- Enrolled Students Directory showing all student accounts and verification status.

---

## 3. Features to Preserve

1. **Core Domain & Workflows**: Student and Admin roles, event catalog with categories, transactional seat allocation (`available_seats` / `seat_limit`), duplicate registration prevention, approval/rejection workflow, attendance tracking (`PRESENT` / `ABSENT`), automatic student notifications on registration/approval/rejection/attendance.
2. **QR Ticket Slip & Participation Certificate**: Unique `qr_code_token` generated per registration, printable QR ticket slip, and printable completion certificate unlocked when `APPROVED` + `PRESENT`.
3. **OTP Verification & Password Reset Flow**: Account verification workflow (with clean developer simulation fallback when SMTP is not configured).
4. **Analytics & Event Assistant**: Admin dashboard charts (events by category, registrations by event, department participation) and floating Event Assistant chatbot connected to live backend data.
5. **Responsive University ERP Design**: Light/Dark theme toggle, Bootstrap 5 UI, clear visual distinction between Student Center and Admin Console.

---

## 4. Features to Improve

1. **Security & Authentication**:
   - Replace plaintext passwords in MySQL with Django's PBKDF2/bcrypt password hashing (`AbstractUser` / `django.contrib.auth`).
   - Replace JSP sessions with stateless JWT or secure DRF Token/JWT authentication (`djangorestframework-simplejwt`) with role-based permissions (`IsAdminRole`, `IsStudentRole`).
   - Fix insecure password reset (require verification/OTP before resetting password).
   - Remove hardcoded database credentials (`db.properties`); move all secrets to environment variables (`.env` / `.env.example`).
   - Replace unsafe `GET /admin/event/delete` with proper `DELETE /api/events/<id>/`.
2. **Missing / Incomplete Domain Features**:
   - Add **Event Categories** model & admin management (instead of hardcoded strings).
   - Add **Registration Deadline** (`registration_deadline`) validation on events.
   - Support **Event Poster File Upload** (`ImageField` + media serving) in addition to poster URL fallback.
   - Add dedicated **Event Details** page (`/events/:id`).
   - Allow students to **Cancel Registration** when permitted (before event date/deadline), automatically restoring `available_seats`.
   - Add **QR Attendance Verification** endpoint/panel for admins (verify ticket token & mark `PRESENT`).
   - Add **Admin Broadcast / Direct Notification** UI to send announcements to all students, an event's participants, or a specific student.
   - Fix `receipt.jsp` bug where `eventCategory` was displayed without being populated in the query.
   - Add dedicated **Reports & Statistics** / **Participants** view per event for admins.
3. **Architecture & Maintainability**:
   - Eliminate embedded SQL/business logic inside JSP views.
   - Clean separation: Django REST API (`/api/...`) + React SPA (`frontend/`) with Axios/Fetch service layer.

---

## 5. Java Files That Will Become Obsolete

All legacy Java, JSP, Servlet, and Maven files will be removed on `django-react-migration` in Phase 11 (after full verification of the new stack), while remaining preserved in `backup-java-version` and `main`:

- Build & Config: `pom.xml`, `src/main/resources/db.properties`, `src/main/webapp/WEB-INF/web.xml`, `target/`
- Java Controllers: `AdminController.java`, `AuthController.java`, `ChatbotServlet.java`, `EventApiServlet.java`, `StudentController.java`
- Java DAOs & Util & Filter: `AdminDAO.java`, `EventDAO.java`, `NotificationDAO.java`, `RegistrationDAO.java`, `StudentDAO.java`, `DBConnection.java`, `AuthFilter.java`
- Java Models: `Admin.java`, `Event.java`, `Notification.java`, `Registration.java`, `Student.java`
- JSP Views & Legacy Assets: `src/main/webapp/index.jsp`, `src/main/webapp/views/**`, `src/main/webapp/static/**`
- Obsolete Screenshots & Tooling: old Java `screenshots/*.png` (replaced by new screenshots), `.github/modernize/java-upgrade/`

---

## 6. Proposed Django Architecture

```text
backend/
├── config/
│   ├── settings.py          # Env-driven MySQL, DRF, SimpleJWT, CORS, Media/Static
│   ├── urls.py              # API routing + media serving + health check
│   ├── wsgi.py / asgi.py
├── apps/
│   ├── accounts/            # Custom User (STUDENT / ADMIN), StudentProfile, OTP, Auth APIs
│   ├── events/              # Category, Event (with poster upload & deadline), Search/Filter/Pagination
│   ├── registrations/       # Registration, atomic seat locking, cancel, approve/reject, QR verify, attendance
│   ├── notifications/       # Notification model, student inbox, mark read, admin send notifications
│   └── analytics/           # Admin dashboard stats, reports, and Event Assistant chatbot endpoint
├── media/                   # Uploaded event posters
├── manage.py
├── requirements.txt
└── .env.example
```

---

## 7. Proposed React Architecture

```text
frontend/
├── public/
├── src/
│   ├── assets/
│   │   └── styles/          # Custom Bootstrap 5 theme & dark/light CSS tokens
│   ├── components/
│   │   ├── common/          # Navbar, Sidebar, ProtectedRoute, LoadingSpinner, ConfirmModal, EmptyState, ChatbotWidget
│   │   ├── events/          # EventCard, EventFilters
│   │   └── tickets/         # TicketSlip (QR), CertificateView (printable)
│   ├── context/             # AuthContext, ThemeContext, ToastContext
│   ├── pages/
│   │   ├── public/          # HomePage, EventsPage, EventDetailPage, LoginPage, RegisterPage, VerifyOtpPage, ForgotPasswordPage
│   │   ├── student/         # StudentDashboard, StudentRegistrations, StudentProfile, StudentNotifications, TicketPage, CertificatePage
│   │   └── admin/           # AdminDashboard, AdminEvents, AdminEventForm, AdminCategories, AdminRegistrations, AdminAttendance, AdminStudents, AdminNotifications, AdminReports
│   └── services/            # api.js (Axios + JWT refresh), authService, eventService, registrationService, notificationService, analyticsService
└── package.json
```

---

## 8. MySQL Database Design

New normalized schema managed via Django ORM (`college_event_db` or `smart_college_event_db` — configured via `.env`):

1. **`accounts_user`** (`id`, `username`, `email`, `password` hashed, `full_name`, `role` [`STUDENT`/`ADMIN`], `is_active`, `is_staff`, `is_verified`, `date_joined`)
2. **`accounts_studentprofile`** (`id`, `user_id` FK/OneToOne, `roll_number` UNIQUE, `department`, `phone`, `year_of_study`, `created_at`)
3. **`accounts_otpverification`** (`id`, `user_id` FK, `code`, `purpose` [`VERIFY_EMAIL`/`RESET_PASSWORD`], `expires_at`, `is_used`, `created_at`)
4. **`events_category`** (`id`, `name` UNIQUE, `slug` UNIQUE, `description`, `color_badge`, `created_at`)
5. **`events_event`** (`id`, `title`, `description`, `category_id` FK -> `events_category`, `event_date`, `registration_deadline`, `venue`, `seat_limit`, `available_seats`, `poster_image`, `poster_url`, `is_active`, `created_by_id` FK -> `accounts_user`, `created_at`, `updated_at`) — indexed on `category`, `event_date`, `is_active`.
6. **`registrations_registration`** (`id`, `student_id` FK -> `accounts_user`, `event_id` FK -> `events_event`, `status` [`PENDING`/`APPROVED`/`REJECTED`/`CANCELLED`], `attendance` [`ABSENT`/`PRESENT`], `qr_code_token` UNIQUE, `registered_at`, `updated_at`, `attendance_marked_at`) — `UniqueConstraint(fields=['student', 'event'])`.
7. **`notifications_notification`** (`id`, `recipient_id` FK -> `accounts_user`, `title`, `message`, `notification_type`, `is_read`, `created_at`).

---

## 9. Migration Steps

1. **Phase 1 & 2 (Analysis & Git Safety)**: Inspect repo, create `backup-java-version`, create `django-react-migration`, write Migration Report & `TASK_PROGRESS.md`.
2. **Phase 3 & 4 (Backend & MySQL)**: Create Django project + 5 apps, configure MySQL connection via `.env`, create models, migrations, seed management command, DRF serializers/viewsets/permissions, transactions, and unit/API tests.
3. **Phase 5 & 6 (Frontend & Integration)**: Scaffold React + Bootstrap 5 app, implement Auth/Theme contexts, public/student/admin pages, QR tickets, printable certificates, Chart.js/SVG charts, Chatbot widget, and full API integration.
4. **Phase 7 (Testing & Debugging)**: Run Django system checks, migrations, Django test suite, React production build, and live end-to-end verification in browser.
5. **Phase 8 (Genuine Screenshots)**: Capture real screenshots of the running Django + React app across all required screens into `screenshots/`.
6. **Phase 9, 10, 11 (Documentation, Java Cleanup, Deployment Prep)**: Rewrite `README.md`, create ER diagram & DB docs, remove obsolete Java files from `django-react-migration`, add Vercel/Render deployment configs & instructions, and perform final review.
