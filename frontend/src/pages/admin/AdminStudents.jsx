import { useEffect, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadStudents = async (q = search, dept = department) => {
    setLoading(true);
    try {
      const data = await authService.getAdminStudents({ search: q, department: dept });
      setStudents(data.results || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents('', 'all');
  }, []);

  return (
    <PortalLayout>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Enrolled Students Directory</h2>
        <p className="text-muted mb-0">Inspect registered student accounts, verification states, and participation counts.</p>
      </div>

      <div className="card-erp p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadStudents(search, department);
          }}
          className="row g-2"
        >
          <div className="col-md-6">
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, email, or roll number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                loadStudents(search, e.target.value);
              }}
            >
              <option value="all">All Departments</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Electronics">Electronics</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Civil">Civil</option>
            </select>
          </div>
          <div className="col-md-3">
            <button type="submit" className="btn btn-primary w-100">
              Search Directory
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading students..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon="bi-people"
          title="No Students Found"
          description="No registered students match your search criteria."
        />
      ) : (
        <div className="card-erp p-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Department</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Events</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-bold">{s.full_name}</td>
                    <td className="font-monospace">{s.roll_number || '—'}</td>
                    <td className="small">{s.department || '—'}</td>
                    <td className="small">{s.email}</td>
                    <td className="small">{s.phone || 'N/A'}</td>
                    <td>
                      <span className="badge bg-primary-subtle text-primary">{s.registrations_count || 0}</span>
                    </td>
                    <td>
                      <span
                        className={`badge rounded-pill ${
                          s.is_verified ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'
                        }`}
                      >
                        {s.is_verified ? 'Verified' : 'Unverified'}
                      </span>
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
