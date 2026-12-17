import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';
import { registrationService } from '../../services/registrationService';

export default function AdminAttendance() {
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('event_id') || '';

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [participants, setParticipants] = useState([]);
  const [qrToken, setQrToken] = useState('');
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadParticipants = async (eventId) => {
    setLoading(true);
    try {
      if (eventId) {
        const res = await registrationService.getEventParticipants(eventId);
        setParticipants(res.participants || []);
      } else {
        const res = await registrationService.getAdminRegistrations({ status: 'APPROVED' });
        setParticipants(res || []);
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    eventService
      .getEvents({ include_inactive: 'true', page: 1 })
      .then((res) => setEvents(res.results || []))
      .catch(() => {});
    loadParticipants(initialEventId);
  }, [initialEventId]);

  const handleVerifyQr = async (e) => {
    e.preventDefault();
    if (!qrToken.trim()) return;
    setVerifying(true);
    setVerifiedResult(null);
    try {
      const res = await registrationService.verifyQrTicket(qrToken.trim(), true);
      setVerifiedResult({ ok: true, message: res.message, reg: res.registration });
      showToast(res.message, 'success');
      setQrToken('');
      loadParticipants(selectedEventId);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Verification failed.');
      setVerifiedResult({ ok: false, message: msg });
      showToast(msg, 'danger');
    } finally {
      setVerifying(false);
    }
  };

  const handleToggleAttendance = async (reg) => {
    const next = reg.attendance === 'PRESENT' ? 'ABSENT' : 'PRESENT';
    try {
      const res = await registrationService.updateAttendance(reg.id, next);
      showToast(res.message, 'success');
      loadParticipants(selectedEventId);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  const approvedParticipants = participants.filter((p) => p.status === 'APPROVED');

  return (
    <PortalLayout>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Attendance & QR Ticket Verification</h2>
        <p className="text-muted mb-0">Verify student QR ticket tokens at entry or mark attendance for approved participants.</p>
      </div>

      {/* QR Verification Panel */}
      <div className="card-erp p-4 mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-qr-code-scan text-warning me-2" />
          Gate QR Ticket Verification
        </h5>
        <form onSubmit={handleVerifyQr} className="row g-2 align-items-center">
          <div className="col-md-8">
            <input
              type="text"
              className="form-control font-monospace"
              placeholder="Enter or paste ticket token (e.g., REG-CS2023001-1-AMIT01)"
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              required
            />
          </div>
          <div className="col-md-4">
            <button type="submit" className="btn btn-dark w-100 fw-semibold" disabled={verifying}>
              {verifying ? 'Verifying...' : 'Verify & Mark Present'}
            </button>
          </div>
        </form>

        {verifiedResult && (
          <div className={`alert mt-3 mb-0 ${verifiedResult.ok ? 'alert-success' : 'alert-danger'}`}>
            <strong>{verifiedResult.message}</strong>
            {verifiedResult.reg && (
              <div className="small mt-1">
                Participant: <strong>{verifiedResult.reg.student_name}</strong> ({verifiedResult.reg.student_roll}) &bull;{' '}
                Event: <strong>{verifiedResult.reg.event_title}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter by Event */}
      <div className="card-erp p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-6">
            <label className="form-label small fw-semibold mb-1">Filter Participants by Event</label>
            <select
              className="form-select"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                loadParticipants(e.target.value);
              }}
            >
              <option value="">All Approved Registrations</option>
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading participant list..." />
      ) : approvedParticipants.length === 0 ? (
        <EmptyState
          icon="bi-person-check"
          title="No Approved Participants"
          description="Approve student registrations first to record event attendance."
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
                  <th>Attendance</th>
                  <th className="text-end">Mark Attendance</th>
                </tr>
              </thead>
              <tbody>
                {approvedParticipants.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="fw-bold">{p.student_name}</div>
                      <small className="text-muted">
                        {p.student_roll} &bull; {p.student_department}
                      </small>
                    </td>
                    <td className="small fw-semibold">{p.event_title}</td>
                    <td className="font-monospace small">{p.qr_code_token}</td>
                    <td>
                      <span
                        className={`badge ${
                          p.attendance === 'PRESENT' ? 'bg-success' : 'bg-secondary-subtle text-secondary'
                        }`}
                      >
                        {p.attendance}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => handleToggleAttendance(p)}
                        className={`btn btn-sm ${
                          p.attendance === 'PRESENT' ? 'btn-outline-secondary' : 'btn-success'
                        }`}
                      >
                        {p.attendance === 'PRESENT' ? 'Mark Absent' : 'Mark Present'}
                      </button>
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
