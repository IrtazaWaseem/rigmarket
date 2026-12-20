import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';
import { createOfferRequest } from '../services/offerService.js';

export default function OfferForm({ listing, onOfferCreated }) {
  const [offeredPrice, setOfferedPrice] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [createdOffer, setCreatedOffer] = useState(null);

  if (!listing) {
    return null;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorState({ message: '', errors: [] });
    setCreatedOffer(null);

    const priceNum = Number(offeredPrice);
    const errors = [];

    if (!Number.isFinite(priceNum) || priceNum < 100) {
      errors.push('Offered price must be at least PKR 100.');
    } else if (priceNum > listing.price) {
      errors.push(
        `Offered price cannot exceed the asking price (${formatPKR(listing.price)}).`
      );
    }

    if (message.trim().length > 300) {
      errors.push('Message cannot exceed 300 characters.');
    }

    if (errors.length > 0) {
      setErrorState({ message: 'Please check your offer details:', errors });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await createOfferRequest({
        listingId: listing._id,
        offeredPrice: priceNum,
        message: message.trim()
      });
      setCreatedOffer(data.offer);
      setOfferedPrice('');
      setMessage('');
      onOfferCreated?.(data.offer);
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to submit offer.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card rm-card p-4 mb-4">
      <div className="rm-eyebrow text-uppercase mb-1">Price Negotiation</div>
      <h2 className="h5 fw-bold mb-2">Make an Offer</h2>
      <p className="small text-secondary mb-3">
        Submit a direct PKR offer (min PKR 100, up to {formatPKR(listing.price)}).
        Seller phone details unlock only if your offer is accepted.
      </p>

      {createdOffer && (
        <div className="alert alert-success small mb-3" role="status">
          <div className="fw-semibold">
            Offer of {formatPKR(createdOffer.offeredPrice)} submitted!
          </div>
          <div className="mt-1">
            <Link to="/offers/sent" className="alert-link">
              Track in Sent Offers &rarr;
            </Link>
          </div>
        </div>
      )}

      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="offerPriceInput" className="form-label small fw-medium">
            Your Offer (PKR) <span className="text-danger">*</span>
          </label>
          <input
            id="offerPriceInput"
            type="number"
            min="100"
            max={listing.price}
            step="100"
            className="form-control"
            placeholder={`Up to ${listing.price}`}
            value={offeredPrice}
            onChange={(e) => setOfferedPrice(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="offerMessageInput" className="form-label small fw-medium">
            Message to Seller <span className="text-secondary fw-normal">(Optional)</span>
          </label>
          <textarea
            id="offerMessageInput"
            rows={3}
            maxLength={300}
            className="form-control"
            placeholder="e.g. Can meet in Islamabad today for cash pickup..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isSubmitting}
          />
          <div className="form-text text-end">{message.length}/300</div>
        </div>

        <button
          type="submit"
          className="btn btn-dark w-100 fw-semibold"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                aria-hidden="true"
              />
              Submitting Offer...
            </>
          ) : (
            'Submit Offer'
          )}
        </button>
      </form>
    </div>
  );
}
