import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { analyticsService } from '../../services/analyticsService';

export default function AdminReports() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    analyticsService
      .getAdminAnalytics()
      .then((res) => setAnalytics(res))
      .catch((err) => showToast(extractErrorMessage(err), 'danger'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const summary = analytics?.summary || {};
  const eventStats = analytics?.registrations_by_event || [];
  const deptStats = analytics?.participation_by_department || [];

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4 d-print-none">
        <div>
          <h2 className="fw-bold mb-1">Reports & Event Statistics</h2>
          <p className="text-muted mb-0">Comprehensive operational breakdown of capacity, approvals, and attendance.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn btn-outline-primary">
          <i className="bi bi-printer me-2" />
          Print Report
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Generating reports..." />
      ) : (
        <div className="print-area">
          <div className="row g-3 mb-4">
            <div className="col-md-3 col-sm-6">
              <div className="card-erp p-3">
                <small className="text-muted">Verified Students</small>
                <h4 className="fw-bold mb-0">
                  {summary.verified_students || 0} / {summary.total_students || 0}
                </h4>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="card-erp p-3">
                <small className="text-muted">Approved Registrations</small>
                <h4 className="fw-bold text-success mb-0">{summary.approved_registrations || 0}</h4>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="card-erp p-3">
                <small className="text-muted">Rejected Registrations</small>
                <h4 className="fw-bold text-danger mb-0">{summary.rejected_registrations || 0}</h4>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="card-erp p-3">
                <small className="text-muted">Total Attended (Present)</small>
                <h4 className="fw-bold text-primary mb-0">{summary.present_count || 0}</h4>
              </div>
            </div>
          </div>

          <div className="card-erp p-4 mb-4">
            <h5 className="fw-bold mb-3">Event Capacity & Attendance Utilization</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Seat Limit</th>
                    <th>Seats Remaining</th>
                    <th>Registrations</th>
                    <th>Present</th>
                    <th>Occupancy</th>
                  </tr>
                </thead>
                <tbody>
                  {eventStats.map((row) => {
                    const occupied = row.seat_limit - row.available_seats;
                    const pct = row.seat_limit > 0 ? Math.round((occupied / row.seat_limit) * 100) : 0;
                    return (
                      <tr key={row.id}>
                        <td className="fw-semibold">{row.title}</td>
                        <td>{row.seat_limit}</td>
                        <td>{row.available_seats}</td>
                        <td>{row.registrations}</td>
                        <td>{row.present_count}</td>
                        <td style={{ minWidth: 140 }}>
                          <div className="d-flex align-items-center gap-2">
                            <div className="progress flex-grow-1" style={{ height: 8 }}>
                              <div className="progress-bar" style={{ width: `${pct}%` }} />
                            </div>
                            <small className="fw-semibold">{pct}%</small>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-erp p-4">
            <h5 className="fw-bold mb-3">Department-wise Participation Summary</h5>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {deptStats.map((d) => (
                    <tr key={d.department}>
                      <td className="fw-semibold">{d.department}</td>
                      <td>{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
