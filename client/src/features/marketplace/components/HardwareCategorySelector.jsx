import { HARDWARE_CATEGORIES } from '../constants/listingConstants.js';

export default function HardwareCategorySelector({
  value,
  onChange,
  includeAll = true,
  variant = 'pills',
  id = 'categorySelect',
  disabled = false,
  required = false
}) {
  if (variant === 'select') {
    return (
      <select
        id={id}
        className="form-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        required={required}
      >
        {includeAll ? (
          <option value="">All Categories</option>
        ) : (
          <option value="">Select hardware category</option>
        )}
        {HARDWARE_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className="d-flex flex-wrap gap-2" role="group" aria-label="Hardware categories">
      {includeAll && (
        <button
          type="button"
          className={`btn btn-sm rm-category-pill ${
            value === '' ? 'btn-dark' : 'btn-outline-secondary'
          }`}
          onClick={() => onChange('')}
        >
          All Parts
        </button>
      )}
      {HARDWARE_CATEGORIES.map((category) => (
        <button
          key={category}
          type="button"
          className={`btn btn-sm rm-category-pill ${
            value === category ? 'btn-dark' : 'btn-outline-secondary'
          }`}
          onClick={() => onChange(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
