import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useToast();

  const loadEvents = async (query = search) => {
    setLoading(true);
    try {
      const data = await eventService.getEvents({ search: query, include_inactive: 'true', page: 1 });
      setEvents(data.results || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents('');
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteEvent(deleteTarget.id);
      showToast('Event deleted successfully.', 'success');
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PortalLayout>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Manage Campus Events</h2>
          <p className="text-muted mb-0">Create, edit, monitor capacities, or view participants for each event.</p>
        </div>
        <Link to="/admin/events/new" className="btn btn-primary">
          <i className="bi bi-plus-circle-fill me-2" />
          Schedule New Event
        </Link>
      </div>

      <div className="card-erp p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadEvents(search);
          }}
          className="d-flex gap-2"
        >
          <input
            type="text"
            className="form-control"
            placeholder="Search events by title or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-outline-primary px-4">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon="bi-calendar2-x"
          title="No Events Found"
          description="Create your first event to start accepting student registrations."
          action={
            <Link to="/admin/events/new" className="btn btn-primary">
              Create Event
            </Link>
          }
        />
      ) : (
        <div className="card-erp p-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Schedule</th>
                  <th>Venue</th>
                  <th>Seats</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((evt) => (
                  <tr key={evt.id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={evt.display_poster}
                          alt={evt.title}
                          style={{ width: 58, height: 42, objectFit: 'cover', borderRadius: 6 }}
                        />
                        <div>
                          <div className="fw-bold">{evt.title}</div>
                          <span className={`badge bg-${evt.category_badge || 'primary'}-subtle text-${evt.category_badge || 'primary'}`}>
                            {evt.category_name}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="small">{new Date(evt.event_date).toLocaleString()}</td>
                    <td className="small">{evt.venue}</td>
                    <td>
                      <strong>{evt.available_seats}</strong> / {evt.seat_limit}
                    </td>
                    <td>
                      <span className={`badge ${evt.is_active ? 'bg-success-subtle text-success' : 'bg-secondary'}`}>
                        {evt.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link
                          to={`/admin/attendance?event_id=${evt.id}`}
                          className="btn btn-sm btn-outline-info"
                          title="Participants & Attendance"
                        >
                          <i className="bi bi-people-fill" />
                        </Link>
                        <Link to={`/admin/events/${evt.id}/edit`} className="btn btn-sm btn-outline-primary" title="Edit">
                          <i className="bi bi-pencil-square" />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          onClick={() => setDeleteTarget(evt)}
                        >
                          <i className="bi bi-trash3-fill" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Event"
        message={`Permanently delete "${deleteTarget?.title}"? All linked registrations for this event will also be removed.`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PortalLayout>
  );
}
