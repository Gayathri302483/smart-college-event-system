import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar() {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const studentItems = [
    { to: '/student/dashboard', icon: 'bi-speedometer2', label: 'My Dashboard' },
    { to: '/events', icon: 'bi-search', label: 'Explore Events' },
    { to: '/student/registrations', icon: 'bi-ticket-detailed', label: 'My Registrations' },
    { to: '/student/profile', icon: 'bi-person-gear', label: 'Account Profile' },
    { to: '/student/notifications', icon: 'bi-bell', label: 'Notifications' },
  ];

  const adminItems = [
    { to: '/admin/dashboard', icon: 'bi-speedometer2', label: 'Overview Console' },
    { to: '/admin/events', icon: 'bi-calendar-event', label: 'Manage Events' },
    { to: '/admin/categories', icon: 'bi-tags', label: 'Event Categories' },
    { to: '/admin/registrations', icon: 'bi-people', label: 'Registrations' },
    { to: '/admin/attendance', icon: 'bi-qr-code-scan', label: 'Attendance & QR' },
    { to: '/admin/students', icon: 'bi-mortarboard', label: 'Students Directory' },
    { to: '/admin/notifications', icon: 'bi-megaphone', label: 'Send Notifications' },
    { to: '/admin/reports', icon: 'bi-bar-chart-line', label: 'Reports & Stats' },
  ];

  const items = isAdmin ? adminItems : studentItems;

  return (
    <aside className={`sidebar-panel d-none d-lg-flex d-print-none ${isAdmin ? 'admin-sidebar' : ''}`}>
      <div className="p-4 border-bottom border-secondary border-opacity-25 d-flex align-items-center gap-2">
        <i className={`bi ${isAdmin ? 'bi-shield-lock-fill text-warning' : 'bi-mortarboard-fill text-info'} fs-4`} />
        <div>
          <h6 className="mb-0 fw-bold text-white">{isAdmin ? 'Admin Console' : 'Student Center'}</h6>
          <small className="text-white-50">{isAdmin ? 'Coordinator Portal' : 'Campus ERP'}</small>
        </div>
      </div>

      <nav className="py-3 flex-grow-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <i className={`bi ${item.icon}`} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-top border-secondary border-opacity-25">
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center gap-2"
        >
          <i className="bi bi-box-arrow-right" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
