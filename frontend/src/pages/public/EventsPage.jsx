import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EventCard from '../../components/events/EventCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';
import { registrationService } from '../../services/registrationService';

export default function EventsPage() {
  const { isAuthenticated, isStudent } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const pageSize = 9;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const fetchEvents = async (targetPage = page, s = search, c = category, u = upcomingOnly) => {
    setLoading(true);
    try {
      const [catList, data] = await Promise.all([
        eventService.getCategories(),
        eventService.getEvents({
          search: s,
          category: c,
          upcoming: u ? 'true' : '',
          page: targetPage,
        }),
      ]);
      setCategories(catList);
      setEvents(data.results || []);
      setTotalCount(data.count || 0);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to fetch events.'), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(1, '', 'all', false);
  }, []);

  const handleApply = (e) => {
    e.preventDefault();
    setPage(1);
    fetchEvents(1, search, category, upcomingOnly);
  };

  const handleReset = () => {
    setSearch('');
    setCategory('all');
    setUpcomingOnly(false);
    setPage(1);
    fetchEvents(1, '', 'all', false);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    fetchEvents(newPage, search, category, upcomingOnly);
  };

  const handleRegister = async (eventId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!isStudent) {
      showToast('Switch to a Student account to register for events.', 'warning');
      return;
    }
    setRegisteringId(eventId);
    try {
      const res = await registrationService.registerForEvent(eventId);
      showToast(res.message, 'success');
      fetchEvents(page, search, category, upcomingOnly);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Campus Events Catalog</h2>
        <p className="text-muted mb-0">Search, filter by category, and reserve your spot in upcoming college events.</p>
      </div>

      <div className="card-erp p-4 mb-4">
        <form onSubmit={handleApply} className="row g-3 align-items-end">
          <div className="col-lg-5 col-md-12">
            <label className="form-label fw-semibold small">Search Keywords</label>
            <div className="input-group">
              <span className="input-group-text bg-transparent">
                <i className="bi bi-search" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Title, venue, or topic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-lg-3 col-md-5">
            <label className="form-label fw-semibold small">Category</label>
            <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-lg-2 col-md-4">
            <div className="form-check mb-2">
              <input
                id="upcomingCheck"
                type="checkbox"
                className="form-check-input"
                checked={upcomingOnly}
                onChange={(e) => setUpcomingOnly(e.target.checked)}
              />
              <label htmlFor="upcomingCheck" className="form-check-label small fw-medium text-nowrap">
                Upcoming only
              </label>
            </div>
          </div>

          <div className="col-lg-2 col-md-3 d-flex gap-2">
            <button type="submit" className="btn btn-primary flex-grow-1 text-nowrap">
              Filter
            </button>
            <button type="button" className="btn btn-outline-secondary flex-shrink-0" onClick={handleReset} title="Reset">
              <i className="bi bi-arrow-counterclockwise" />
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading events catalog..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon="bi-calendar-x"
          title="No Matching Events"
          description="Try clearing your filters or searching a different keyword."
          action={
            <button type="button" className="btn btn-primary rounded-pill px-4" onClick={handleReset}>
              Show All Events
            </button>
          }
        />
      ) : (
        <>
          <div className="row g-4">
            {events.map((evt) => (
              <div key={evt.id} className="col-md-6 col-lg-4">
                <EventCard event={evt} onRegister={handleRegister} registeringId={registeringId} />
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="mt-4">
              <ul className="pagination justify-content-center">
                <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => handlePageChange(page - 1)}>
                    &laquo; Prev
                  </button>
                </li>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                  <li key={p} className={`page-item ${page === p ? 'active' : ''}`}>
                    <button type="button" className="page-link" onClick={() => handlePageChange(p)}>
                      {p}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => handlePageChange(page + 1)}>
                    Next &raquo;
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
