export default function Pagination({ page, totalPages, count, limit, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, count);

  const getVisiblePages = () => {
    const pages = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <nav
      aria-label="Marketplace pagination"
      className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 mt-4 pt-3 border-top"
    >
      <div className="small text-secondary">
        Showing <strong className="text-dark">{startItem}</strong>&ndash;
        <strong className="text-dark">{endItem}</strong> of{' '}
        <strong className="text-dark">{count}</strong> listings
      </div>

      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>
        </li>

        {getVisiblePages().map((pageNum) => (
          <li
            key={pageNum}
            className={`page-item ${pageNum === page ? 'active' : ''}`}
          >
            <button
              type="button"
              className="page-link"
              onClick={() => onPageChange(pageNum)}
              aria-current={pageNum === page ? 'page' : undefined}
            >
              {pageNum}
            </button>
          </li>
        ))}

        <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </li>
      </ul>
    </nav>
  );
}
