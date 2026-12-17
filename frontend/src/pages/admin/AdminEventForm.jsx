import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';

function toLocalDateTimeInput(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminEventForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [posterFile, setPosterFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: '',
    event_date: '',
    registration_deadline: '',
    venue: '',
    seat_limit: 100,
    poster_url: '',
    description: '',
    is_active: true,
  });

  useEffect(() => {
    const init = async () => {
      try {
        const cats = await eventService.getCategories();
        setCategories(cats);
        if (isEdit) {
          const evt = await eventService.getEventById(id);
          setForm({
            title: evt.title,
            category: evt.category,
            event_date: toLocalDateTimeInput(evt.event_date),
            registration_deadline: toLocalDateTimeInput(evt.registration_deadline),
            venue: evt.venue,
            seat_limit: evt.seat_limit,
            poster_url: evt.poster_url || '',
            description: evt.description,
            is_active: evt.is_active,
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category: cats[0].id }));
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'danger');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [id, isEdit, showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('category', form.category);
      formData.append('event_date', new Date(form.event_date).toISOString());
      if (form.registration_deadline) {
        formData.append('registration_deadline', new Date(form.registration_deadline).toISOString());
      }
      formData.append('venue', form.venue);
      formData.append('seat_limit', form.seat_limit);
      formData.append('poster_url', form.poster_url);
      formData.append('description', form.description);
      formData.append('is_active', form.is_active ? 'true' : 'false');
      if (posterFile) {
        formData.append('poster_image', posterFile);
      }

      if (isEdit) {
        await eventService.updateEvent(id, formData);
        showToast('Event updated successfully!', 'success');
      } else {
        await eventService.createEvent(formData);
        showToast('Event created successfully!', 'success');
      }
      navigate('/admin/events');
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout>
      <div className="mb-4">
        <Link to="/admin/events" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-2" />
          Back to Event Manager
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading event form..." />
      ) : (
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card-erp p-4 p-md-5">
              <h4 className="fw-bold border-bottom pb-3 mb-4">
                <i className="bi bi-calendar2-plus text-primary me-2" />
                {isEdit ? 'Edit Campus Event' : 'Schedule New Campus Event'}
              </h4>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small">Event Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Inter-College AI Hackathon 2026"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">Category</label>
                    <select
                      className="form-select"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">Venue Location</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Main Auditorium"
                      value={form.venue}
                      onChange={(e) => setForm({ ...form, venue: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">Event Date & Time</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.event_date}
                      onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">Registration Deadline</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.registration_deadline}
                      onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold small">Seat Capacity</label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      className="form-control"
                      value={form.seat_limit}
                      onChange={(e) => setForm({ ...form, seat_limit: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">Upload Event Poster Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control"
                      onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small">Or Poster Image URL</label>
                    <input
                      type="url"
                      className="form-control"
                      placeholder="https://images.unsplash.com/..."
                      value={form.poster_url}
                      onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold small">Event Description</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    placeholder="Describe the agenda, rules, speakers, and prerequisites..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    required
                  />
                </div>

                <div className="form-check form-switch mb-4">
                  <input
                    id="eventActiveSwitch"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <label htmlFor="eventActiveSwitch" className="form-check-label fw-semibold small">
                    Event Active (Visible to students)
                  </label>
                </div>

                <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold" disabled={submitting}>
                  {submitting ? 'Saving Event...' : isEdit ? 'Update Event' : 'Publish Event'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
