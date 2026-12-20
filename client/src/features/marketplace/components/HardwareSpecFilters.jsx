import {
  ALL_MEMORY_TYPES,
  COMMON_SOCKETS
} from '../constants/listingConstants.js';

export default function HardwareSpecFilters({
  socket,
  memoryType,
  onSocketChange,
  onMemoryTypeChange
}) {
  return (
    <div className="d-flex flex-column gap-3">
      <div>
        <label htmlFor="filterSocket" className="form-label small fw-semibold mb-1">
          Socket
        </label>
        <input
          id="filterSocket"
          type="text"
          list="rmFilterSockets"
          className="form-control form-control-sm text-uppercase"
          placeholder="e.g. AM5, LGA1700"
          value={socket}
          onChange={(e) => onSocketChange(e.target.value)}
        />
        <datalist id="rmFilterSockets">
          {COMMON_SOCKETS.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </div>

      <div>
        <label htmlFor="filterMemoryType" className="form-label small fw-semibold mb-1">
          Memory Type
        </label>
        <select
          id="filterMemoryType"
          className="form-select form-select-sm"
          value={memoryType}
          onChange={(e) => onMemoryTypeChange(e.target.value)}
        >
          <option value="">Any Memory Type</option>
          {ALL_MEMORY_TYPES.filter((type) => type !== 'N/A').map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}