import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { registrationService } from '../../services/registrationService';

export default function TicketPage() {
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
        <button type="button" onClick={() => window.print()} className="btn btn-primary">
          <i className="bi bi-printer-fill me-2" />
          Print Ticket Slip
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading ticket..." />
      ) : !reg ? (
        <div className="alert alert-warning">Ticket record could not be loaded.</div>
      ) : (
        <div className="row justify-content-center">
          <div className="col-lg-7">
            <div className="card-erp p-4 p-md-5 print-area">
              <div className="d-flex justify-content-between align-items-start border-bottom pb-4 mb-4 flex-wrap gap-2">
                <div>
                  <h4 className="fw-bold mb-1">
                    <i className="bi bi-calendar2-event-fill text-primary me-2" />
                    CAMPUS EVENT PASS
                  </h4>
                  <span className="text-muted small">Smart College Event Management System</span>
                </div>
                <span
                  className={`badge fs-6 rounded-pill px-3 py-2 ${
                    reg.status === 'APPROVED'
                      ? 'bg-success'
                      : reg.status === 'PENDING'
                      ? 'bg-warning text-dark'
                      : 'bg-danger'
                  }`}
                >
                  {reg.status}
                </span>
              </div>

              <span className="badge bg-primary-subtle text-primary mb-2">{reg.event_category}</span>
              <h3 className="fw-bold mb-3">{reg.event_title}</h3>

              <div className="row g-3 p-3 rounded border mb-4">
                <div className="col-sm-6">
                  <small className="text-muted d-block">DATE & TIME</small>
                  <strong>{new Date(reg.event_date).toLocaleString()}</strong>
                </div>
                <div className="col-sm-6">
                  <small className="text-muted d-block">VENUE</small>
                  <strong>{reg.event_venue}</strong>
                </div>
                <div className="col-sm-6">
                  <small className="text-muted d-block">ATTENDEE</small>
                  <strong>{reg.student_name}</strong>
                </div>
                <div className="col-sm-6">
                  <small className="text-muted d-block">ROLL NO & DEPARTMENT</small>
                  <strong>
                    {reg.student_roll} &bull; {reg.student_department}
                  </strong>
                </div>
              </div>

              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-4 border-top pt-4">
                <div>
                  <small className="text-muted d-block mb-1">SECURE TICKET TOKEN</small>
                  <div className="font-monospace fw-bold fs-6 mb-2">{reg.qr_code_token}</div>
                  <p className="text-muted small mb-0">
                    Present this QR code at the event gate for coordinator verification and attendance marking.
                  </p>
                </div>
                <div className="p-3 bg-white border rounded-3 shadow-sm">
                  <QRCodeSVG value={reg.qr_code_token} size={130} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
