import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';
import OfferStatusBadge from './OfferStatusBadge.jsx';
import OfferResponseActions from './OfferResponseActions.jsx';
import AcceptedOfferDetails from './AcceptedOfferDetails.jsx';

export default function OfferCard({
  offer,
  viewMode = 'sent', // 'sent' | 'received'
  isBusy = false,
  onAccept,
  onReject,
  onWithdraw
}) {
  const listing = offer.listingId || {};
  const counterparty = viewMode === 'received' ? offer.buyerId : offer.sellerId;
  const counterpartyLabel = viewMode === 'received' ? 'Buyer' : 'Seller';

  const submittedAt = offer.createdAt
    ? new Date(offer.createdAt).toLocaleString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  const respondedAt = offer.respondedAt
    ? new Date(offer.respondedAt).toLocaleString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  return (
    <article className="card rm-card p-3 p-md-4">
      <div className="d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3">
        <div className="min-w-0 flex-grow-1">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <OfferStatusBadge status={offer.status} />
            {listing.category && (
              <span className="badge rm-category-tag">{listing.category}</span>
            )}
            {listing.status && <StatusBadge value={listing.status} />}
          </div>

          <h3 className="h6 fw-bold mb-1">
            {listing._id && listing.status !== 'removed' ? (
              <Link
                to={`/listings/${listing._id}`}
                className="text-dark text-decoration-none"
              >
                {listing.title || 'Hardware Listing'}
              </Link>
            ) : (
              <span className="text-secondary">
                {listing.title || 'Unavailable Listing'}
              </span>
            )}
          </h3>

          <div className="small text-secondary mb-2">
            <span>
              {counterpartyLabel}:{' '}
              <strong className="text-dark">
                {counterparty?.fullName || 'RigMarket User'}
              </strong>
              {counterparty?.city ? ` (${counterparty.city})` : ''}
            </span>
            {submittedAt && (
              <>
                <span className="mx-2">&middot;</span>
                <span>Submitted {submittedAt}</span>
              </>
            )}
          </div>

          {offer.message && (
            <div className="small bg-light border rounded p-2 text-dark mb-2">
              <span className="text-secondary fw-medium">Message: </span>
              {offer.message}
            </div>
          )}

          {respondedAt && (
            <div className="small text-secondary">
              Responded: {respondedAt}
            </div>
          )}
        </div>

        <div className="text-md-end flex-shrink-0">
          <div className="rm-metric-label">Offered Price</div>
          <div className="h5 fw-bold text-dark mb-1">
            {formatPKR(offer.offeredPrice)}
          </div>
          {typeof listing.price === 'number' && (
            <div className="small text-secondary">
              Asking: {formatPKR(listing.price)}
            </div>
          )}
        </div>
      </div>

      {/* Contact details strictly shown only after acceptance */}
      <AcceptedOfferDetails offer={offer} viewMode={viewMode} />

      {/* Role-appropriate pending actions */}
      <OfferResponseActions
        offer={offer}
        mode={viewMode}
        isBusy={isBusy}
        onAccept={onAccept}
        onReject={onReject}
        onWithdraw={onWithdraw}
      />
    </article>
  );
}
