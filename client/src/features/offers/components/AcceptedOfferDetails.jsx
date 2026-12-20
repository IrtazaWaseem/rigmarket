export default function AcceptedOfferDetails({ offer, viewMode = 'sent' }) {
  if (!offer || offer.status !== 'accepted') {
    return null;
  }

  const counterparty = viewMode === 'received' ? offer.buyerId : offer.sellerId;
  const roleLabel = viewMode === 'received' ? 'Buyer Contact' : 'Seller Contact';
  const phone = counterparty?.phone;

  return (
    <div className="rm-accepted-contact p-3 rounded border mt-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
        <span className="small fw-bold text-uppercase text-success">
          Offer Accepted &mdash; {roleLabel} Unlocked
        </span>
        {offer.listingId?.status && (
          <span className="small text-secondary">
            Listing status: <strong className="text-dark">{offer.listingId.status}</strong>
          </span>
        )}
      </div>

      <div className="small text-dark">
        <div>
          <span className="text-secondary">Name:</span>{' '}
          <strong>{counterparty?.fullName || 'RigMarket User'}</strong>
        </div>
        <div>
          <span className="text-secondary">City:</span>{' '}
          <strong>{counterparty?.city || 'Pakistan'}</strong>
        </div>
        <div>
          <span className="text-secondary">Phone:</span>{' '}
          {phone ? (
            <a href={`tel:${phone}`} className="fw-bold text-dark text-decoration-none">
              {phone}
            </a>
          ) : (
            <span className="text-secondary">Not available</span>
          )}
        </div>
      </div>
    </div>
  );
}
