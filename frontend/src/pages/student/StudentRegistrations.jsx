import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { registrationService } from '../../services/registrationService';

export default function StudentRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const { showToast } = useToast();

  const loadRegistrations = async () => {
    setLoading(true);
    try {
      const data = await registrationService.getMyRegistrations();
      setRegistrations(data || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load registrations.'), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await registrationService.cancelRegistration(cancelTarget.id);
      showToast(res.message, 'success');
      setCancelTarget(null);
      loadRegistrations();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setCancelling(false);
    }
  };

  const filtered =
    statusFilter === 'ALL' ? registrations : registrations.filter((r) => r.status === statusFilter);

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Registered Events</h2>
          <p className="text-muted mb-0">Track approvals, open QR tickets, cancel upcoming registrations, or claim certificates.</p>
        </div>
        <select
          className="form-select"
          style={{ maxWidth: 200 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading registration history..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="bi-journal-x"
          title="No Registrations Found"
          description="You do not have any registrations matching this filter."
          action={
            <Link to="/events" className="btn btn-primary rounded-pill px-4">
              Explore Campus Events
            </Link>
          }
        />
      ) : (
        <div className="card-erp p-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Event Details</th>
                  <th>Registered On</th>
                  <th>Status</th>
                  <th>Attendance</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/events/${r.event_id}`} className="fw-bold text-decoration-none" style={{ color: 'var(--text-main)' }}>
                        {r.event_title}
                      </Link>
                      <div className="small text-muted">
                        <i className="bi bi-calendar3 me-1" />
                        {new Date(r.event_date).toLocaleString()} &bull; {r.event_venue}
                      </div>
                    </td>
                    <td className="small">{new Date(r.registered_at).toLocaleDateString()}</td>
                    <td>
                      <span
                        className={`badge rounded-pill px-3 py-1 ${
                          r.status === 'APPROVED'
                            ? 'bg-success-subtle text-success'
                            : r.status === 'PENDING'
                            ? 'bg-warning-subtle text-warning'
                            : r.status === 'CANCELLED'
                            ? 'bg-secondary-subtle text-secondary'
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
                        {r.status !== 'CANCELLED' && (
                          <Link to={`/student/ticket/${r.id}`} className="btn btn-sm btn-outline-primary">
                            <i className="bi bi-qr-code me-1" />
                            Ticket
                          </Link>
                        )}
                        {r.certificate_unlocked && (
                          <Link to={`/student/certificate/${r.id}`} className="btn btn-sm btn-success">
                            <i className="bi bi-award-fill me-1" />
                            Certificate
                          </Link>
                        )}
                        {r.can_cancel && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setCancelTarget(r)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(cancelTarget)}
        title="Cancel Event Registration"
        message={`Are you sure you want to cancel your registration for "${cancelTarget?.event_title}"? Your seat will be released.`}
        confirmLabel="Yes, Cancel Registration"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </PortalLayout>
  );
}
