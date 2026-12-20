import StatusBadge from '../../../components/common/StatusBadge.jsx';

const BOTTLENECK_DESCRIPTIONS = {
  Balanced: 'CPU and GPU performance tiers are well matched for this build.',
  'Minor CPU Bottleneck':
    'GPU outperforms the CPU slightly; consider a faster processor for CPU-heavy titles.',
  'Severe CPU Bottleneck':
    'CPU performance tier lags well behind the selected GPU.',
  'Minor GPU Bottleneck':
    'CPU has extra headroom over the selected GPU; graphics performance will limit frame rates first.',
  'Severe GPU Bottleneck':
    'GPU performance tier lags significantly behind the selected CPU.',
  'Incomplete Build':
    'Select both a CPU and a GPU to evaluate CPU-GPU balance.'
};

export default function BottleneckIndicator({ status }) {
  const description =
    BOTTLENECK_DESCRIPTIONS[status] ||
    'Bottleneck assessment provided by RigMarket compatibility engine.';

  return (
    <div className="p-3 rounded border bg-light mb-3">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
        <h4 className="h6 fw-bold mb-0">CPU / GPU Bottleneck</h4>
        <StatusBadge value={status} />
      </div>
      <p className="small text-secondary mb-0">{description}</p>
    </div>
  );
}
