import { Link } from 'react-router-dom';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import { formatPKR } from '../constants/listingConstants.js';

const getSpecHighlights = (listing) => {
  const specs = listing.specs || {};
  const highlights = [];

  if (specs.socket) {
    highlights.push(`Socket ${specs.socket}`);
  }
  if (specs.memoryType && specs.memoryType !== 'N/A') {
    highlights.push(specs.memoryType);
  }
  if (specs.capacityGB) {
    highlights.push(`${specs.capacityGB} GB`);
  }
  if (specs.tdpWatts > 0) {
    highlights.push(`${specs.tdpWatts}W TDP`);
  }
  if (specs.wattage > 0) {
    highlights.push(`${specs.wattage}W`);
  }
  if (
    (listing.category === 'CPU' || listing.category === 'GPU') &&
    specs.performanceScore
  ) {
    highlights.push(`Score ${specs.performanceScore}/100`);
  }

  return highlights.slice(0, 3);
};

export default function ListingCard({ listing }) {
  const highlights = getSpecHighlights(listing);
  const sellerName = listing.sellerId?.fullName || 'Verified Seller';
  const sellerCity = listing.sellerId?.city || 'Pakistan';

  return (
    <article className="card rm-card rm-listing-card h-100 d-flex flex-column">
      <div className="card-body d-flex flex-column p-3 p-md-4">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="badge rm-category-tag">{listing.category}</span>
          <StatusBadge value={listing.status} />
        </div>

        <h3 className="h6 fw-bold mb-1 rm-listing-title">
          <Link
            to={`/listings/${listing._id}`}
            className="text-dark text-decoration-none stretched-link"
          >
            {listing.title}
          </Link>
        </h3>

        <div className="small text-secondary mb-3">
          <span>{listing.brand}</span>
          <span className="mx-1">&middot;</span>
          <span>{listing.condition}</span>
        </div>

        {highlights.length > 0 && (
          <div className="d-flex flex-wrap gap-1 mb-3">
            {highlights.map((chip) => (
              <span key={chip} className="rm-spec-chip">
                {chip}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-3 border-top d-flex align-items-end justify-content-between gap-2">
          <div>
            <div className="fw-bold fs-5 text-dark lh-1 mb-1">
              {formatPKR(listing.price)}
            </div>
            <div className="small text-secondary">
              {sellerName} &middot; {sellerCity}
            </div>
          </div>
          <span className="small fw-semibold text-primary">Details &rarr;</span>
        </div>
      </div>
    </article>
  );
}
