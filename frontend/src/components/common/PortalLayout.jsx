import { NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../../context/AuthContext';

export default function PortalLayout({ children }) {
  const { isAdmin } = useAuth();

  const mobileLinks = isAdmin
    ? [
        { to: '/admin/dashboard', label: 'Dashboard' },
        { to: '/admin/events', label: 'Events' },
        { to: '/admin/categories', label: 'Categories' },
        { to: '/admin/registrations', label: 'Registrations' },
        { to: '/admin/attendance', label: 'QR Attendance' },
        { to: '/admin/students', label: 'Students' },
        { to: '/admin/notifications', label: 'Notify' },
        { to: '/admin/reports', label: 'Reports' },
      ]
    : [
        { to: '/student/dashboard', label: 'Dashboard' },
        { to: '/events', label: 'Explore' },
        { to: '/student/registrations', label: 'My Registrations' },
        { to: '/student/profile', label: 'Profile' },
        { to: '/student/notifications', label: 'Alerts' },
      ];

  return (
    <div className="app-wrapper">
      <Sidebar />
      <main className="flex-grow-1 p-3 p-md-4 min-w-0">
        <div className="d-flex d-lg-none gap-2 overflow-auto pb-3 mb-3 border-bottom d-print-none">
          {mobileLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `btn btn-sm rounded-pill text-nowrap ${isActive ? 'btn-primary' : 'btn-outline-secondary'}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <div className="container-fluid px-0">{children}</div>
      </main>
    </div>
  );
}
