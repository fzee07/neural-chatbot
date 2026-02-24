import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './Navbar.css';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  const handleTryDemo = () => {
    if (isAuthenticated) {
      navigate('/app');
    } else {
      navigate('/login');
    }
    setMobileOpen(false);
  };

  // Don't show navbar on the chat page (it has its own header)
  if (location.pathname === '/app') return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={() => setMobileOpen(false)}>
          <div className="brand-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5z" fill="url(#grad1)" opacity="0.9"/>
              <path d="M2 17l10 5 10-5" stroke="url(#grad2)" strokeWidth="1.5" fill="none"/>
              <path d="M2 12l10 5 10-5" stroke="url(#grad2)" strokeWidth="1.5" fill="none"/>
              <defs>
                <linearGradient id="grad1" x1="2" y1="2" x2="22" y2="12">
                  <stop stopColor="#00e5ff"/>
                  <stop offset="1" stopColor="#b388ff"/>
                </linearGradient>
                <linearGradient id="grad2" x1="2" y1="12" x2="22" y2="22">
                  <stop stopColor="#00e5ff"/>
                  <stop offset="1" stopColor="#b388ff"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="brand-text">NeuralChat</span>
        </Link>

        <button
          className={`navbar-hamburger ${mobileOpen ? 'active' : ''}`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            Home
          </Link>
          <Link
            to="/architecture"
            className={`nav-link ${location.pathname === '/architecture' ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            Architecture
          </Link>
          <button className="nav-link try-demo-link" onClick={handleTryDemo}>
            Try Demo
          </button>

          <div className="nav-divider"></div>

          {isAuthenticated ? (
            <div className="nav-user-section">
              <div className="nav-user-info">
                <div className="nav-avatar">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <span className="nav-username">{user?.name}</span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="nav-auth-buttons">
              <Link
                to="/login"
                className="btn btn-ghost btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="btn btn-primary btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
