export default function WarningList({ warnings = [] }) {
  if (!Array.isArray(warnings) || warnings.length === 0) {
    return null;
  }

  return (
    <div className="p-3 rounded border border-warning bg-warning bg-opacity-10 mb-3">
      <div className="fw-bold text-dark small text-uppercase mb-2">
        Non-Blocking Warnings ({warnings.length})
      </div>
      <ul className="mb-0 ps-3 small text-dark d-flex flex-column gap-1">
        {warnings.map((warning, idx) => (
          <li key={`${idx}-${warning}`}>{warning}</li>
        ))}
      </ul>
    </div>
  );
}
