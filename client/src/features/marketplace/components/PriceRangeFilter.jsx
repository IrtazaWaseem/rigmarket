export default function PriceRangeFilter({
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange
}) {
  return (
    <div>
      <label className="form-label small fw-semibold mb-1">Price Range (PKR)</label>
      <div className="row g-2">
        <div className="col-6">
          <input
            type="number"
            min="0"
            step="500"
            className="form-control form-control-sm"
            placeholder="Min PKR"
            aria-label="Minimum price in PKR"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
          />
        </div>
        <div className="col-6">
          <input
            type="number"
            min="0"
            step="500"
            className="form-control form-control-sm"
            placeholder="Max PKR"
            aria-label="Maximum price in PKR"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
