import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import OfferForm from '../../offers/components/OfferForm.jsx';
import {
  deleteListingRequest,
  fetchListingByIdRequest
} from '../api/listingsApi.js';
import {
  canManageListing,
  formatPKR,
  getEntityId
} from '../constants/listingConstants.js';

const buildSpecRows = (listing) => {
  const s = listing?.specs || {};
  const rows = [];

  if (s.socket) rows.push({ label: 'Socket', value: s.socket });
  if (s.memoryType && s.memoryType !== 'N/A') {
    rows.push({
      label: listing.category === 'GPU' ? 'VRAM Type' : 'Memory Type',
      value: s.memoryType
    });
  }
  if (s.capacityGB) {
    rows.push({
      label: listing.category === 'GPU' ? 'VRAM Capacity' : 'Capacity',
      value: `${s.capacityGB} GB`
    });
  }
  if (s.tdpWatts > 0) {
    rows.push({ label: 'Thermal Design Power (TDP)', value: `${s.tdpWatts} W` });
  }
  if (s.wattage > 0) {
    rows.push({ label: 'PSU Rated Output', value: `${s.wattage} W` });
  }
  if (listing.category === 'CPU' || listing.category === 'GPU') {
    rows.push({
      label: 'Benchmark Performance Score',
      value: `${s.performanceScore ?? 50} / 100`
    });
  }

  return rows;
};

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [flashNotice, setFlashNotice] = useState(location.state?.notice || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadListing = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const data = await fetchListingByIdRequest(id, controller.signal);
        setListing(data.listing);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(extractApiError(err, 'Unable to load listing details.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadListing();

    return () => controller.abort();
  }, [id]);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorState({ message: '', errors: [] });

    try {
      await deleteListingRequest(id);
      navigate('/', {
        replace: true,
        state: { notice: 'Listing removed from the marketplace.' }
      });
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to delete listing.'));
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading listing specifications..." fullPage />;
  }

  if (!listing) {
    return (
      <PageContainer narrow>
        <ErrorAlert message={errorState.message} errors={errorState.errors} />
        <Link to="/" className="btn btn-dark">
          &larr; Back to Marketplace
        </Link>
      </PageContainer>
    );
  }

  const isOwner =
    isAuthenticated && getEntityId(listing.sellerId) === getEntityId(user);
  const userCanManage = isAuthenticated && canManageListing(listing, user);
  const specRows = buildSpecRows(listing);
  const listedDate = listing.createdAt
    ? new Date(listing.createdAt).toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : '';

  return (
    <PageContainer>
      <div className="mb-3">
        <Link to="/" className="small text-secondary text-decoration-none">
          &larr; Back to Marketplace
        </Link>
      </div>

      {flashNotice && (
        <ErrorAlert
          variant="success"
          message={flashNotice}
          onDismiss={() => setFlashNotice('')}
        />
      )}

      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      <div className="row g-4">
        {/* Main Details Column */}
        <div className="col-lg-8">
          <div className="card rm-card p-4 p-md-5 mb-4">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span className="badge rm-category-tag">{listing.category}</span>
              <span className="badge rm-condition-tag">{listing.condition}</span>
              <StatusBadge value={listing.status} />
            </div>

            <h1 className="h2 fw-bold mb-2">{listing.title}</h1>
            <div className="text-secondary small mb-4">
              Brand: <strong className="text-dark">{listing.brand}</strong>
              {listedDate && (
                <>
                  <span className="mx-2">&middot;</span>
                  <span>Listed {listedDate}</span>
                </>
              )}
            </div>

            <h2 className="h6 text-uppercase rm-eyebrow mb-2">Description</h2>
            <p className="mb-0 rm-description-text">{listing.description}</p>
          </div>

          <div className="card rm-card p-4 p-md-5">
            <h2 className="h5 fw-bold mb-3">Technical Specifications</h2>
            {specRows.length === 0 ? (
              <p className="text-secondary small mb-0">
                No additional technical specifications listed for this component.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <tbody>
                    {specRows.map((row) => (
                      <tr key={row.label}>
                        <th
                          scope="row"
                          className="text-secondary fw-medium py-2"
                          style={{ width: '48%' }}
                        >
                          {row.label}
                        </th>
                        <td className="fw-semibold text-dark py-2">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Price, Seller, Offer Form & Owner/Admin Controls Sidebar */}
        <div className="col-lg-4">
          <div className="card rm-card p-4 mb-4">
            <div className="rm-eyebrow text-uppercase mb-1">Asking Price</div>
            <div className="display-6 fw-bold text-dark mb-3">
              {formatPKR(listing.price)}
            </div>

            <div className="d-flex align-items-center justify-content-between py-2 border-top border-bottom small mb-3">
              <span className="text-secondary">Lifecycle Status</span>
              <StatusBadge value={listing.status} />
            </div>

            <div className="mb-3">
              <div className="rm-eyebrow text-uppercase mb-2">Seller Details</div>
              <div className="fw-semibold text-dark">
                {listing.sellerId?.fullName || 'Verified Seller'}
              </div>
              <div className="small text-secondary">
                City: {listing.sellerId?.city || 'Not specified'}
              </div>
              <div className="small text-secondary mt-1">
                Contact numbers are shared only after an offer is accepted.
              </div>
            </div>

            <div className="d-grid gap-2">
              <Link to="/builds" className="btn btn-outline-dark">
                Test in PC Builder
              </Link>
              {isOwner && (
                <Link to="/offers/received" className="btn btn-outline-secondary">
                  View Received Offers
                </Link>
              )}
            </div>
          </div>

          {/* Offer Submission Section */}
          {listing.status === 'available' ? (
            !isAuthenticated ? (
              <div className="card rm-card p-4 mb-4">
                <div className="rm-eyebrow text-uppercase mb-1">Interested?</div>
                <h2 className="h6 fw-bold mb-2">Sign in to Make an Offer</h2>
                <p className="small text-secondary mb-3">
                  Authenticate to submit a price offer to this seller.
                </p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="btn btn-dark w-100 fw-semibold"
                >
                  Sign In to Offer
                </Link>
              </div>
            ) : !isOwner ? (
              <OfferForm listing={listing} />
            ) : null
          ) : (
            <div className="card rm-card p-4 mb-4 bg-light">
              <div className="fw-semibold small text-dark mb-1">
                Offers Closed
              </div>
              <p className="small text-secondary mb-0">
                This listing is currently <strong>{listing.status}</strong> and cannot
                accept new offers.
              </p>
            </div>
          )}

          {userCanManage && (
            <div className="card rm-card p-4 border-dark border-opacity-25">
              <div className="rm-eyebrow text-uppercase mb-2">
                {user.role === 'admin' ? 'Owner / Admin Controls' : 'Seller Controls'}
              </div>
              <div className="d-grid gap-2">
                <Link
                  to={`/listings/${listing._id}/edit`}
                  className="btn btn-dark fw-medium"
                >
                  Edit Listing
                </Link>

                {!confirmDelete ? (
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Remove Listing
                  </button>
                ) : (
                  <div className="p-3 rounded border border-danger bg-danger bg-opacity-10">
                    <p className="small fw-medium text-danger mb-2">
                      Soft-delete this listing? Its status will become removed and it
                      will be hidden from the marketplace.
                    </p>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-danger btn-sm flex-grow-1"
                        onClick={handleDelete}
                        disabled={isDeleting}
                      >
                        {isDeleting ? 'Removing...' : 'Confirm Remove'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() => setConfirmDelete(false)}
                        disabled={isDeleting}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
