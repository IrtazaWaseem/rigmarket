import {
  HARDWARE_CATEGORIES,
  formatPKR
} from '../../marketplace/constants/listingConstants.js';

export default function SelectedPartsSummary({
  slots,
  totalPrice,
  selectedCount,
  onPick,
  onRemove,
  onClearAll
}) {
  return (
    <div className="card rm-card p-3 p-md-4 mb-4">
      <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
        <div>
          <h2 className="h6 fw-bold mb-0">Selected Parts</h2>
          <div className="small text-secondary">
            {selectedCount} of {HARDWARE_CATEGORIES.length} slots filled (min 2)
          </div>
        </div>
        {selectedCount > 0 && (
          <button
            type="button"
            className="btn btn-link btn-sm text-danger p-0 text-decoration-none fw-medium"
            onClick={onClearAll}
          >
            Clear all
          </button>
        )}
      </div>

      <ul className="list-unstyled mb-3 d-flex flex-column gap-2 small">
        {HARDWARE_CATEGORIES.map((category) => {
          const part = slots[category];
          return (
            <li
              key={category}
              className="d-flex align-items-center justify-content-between gap-2 py-1 border-bottom border-light"
            >
              <div className="min-w-0">
                <span className="fw-semibold text-secondary me-2">{category}:</span>
                {part ? (
                  <span className="text-dark">{part.title}</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => onPick(category)}
                  >
                    + Add
                  </button>
                )}
              </div>

              {part && (
                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  <span className="fw-semibold text-dark">
                    {formatPKR(part.price)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
                    aria-label={`Remove ${category}`}
                    onClick={() => onRemove(category)}
                  >
                    &times;
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="d-flex align-items-baseline justify-content-between pt-2 border-top">
        <span className="small fw-semibold text-secondary text-uppercase">
          Total Build Price
        </span>
        <span className="h5 fw-bold text-dark mb-0">{formatPKR(totalPrice)}</span>
      </div>
    </div>
  );
}
