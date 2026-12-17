import { useEffect, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { notificationService } from '../../services/notificationService';

export default function StudentNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await notificationService.getMyNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await notificationService.markAllAsRead();
      showToast(res.message, 'success');
      loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Notifications</h2>
          <p className="text-muted mb-0">Alerts about approvals, attendance verification, certificates, and coordinator updates.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={handleMarkAllRead} className="btn btn-outline-primary">
            <i className="bi bi-envelope-open-fill me-2" />
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon="bi-bell-slash"
          title="All Caught Up"
          description="You have no notifications right now."
        />
      ) : (
        <div className="card-erp p-4 d-flex flex-column gap-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3 rounded border d-flex justify-content-between align-items-start gap-3 ${
                !n.is_read ? 'border-primary bg-primary-subtle bg-opacity-10' : ''
              }`}
            >
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="fw-bold">{n.title}</span>
                  {!n.is_read && <span className="badge bg-primary rounded-pill">New</span>}
                </div>
                <p className="mb-1 text-muted">{n.message}</p>
                <small className="text-muted">
                  <i className="bi bi-clock me-1" />
                  {new Date(n.created_at).toLocaleString()}
                </small>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id)}
                  className="btn btn-sm btn-outline-secondary text-nowrap"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
