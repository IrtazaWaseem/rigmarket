import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import OfferCard from '../components/OfferCard.jsx';
import {
  fetchReceivedOffersRequest,
  respondToOfferRequest
} from '../services/offerService.js';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' }
];

export default function ReceivedOffersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [listingFilter, setListingFilter] = useState('');
  const [offers, setOffers] = useState([]);
  const [knownListings, setKnownListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyOfferId, setBusyOfferId] = useState(null);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [notice, setNotice] = useState('');

  const loadOffers = useCallback(async ({ status, listingId }, signal) => {
    setIsLoading(true);
    setErrorState({ message: '', errors: [] });

    try {
      const data = await fetchReceivedOffersRequest({ status, listingId }, signal);
      const list = data.offers || [];
      setOffers(list);

      // Accumulate unique listings for the listing filter dropdown
      setKnownListings((prev) => {
        const map = new Map(prev.map((item) => [item._id, item]));
        for (const offer of list) {
          if (offer.listingId?._id) {
            map.set(offer.listingId._id, offer.listingId);
          }
        }
        return Array.from(map.values());
      });
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        return;
      }
      setErrorState(extractApiError(err, 'Unable to load received offers.'));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadOffers({ status: statusFilter, listingId: listingFilter }, controller.signal);
    return () => controller.abort();
  }, [statusFilter, listingFilter, loadOffers]);

  const handleRespond = async (offerId, action) => {
    setBusyOfferId(offerId);
    setErrorState({ message: '', errors: [] });
    setNotice('');

    try {
      const data = await respondToOfferRequest(offerId, action);
      if (action === 'accept') {
        setNotice(
          `Offer accepted! Listing "${data.updatedListing?.title || ''}" is now reserved and competing pending offers were rejected.`
        );
      } else {
        setNotice('Offer rejected. Listing remains available.');
      }

      // Reload from server so listing reservation and competing offer rejections stay 100% synced
      await loadOffers({ status: statusFilter, listingId: listingFilter });
    } catch (err) {
      setErrorState(extractApiError(err, `Unable to ${action} offer.`));
    } finally {
      setBusyOfferId(null);
    }
  };

  const sortedListingOptions = useMemo(
    () =>
      [...knownListings].sort((a, b) =>
        String(a.title || '').localeCompare(String(b.title || ''))
      ),
    [knownListings]
  );

  return (
    <PageContainer
      title="Received Offers"
      subtitle="Review buyer bids on your hardware listings. Accepting an offer reserves the listing and auto-rejects competing pending bids."
      actions={
        <>
          <Link to="/offers" className="btn btn-outline-dark">
            &larr; Overview
          </Link>
          <Link to="/offers/sent" className="btn btn-outline-dark">
            Sent Offers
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

      {/* Filter Bar */}
      <div className="card rm-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-lg-8">
            <div className="d-flex flex-wrap gap-2" role="group" aria-label="Filter received offers by status">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value || 'all'}
                  type="button"
                  className={`btn btn-sm rm-category-pill ${
                    statusFilter === tab.value ? 'btn-dark' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="col-lg-4">
            <select
              className="form-select form-select-sm"
              aria-label="Filter received offers by listing"
              value={listingFilter}
              onChange={(e) => setListingFilter(e.target.value)}
            >
              <option value="">All My Listings</option>
              {sortedListingOptions.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading received offers..." />
        </div>
      ) : offers.length === 0 ? (
        <div className="card rm-card p-5 text-center">
          <h2 className="h5 fw-bold mb-2">No received offers found</h2>
          <p className="text-secondary small mb-0">
            {statusFilter || listingFilter
              ? 'No received offers match your current filters.'
              : 'When buyers submit offers on your hardware listings, they will appear here.'}
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {offers.map((offer) => (
            <OfferCard
              key={offer._id}
              offer={offer}
              viewMode="received"
              isBusy={busyOfferId === offer._id}
              onAccept={(id) => handleRespond(id, 'accept')}
              onReject={(id) => handleRespond(id, 'reject')}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
