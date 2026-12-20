import { useEffect, useState } from 'react';
import { fetchListingsRequest } from '../../marketplace/api/listingsApi.js';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';
import { extractApiError } from '../../../lib/apiClient.js';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';

const formatPickerSpecs = (item) => {
  const s = item.specs || {};
  const parts = [];
  if (s.socket) parts.push(`Socket ${s.socket}`);
  if (s.memoryType && s.memoryType !== 'N/A') parts.push(s.memoryType);
  if (s.capacityGB) parts.push(`${s.capacityGB} GB`);
  if (s.tdpWatts > 0) parts.push(`${s.tdpWatts}W TDP`);
  if (s.wattage > 0) parts.push(`${s.wattage}W`);
  if ((item.category === 'CPU' || item.category === 'GPU') && s.performanceScore) {
    parts.push(`Score ${s.performanceScore}/100`);
  }
  return parts;
};

export default function PartPickerModal({
  category,
  currentSelection,
  onSelect,
  onRemove,
  onClose
}) {
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState({ keyword: '', city: '' });
  const [listings, setListings] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });

  // Reset search inputs when opening a different category
  useEffect(() => {
    setKeyword('');
    setCity('');
    setDebouncedQuery({ keyword: '', city: '' });
  }, [category]);

  // Debounce search inside modal
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery({ keyword: keyword.trim(), city: city.trim() });
    }, 250);
    return () => clearTimeout(timer);
  }, [keyword, city]);

  // Close on Escape key & prevent background scroll
  useEffect(() => {
    if (!category) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [category, onClose]);

  // Fetch real available listings from GET /api/listings pre-filtered by category
  useEffect(() => {
    if (!category) return undefined;

    const controller = new AbortController();

    const loadParts = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const data = await fetchListingsRequest(
          {
            category,
            keyword: debouncedQuery.keyword,
            city: debouncedQuery.city,
            page: 1,
            limit: 50
          },
          controller.signal
        );
        setListings(data.listings || []);
        setTotalCount(data.count || 0);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(
          extractApiError(err, `Unable to fetch available ${category} listings.`)
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadParts();

    return () => controller.abort();
  }, [category, debouncedQuery]);

  if (!category) {
    return null;
  }

  return (
    <div
      className="rm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rmPartPickerTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="rm-modal-dialog card rm-card shadow-lg">
        <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex align-items-start justify-content-between gap-3">
          <div>
            <span className="rm-eyebrow text-uppercase">Select Hardware Component</span>
            <h2 id="rmPartPickerTitle" className="h5 fw-bold mb-1 mt-1">
              Choose {category} Listing
            </h2>
            <p className="small text-secondary mb-0">
              All available {category} listings are shown so the server can detect
              conflicts or wattage issues automatically.
            </p>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Close part picker"
            onClick={onClose}
          />
        </div>

        {/* Search & City Filter */}
        <div className="p-3 bg-light border-bottom">
          <div className="row g-2">
            <div className="col-sm-7">
              <input
                type="search"
                className="form-control form-control-sm"
                placeholder={`Search ${category} by title, brand, or specs...`}
                aria-label={`Search ${category} listings`}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                autoFocus
              />
            </div>
            <div className="col-sm-5">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Filter by seller city (e.g. Islamabad)"
                aria-label="Filter by seller city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Listings Body */}
        <div className="rm-modal-body p-3 p-md-4">
          <ErrorAlert
            message={errorState.message}
            errors={errorState.errors}
            onDismiss={() => setErrorState({ message: '', errors: [] })}
          />

          {isLoading ? (
            <LoadingSpinner label={`Loading available ${category} listings...`} />
          ) : listings.length === 0 ? (
            <div className="text-center py-5">
              <p className="fw-semibold mb-1">No available {category} listings found</p>
              <p className="small text-secondary mb-0">
                Try clearing your search terms or post a {category} listing in the
                marketplace.
              </p>
            </div>
          ) : (
            <>
              <div className="small text-secondary mb-3">
                Showing <strong className="text-dark">{listings.length}</strong> of{' '}
                <strong className="text-dark">{totalCount}</strong> available {category}{' '}
                {totalCount === 1 ? 'listing' : 'listings'}
              </div>

              <div className="d-flex flex-column gap-2">
                {listings.map((item) => {
                  const isSelected = currentSelection?._id === item._id;
                  const specs = formatPickerSpecs(item);

                  return (
                    <div
                      key={item._id}
                      className={`p-3 rounded border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 ${
                        isSelected ? 'border-dark bg-light' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="fw-semibold text-dark">{item.title}</span>
                          {isSelected && (
                            <StatusBadge value="active" label="Selected" />
                          )}
                        </div>
                        <div className="small text-secondary mb-2">
                          {item.brand} &middot; {item.condition} &middot;{' '}
                          {item.sellerId?.fullName || 'Seller'} (
                          {item.sellerId?.city || 'Pakistan'})
                        </div>
                        {specs.length > 0 && (
                          <div className="d-flex flex-wrap gap-1">
                            {specs.map((chip) => (
                              <span key={chip} className="rm-spec-chip">
                                {chip}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="d-flex flex-row flex-sm-column align-items-center align-items-sm-end justify-content-between gap-2 flex-shrink-0">
                        <div className="fw-bold text-dark">
                          {formatPKR(item.price)}
                        </div>
                        {isSelected ? (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => {
                              onRemove(category);
                              onClose();
                            }}
                          >
                            Remove
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-dark btn-sm px-3"
                            onClick={() => {
                              onSelect(category, item);
                              onClose();
                            }}
                          >
                            {currentSelection ? 'Replace with this' : 'Add to Build'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="card-footer bg-white border-top p-3 d-flex justify-content-between align-items-center">
          {currentSelection ? (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => {
                onRemove(category);
                onClose();
              }}
            >
              Clear {category} Slot
            </button>
          ) : (
            <span className="small text-secondary">Press Esc to close</span>
          )}
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm px-3"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
