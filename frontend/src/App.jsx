import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ChatbotWidget from './components/common/ChatbotWidget';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

import EventDetailPage from './pages/public/EventDetailPage';
import EventsPage from './pages/public/EventsPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import VerifyOtpPage from './pages/public/VerifyOtpPage';

import CertificatePage from './pages/student/CertificatePage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentNotifications from './pages/student/StudentNotifications';
import StudentProfile from './pages/student/StudentProfile';
import StudentRegistrations from './pages/student/StudentRegistrations';
import TicketPage from './pages/student/TicketPage';

import AdminAttendance from './pages/admin/AdminAttendance';
import AdminCategories from './pages/admin/AdminCategories';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminEventForm from './pages/admin/AdminEventForm';
import AdminEvents from './pages/admin/AdminEvents';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminRegistrations from './pages/admin/AdminRegistrations';
import AdminReports from './pages/admin/AdminReports';
import AdminStudents from './pages/admin/AdminStudents';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="d-flex flex-column min-vh-100">
              <Navbar />
              <div className="flex-grow-1">
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/:id" element={<EventDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/verify-otp" element={<VerifyOtpPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                  {/* Student Routes */}
                  <Route
                    path="/student/dashboard"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <StudentDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/registrations"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <StudentRegistrations />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/profile"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <StudentProfile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/notifications"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <StudentNotifications />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/ticket/:id"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <TicketPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/certificate/:id"
                    element={
                      <ProtectedRoute allowedRole="STUDENT">
                        <CertificatePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Routes */}
                  <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminEvents />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events/new"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminEventForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/events/:id/edit"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminEventForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/categories"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminCategories />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/registrations"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminRegistrations />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/attendance"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminAttendance />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/students"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminStudents />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/notifications"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminNotifications />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <ProtectedRoute allowedRole="ADMIN">
                        <AdminReports />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>

              <footer
                className="py-3 px-5 border-top text-center small text-muted d-print-none"
                style={{ background: 'var(--bg-surface)', paddingRight: '96px' }}
              >
                &copy; 2026 Smart College Event Management System &bull; Powered by Django REST Framework, React, Bootstrap 5 &amp; MySQL
              </footer>
              <ChatbotWidget />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
