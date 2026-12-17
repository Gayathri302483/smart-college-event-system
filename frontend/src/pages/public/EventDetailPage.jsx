import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';
import { registrationService } from '../../services/registrationService';

export default function EventDetailPage() {
  const { id } = useParams();
  const { isAuthenticated, isStudent } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadEvent = async () => {
    setLoading(true);
    try {
      const data = await eventService.getEventById(id);
      setEvent(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Event not found.'), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!isStudent) {
      showToast('Only student accounts can register for events.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registrationService.registerForEvent(event.id);
      showToast(res.message, 'success');
      loadEvent();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading event details..." />;

  if (!event) {
    return (
      <div className="container py-5 text-center">
        <h4 className="fw-bold">Event Not Found</h4>
        <Link to="/events" className="btn btn-primary mt-3">
          Back to Events
        </Link>
      </div>
    );
  }

  const eventDate = new Date(event.event_date);
  const deadlineDate = event.registration_deadline ? new Date(event.registration_deadline) : null;
  const fillPercent = Math.round(((event.seat_limit - event.available_seats) / event.seat_limit) * 100);

  return (
    <div className="container py-4">
      <Link to="/events" className="btn btn-outline-secondary mb-4">
        <i className="bi bi-arrow-left me-2" />
        Back to Events
      </Link>

      <div className="card-erp overflow-hidden">
        <div className="row g-0">
          <div className="col-lg-5">
            <img
              src={event.display_poster}
              alt={event.title}
              className="w-100 h-100"
              style={{ minHeight: 320, maxHeight: 480, objectFit: 'cover' }}
            />
          </div>
          <div className="col-lg-7 p-4 p-lg-5 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <span className={`badge bg-${event.category_badge || 'primary'} rounded-pill px-3 py-2`}>
                {event.category_name}
              </span>
              <span className="text-muted small">Organized by {event.created_by_name}</span>
            </div>

            <h2 className="fw-bold mb-3">{event.title}</h2>
            <p className="text-muted mb-4" style={{ lineHeight: 1.7 }}>
              {event.description}
            </p>

            <div className="row g-3 mb-4">
              <div className="col-sm-6">
                <div className="p-3 rounded border">
                  <small className="text-muted d-block">EVENT DATE & TIME</small>
                  <strong>
                    <i className="bi bi-calendar-event text-primary me-2" />
                    {eventDate.toLocaleString()}
                  </strong>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 rounded border">
                  <small className="text-muted d-block">VENUE</small>
                  <strong>
                    <i className="bi bi-geo-alt-fill text-danger me-2" />
                    {event.venue}
                  </strong>
                </div>
              </div>
              {deadlineDate && (
                <div className="col-sm-6">
                  <div className="p-3 rounded border">
                    <small className="text-muted d-block">REGISTRATION DEADLINE</small>
                    <strong>
                      <i className="bi bi-hourglass-split text-warning me-2" />
                      {deadlineDate.toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}
              <div className="col-sm-6">
                <div className="p-3 rounded border">
                  <small className="text-muted d-block">SEAT AVAILABILITY</small>
                  <strong>
                    <i className="bi bi-people-fill text-success me-2" />
                    {event.available_seats} / {event.seat_limit} Seats Remaining
                  </strong>
                  <div className="progress mt-2" style={{ height: 6 }}>
                    <div className="progress-bar bg-primary" style={{ width: `${fillPercent}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto d-flex flex-wrap gap-3">
              {event.my_registration ? (
                <>
                  <Link to={`/student/ticket/${event.my_registration.id}`} className="btn btn-success btn-lg px-4">
                    <i className="bi bi-qr-code me-2" />
                    View Ticket ({event.my_registration.status})
                  </Link>
                  <Link to="/student/registrations" className="btn btn-outline-primary btn-lg px-4">
                    Manage My Registrations
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg px-5"
                  disabled={!event.is_registration_open || submitting}
                  onClick={handleRegister}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Registering...
                    </>
                  ) : !isAuthenticated ? (
                    'Sign In to Register'
                  ) : event.available_seats <= 0 ? (
                    'Fully Booked'
                  ) : !event.is_registration_open ? (
                    'Registration Closed'
                  ) : (
                    <>
                      <i className="bi bi-pencil-square me-2" />
                      Register for Event
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
