export default function LoadingSpinner({
  label = 'Loading...',
  fullPage = false,
  size = 'md'
}) {
  const spinnerClass =
    size === 'sm' ? 'spinner-border spinner-border-sm' : 'spinner-border';

  const content = (
    <div
      className="d-flex flex-column align-items-center justify-content-center gap-2 text-secondary"
      role="status"
      aria-live="polite"
    >
      <div className={`${spinnerClass} text-primary`} aria-hidden="true" />
      {label && <span className="small fw-medium">{label}</span>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="rm-fullpage-loader d-flex align-items-center justify-content-center">
        {content}
      </div>
    );
  }

  return <div className="py-4">{content}</div>;
}
