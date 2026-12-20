import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import StatusBadge from '../common/StatusBadge.jsx';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link px-3 ${isActive ? 'active fw-semibold text-white' : 'text-white-50'}`;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark rm-navbar sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/">
          <span className="rm-brand-mark">RM</span>
          <span>RigMarket</span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#rmMainNav"
          aria-controls="rmMainNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="rmMainNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className={navLinkClass} to="/" end>
                Marketplace
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className={navLinkClass} to="/builds" end>
                PC Builder
              </NavLink>
            </li>
            {isAuthenticated && (
              <li className="nav-item">
                <NavLink className={navLinkClass} to="/builds/my">
                  Saved Builds
                </NavLink>
              </li>
            )}
            {isAuthenticated && (
              <li className="nav-item">
                <NavLink className={navLinkClass} to="/offers">
                  Offers
                </NavLink>
              </li>
            )}
            {isAuthenticated && (user.role === 'seller' || user.role === 'admin') && (
              <li className="nav-item">
                <NavLink className={navLinkClass} to="/seller/listings/new">
                  Sell Hardware
                </NavLink>
              </li>
            )}
            {isAuthenticated && user.role === 'admin' && (
              <li className="nav-item">
                <NavLink className={navLinkClass} to="/admin">
                  Admin
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-2 gap-lg-3 pt-2 pt-lg-0 border-top border-secondary border-opacity-25 border-lg-0">
            {isAuthenticated ? (
              <>
                <div className="d-flex align-items-center gap-2 text-white">
                  <span className="small fw-medium">{user.fullName}</span>
                  <StatusBadge value={user.role} />
                </div>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm px-3"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline-light btn-sm px-3" to="/login">
                  Log in
                </Link>
                <Link className="btn btn-light btn-sm px-3 fw-semibold" to="/register">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
