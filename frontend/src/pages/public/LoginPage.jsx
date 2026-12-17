import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'admin' ? 'admin' : 'student';

  const [tab, setTab] = useState(initialTab);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { saveSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.login({
        identifier,
        password,
        login_type: tab,
      });

      if (res.requires_verification) {
        sessionStorage.setItem('pending_verify_email', res.email);
        if (res.simulated_otp) {
          sessionStorage.setItem('pending_simulated_otp', res.simulated_otp);
        }
        showToast(res.message, 'info');
        navigate('/verify-otp');
        return;
      }

      saveSession(res.tokens, res.user);
      showToast(`Welcome back, ${res.user.full_name}!`, 'success');
      navigate(res.user.role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center align-items-center" style={{ minHeight: '72vh' }}>
        <div className="col-md-8 col-lg-5">
          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-exclamation-triangle-fill" />
              <span>{error}</span>
            </div>
          )}

          <div className="card-erp p-4 p-md-5">
            <div className="text-center mb-4">
              <span
                className={`d-inline-flex align-items-center justify-content-center rounded-circle text-white mb-3 ${
                  tab === 'admin' ? 'bg-warning text-dark' : 'bg-primary'
                }`}
                style={{ width: 64, height: 64 }}
              >
                <i className={`bi ${tab === 'admin' ? 'bi-shield-lock-fill' : 'bi-mortarboard-fill'} fs-3`} />
              </span>
              <h4 className="fw-bold mb-1">Smart College Event Portal</h4>
              <p className="text-muted small mb-0">Sign in to manage events, registrations, and tickets</p>
            </div>

            <ul className="nav nav-pills nav-fill flex-nowrap bg-light p-1 rounded-pill mb-4">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link rounded-pill fw-semibold text-nowrap small ${tab === 'student' ? 'active' : 'text-dark'}`}
                  onClick={() => {
                    setTab('student');
                    setError('');
                  }}
                >
                  <i className="bi bi-person-fill me-1" />
                  Student Login
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link rounded-pill fw-semibold text-nowrap small ${tab === 'admin' ? 'active bg-dark text-white' : 'text-dark'}`}
                  onClick={() => {
                    setTab('admin');
                    setError('');
                  }}
                >
                  <i className="bi bi-shield-lock-fill me-1" />
                  Admin Login
                </button>
              </li>
            </ul>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">
                  {tab === 'admin' ? 'Admin Username or Email' : 'Student Email Address'}
                </label>
                <div className="input-group">
                  <span className="input-group-text">
                    <i className={`bi ${tab === 'admin' ? 'bi-person-badge' : 'bi-envelope'}`} />
                  </span>
                  <input
                    type={tab === 'admin' ? 'text' : 'email'}
                    className="form-control"
                    placeholder={tab === 'admin' ? 'admin' : 'amit.sharma@student.edu'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label fw-semibold small mb-0">Password</label>
                  {tab === 'student' && (
                    <Link to="/forgot-password" className="small text-decoration-none fw-semibold">
                      Forgot Password?
                    </Link>
                  )}
                </div>
                <div className="input-group">
                  <span className="input-group-text">
                    <i className="bi bi-lock" />
                  </span>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={`btn w-100 py-2 fw-semibold ${tab === 'admin' ? 'btn-dark' : 'btn-primary'}`}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Signing In...
                  </>
                ) : tab === 'admin' ? (
                  'Sign In to Admin Console'
                ) : (
                  'Sign In to Student Portal'
                )}
              </button>
            </form>

            {tab === 'student' && (
              <div className="text-center mt-4 small">
                <span className="text-muted">New student? </span>
                <Link to="/register" className="fw-semibold text-decoration-none">
                  Create Student Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
