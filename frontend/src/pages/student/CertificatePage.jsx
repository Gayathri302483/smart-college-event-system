import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { registrationService } from '../../services/registrationService';

export default function CertificatePage() {
  const { id } = useParams();
  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    registrationService
      .getRegistrationById(id)
      .then((data) => setReg(data))
      .catch((err) => showToast(extractErrorMessage(err), 'danger'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center mb-4 d-print-none">
        <Link to="/student/registrations" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-2" />
          Back to Registrations
        </Link>
        {reg?.certificate_unlocked && (
          <button type="button" onClick={() => window.print()} className="btn btn-success">
            <i className="bi bi-printer-fill me-2" />
            Export PDF / Print Certificate
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading certificate..." />
      ) : !reg || !reg.certificate_unlocked ? (
        <div className="alert alert-warning">
          Participation certificates unlock only after your registration is APPROVED and attendance is marked PRESENT.
        </div>
      ) : (
        <div className="certificate-frame p-4 p-md-5 print-area shadow">
          <div className="certificate-inner p-4 p-md-5 text-center">
            <p
              className="fw-bold mb-2"
              style={{ fontFamily: "'Cinzel', serif", letterSpacing: '4px', color: '#b45309' }}
            >
              CERTIFICATE OF PARTICIPATION
            </p>
            <div style={{ width: 90, height: 2, background: '#b45309', margin: '0 auto 24px' }} />

            <p className="fst-italic text-muted mb-2">This is proudly presented to</p>
            <h1
              className="display-3 mb-2"
              style={{ fontFamily: "'Pinyon Script', cursive", color: '#1e1b4b' }}
            >
              {reg.student_name}
            </h1>
            <p className="text-muted small mb-4">
              Roll No: {reg.student_roll} &bull; {reg.student_department} Department
            </p>

            <p className="fst-italic text-muted mb-2">
              for actively participating in the campus event
            </p>
            <h3 className="fw-bold mb-2" style={{ fontFamily: "'Cinzel', serif", color: '#1e1b4b' }}>
              {reg.event_title}
            </h3>
            <span className="badge bg-secondary-subtle text-secondary rounded-pill px-3 py-2 mb-5">
              {reg.event_category}
            </span>

            <div className="row align-items-end mt-4 pt-3">
              <div className="col-md-4 mb-3 mb-md-0">
                <div style={{ width: 150, borderBottom: '1.5px solid #64748b', margin: '0 auto 6px' }} />
                <div className="fw-semibold small">Event Coordinator</div>
                <small className="text-muted">Smart College Event Hub</small>
              </div>
              <div className="col-md-4 mb-3 mb-md-0">
                <span className="badge bg-warning text-dark px-4 py-2 rounded-pill fw-bold">
                  VERIFIED SEAL
                </span>
              </div>
              <div className="col-md-4">
                <div className="fw-bold small mb-1">{new Date(reg.event_date).toLocaleDateString()}</div>
                <div style={{ width: 150, borderBottom: '1.5px solid #64748b', margin: '0 auto 6px' }} />
                <small className="text-muted">Event Date</small>
              </div>
            </div>

            <div className="border-top mt-4 pt-3 d-flex justify-content-between small text-muted flex-wrap gap-2">
              <span>
                Certificate ID: <strong>{reg.certificate_code}</strong>
              </span>
              <span>
                Ticket Token: <strong>{reg.qr_code_token}</strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
