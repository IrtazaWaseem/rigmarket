import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import OfferCard from '../components/OfferCard.jsx';
import {
  fetchReceivedOffersRequest,
  fetchSentOffersRequest
} from '../services/offerService.js';

export default function OffersDashboardPage() {
  const { user } = useAuth();
  const [sentOffers, setSentOffers] = useState([]);
  const [receivedOffers, setReceivedOffers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });

  useEffect(() => {
    const controller = new AbortController();

    const loadSummary = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const [sentData, receivedData] = await Promise.all([
          fetchSentOffersRequest({}, controller.signal),
          fetchReceivedOffersRequest({}, controller.signal)
        ]);
        setSentOffers(sentData.offers || []);
        setReceivedOffers(receivedData.offers || []);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(extractApiError(err, 'Unable to load offers overview.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadSummary();

    return () => controller.abort();
  }, []);

  const countByStatus = (list, status) =>
    list.filter((item) => item.status === status).length;

  return (
    <PageContainer
      title="Offers & Negotiation"
      subtitle={`Track hardware offers submitted or received by ${user?.fullName}.`}
      actions={
        <>
          <Link to="/offers/sent" className="btn btn-outline-dark">
            Sent Offers ({sentOffers.length})
          </Link>
          <Link to="/offers/received" className="btn btn-dark">
            Received Offers ({receivedOffers.length})
          </Link>
        </>
      }
    >
      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading your offers dashboard..." />
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Sent &middot; Pending</div>
                <div className="h3 fw-bold mb-0 mt-1">
                  {countByStatus(sentOffers, 'pending')}
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Sent &middot; Accepted</div>
                <div className="h3 fw-bold text-success mb-0 mt-1">
                  {countByStatus(sentOffers, 'accepted')}
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Received &middot; Pending</div>
                <div className="h3 fw-bold mb-0 mt-1">
                  {countByStatus(receivedOffers, 'pending')}
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card rm-card p-3">
                <div className="rm-metric-label">Received &middot; Accepted</div>
                <div className="h3 fw-bold text-success mb-0 mt-1">
                  {countByStatus(receivedOffers, 'accepted')}
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {/* Recent Sent Offers */}
            <div className="col-lg-6">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="h5 fw-bold mb-0">Recent Sent Offers</h2>
                <Link to="/offers/sent" className="small fw-semibold text-decoration-none">
                  Manage Sent &rarr;
                </Link>
              </div>

              {sentOffers.length === 0 ? (
                <div className="card rm-card p-4 text-center">
                  <p className="small text-secondary mb-2">
                    You have not submitted any offers yet.
                  </p>
                  <div>
                    <Link to="/" className="btn btn-outline-dark btn-sm">
                      Browse Marketplace
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {sentOffers.slice(0, 3).map((offer) => (
                    <OfferCard key={offer._id} offer={offer} viewMode="sent" />
                  ))}
                </div>
              )}
            </div>

            {/* Recent Received Offers */}
            <div className="col-lg-6">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="h5 fw-bold mb-0">Recent Received Offers</h2>
                <Link
                  to="/offers/received"
                  className="small fw-semibold text-decoration-none"
                >
                  Manage Received &rarr;
                </Link>
              </div>

              {receivedOffers.length === 0 ? (
                <div className="card rm-card p-4 text-center">
                  <p className="small text-secondary mb-0">
                    No buyer offers received on your listings yet.
                  </p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {receivedOffers.slice(0, 3).map((offer) => (
                    <OfferCard key={offer._id} offer={offer} viewMode="received" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
