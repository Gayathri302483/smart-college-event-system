import { useEffect, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { registrationService } from '../../services/registrationService';

export default function AdminRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadRegistrations = async (s = statusFilter, q = search) => {
    setLoading(true);
    try {
      const data = await registrationService.getAdminRegistrations({ status: s, search: q });
      setRegistrations(data || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations('ALL', '');
  }, []);

  const handleStatusChange = async (id, nextStatus) => {
    try {
      const res = await registrationService.updateStatus(id, nextStatus);
      showToast(res.message, 'success');
      loadRegistrations();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  const handleAttendanceToggle = async (reg) => {
    const nextAttendance = reg.attendance === 'PRESENT' ? 'ABSENT' : 'PRESENT';
    try {
      const res = await registrationService.updateAttendance(reg.id, nextAttendance);
      showToast(res.message, 'success');
      loadRegistrations();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  return (
    <PortalLayout>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Registration Approvals & Control</h2>
        <p className="text-muted mb-0">Approve or reject student applications and manage event attendance status.</p>
      </div>

      <div className="card-erp p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadRegistrations(statusFilter, search);
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-6">
            <input
              type="text"
              className="form-control"
              placeholder="Search student name, roll no, event title, or ticket token..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                loadRegistrations(e.target.value, search);
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div className="col-md-3">
            <button type="submit" className="btn btn-primary w-100">
              Apply Filter
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading registrations..." />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon="bi-ticket-detailed"
          title="No Registrations Found"
          description="No student registrations match the selected filters."
        />
      ) : (
        <div className="card-erp p-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Event</th>
                  <th>Ticket Token</th>
                  <th>Status</th>
                  <th>Attendance</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="fw-bold">{r.student_name}</div>
                      <small className="text-muted">
                        {r.student_roll} &bull; {r.student_department}
                      </small>
                    </td>
                    <td>
                      <div className="fw-semibold">{r.event_title}</div>
                      <small className="text-muted">{new Date(r.event_date).toLocaleDateString()}</small>
                    </td>
                    <td className="font-monospace small">{r.qr_code_token}</td>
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
                        {(r.status === 'PENDING' || r.status === 'REJECTED') && (
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            title="Approve"
                            onClick={() => handleStatusChange(r.id, 'APPROVED')}
                          >
                            <i className="bi bi-check-lg" />
                          </button>
                        )}
                        {(r.status === 'PENDING' || r.status === 'APPROVED') && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Reject & Release Seat"
                            onClick={() => handleStatusChange(r.id, 'REJECTED')}
                          >
                            <i className="bi bi-x-lg" />
                          </button>
                        )}
                        {r.status === 'APPROVED' && (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              r.attendance === 'PRESENT' ? 'btn-outline-secondary' : 'btn-outline-success'
                            }`}
                            title={r.attendance === 'PRESENT' ? 'Mark Absent' : 'Mark Present'}
                            onClick={() => handleAttendanceToggle(r)}
                          >
                            <i className={`bi ${r.attendance === 'PRESENT' ? 'bi-person-x' : 'bi-person-check'}`} />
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
    </PortalLayout>
  );
}
