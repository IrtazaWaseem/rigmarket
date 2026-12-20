import { POPULAR_CITIES } from '../constants/listingConstants.js';

export default function CityFilter({ value, onChange }) {
  return (
    <div>
      <label htmlFor="filterCity" className="form-label small fw-semibold mb-1">
        Seller City
      </label>
      <input
        id="filterCity"
        type="text"
        list="rmFilterCities"
        className="form-control form-control-sm"
        placeholder="e.g. Islamabad"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id="rmFilterCities">
        {POPULAR_CITIES.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>
    </div>
  );
}
