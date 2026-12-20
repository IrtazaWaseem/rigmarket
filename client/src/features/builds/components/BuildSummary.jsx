import StatusBadge from '../../../components/common/StatusBadge.jsx';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';

const getOverallState = (report) => {
  if (!report.isCompatible) {
    return {
      bannerClass: 'rm-report-banner-danger',
      badgeValue: 'removed',
      badgeLabel: 'Conflict Detected',
      title: 'Compatibility Conflict Detected',
      subtitle: 'Resolve the critical issues below before purchasing these parts.'
    };
  }

  if (report.bottleneckStatus === 'Incomplete Build') {
    return {
      bannerClass: 'rm-report-banner-warning',
      badgeValue: 'pending',
      badgeLabel: 'Incomplete Build',
      title: 'Compatible So Far (Incomplete Build)',
      subtitle:
        'No conflicts detected among selected parts. Add remaining core parts for full analysis.'
    };
  }

  if (Array.isArray(report.warnings) && report.warnings.length > 0) {
    return {
      bannerClass: 'rm-report-banner-warning',
      badgeValue: 'reserved',
      badgeLabel: 'Compatible with Warnings',
      title: 'Build Compatible (Review Warnings)',
      subtitle:
        'No blocking conflicts were found, but review the non-blocking advisories below.'
    };
  }

  return {
    bannerClass: 'rm-report-banner-success',
    badgeValue: 'available',
    badgeLabel: 'Compatible',
    title: 'All Selected Components Compatible',
    subtitle: 'Socket, memory generation, and power supply checks passed cleanly.'
  };
};

export default function BuildSummary({
  report,
  totalPrice,
  selectedCount
}) {
  const state = getOverallState(report);

  return (
    <div className={`p-3 p-md-4 rounded border mb-3 ${state.bannerClass}`}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <StatusBadge value={state.badgeValue} label={state.badgeLabel} />
        <span className="small fw-medium text-secondary">
          {selectedCount} {selectedCount === 1 ? 'component' : 'components'} evaluated
        </span>
      </div>

      <h3 className="h5 fw-bold mb-1">{state.title}</h3>
      <p className="small mb-3">{state.subtitle}</p>

      <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 pt-2 border-top border-dark border-opacity-10">
        <span className="small fw-semibold text-uppercase">Combined Build Total</span>
        <span className="h4 fw-bold mb-0">{formatPKR(totalPrice)}</span>
      </div>
    </div>
  );
}
