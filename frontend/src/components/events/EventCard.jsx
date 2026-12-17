import { Link } from 'react-router-dom';

export default function EventCard({ event, onRegister, registeringId }) {
  const badgeColor = event.category_badge || 'primary';
  const eventDate = new Date(event.event_date);
  const formattedDate = eventDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = eventDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const myReg = event.my_registration;

  return (
    <div className="card card-erp card-erp-hover h-100 overflow-hidden">
      <div className="event-poster-wrap">
        <img src={event.display_poster} alt={event.title} className="event-poster-img" />
        <span className={`badge bg-${badgeColor} event-cat-badge px-3 py-2 rounded-pill shadow-sm`}>
          {event.category_name}
        </span>
      </div>

      <div className="card-body d-flex flex-column p-4">
        <h5 className="fw-bold mb-2">
          <Link to={`/events/${event.id}`} className="text-decoration-none" style={{ color: 'var(--text-main)' }}>
            {event.title}
          </Link>
        </h5>

        <p
          className="text-muted small mb-3 flex-grow-1"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {event.description}
        </p>

        <div className="border-top pt-3 mt-auto">
          <div className="d-flex flex-column gap-1 small text-muted mb-3">
            <div>
              <i className="bi bi-calendar3 text-primary me-2" />
              {formattedDate} &bull; {formattedTime}
            </div>
            <div>
              <i className="bi bi-geo-alt-fill text-danger me-2" />
              {event.venue}
            </div>
            <div className="mt-1">
              <span className="badge bg-secondary-subtle text-secondary rounded-pill px-3 py-1">
                <i className="bi bi-people-fill me-1" />
                {event.available_seats} / {event.seat_limit} Seats Left
              </span>
            </div>
          </div>

          <div className="d-flex gap-2">
            <Link to={`/events/${event.id}`} className="btn btn-outline-secondary flex-grow-1">
              Details
            </Link>
            {myReg ? (
              <Link to={`/student/ticket/${myReg.id}`} className="btn btn-success flex-grow-1">
                <i className="bi bi-qr-code me-1" />
                {myReg.status}
              </Link>
            ) : onRegister ? (
              <button
                type="button"
                className="btn btn-primary flex-grow-1"
                disabled={!event.is_registration_open || registeringId === event.id}
                onClick={() => onRegister(event.id)}
              >
                {registeringId === event.id ? (
                  <span className="spinner-border spinner-border-sm" />
                ) : event.available_seats <= 0 ? (
                  'Full'
                ) : !event.is_registration_open ? (
                  'Closed'
                ) : (
                  'Register'
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
