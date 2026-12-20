import { LISTING_CONDITIONS } from '../constants/listingConstants.js';

export default function ConditionFilter({ value, onChange }) {
  return (
    <div>
      <label htmlFor="filterCondition" className="form-label small fw-semibold mb-1">
        Condition
      </label>
      <select
        id="filterCondition"
        className="form-select form-select-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Any Condition</option>
        {LISTING_CONDITIONS.map((condition) => (
          <option key={condition} value={condition}>
            {condition}
          </option>
        ))}
      </select>
    </div>
  );
}
