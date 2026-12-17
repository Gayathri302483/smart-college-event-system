import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function Navbar() {
  const { isAuthenticated, isAdmin, isStudent, user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const collapseRef = useRef(null);

  useEffect(() => {
    if (collapseRef.current?.classList.contains('show')) {
      collapseRef.current.classList.remove('show');
    }
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={`navbar navbar-expand-lg navbar-university sticky-top py-2 d-print-none ${isAdmin ? 'navbar-admin-strip' : ''}`}>
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-decoration-none" to="/">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style={{
              width: 38,
              height: 38,
              background: isAdmin ? '#d97706' : 'var(--primary)',
            }}
          >
            <i className="bi bi-calendar2-event-fill" />
          </span>
          <span style={{ color: 'var(--text-main)' }}>
            SmartCollege <span className="text-primary">Events</span>
          </span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
          aria-controls="mainNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar" ref={collapseRef}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">
            <li className="nav-item">
              <Link className="nav-link fw-semibold" to="/">
                Home
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link fw-semibold" to="/events">
                Events Catalog
              </Link>
            </li>
            {isStudent && (
              <li className="nav-item">
                <Link className="nav-link fw-semibold" to="/student/dashboard">
                  Student Dashboard
                </Link>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item">
                <Link className="nav-link fw-semibold text-warning" to="/admin/dashboard">
                  Admin Console
                </Link>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-outline-secondary rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38 }}
              title="Toggle Light/Dark Theme"
            >
              <i className={`bi ${theme === 'dark' ? 'bi-sun-fill text-warning' : 'bi-moon-stars-fill'}`} />
            </button>

            {isAuthenticated ? (
              <div className="dropdown">
                <button
                  className={`btn dropdown-toggle d-flex align-items-center gap-2 rounded-pill px-3 ${
                    isAdmin ? 'btn-dark' : 'btn-outline-primary'
                  }`}
                  type="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className={`bi ${isAdmin ? 'bi-shield-lock-fill text-warning' : 'bi-person-circle'}`} />
                  <span className="fw-semibold">{user?.full_name || user?.username}</span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow-sm border mt-2">
                  {isStudent ? (
                    <>
                      <li>
                        <Link className="dropdown-item" to="/student/dashboard">
                          <i className="bi bi-speedometer2 me-2" />
                          My Dashboard
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/student/registrations">
                          <i className="bi bi-ticket-perforated me-2" />
                          My Registrations
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/student/profile">
                          <i className="bi bi-person-gear me-2" />
                          Profile Settings
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/student/notifications">
                          <i className="bi bi-bell me-2" />
                          Notifications
                        </Link>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link className="dropdown-item" to="/admin/dashboard">
                          <i className="bi bi-grid-1x2-fill me-2" />
                          Overview Console
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/admin/events">
                          <i className="bi bi-calendar-check me-2" />
                          Manage Events
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/admin/registrations">
                          <i className="bi bi-card-checklist me-2" />
                          Registrations
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/admin/attendance">
                          <i className="bi bi-qr-code-scan me-2" />
                          QR Attendance
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/admin/reports">
                          <i className="bi bi-bar-chart-line me-2" />
                          Reports & Analytics
                        </Link>
                      </li>
                    </>
                  )}
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button type="button" className="dropdown-item text-danger" onClick={handleLogout}>
                      <i className="bi bi-box-arrow-right me-2" />
                      Sign Out
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-primary rounded-pill px-3 fw-semibold">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary rounded-pill px-3 fw-semibold">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
