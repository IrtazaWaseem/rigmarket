import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';

const SLOT_DESCRIPTIONS = {
  CPU: 'Processor — socket, TDP & compute tier',
  GPU: 'Graphics Card — TDP, VRAM & gaming tier',
  Motherboard: 'System Board — CPU socket & DDR generation',
  RAM: 'System Memory — DDR4 / DDR5 kit',
  PSU: 'Power Supply — rated output wattage',
  Storage: 'NVMe / SATA SSD or HDD drive'
};

const getPartSpecBadges = (part) => {
  const s = part?.specs || {};
  const badges = [];
  if (s.socket) badges.push(`Socket ${s.socket}`);
  if (s.memoryType && s.memoryType !== 'N/A') badges.push(s.memoryType);
  if (s.capacityGB) badges.push(`${s.capacityGB} GB`);
  if (s.tdpWatts > 0) badges.push(`${s.tdpWatts}W TDP`);
  if (s.wattage > 0) badges.push(`${s.wattage}W`);
  if ((part.category === 'CPU' || part.category === 'GPU') && s.performanceScore) {
    badges.push(`Score ${s.performanceScore}/100`);
  }
  return badges;
};

export default function BuildSlotCard({
  category,
  selectedPart,
  onPick,
  onRemove
}) {
  const specBadges = selectedPart ? getPartSpecBadges(selectedPart) : [];

  return (
    <div
      className={`card rm-card rm-slot-card p-3 p-md-4 ${
        selectedPart ? 'rm-slot-card-filled' : ''
      }`}
    >
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span className="badge rm-slot-category-badge">{category}</span>
            {selectedPart ? (
              <StatusBadge value={selectedPart.status} />
            ) : (
              <span className="small text-secondary">{SLOT_DESCRIPTIONS[category]}</span>
            )}
          </div>

          {selectedPart ? (
            <>
              <div className="fw-bold text-dark text-truncate">
                <Link
                  to={`/listings/${selectedPart._id}`}
                  className="text-dark text-decoration-none"
                  target="_blank"
                  rel="noreferrer"
                >
                  {selectedPart.title}
                </Link>
              </div>
              <div className="small text-secondary mb-2">
                {selectedPart.brand} &middot; {selectedPart.condition}
                {selectedPart.sellerId?.city ? ` · ${selectedPart.sellerId.city}` : ''}
              </div>
              {specBadges.length > 0 && (
                <div className="d-flex flex-wrap gap-1">
                  {specBadges.map((badge) => (
                    <span key={badge} className="rm-spec-chip">
                      {badge}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-secondary small mt-1">
              No {category} selected yet.
            </div>
          )}
        </div>

        <div className="d-flex flex-row flex-md-column align-items-center align-items-md-end justify-content-between gap-2 flex-shrink-0">
          {selectedPart && (
            <div className="fw-bold fs-6 text-dark">
              {formatPKR(selectedPart.price)}
            </div>
          )}

          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-sm ${
                selectedPart ? 'btn-outline-dark' : 'btn-dark'
              } px-3 fw-medium`}
              onClick={() => onPick(category)}
            >
              {selectedPart ? 'Replace' : `+ Select ${category}`}
            </button>
            {selectedPart && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => onRemove(category)}
                aria-label={`Remove ${category}`}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
