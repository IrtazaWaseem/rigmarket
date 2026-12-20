import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import OfferCard from '../components/OfferCard.jsx';
import {
  fetchSentOffersRequest,
  withdrawOfferRequest
} from '../services/offerService.js';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' }
];

export default function SentOffersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [offers, setOffers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyOfferId, setBusyOfferId] = useState(null);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [notice, setNotice] = useState('');

  const loadOffers = useCallback(async (status, signal) => {
    setIsLoading(true);
    setErrorState({ message: '', errors: [] });

    try {
      const data = await fetchSentOffersRequest({ status }, signal);
      setOffers(data.offers || []);
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        return;
      }
      setErrorState(extractApiError(err, 'Unable to load sent offers.'));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadOffers(statusFilter, controller.signal);
    return () => controller.abort();
  }, [statusFilter, loadOffers]);

  const handleWithdraw = async (offerId) => {
    setBusyOfferId(offerId);
    setErrorState({ message: '', errors: [] });
    setNotice('');

    try {
      const data = await withdrawOfferRequest(offerId);
      setOffers((prev) =>
        statusFilter === 'pending'
          ? prev.filter((item) => item._id !== offerId)
          : prev.map((item) => (item._id === offerId ? data.offer : item))
      );
      setNotice('Offer withdrawn successfully.');
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to withdraw offer.'));
    } finally {
      setBusyOfferId(null);
    }
  };

  return (
    <PageContainer
      title="Sent Offers"
      subtitle="Offers you submitted to sellers. Withdraw pending offers or view seller contact details once accepted."
      actions={
        <>
          <Link to="/offers" className="btn btn-outline-dark">
            &larr; Overview
          </Link>
          <Link to="/offers/received" className="btn btn-outline-dark">
            Received Offers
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

      {/* Status Filter Pills */}
      <div className="d-flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter sent offers by status">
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

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading sent offers..." />
        </div>
      ) : offers.length === 0 ? (
        <div className="card rm-card p-5 text-center">
          <h2 className="h5 fw-bold mb-2">No sent offers found</h2>
          <p className="text-secondary small mb-3">
            {statusFilter
              ? `You have no ${statusFilter} sent offers.`
              : 'Browse available PC parts and submit an offer from any listing page.'}
          </p>
          <div>
            <Link to="/" className="btn btn-dark btn-sm px-4">
              Browse Marketplace
            </Link>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {offers.map((offer) => (
            <OfferCard
              key={offer._id}
              offer={offer}
              viewMode="sent"
              isBusy={busyOfferId === offer._id}
              onWithdraw={handleWithdraw}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
