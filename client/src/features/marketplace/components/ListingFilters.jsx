import PriceRangeFilter from './PriceRangeFilter.jsx';
import ConditionFilter from './ConditionFilter.jsx';
import CityFilter from './CityFilter.jsx';
import HardwareSpecFilters from './HardwareSpecFilters.jsx';

export default function ListingFilters({
  filters,
  onFilterChange,
  onReset,
  hasActiveFilters
}) {
  return (
    <aside className="card rm-card p-3 p-md-4 rm-filters-panel">
      <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
        <h2 className="h6 fw-bold mb-0">Filter Hardware</h2>
        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-link btn-sm p-0 text-decoration-none fw-medium"
            onClick={onReset}
          >
            Reset all
          </button>
        )}
      </div>

      <div className="d-flex flex-column gap-3">
        <PriceRangeFilter
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          onMinPriceChange={(val) => onFilterChange('minPrice', val)}
          onMaxPriceChange={(val) => onFilterChange('maxPrice', val)}
        />

        <ConditionFilter
          value={filters.condition}
          onChange={(val) => onFilterChange('condition', val)}
        />

        <CityFilter
          value={filters.city}
          onChange={(val) => onFilterChange('city', val)}
        />

        <hr className="my-1" />

        <div className="rm-eyebrow text-uppercase">Technical Specs</div>

        <HardwareSpecFilters
          socket={filters.socket}
          memoryType={filters.memoryType}
          onSocketChange={(val) => onFilterChange('socket', val)}
          onMemoryTypeChange={(val) => onFilterChange('memoryType', val)}
        />
      </div>
    </aside>
  );
}
