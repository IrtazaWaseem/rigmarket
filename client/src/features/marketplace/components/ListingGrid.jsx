import ListingCard from './ListingCard.jsx';

export default function ListingGrid({ listings = [], onResetFilters, hasActiveFilters }) {
  if (listings.length === 0) {
    return (
      <div className="card rm-card p-5 text-center">
        <h2 className="h5 fw-bold mb-2">No hardware listings found</h2>
        <p className="text-secondary mb-3">
          {hasActiveFilters
            ? 'No available listings match your active search or filter criteria.'
            : 'There are currently no available hardware listings in the marketplace.'}
        </p>
        {hasActiveFilters && onResetFilters && (
          <div>
            <button
              type="button"
              className="btn btn-outline-dark btn-sm px-3"
              onClick={onResetFilters}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="row g-3 g-md-4">
      {listings.map((listing) => (
        <div className="col-12 col-sm-6 col-xl-4" key={listing._id}>
          <ListingCard listing={listing} />
        </div>
      ))}
    </div>
  );
}
