import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import ListingForm from '../components/ListingForm.jsx';
import {
  fetchListingByIdRequest,
  updateListingRequest
} from '../api/listingsApi.js';
import { canManageListing } from '../constants/listingConstants.js';

export default function EditListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState({ message: '', errors: [] });
  const [submitError, setSubmitError] = useState({ message: '', errors: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadListing = async () => {
      setIsLoading(true);
      setLoadError({ message: '', errors: [] });

      try {
        const data = await fetchListingByIdRequest(id, controller.signal);
        setListing(data.listing);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setLoadError(extractApiError(err, 'Unable to load listing for editing.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadListing();

    return () => controller.abort();
  }, [id]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError({ message: '', errors: [] });

    try {
      const data = await updateListingRequest(id, payload);
      if (data.listing.status === 'removed') {
        navigate('/', {
          replace: true,
          state: { notice: 'Listing marked as removed.' }
        });
        return;
      }
      navigate(`/listings/${data.listing._id}`, {
        replace: true,
        state: { notice: 'Listing updated successfully.' }
      });
    } catch (err) {
      setSubmitError(extractApiError(err, 'Unable to update listing.'));
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading listing details..." fullPage />;
  }

  if (!listing) {
    return (
      <PageContainer narrow>
        <ErrorAlert message={loadError.message} errors={loadError.errors} />
        <Link to="/" className="btn btn-dark">
          &larr; Back to Marketplace
        </Link>
      </PageContainer>
    );
  }

  if (!canManageListing(listing, user)) {
    return (
      <PageContainer narrow>
        <div className="card rm-card p-4 p-md-5 text-center">
          <div className="mb-3">
            <StatusBadge value="removed" label="403 Forbidden" />
          </div>
          <h1 className="h4 fw-bold mb-2">Unauthorized Edit Attempt</h1>
          <p className="text-secondary mb-4">
            Only the seller who created this listing or a platform administrator can
            edit it.
          </p>
          <div>
            <Link to={`/listings/${listing._id}`} className="btn btn-dark px-4">
              Return to Listing
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Edit Hardware Listing"
      subtitle={`Updating: ${listing.title}`}
      narrow
    >
      <ListingForm
        mode="edit"
        initialListing={listing}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/listings/${listing._id}`)}
        isSubmitting={isSubmitting}
        apiError={submitError}
        onDismissError={() => setSubmitError({ message: '', errors: [] })}
      />
    </PageContainer>
  );
}
