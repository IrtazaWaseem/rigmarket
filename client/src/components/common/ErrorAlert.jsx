export default function ErrorAlert({
  message,
  errors = [],
  variant = 'danger',
  onDismiss
}) {
  if (!message && (!Array.isArray(errors) || errors.length === 0)) {
    return null;
  }

  return (
    <div
      className={`alert alert-${variant} ${onDismiss ? 'alert-dismissible' : ''} mb-3`}
      role="alert"
    >
      <div className="fw-semibold">{message || 'Request failed'}</div>
      {Array.isArray(errors) && errors.length > 0 && (
        <ul className="mb-0 mt-1 ps-3 small">
          {errors.map((err, idx) => (
            <li key={`${idx}-${err}`}>{err}</li>
          ))}
        </ul>
      )}
      {onDismiss && (
        <button
          type="button"
          className="btn-close"
          aria-label="Close"
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
