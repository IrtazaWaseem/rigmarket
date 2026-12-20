export default function IssueList({ issues = [] }) {
  if (!Array.isArray(issues) || issues.length === 0) {
    return null;
  }

  return (
    <div
      className="p-3 rounded border border-danger bg-danger bg-opacity-10 mb-3"
      role="alert"
    >
      <div className="fw-bold text-danger small text-uppercase mb-2">
        Critical Compatibility Issues ({issues.length})
      </div>
      <ul className="mb-0 ps-3 small text-dark d-flex flex-column gap-1">
        {issues.map((issue, idx) => (
          <li key={`${idx}-${issue}`}>{issue}</li>
        ))}
      </ul>
    </div>
  );
}
