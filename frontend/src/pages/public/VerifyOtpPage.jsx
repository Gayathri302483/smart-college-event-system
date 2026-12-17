import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';

export default function VerifyOtpPage() {
  const [email, setEmail] = useState(() => sessionStorage.getItem('pending_verify_email') || '');
  const [simulatedOtp, setSimulatedOtp] = useState(() => sessionStorage.getItem('pending_simulated_otp') || '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { saveSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.verifyOtp({ email, otp });
      sessionStorage.removeItem('pending_verify_email');
      sessionStorage.removeItem('pending_simulated_otp');
      saveSession(res.tokens, res.user);
      showToast(res.message, 'success');
      navigate('/student/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Enter your registered email to resend OTP.');
      return;
    }
    try {
      const res = await authService.resendOtp({ email, purpose: 'VERIFY_EMAIL' });
      if (res.simulated_otp) {
        setSimulatedOtp(res.simulated_otp);
        sessionStorage.setItem('pending_simulated_otp', res.simulated_otp);
      }
      showToast(res.message, 'info');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          {error && <div className="alert alert-danger mb-3">{error}</div>}

          <div className="card-erp p-4">
            <div className="text-center mb-4">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-info-subtle text-info mb-3"
                style={{ width: 60, height: 60 }}
              >
                <i className="bi bi-shield-check fs-3" />
              </span>
              <h4 className="fw-bold mb-1">Verify Student Email</h4>
              <p className="text-muted small mb-0">Enter the 6-digit verification code sent to your email</p>
            </div>

            <form onSubmit={handleVerify}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold small">6-Digit OTP Code</label>
                <input
                  type="text"
                  maxLength={6}
                  className="form-control text-center fw-bold fs-4"
                  style={{ letterSpacing: '8px' }}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2 mb-2 fw-semibold" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Account'}
              </button>
              <button type="button" onClick={handleResend} className="btn btn-outline-secondary w-100 py-2">
                Resend OTP Code
              </button>
            </form>

            <div className="text-center mt-3">
              <Link to="/login" className="small text-decoration-none">
                Back to Login
              </Link>
            </div>
          </div>

          {simulatedOtp && (
            <div className="card-erp p-3 mt-3 text-center border-info">
              <small className="fw-bold text-info d-block mb-1">
                <i className="bi bi-bug-fill me-1" />
                DEV TEST HELPER (NO SMTP REQUIRED)
              </small>
              <small className="text-muted d-block mb-2">Simulated email OTP code:</small>
              <div className="bg-dark text-white rounded py-2 font-monospace fw-bold fs-5">{simulatedOtp}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
