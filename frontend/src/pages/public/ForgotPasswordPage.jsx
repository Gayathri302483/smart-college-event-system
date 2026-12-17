import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [simulatedOtp, setSimulatedOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      if (res.simulated_otp) setSimulatedOtp(res.simulated_otp);
      showToast(res.message, 'info');
      setStep(2);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authService.resetPassword({ email, otp, new_password: newPassword });
      showToast(res.message, 'success');
      navigate('/login');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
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
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-danger-subtle text-danger mb-3"
                style={{ width: 60, height: 60 }}
              >
                <i className="bi bi-key-fill fs-3" />
              </span>
              <h4 className="fw-bold mb-1">Reset Password</h4>
              <p className="text-muted small mb-0">
                {step === 1 ? 'Request a 6-digit password reset OTP' : 'Enter your OTP and choose a new password'}
              </p>
            </div>

            {step === 1 ? (
              <form onSubmit={handleRequestOtp}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Registered Email</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@student.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-danger w-100 py-2 fw-semibold" disabled={loading}>
                  {loading ? 'Sending OTP...' : 'Send Reset OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleReset}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">6-Digit OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="form-control text-center fw-bold"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label fw-semibold small">New Password</label>
                  <input
                    type="password"
                    minLength={6}
                    className="form-control"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-danger w-100 py-2 fw-semibold" disabled={loading}>
                  {loading ? 'Updating Password...' : 'Reset Password'}
                </button>
              </form>
            )}

            <div className="text-center mt-3">
              <Link to="/login" className="small text-decoration-none">
                Back to Sign In
              </Link>
            </div>
          </div>

          {simulatedOtp && (
            <div className="card-erp p-3 mt-3 text-center border-info">
              <small className="fw-bold text-info d-block mb-1">DEV TEST HELPER</small>
              <div className="bg-dark text-white rounded py-2 font-monospace fw-bold fs-5">{simulatedOtp}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
