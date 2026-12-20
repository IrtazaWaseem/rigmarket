import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import SearchBar from '../components/SearchBar.jsx';
import HardwareCategorySelector from '../components/HardwareCategorySelector.jsx';
import ListingFilters from '../components/ListingFilters.jsx';
import ListingGrid from '../components/ListingGrid.jsx';
import Pagination from '../components/Pagination.jsx';
import { fetchListingsRequest } from '../api/listingsApi.js';

const DEFAULT_FILTERS = {
  keyword: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  condition: '',
  city: '',
  socket: '',
  memoryType: ''
};

const PAGE_LIMIT = 12;

const readFiltersFromParams = (searchParams) => ({
  keyword: searchParams.get('keyword') || '',
  category: searchParams.get('category') || '',
  minPrice: searchParams.get('minPrice') || '',
  maxPrice: searchParams.get('maxPrice') || '',
  condition: searchParams.get('condition') || '',
  city: searchParams.get('city') || '',
  socket: searchParams.get('socket') || '',
  memoryType: searchParams.get('memoryType') || ''
});

const readPageFromParams = (searchParams) => {
  const raw = Number(searchParams.get('page'));
  return Number.isInteger(raw) && raw >= 1 ? raw : 1;
};

export default function MarketplacePage() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => readFiltersFromParams(searchParams));
  const [page, setPage] = useState(() => readPageFromParams(searchParams));
  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  const [result, setResult] = useState({
    count: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 0,
    listings: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [flashNotice, setFlashNotice] = useState(location.state?.notice || '');

  const canCreate =
    isAuthenticated && (user.role === 'seller' || user.role === 'admin');

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((value) => String(value).trim() !== ''),
    [filters]
  );

  // Debounce rapid typing across text/number filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters]);

  // Keep browser URL query string aligned with active filters & page
  useEffect(() => {
    const nextParams = new URLSearchParams();
    for (const [key, value] of Object.entries(debouncedFilters)) {
      if (String(value).trim() !== '') {
        nextParams.set(key, String(value).trim());
      }
    }
    if (page > 1) {
      nextParams.set('page', String(page));
    }
    setSearchParams(nextParams, { replace: true });
  }, [debouncedFilters, page, setSearchParams]);

  // Fetch real listings from GET /api/listings
  useEffect(() => {
    const controller = new AbortController();

    const loadListings = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const data = await fetchListingsRequest(
          {
            ...debouncedFilters,
            page,
            limit: PAGE_LIMIT
          },
          controller.signal
        );
        setResult(data);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(extractApiError(err, 'Unable to load marketplace listings.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadListings();

    return () => controller.abort();
  }, [debouncedFilters, page]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleSearchSubmit = () => {
    setDebouncedFilters(filters);
    setPage(1);
  };

  const handleClearSearch = () => {
    const next = { ...filters, keyword: '' };
    setFilters(next);
    setDebouncedFilters(next);
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
    setDebouncedFilters({ ...DEFAULT_FILTERS });
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PageContainer
      title="PC Hardware Marketplace"
      subtitle="Browse available CPUs, GPUs, Motherboards, RAM, PSUs, and Storage across Pakistan."
      actions={
        <>
          <Link to="/builds" className="btn btn-outline-dark">
            PC Builder
          </Link>
          {canCreate && (
            <Link to="/seller/listings/new" className="btn btn-dark fw-semibold">
              + Post Hardware Listing
            </Link>
          )}
        </>
      }
    >
      {flashNotice && (
        <ErrorAlert
          variant="success"
          message={flashNotice}
          onDismiss={() => setFlashNotice('')}
        />
      )}

      {/* Search & Category Strip */}
      <div className="card rm-card p-3 p-md-4 mb-4">
        <div className="mb-3">
          <SearchBar
            value={filters.keyword}
            onChange={(val) => handleFilterChange('keyword', val)}
            onSubmit={handleSearchSubmit}
            onClear={handleClearSearch}
          />
        </div>
        <HardwareCategorySelector
          value={filters.category}
          onChange={(val) => handleFilterChange('category', val)}
        />
      </div>

      <div className="row g-4 align-items-start">
        {/* Sidebar Filters */}
        <div className="col-lg-3">
          <ListingFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>

        {/* Listings Results */}
        <div className="col-lg-9">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <div className="small text-secondary">
              {isLoading ? (
                'Searching listings...'
              ) : (
                <>
                  <strong className="text-dark">{result.count}</strong> available{' '}
                  {result.count === 1 ? 'listing' : 'listings'}
                  {filters.category ? ` in ${filters.category}` : ''}
                </>
              )}
            </div>
            <div className="small text-secondary">Sorted: Newest first</div>
          </div>

          <ErrorAlert
            message={errorState.message}
            errors={errorState.errors}
            onDismiss={() => setErrorState({ message: '', errors: [] })}
          />

          {isLoading ? (
            <div className="card rm-card py-5">
              <LoadingSpinner label="Loading hardware listings..." />
            </div>
          ) : (
            <>
              <ListingGrid
                listings={result.listings}
                onResetFilters={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
              />
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                count={result.count}
                limit={result.limit}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
