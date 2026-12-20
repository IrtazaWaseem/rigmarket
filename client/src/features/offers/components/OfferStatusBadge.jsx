import StatusBadge from '../../../components/common/StatusBadge.jsx';

const OFFER_STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn'
};

export default function OfferStatusBadge({ status, className = '' }) {
  if (!status) {
    return null;
  }
  const normalized = String(status).trim().toLowerCase();
  const label = OFFER_STATUS_LABELS[normalized] || status;

  return <StatusBadge value={normalized} label={label} className={className} />;
}
