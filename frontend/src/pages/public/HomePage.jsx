import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EventCard from '../../components/events/EventCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { analyticsService } from '../../services/analyticsService';
import { eventService } from '../../services/eventService';
import { registrationService } from '../../services/registrationService';
import { extractErrorMessage } from '../../services/api';

export default function HomePage() {
  const { isAuthenticated, isStudent } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState({ total_events: 0, total_students: 0, total_registrations: 0 });
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const loadData = async (searchVal = search, catVal = selectedCategory) => {
    setLoading(true);
    try {
      const [statsRes, catsRes, eventsRes] = await Promise.all([
        analyticsService.getPublicStats(),
        eventService.getCategories(),
        eventService.getEvents({ search: searchVal, category: catVal, page: 1 }),
      ]);
      setStats(statsRes);
      setCategories(catsRes);
      setEvents(eventsRes.results || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load events.'), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData('', 'all');
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData(search, selectedCategory);
  };

  const handleCategoryPick = (catName) => {
    setSelectedCategory(catName);
    loadData(search, catName);
  };

  const handleRegister = async (eventId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!isStudent) {
      showToast('Only student accounts can register for events.', 'warning');
      return;
    }
    setRegisteringId(eventId);
    try {
      const res = await registrationService.registerForEvent(eventId);
      showToast(res.message, 'success');
      loadData(search, selectedCategory);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div>
      {/* Hero Banner */}
      <header className="hero-banner text-center">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2 mb-3 fw-semibold">
                <i className="bi bi-mortarboard-fill me-2" />
                Smart College Event Hub
              </span>
              <h1 className="display-5 fw-bold mb-3">
                Discover & Register for{' '}
                <span className="text-primary">Amazing Campus Events</span>
              </h1>
              <p className="lead text-muted mb-4">
                Explore inter-college hackathons, hands-on technical workshops, seminars, and cultural festivals. Reserve your seat, grab your QR ticket slip, and unlock verified certificates.
              </p>

              <form onSubmit={handleSearchSubmit} className="card-erp p-2 d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 rounded-4 rounded-md-pill">
                <div className="input-group flex-grow-1">
                  <span className="input-group-text bg-transparent border-0 text-muted">
                    <i className="bi bi-search" />
                  </span>
                  <input
                    type="text"
                    className="form-control border-0 shadow-none"
                    placeholder="Search events by title or venue..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <select
                  className="form-select border-0 shadow-none flex-shrink-0"
                  style={{ minWidth: 165, maxWidth: 200 }}
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold text-nowrap flex-shrink-0">
                  Search Events
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      {/* Live Statistics */}
      <section className="container" style={{ marginTop: '-28px' }}>
        <div className="row g-3">
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon-box bg-primary-subtle text-primary">
                <i className="bi bi-calendar-event-fill" />
              </div>
              <div>
                <h3 className="fw-bold mb-0">{stats.total_events}</h3>
                <span className="text-muted small">Total Active Events</span>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon-box bg-success-subtle text-success">
                <i className="bi bi-people-fill" />
              </div>
              <div>
                <h3 className="fw-bold mb-0">{stats.total_students}</h3>
                <span className="text-muted small">Enrolled Students</span>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon-box bg-info-subtle text-info">
                <i className="bi bi-ticket-detailed-fill" />
              </div>
              <div>
                <h3 className="fw-bold mb-0">{stats.total_registrations}</h3>
                <span className="text-muted small">Event Registrations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Event Catalog Preview */}
      <section className="container py-5">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
          <div>
            <h3 className="fw-bold mb-1">Explore Campus Calendar</h3>
            <p className="text-muted mb-0">Browse upcoming events and claim your spot before deadlines close.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCategoryPick('all')}
              className={`btn btn-sm rounded-pill px-3 ${selectedCategory === 'all' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryPick(cat.name)}
                className={`btn btn-sm rounded-pill px-3 ${
                  selectedCategory === cat.name ? 'btn-primary' : 'btn-outline-secondary'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading campus events..." />
        ) : events.length === 0 ? (
          <EmptyState
            icon="bi-calendar-x"
            title="No Events Found"
            description="No active events match your search or category filter."
            action={
              <button
                type="button"
                className="btn btn-primary rounded-pill px-4"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('all');
                  loadData('', 'all');
                }}
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="row g-4">
              {events.slice(0, 6).map((evt) => (
                <div key={evt.id} className="col-md-6 col-lg-4">
                  <EventCard event={evt} onRegister={handleRegister} registeringId={registeringId} />
                </div>
              ))}
            </div>

            <div className="text-center mt-4">
              <Link to="/events" className="btn btn-outline-primary rounded-pill px-4 fw-semibold">
                View Complete Events Catalog <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
