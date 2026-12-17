import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';
import { eventService } from '../../services/eventService';
import { notificationService } from '../../services/notificationService';

export default function AdminNotifications() {
  const [events, setEvents] = useState([]);
  const [students, setStudents] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    target_type: 'all_students',
    event_id: '',
    student_id: '',
    title: '',
    message: '',
    notification_type: 'INFO',
  });
  const { showToast } = useToast();

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [evtsRes, stuRes, notifRes] = await Promise.all([
        eventService.getEvents({ include_inactive: 'true', page: 1 }),
        authService.getAdminStudents({}),
        notificationService.getAdminNotifications(),
      ]);
      setEvents(evtsRes.results || []);
      setStudents(stuRes.results || []);
      setRecent(notifRes.notifications || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const payload = {
        target_type: form.target_type,
        title: form.title,
        message: form.message,
        notification_type: form.notification_type,
      };
      if (form.target_type === 'event_participants') payload.event_id = Number(form.event_id);
      if (form.target_type === 'student') payload.student_id = Number(form.student_id);

      const res = await notificationService.sendNotification(payload);
      showToast(res.message, 'success');
      setForm((prev) => ({ ...prev, title: '', message: '' }));
      loadInitial();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setSending(false);
    }
  };

  return (
    <PortalLayout>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Send Student Notifications</h2>
        <p className="text-muted mb-0">Broadcast campus announcements, event schedule updates, or direct student alerts.</p>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading notification center..." />
      ) : (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card-erp p-4">
              <h5 className="fw-bold mb-3">
                <i className="bi bi-megaphone-fill text-primary me-2" />
                Compose Announcement
              </h5>
              <form onSubmit={handleSend}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Target Audience</label>
                  <select
                    className="form-select"
                    value={form.target_type}
                    onChange={(e) => setForm({ ...form, target_type: e.target.value })}
                  >
                    <option value="all_students">All Registered Students</option>
                    <option value="event_participants">Participants of Specific Event</option>
                    <option value="student">Individual Student</option>
                  </select>
                </div>

                {form.target_type === 'event_participants' && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">Select Event</label>
                    <select
                      className="form-select"
                      value={form.event_id}
                      onChange={(e) => setForm({ ...form, event_id: e.target.value })}
                      required
                    >
                      <option value="">Choose Event...</option>
                      {events.map((evt) => (
                        <option key={evt.id} value={evt.id}>
                          {evt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.target_type === 'student' && (
                  <div className="mb-3">
                    <label className="form-label fw-semibold small">Select Student</label>
                    <select
                      className="form-select"
                      value={form.student_id}
                      onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                      required
                    >
                      <option value="">Choose Student...</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name} ({s.roll_number})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label fw-semibold small">Alert Type</label>
                  <select
                    className="form-select"
                    value={form.notification_type}
                    onChange={(e) => setForm({ ...form, notification_type: e.target.value })}
                  >
                    <option value="INFO">Information</option>
                    <option value="SUCCESS">Success / Confirmation</option>
                    <option value="WARNING">Reminder / Warning</option>
                    <option value="ALERT">Urgent Alert</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold small">Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Venue Changed to Auditorium B"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label fw-semibold small">Message</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    placeholder="Write announcement details..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={sending}>
                  {sending ? 'Sending...' : 'Send Notification'}
                </button>
              </form>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card-erp p-4">
              <h5 className="fw-bold mb-3">Recent System Notifications</h5>
              <div className="d-flex flex-column gap-2" style={{ maxHeight: 520, overflowY: 'auto' }}>
                {recent.map((n) => (
                  <div key={n.id} className="p-3 rounded border">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="small">{n.title}</strong>
                      <span className="badge bg-secondary-subtle text-secondary">{n.notification_type}</span>
                    </div>
                    <p className="small text-muted mb-1">{n.message}</p>
                    <small className="text-muted">
                      To: <strong>{n.recipient_name}</strong> ({n.recipient_email}) &bull;{' '}
                      {new Date(n.created_at).toLocaleString()}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
