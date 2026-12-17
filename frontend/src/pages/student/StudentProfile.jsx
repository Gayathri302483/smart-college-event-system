import { useState } from 'react';
import PortalLayout from '../../components/common/PortalLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Mechanical',
  'Civil',
  'Electrical',
];

export default function StudentProfile() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    roll_number: user?.student_profile?.roll_number || '',
    department: user?.student_profile?.department || 'Computer Science',
    phone: user?.student_profile?.phone || '',
    year_of_study: user?.student_profile?.year_of_study || '3rd Year',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authService.updateProfile(form);
      setUser(res.user);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout>
      <div className="row justify-content-center">
        <div className="col-lg-7 col-xl-6">
          <div className="card-erp p-4 p-md-5">
            <div className="text-center border-bottom pb-4 mb-4">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary mb-3"
                style={{ width: 68, height: 68 }}
              >
                <i className="bi bi-person-bounding-box fs-2" />
              </span>
              <h4 className="fw-bold mb-1">{user?.full_name}</h4>
              <p className="text-muted small mb-0">
                {user?.student_profile?.roll_number} &bull; {user?.email}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">Email Address</label>
                <input type="email" className="form-control" value={user?.email || ''} disabled />
                <small className="text-muted">Registered email address cannot be modified.</small>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold small">Roll Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.roll_number}
                    onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold small">Department</label>
                  <select
                    className="form-select"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    required
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-semibold small">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold small">Year of Study</label>
                  <select
                    className="form-select"
                    value={form.year_of_study}
                    onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={saving}>
                {saving ? 'Saving Changes...' : 'Update Profile'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
