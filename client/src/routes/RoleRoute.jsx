import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import PageContainer from '../components/common/PageContainer.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';

export default function RoleRoute({ allowedRoles = [], children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <LoadingSpinner label="Checking permissions..." fullPage />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <PageContainer narrow>
        <div className="card rm-card p-4 p-md-5 text-center">
          <div className="mb-3">
            <StatusBadge value="removed" label="403 Forbidden" />
          </div>
          <h1 className="h4 fw-bold mb-2">Access Restricted</h1>
          <p className="text-secondary mb-4">
            Your account role (<strong className="text-dark">{user.role}</strong>) does not
            have permission to access this section. Required role:{' '}
            <strong className="text-dark">{allowedRoles.join(' or ')}</strong>.
          </p>
          <div>
            <Link to="/" className="btn btn-dark px-4">
              Return to Marketplace
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  return children || <Outlet />;
}
