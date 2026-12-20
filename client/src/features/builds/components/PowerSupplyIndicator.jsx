import StatusBadge from '../../../components/common/StatusBadge.jsx';

export default function PowerSupplyIndicator({
  estimatedWattage,
  recommendedPsuWatts,
  selectedPsuWatts,
  hasPsu,
  issues = [],
  warnings = []
}) {
  const hasPsuIssue = issues.some((msg) => /psu/i.test(msg));
  const hasPsuWarning = warnings.some((msg) => /psu/i.test(msg));

  let statusMeta = {
    badgeValue: 'available',
    badgeLabel: 'Adequate Headroom',
    barClass: 'bg-success'
  };

  if (!hasPsu) {
    statusMeta = {
      badgeValue: 'pending',
      badgeLabel: 'No PSU Selected',
      barClass: 'bg-secondary'
    };
  } else if (hasPsuIssue) {
    statusMeta = {
      badgeValue: 'removed',
      badgeLabel: 'Insufficient PSU',
      barClass: 'bg-danger'
    };
  } else if (hasPsuWarning) {
    statusMeta = {
      badgeValue: 'reserved',
      badgeLabel: 'Tight Headroom',
      barClass: 'bg-warning'
    };
  }

  // Visual bar scale: estimated draw relative to selected PSU (or recommended PSU if none selected)
  const scaleMax = Math.max(
    selectedPsuWatts || 0,
    recommendedPsuWatts || 0,
    estimatedWattage || 1
  );
  const drawPercent = Math.min(
    100,
    Math.round(((estimatedWattage || 0) / scaleMax) * 100)
  );

  return (
    <div className="p-3 rounded border bg-light mb-3">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <h4 className="h6 fw-bold mb-0">Power Supply Analysis</h4>
        <StatusBadge
          value={statusMeta.badgeValue}
          label={statusMeta.badgeLabel}
        />
      </div>

      <div className="row g-2 text-center mb-3">
        <div className="col-4">
          <div className="p-2 rounded bg-white border">
            <div className="rm-metric-label">Estimated</div>
            <div className="fw-bold text-dark">{estimatedWattage}W</div>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 rounded bg-white border">
            <div className="rm-metric-label">Recommended</div>
            <div className="fw-bold text-dark">{recommendedPsuWatts}W</div>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 rounded bg-white border">
            <div className="rm-metric-label">Selected PSU</div>
            <div className="fw-bold text-dark">
              {hasPsu && selectedPsuWatts > 0 ? `${selectedPsuWatts}W` : 'None'}
            </div>
          </div>
        </div>
      </div>

      <div
        className="progress rm-power-progress"
        role="progressbar"
        aria-label="Estimated system draw compared to PSU capacity"
        aria-valuenow={drawPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`progress-bar ${statusMeta.barClass}`}
          style={{ width: `${drawPercent}%` }}
        />
      </div>
      <div className="d-flex justify-content-between small text-secondary mt-1">
        <span>Est. Load: {estimatedWattage}W</span>
        <span>
          {hasPsu && selectedPsuWatts > 0
            ? `Selected: ${selectedPsuWatts}W`
            : `Target: ${recommendedPsuWatts}W+`}
        </span>
      </div>
    </div>
  );
}
