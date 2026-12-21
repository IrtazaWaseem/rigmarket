import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import Pagination from '../../marketplace/components/Pagination.jsx';
import {
  HARDWARE_CATEGORIES,
  formatPKR
} from '../../marketplace/constants/listingConstants.js';
import { fetchListingsRequest } from '../../marketplace/api/listingsApi.js';
import { moderateListingStatusRequest } from '../services/adminService.js';

const PAGE_LIMIT = 12;

export default function ListingModerationPage() {
  const [filters, setFilters] = useState({
    keyword: '',
    category: '',
    city: ''
  });
  const [debouncedFilters, setDebouncedFilters] = useState(filters);
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({
    count: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 0,
    listings: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [notice, setNotice] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [moderatingId, setModeratingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const loadListings = useCallback(async (query, targetPage, signal) => {
    setIsLoading(true);
    setErrorState({ message: '', errors: [] });

    try {
      const data = await fetchListingsRequest(
        { ...query, page: targetPage, limit: PAGE_LIMIT },
        signal
      );
      setResult(data);
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        return;
      }
      setErrorState(extractApiError(err, 'Unable to load listings for moderation.'));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadListings(debouncedFilters, page, controller.signal);
    return () => controller.abort();
  }, [debouncedFilters, page, loadListings]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleMarkRemoved = async (listing) => {
    setModeratingId(listing._id);
    setErrorState({ message: '', errors: [] });
    setNotice('');

    try {
      await moderateListingStatusRequest(listing._id, 'removed');
      setNotice(`Listing "${listing.title}" marked as removed.`);
      setConfirmRemoveId(null);

      if (result.listings.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadListings(debouncedFilters, page);
      }
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to moderate listing.'));
    } finally {
      setModeratingId(null);
    }
  };

  return (
    <PageContainer
      title="Listing Moderation"
      subtitle="Review available marketplace listings and mark fraudulent or violating items as removed."
      actions={
        <>
          <Link to="/admin" className="btn btn-outline-dark">
            &larr; Admin Console
          </Link>
          <Link to="/admin/users" className="btn btn-dark">
            User Management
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
          <div className="col-md-5">
            <input
              type="search"
              className="form-control form-control-sm"
              placeholder="Search title, brand, or description..."
              aria-label="Search listings to moderate"
              value={filters.keyword}
              onChange={(e) => handleFilterChange('keyword', e.target.value)}
            />
          </div>
          <div className="col-6 col-md-4">
            <select
              className="form-select form-select-sm"
              aria-label="Filter listings by category"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {HARDWARE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Filter by seller city..."
              aria-label="Filter by seller city"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading marketplace listings..." />
        </div>
      ) : result.listings.length === 0 ? (
        <div className="card rm-card p-5 text-center">
          <p className="fw-semibold mb-1">No available listings found</p>
          <p className="small text-secondary mb-0">
            Try clearing your filters or check back when sellers post new hardware.
          </p>
        </div>
      ) : (
        <div className="card rm-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th scope="col" className="ps-3">Listing</th>
                  <th scope="col">Category</th>
                  <th scope="col">Seller</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end pe-3">Moderation</th>
                </tr>
              </thead>
              <tbody>
                {result.listings.map((item) => {
                  const isConfirming = confirmRemoveId === item._id;
                  const isBusy = moderatingId === item._id;

                  return (
                    <tr key={item._id}>
                      <td className="ps-3">
                        <Link
                          to={`/listings/${item._id}`}
                          className="fw-semibold text-dark text-decoration-none"
                        >
                          {item.title}
                        </Link>
                        <div className="text-secondary">
                          {item.brand} &middot; {item.condition}
                        </div>
                      </td>
                      <td>
                        <span className="badge rm-category-tag">
                          {item.category}
                        </span>
                      </td>
                      <td>
                        <div>{item.sellerId?.fullName || 'Seller'}</div>
                        <div className="text-secondary">
                          {item.sellerId?.city || 'Pakistan'}
                        </div>
                      </td>
                      <td className="fw-semibold text-dark">
                        {formatPKR(item.price)}
                      </td>
                      <td>
                        <StatusBadge value={item.status} />
                      </td>
                      <td className="text-end pe-3">
                        {isConfirming ? (
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleMarkRemoved(item)}
                              disabled={isBusy}
                            >
                              {isBusy ? 'Removing...' : 'Confirm Remove'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() => setConfirmRemoveId(null)}
                              disabled={isBusy}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="d-inline-flex gap-2">
                            <Link
                              to={`/listings/${item._id}/edit`}
                              className="btn btn-outline-dark btn-sm"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => setConfirmRemoveId(item._id)}
                              disabled={Boolean(moderatingId)}
                            >
                              Mark Removed
                            </button>
                          </div>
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
