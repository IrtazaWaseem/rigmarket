import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import BuildSummary from './BuildSummary.jsx';
import PowerSupplyIndicator from './PowerSupplyIndicator.jsx';
import BottleneckIndicator from './BottleneckIndicator.jsx';
import IssueList from './IssueList.jsx';
import WarningList from './WarningList.jsx';

export default function CompatibilityReportPanel({
  report,
  totalPrice,
  selectedCount,
  selectedPsuWatts,
  hasPsu,
  isValidating = false,
  validationError = { message: '', errors: [] },
  onRetry,
  isSnapshot = false
}) {
  return (
    <div className="card rm-card p-3 p-md-4 mb-4">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
        <div>
          <span className="rm-eyebrow text-uppercase">
            {isSnapshot ? 'Saved Snapshot Report' : 'Live Server Analysis'}
          </span>
          <h2 className="h5 fw-bold mb-0 mt-1">Compatibility Report</h2>
        </div>
        {!isSnapshot && selectedCount >= 2 && !isValidating && onRetry && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={onRetry}
          >
            Re-check
          </button>
        )}
      </div>

      {isValidating ? (
        <LoadingSpinner label="Running server compatibility checks..." />
      ) : validationError.message ? (
        <div>
          <ErrorAlert
            message={validationError.message}
            errors={validationError.errors}
          />
          {onRetry && (
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              onClick={onRetry}
            >
              Retry Validation
            </button>
          )}
        </div>
      ) : !report ? (
        <div className="p-4 rounded border bg-light text-center">
          <div className="fw-semibold text-dark mb-1">
            Select at least 2 hardware components
          </div>
          <p className="small text-secondary mb-0">
            Choose parts from any of the six hardware slots to run socket, memory,
            wattage, and bottleneck checks on the RigMarket backend.
          </p>
        </div>
      ) : (
        <>
          <BuildSummary
            report={report}
            totalPrice={totalPrice}
            selectedCount={selectedCount}
          />

          <PowerSupplyIndicator
            estimatedWattage={report.estimatedWattage}
            recommendedPsuWatts={report.recommendedPsuWatts}
            selectedPsuWatts={selectedPsuWatts}
            hasPsu={hasPsu}
            issues={report.issues}
            warnings={report.warnings}
          />

          <BottleneckIndicator status={report.bottleneckStatus} />

          <IssueList issues={report.issues} />
          <WarningList warnings={report.warnings} />
        </>
      )}
    </div>
  );
}
