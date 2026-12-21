import { useState } from 'react';

export default function OfferResponseActions({
  offer,
  mode = 'received', // 'received' (seller accept/reject) | 'sent' (buyer withdraw)
  isBusy = false,
  onAccept,
  onReject,
  onWithdraw
}) {
  const [pendingAction, setPendingAction] = useState(null);

  if (!offer || offer.status !== 'pending') {
    return null;
  }

  // Do not render interactive controls when rendered inside read-only summary cards
  if (mode === 'sent' && typeof onWithdraw !== 'function') {
    return null;
  }
  if (
    mode === 'received' &&
    typeof onAccept !== 'function' &&
    typeof onReject !== 'function'
  ) {
    return null;
  }

  const executeConfirmed = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action === 'accept') {
      await onAccept?.(offer._id);
    } else if (action === 'reject') {
      await onReject?.(offer._id);
    } else if (action === 'withdraw') {
      await onWithdraw?.(offer._id);
    }
  };

  if (pendingAction) {
    const confirmCopy = {
      accept:
        'Accepting this offer will reserve the listing, auto-reject competing pending offers on this item, and share phone numbers with the buyer.',
      reject: 'Reject this offer? The listing will remain available for other buyers.',
      withdraw: 'Withdraw your pending offer? This action cannot be undone.'
    }[pendingAction];

    const confirmBtnClass =
      pendingAction === 'accept' ? 'btn-success' : 'btn-danger';

    return (
      <div className="mt-3 p-3 rounded border bg-light">
        <p className="small text-dark fw-medium mb-2">{confirmCopy}</p>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn btn-sm ${confirmBtnClass} fw-medium`}
            onClick={executeConfirmed}
            disabled={isBusy}
          >
            {isBusy ? 'Processing...' : `Confirm ${pendingAction}`}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setPendingAction(null)}
            disabled={isBusy}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'sent') {
    return (
      <div className="mt-3 pt-3 border-top d-flex justify-content-end">
        <button
          type="button"
          className="btn btn-outline-danger btn-sm px-3"
          onClick={() => setPendingAction('withdraw')}
          disabled={isBusy}
        >
          Withdraw Offer
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 pt-3 border-top d-flex flex-wrap justify-content-end gap-2">
      {typeof onReject === 'function' && (
        <button
          type="button"
          className="btn btn-outline-danger btn-sm px-3"
          onClick={() => setPendingAction('reject')}
          disabled={isBusy}
        >
          Reject
        </button>
      )}
      {typeof onAccept === 'function' && (
        <button
          type="button"
          className="btn btn-dark btn-sm px-3 fw-medium"
          onClick={() => setPendingAction('accept')}
          disabled={isBusy}
        >
          Accept Offer
        </button>
      )}
    </div>
  );
}
