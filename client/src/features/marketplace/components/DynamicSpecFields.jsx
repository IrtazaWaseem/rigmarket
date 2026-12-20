import {
  COMMON_SOCKETS,
  GPU_MEMORY_TYPES,
  SYSTEM_MEMORY_TYPES
} from '../constants/listingConstants.js';

export default function DynamicSpecFields({
  category,
  specs,
  onSpecChange,
  disabled = false
}) {
  if (!category) {
    return (
      <div className="p-3 rounded border bg-light small text-secondary">
        Select a hardware category above to configure technical specifications.
      </div>
    );
  }

  return (
    <div className="p-3 p-md-4 rounded border bg-light">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="h6 fw-bold mb-0">{category} Technical Specifications</h3>
        <span className="small text-secondary">Used by Compatibility Engine</span>
      </div>

      <div className="row g-3">
        {/* CPU */}
        {category === 'CPU' && (
          <>
            <div className="col-md-4">
              <label htmlFor="specSocket" className="form-label small fw-medium">
                Socket <span className="text-danger">*</span>
              </label>
              <input
                id="specSocket"
                type="text"
                list="rmSpecSockets"
                className="form-control text-uppercase"
                placeholder="e.g. AM5, LGA1700"
                value={specs.socket}
                onChange={(e) => onSpecChange('socket', e.target.value)}
                disabled={disabled}
                required
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="specTdpWatts" className="form-label small fw-medium">
                TDP (Watts) <span className="text-danger">*</span>
              </label>
              <input
                id="specTdpWatts"
                type="number"
                min="1"
                step="1"
                className="form-control"
                placeholder="e.g. 65"
                value={specs.tdpWatts}
                onChange={(e) => onSpecChange('tdpWatts', e.target.value)}
                disabled={disabled}
                required
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="specPerfScore" className="form-label small fw-medium">
                Performance Score (1&ndash;100)
              </label>
              <input
                id="specPerfScore"
                type="number"
                min="1"
                max="100"
                step="1"
                className="form-control"
                placeholder="Default: 50"
                value={specs.performanceScore}
                onChange={(e) => onSpecChange('performanceScore', e.target.value)}
                disabled={disabled}
              />
            </div>
          </>
        )}

        {/* Motherboard */}
        {category === 'Motherboard' && (
          <>
            <div className="col-md-6">
              <label htmlFor="specSocket" className="form-label small fw-medium">
                Socket <span className="text-danger">*</span>
              </label>
              <input
                id="specSocket"
                type="text"
                list="rmSpecSockets"
                className="form-control text-uppercase"
                placeholder="e.g. AM5, AM4"
                value={specs.socket}
                onChange={(e) => onSpecChange('socket', e.target.value)}
                disabled={disabled}
                required
              />
            </div>

            <div className="col-md-6">
              <label htmlFor="specMemoryType" className="form-label small fw-medium">
                Supported RAM Type <span className="text-danger">*</span>
              </label>
              <select
                id="specMemoryType"
                className="form-select"
                value={specs.memoryType}
                onChange={(e) => onSpecChange('memoryType', e.target.value)}
                disabled={disabled}
                required
              >
                <option value="">Select DDR4 or DDR5</option>
                {SYSTEM_MEMORY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* RAM */}
        {category === 'RAM' && (
          <>
            <div className="col-md-6">
              <label htmlFor="specMemoryType" className="form-label small fw-medium">
                Memory Generation <span className="text-danger">*</span>
              </label>
              <select
                id="specMemoryType"
                className="form-select"
                value={specs.memoryType}
                onChange={(e) => onSpecChange('memoryType', e.target.value)}
                disabled={disabled}
                required
              >
                <option value="">Select DDR4 or DDR5</option>
                {SYSTEM_MEMORY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6">
              <label htmlFor="specCapacityGB" className="form-label small fw-medium">
                Capacity (GB)
              </label>
              <input
                id="specCapacityGB"
                type="number"
                min="1"
                step="1"
                className="form-control"
                placeholder="e.g. 16 or 32"
                value={specs.capacityGB}
                onChange={(e) => onSpecChange('capacityGB', e.target.value)}
                disabled={disabled}
              />
            </div>
          </>
        )}

        {/* GPU */}
        {category === 'GPU' && (
          <>
            <div className="col-md-6 col-lg-3">
              <label htmlFor="specTdpWatts" className="form-label small fw-medium">
                TDP (Watts) <span className="text-danger">*</span>
              </label>
              <input
                id="specTdpWatts"
                type="number"
                min="1"
                step="1"
                className="form-control"
                placeholder="e.g. 180"
                value={specs.tdpWatts}
                onChange={(e) => onSpecChange('tdpWatts', e.target.value)}
                disabled={disabled}
                required
              />
            </div>

            <div className="col-md-6 col-lg-3">
              <label htmlFor="specMemoryType" className="form-label small fw-medium">
                VRAM Type
              </label>
              <select
                id="specMemoryType"
                className="form-select"
                value={specs.memoryType || 'N/A'}
                onChange={(e) => onSpecChange('memoryType', e.target.value)}
                disabled={disabled}
              >
                {GPU_MEMORY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6 col-lg-3">
              <label htmlFor="specCapacityGB" className="form-label small fw-medium">
                VRAM (GB)
              </label>
              <input
                id="specCapacityGB"
                type="number"
                min="1"
                step="1"
                className="form-control"
                placeholder="e.g. 16"
                value={specs.capacityGB}
                onChange={(e) => onSpecChange('capacityGB', e.target.value)}
                disabled={disabled}
              />
            </div>

            <div className="col-md-6 col-lg-3">
              <label htmlFor="specPerfScore" className="form-label small fw-medium">
                Performance Score (1&ndash;100)
              </label>
              <input
                id="specPerfScore"
                type="number"
                min="1"
                max="100"
                step="1"
                className="form-control"
                placeholder="Default: 50"
                value={specs.performanceScore}
                onChange={(e) => onSpecChange('performanceScore', e.target.value)}
                disabled={disabled}
              />
            </div>
          </>
        )}

        {/* PSU */}
        {category === 'PSU' && (
          <div className="col-md-6">
            <label htmlFor="specWattage" className="form-label small fw-medium">
              Output Wattage (W) <span className="text-danger">*</span>
            </label>
            <input
              id="specWattage"
              type="number"
              min="300"
              step="10"
              className="form-control"
              placeholder="Minimum 300W (e.g. 650)"
              value={specs.wattage}
              onChange={(e) => onSpecChange('wattage', e.target.value)}
              disabled={disabled}
              required
            />
          </div>
        )}

        {/* Storage */}
        {category === 'Storage' && (
          <div className="col-md-6">
            <label htmlFor="specCapacityGB" className="form-label small fw-medium">
              Capacity (GB) <span className="text-secondary fw-normal">(Optional)</span>
            </label>
            <input
              id="specCapacityGB"
              type="number"
              min="1"
              step="1"
              className="form-control"
              placeholder="e.g. 1000"
              value={specs.capacityGB}
              onChange={(e) => onSpecChange('capacityGB', e.target.value)}
              disabled={disabled}
            />
            <div className="form-text">
              Storage has no mandatory technical compatibility requirements.
            </div>
          </div>
        )}
      </div>

      <datalist id="rmSpecSockets">
        {COMMON_SOCKETS.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>
    </div>
  );
}
