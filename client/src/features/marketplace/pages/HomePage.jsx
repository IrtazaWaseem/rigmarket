import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <PageContainer
      title="RigMarket Hardware Marketplace"
      subtitle="Peer-to-peer used PC components with automated socket, RAM, PSU, and bottleneck checks."
      actions={
        !isAuthenticated ? (
          <>
            <Link to="/login" className="btn btn-outline-dark">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-dark">
              Register
            </Link>
          </>
        ) : (
          <Link to="/builds" className="btn btn-dark">
            Open PC Builder
          </Link>
        )
      }
    >
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card rm-card p-4 h-100">
            <span className="rm-eyebrow text-uppercase">Session Status</span>
            <h2 className="h5 fw-bold mt-1 mb-3">
              {isAuthenticated ? `Welcome back, ${user.fullName}` : 'Browsing as Guest'}
            </h2>

            {isAuthenticated ? (
              <dl className="row mb-0 small">
                <dt className="col-sm-4 text-secondary">Email</dt>
                <dd className="col-sm-8">{user.email}</dd>
                <dt className="col-sm-4 text-secondary">Role</dt>
                <dd className="col-sm-8">
                  <StatusBadge value={user.role} />
                </dd>
                <dt className="col-sm-4 text-secondary">City</dt>
                <dd className="col-sm-8">{user.city}</dd>
                <dt className="col-sm-4 text-secondary">Account Status</dt>
                <dd className="col-sm-8">
                  <StatusBadge value={user.isActive ? 'active' : 'inactive'} />
                </dd>
              </dl>
            ) : (
              <p className="text-secondary mb-0">
                Sign in or create a buyer/seller account to verify protected routes,
                session restoration across reloads, and role-based access control.
              </p>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card rm-card p-4 h-100">
            <span className="rm-eyebrow text-uppercase">Route Guard Verification</span>
            <h2 className="h5 fw-bold mt-1 mb-3">Module Endpoints</h2>
            <div className="d-grid gap-2">
              <Link to="/offers" className="btn btn-outline-dark text-start">
                Offers Dashboard <span className="float-end small text-secondary">Protected</span>
              </Link>
              <Link to="/seller/listings/new" className="btn btn-outline-dark text-start">
                Post Hardware Listing{' '}
                <span className="float-end small text-secondary">Seller / Admin</span>
              </Link>
              <Link to="/admin" className="btn btn-outline-dark text-start">
                Admin Moderation <span className="float-end small text-secondary">Admin Only</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
