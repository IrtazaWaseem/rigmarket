const STATUS_STYLES = {
  // User roles
  buyer: 'rm-badge-slate',
  seller: 'rm-badge-blue',
  admin: 'rm-badge-dark',

  // Account activity
  active: 'rm-badge-green',
  inactive: 'rm-badge-red',

  // Listing statuses
  available: 'rm-badge-green',
  reserved: 'rm-badge-amber',
  sold: 'rm-badge-slate',
  removed: 'rm-badge-red',

  // Offer statuses
  pending: 'rm-badge-amber',
  accepted: 'rm-badge-green',
  rejected: 'rm-badge-red',
  withdrawn: 'rm-badge-slate',

  // Compatibility / bottleneck statuses
  balanced: 'rm-badge-green',
  'minor cpu bottleneck': 'rm-badge-amber',
  'minor gpu bottleneck': 'rm-badge-amber',
  'severe cpu bottleneck': 'rm-badge-red',
  'severe gpu bottleneck': 'rm-badge-red',
  'incomplete build': 'rm-badge-slate'
};

export default function StatusBadge({ value, label, className = '' }) {
  if (!value && !label) {
    return null;
  }

  const normalizedKey = String(value || label).trim().toLowerCase();
  const variantClass = STATUS_STYLES[normalizedKey] || 'rm-badge-slate';
  const displayText = label || String(value);

  return (
    <span className={`badge rm-status-badge ${variantClass} ${className}`.trim()}>
      {displayText}
    </span>
  );
}
