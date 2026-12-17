import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';
import { notificationService } from '../../services/notificationService';
import { registrationService } from '../../services/registrationService';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [regs, notifData, eventsData] = await Promise.all([
          registrationService.getMyRegistrations(),
          notificationService.getMyNotifications(),
          eventService.getEvents({ upcoming: 'true', page: 1 }),
        ]);
        setRegistrations(regs || []);
        setNotifications(notifData.notifications || []);
        setUnreadCount(notifData.unread_count || 0);
        setUpcomingEvents((eventsData.results || []).slice(0, 3));
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load dashboard.'), 'danger');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [showToast]);

  const activeRegs = registrations.filter((r) => r.status !== 'CANCELLED');
  const pendingCount = activeRegs.filter((r) => r.status === 'PENDING').length;
  const approvedCount = activeRegs.filter((r) => r.status === 'APPROVED').length;
  const certsCount = activeRegs.filter((r) => r.certificate_unlocked).length;

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Welcome, {user?.full_name}</h2>
          <p className="text-muted mb-0">
            {user?.student_profile?.roll_number} &bull; {user?.student_profile?.department}
          </p>
        </div>
        <Link to="/events" className="btn btn-primary px-4">
          <i className="bi bi-calendar-event me-2" />
          Browse Events
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading your dashboard..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-primary-subtle text-primary">
                  <i className="bi bi-ticket-detailed-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{activeRegs.length}</h3>
                  <span className="text-muted small">Active Registrations</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-warning-subtle text-warning">
                  <i className="bi bi-hourglass-split" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{pendingCount}</h3>
                  <span className="text-muted small">Pending Approval</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-success-subtle text-success">
                  <i className="bi bi-check-circle-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{approvedCount}</h3>
                  <span className="text-muted small">Approved Entries</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-info-subtle text-info">
                  <i className="bi bi-award-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{certsCount}</h3>
                  <span className="text-muted small">Certificates Unlocked</span>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card-erp p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">My Recent Registrations</h5>
                  <Link to="/student/registrations" className="text-decoration-none fw-semibold small">
                    View All
                  </Link>
                </div>

                {activeRegs.length === 0 ? (
                  <EmptyState
                    icon="bi-journal-x"
                    title="No Registrations Yet"
                    description="Explore upcoming campus events and reserve your seat."
                    action={
                      <Link to="/events" className="btn btn-outline-primary rounded-pill px-4">
                        Explore Events
                      </Link>
                    }
                  />
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Event</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Attendance</th>
                          <th className="text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeRegs.slice(0, 5).map((r) => (
                          <tr key={r.id}>
                            <td>
                              <div className="fw-semibold">{r.event_title}</div>
                              <small className="text-muted">{r.event_venue}</small>
                            </td>
                            <td className="small">{new Date(r.event_date).toLocaleDateString()}</td>
                            <td>
                              <span
                                className={`badge rounded-pill ${
                                  r.status === 'APPROVED'
                                    ? 'bg-success-subtle text-success'
                                    : r.status === 'PENDING'
                                    ? 'bg-warning-subtle text-warning'
                                    : 'bg-danger-subtle text-danger'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  r.attendance === 'PRESENT' ? 'bg-success' : 'bg-secondary-subtle text-secondary'
                                }`}
                              >
                                {r.attendance}
                              </span>
                            </td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-2">
                                <Link to={`/student/ticket/${r.id}`} className="btn btn-sm btn-outline-secondary" title="QR Ticket">
                                  <i className="bi bi-qr-code" />
                                </Link>
                                {r.certificate_unlocked && (
                                  <Link to={`/student/certificate/${r.id}`} className="btn btn-sm btn-success" title="Certificate">
                                    <i className="bi bi-award-fill" />
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-4 d-flex flex-column gap-4">
              <div className="card-erp p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <h5 className="fw-bold mb-0">Notifications</h5>
                    {unreadCount > 0 && <span className="badge bg-danger rounded-pill">{unreadCount}</span>}
                  </div>
                  <Link to="/student/notifications" className="small text-decoration-none fw-semibold">
                    All Alerts
                  </Link>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-muted small mb-0">No notifications yet.</p>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {notifications.slice(0, 3).map((n) => (
                      <div key={n.id} className="p-2 rounded border">
                        <div className="fw-semibold small">{n.title}</div>
                        <div className="text-muted small">{n.message}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-erp p-4">
                <h5 className="fw-bold mb-3">Upcoming Highlights</h5>
                <div className="d-flex flex-column gap-3">
                  {upcomingEvents.map((evt) => (
                    <Link
                      key={evt.id}
                      to={`/events/${evt.id}`}
                      className="d-flex align-items-center gap-3 text-decoration-none"
                      style={{ color: 'var(--text-main)' }}
                    >
                      <img
                        src={evt.display_poster}
                        alt={evt.title}
                        style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }}
                      />
                      <div className="min-w-0">
                        <div className="fw-semibold small text-truncate">{evt.title}</div>
                        <span className="badge bg-secondary-subtle text-secondary">{evt.category_name}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </PortalLayout>
  );
}
