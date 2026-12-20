import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import Pagination from '../../marketplace/components/Pagination.jsx';
import { getEntityId } from '../../marketplace/constants/listingConstants.js';
import {
  fetchAdminUsersRequest,
  updateUserStatusRequest
} from '../services/adminService.js';

const PAGE_LIMIT = 10;

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const currentAdminId = getEntityId(currentUser);

  const [filters, setFilters] = useState({
    keyword: '',
    role: '',
    isActive: '',
    city: ''
  });
  const [debouncedFilters, setDebouncedFilters] = useState(filters);
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({
    count: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 0,
    users: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [notice, setNotice] = useState('');
  const [pendingConfirmId, setPendingConfirmId] = useState(null);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const loadUsers = useCallback(async (query, targetPage, signal) => {
    setIsLoading(true);
    setErrorState({ message: '', errors: [] });

    try {
      const data = await fetchAdminUsersRequest(
        { ...query, page: targetPage, limit: PAGE_LIMIT },
        signal
      );
      setResult(data);
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        return;
      }
      setErrorState(extractApiError(err, 'Unable to load users.'));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(debouncedFilters, page, controller.signal);
    return () => controller.abort();
  }, [debouncedFilters, page, loadUsers]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleToggleStatus = async (targetUser) => {
    const nextIsActive = !targetUser.isActive;
    setUpdatingUserId(targetUser._id);
    setErrorState({ message: '', errors: [] });
    setNotice('');

    try {
      const data = await updateUserStatusRequest(targetUser._id, nextIsActive);
      setResult((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u._id === targetUser._id ? data.user : u))
      }));
      setNotice(
        `Account "${data.user.fullName}" has been ${
          data.user.isActive ? 'activated' : 'deactivated'
        }.`
      );
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to update user account status.'));
    } finally {
      setUpdatingUserId(null);
      setPendingConfirmId(null);
    }
  };

  return (
    <PageContainer
      title="User Management"
      subtitle="Inspect registered accounts and enforce activation or deactivation controls."
      actions={
        <>
          <Link to="/admin" className="btn btn-outline-dark">
            &larr; Admin Console
          </Link>
          <Link to="/admin/listings" className="btn btn-dark">
            Listing Moderation
          </Link>
        </>
      }
    >
      {notice && (
        <ErrorAlert
          variant="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}

      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      {/* Filters */}
      <div className="card rm-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-4">
            <input
              type="search"
              className="form-control form-control-sm"
              placeholder="Search name or email..."
              aria-label="Search users by name or email"
              value={filters.keyword}
              onChange={(e) => handleFilterChange('keyword', e.target.value)}
            />
          </div>
          <div className="col-6 col-md-2">
            <select
              className="form-select form-select-sm"
              aria-label="Filter by role"
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="buyer">Buyer</option>
              <option value="seller">Seller</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select form-select-sm"
              aria-label="Filter by account status"
              value={filters.isActive}
              onChange={(e) => handleFilterChange('isActive', e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Deactivated Only</option>
            </select>
          </div>
          <div className="col-md-3">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Filter by city..."
              aria-label="Filter by city"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading user accounts..." />
        </div>
      ) : result.users.length === 0 ? (
        <div className="card rm-card p-5 text-center">
          <p className="fw-semibold mb-1">No matching users found</p>
          <p className="small text-secondary mb-0">
            Adjust your search or role filters to view accounts.
          </p>
        </div>
      ) : (
        <div className="card rm-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-3">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">City &amp; Phone</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end pe-3">Moderation</th>
                </tr>
              </thead>
              <tbody>
                {result.users.map((item) => {
                  const isSelf = item._id === currentAdminId;
                  const isConfirming = pendingConfirmId === item._id;
                  const isUpdating = updatingUserId === item._id;

                  return (
                    <tr key={item._id}>
                      <td className="ps-3">
                        <div className="fw-semibold text-dark">
                          {item.fullName} {isSelf && <span className="text-secondary">(You)</span>}
                        </div>
                        <div className="text-secondary">{item.email}</div>
                      </td>
                      <td>
                        <StatusBadge value={item.role} />
                      </td>
                      <td>
                        <div>{item.city}</div>
                        <div className="text-secondary">{item.phone}</div>
                      </td>
                      <td>
                        <StatusBadge value={item.isActive ? 'active' : 'inactive'} />
                      </td>
                      <td className="text-end pe-3">
                        {isSelf ? (
                          <span className="text-secondary fst-italic">
                            Self-lockout protected
                          </span>
                        ) : isConfirming ? (
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                item.isActive ? 'btn-danger' : 'btn-success'
                              }`}
                              onClick={() => handleToggleStatus(item)}
                              disabled={isUpdating}
                            >
                              {isUpdating
                                ? 'Saving...'
                                : item.isActive
                                ? 'Confirm Deactivate'
                                : 'Confirm Activate'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => setPendingConfirmId(null)}
                              disabled={isUpdating}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              item.isActive ? 'btn-outline-danger' : 'btn-outline-success'
                            }`}
                            onClick={() => setPendingConfirmId(item._id)}
                            disabled={Boolean(updatingUserId)}
                          >
                            {item.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        count={result.count}
        limit={result.limit}
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </PageContainer>
  );
}
