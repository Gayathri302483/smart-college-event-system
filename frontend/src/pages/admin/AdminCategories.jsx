import { useEffect, useState } from 'react';
import ConfirmModal from '../../components/common/ConfirmModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PortalLayout from '../../components/common/PortalLayout';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { eventService } from '../../services/eventService';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', badge_color: 'primary', description: '' });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await eventService.getCategories();
      setCategories(data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await eventService.updateCategory(editingId, form);
        showToast('Category updated!', 'success');
      } else {
        await eventService.createCategory(form);
        showToast('Category created!', 'success');
      }
      setEditingId(null);
      setForm({ name: '', badge_color: 'primary', description: '' });
      loadCategories();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await eventService.deleteCategory(deleteTarget.id);
      showToast('Category deleted.', 'success');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  return (
    <PortalLayout>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Manage Event Categories</h2>
        <p className="text-muted mb-0">Organize campus events into clear, color-coded categories.</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card-erp p-4">
            <h5 className="fw-bold mb-3">{editingId ? 'Edit Category' : 'Add Category'}</h5>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Category Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., Sports"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Badge Color</label>
                <select
                  className="form-select"
                  value={form.badge_color}
                  onChange={(e) => setForm({ ...form, badge_color: e.target.value })}
                >
                  <option value="primary">Navy / Primary</option>
                  <option value="danger">Red / Danger</option>
                  <option value="success">Green / Success</option>
                  <option value="info">Cyan / Info</option>
                  <option value="warning">Gold / Warning</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold small">Description</label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary flex-grow-1" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Create Category'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setForm({ name: '', badge_color: 'primary', description: '' });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card-erp p-4">
            {loading ? (
              <LoadingSpinner text="Loading categories..." />
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Active Events</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td>
                          <span className={`badge bg-${cat.badge_color} rounded-pill px-3 py-2`}>{cat.name}</span>
                        </td>
                        <td className="small text-muted">{cat.description || '—'}</td>
                        <td>{cat.events_count}</td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                setEditingId(cat.id);
                                setForm({
                                  name: cat.name,
                                  badge_color: cat.badge_color,
                                  description: cat.description || '',
                                });
                              }}
                            >
                              <i className="bi bi-pencil" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setDeleteTarget(cat)}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete category "${deleteTarget?.name}"? Categories assigned to existing events cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PortalLayout>
  );
}
