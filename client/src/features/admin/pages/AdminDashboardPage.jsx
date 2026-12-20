import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import { fetchListingsRequest } from '../../marketplace/api/listingsApi.js';
import { fetchAdminUsersRequest } from '../services/adminService.js';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    availableListings: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });

  useEffect(() => {
    const controller = new AbortController();

    const loadMetrics = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const [allUsers, activeUsers, inactiveUsers, listings] = await Promise.all([
          fetchAdminUsersRequest({ page: 1, limit: 1 }, controller.signal),
          fetchAdminUsersRequest(
            { page: 1, limit: 1, isActive: 'true' },
            controller.signal
          ),
          fetchAdminUsersRequest(
            { page: 1, limit: 1, isActive: 'false' },
            controller.signal
          ),
          fetchListingsRequest({ page: 1, limit: 1 }, controller.signal)
        ]);

        setMetrics({
          totalUsers: allUsers.count || 0,
          activeUsers: activeUsers.count || 0,
          inactiveUsers: inactiveUsers.count || 0,
          availableListings: listings.count || 0
        });
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(
          extractApiError(err, 'Unable to load admin moderation metrics.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadMetrics();

    return () => controller.abort();
  }, []);

  return (
    <PageContainer
      title="Admin Moderation Console"
      subtitle="Platform account governance and fraudulent listing moderation."
      actions={
        <div className="d-flex align-items-center gap-2">
          <span className="small text-secondary">Signed in as {user?.fullName}</span>
          <StatusBadge value={user?.role} />
        </div>
      }
    >
      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading platform metrics..." />
        </div>
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Total Accounts</div>
                <div className="h3 fw-bold mb-0 mt-1">{metrics.totalUsers}</div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Active Accounts</div>
                <div className="h3 fw-bold text-success mb-0 mt-1">
                  {metrics.activeUsers}
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Deactivated Accounts</div>
                <div className="h3 fw-bold text-danger mb-0 mt-1">
                  {metrics.inactiveUsers}
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Available Listings</div>
                <div className="h3 fw-bold mb-0 mt-1">
                  {metrics.availableListings}
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-md-6">
              <div className="card rm-card p-4 h-100 d-flex flex-column">
                <span className="rm-eyebrow text-uppercase">Account Moderation</span>
                <h2 className="h5 fw-bold mt-1 mb-2">User Management</h2>
                <p className="small text-secondary mb-4">
                  Search registered buyers, sellers, and administrators, inspect
                  account status, and activate or deactivate accounts safely.
                </p>
                <div className="mt-auto">
                  <Link to="/admin/users" className="btn btn-dark fw-semibold">
                    Open User Management &rarr;
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card rm-card p-4 h-100 d-flex flex-column">
                <span className="rm-eyebrow text-uppercase">Marketplace Trust</span>
                <h2 className="h5 fw-bold mt-1 mb-2">Listing Moderation</h2>
                <p className="small text-secondary mb-4">
                  Review live hardware listings across all categories and mark
                  fraudulent or policy-violating listings as removed.
                </p>
                <div className="mt-auto">
                  <Link to="/admin/listings" className="btn btn-dark fw-semibold">
                    Open Listing Moderation &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
