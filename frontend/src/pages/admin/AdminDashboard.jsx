import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  PolarAreaController,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, PolarArea } from 'react-chartjs-2';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { analyticsService } from '../../services/analyticsService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PolarAreaController,
  RadialLinearScale,
  Tooltip,
  Legend
);

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    analyticsService
      .getAdminAnalytics()
      .then((res) => setData(res))
      .catch((err) => showToast(extractErrorMessage(err, 'Failed to load analytics.'), 'danger'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const summary = data?.summary || {};
  const catData = data?.events_by_category || [];
  const regByEvent = data?.registrations_by_event || [];
  const deptStats = data?.participation_by_department || [];
  const recent = data?.recent_registrations || [];

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Admin Overview Console</h2>
          <p className="text-muted mb-0">Monitor campus events, seat utilization, pending approvals, and department trends.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/events/new" className="btn btn-primary">
            <i className="bi bi-plus-circle-fill me-2" />
            Create Event
          </Link>
          <Link to="/admin/attendance" className="btn btn-outline-warning text-dark fw-semibold">
            <i className="bi bi-qr-code-scan me-2" />
            Verify QR Ticket
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading analytics..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-primary-subtle text-primary">
                  <i className="bi bi-calendar3" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{summary.total_events || 0}</h3>
                  <span className="text-muted small">Active Events</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-success-subtle text-success">
                  <i className="bi bi-mortarboard-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{summary.total_students || 0}</h3>
                  <span className="text-muted small">Registered Students</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-info-subtle text-info">
                  <i className="bi bi-ticket-detailed-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{summary.total_registrations || 0}</h3>
                  <span className="text-muted small">Total Registrations</span>
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="stat-card">
                <div className="stat-icon-box bg-danger-subtle text-danger">
                  <i className="bi bi-exclamation-octagon-fill" />
                </div>
                <div>
                  <h3 className="fw-bold mb-0">{summary.pending_registrations || 0}</h3>
                  <span className="text-muted small">Pending Approvals</span>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-lg-8">
              <div className="card-erp p-4 h-100">
                <h5 className="fw-bold mb-3">
                  <i className="bi bi-bar-chart-fill text-primary me-2" />
                  Registrations by Event
                </h5>
                <div style={{ height: 300 }}>
                  <Bar
                    data={{
                      labels: regByEvent.map((e) => e.title),
                      datasets: [
                        {
                          label: 'Registrations',
                          data: regByEvent.map((e) => e.registrations),
                          backgroundColor: 'rgba(15, 41, 74, 0.85)',
                          borderRadius: 6,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="card-erp p-4 h-100">
                <h5 className="fw-bold mb-3">
                  <i className="bi bi-pie-chart-fill text-warning me-2" />
                  Events by Category
                </h5>
                <div style={{ height: 300 }}>
                  <Doughnut
                    data={{
                      labels: catData.map((c) => c.name),
                      datasets: [
                        {
                          data: catData.map((c) => c.count),
                          backgroundColor: ['#dc3545', '#0f294a', '#198754', '#0dcaf0', '#d4af37', '#6f42c1'],
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-5">
              <div className="card-erp p-4 h-100">
                <h5 className="fw-bold mb-3">
                  <i className="bi bi-diagram-3-fill text-success me-2" />
                  Participation by Department
                </h5>
                <div style={{ height: 290 }}>
                  <PolarArea
                    data={{
                      labels: deptStats.length ? deptStats.map((d) => d.department) : ['No Data'],
                      datasets: [
                        {
                          data: deptStats.length ? deptStats.map((d) => d.count) : [1],
                          backgroundColor: [
                            'rgba(15, 41, 74, 0.75)',
                            'rgba(16, 185, 129, 0.75)',
                            'rgba(217, 119, 6, 0.75)',
                            'rgba(6, 182, 212, 0.75)',
                            'rgba(220, 53, 69, 0.75)',
                          ],
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="card-erp p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">Recent Student Applications</h5>
                  <Link to="/admin/registrations" className="small text-decoration-none fw-semibold">
                    Open Review Panel
                  </Link>
                </div>

                {recent.length === 0 ? (
                  <p className="text-muted mb-0">No recent registrations recorded.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Event</th>
                          <th>Status</th>
                          <th className="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recent.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <div className="fw-semibold">{r.student_name}</div>
                              <small className="text-muted">
                                {r.student_roll} &bull; {r.student_department}
                              </small>
                            </td>
                            <td className="small">{r.event_title}</td>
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
                            <td className="text-end">
                              <Link to="/admin/registrations" className="btn btn-sm btn-outline-primary">
                                Review
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </PortalLayout>
  );
}
