export default function PageContainer({
  title,
  subtitle,
  actions,
  narrow = false,
  children
}) {
  return (
    <section className="py-4 py-md-5">
      <div className={narrow ? 'container rm-container-narrow' : 'container'}>
        {(title || subtitle || actions) && (
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4 pb-3 border-bottom rm-page-header">
            <div>
              {title && <h1 className="h3 fw-bold mb-1 text-dark">{title}</h1>}
              {subtitle && <p className="text-secondary mb-0">{subtitle}</p>}
            </div>
            {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
