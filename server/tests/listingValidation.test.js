import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateListingSpecs } from '../src/services/listingService.js';

describe('Category-aware listing specification validation', () => {
  const valid = (category, specs) => validateListingSpecs({ category, specs });
  it('requires CPU socket and positive TDP', () => {
    assert.throws(() => valid('CPU', { tdpWatts: 65 }), /socket/);
    assert.throws(() => valid('CPU', { socket: 'AM5', tdpWatts: 0 }), /tdpWatts/);
    assert.equal(valid('cpu', { socket: 'AM5', tdpWatts: 65 }), true);
  });
  it('requires motherboard socket and DDR4/DDR5', () => {
    assert.throws(() => valid('Motherboard', { memoryType: 'DDR5' }), /socket/);
    assert.throws(() => valid('Motherboard', { socket: 'AM5', memoryType: 'N/A' }), /memoryType/);
    assert.equal(valid('motherboard', { socket: 'AM5', memoryType: 'DDR5' }), true);
  });
  it('requires RAM memory generation', () => {
    assert.throws(() => valid('RAM', { memoryType: 'GDDR6' }), /memoryType/);
    assert.equal(valid('ram', { memoryType: 'DDR4' }), true);
  });
  it('requires positive GPU TDP and PSU wattage of at least 300', () => {
    assert.throws(() => valid('GPU', { tdpWatts: 0 }), /tdpWatts/);
    assert.equal(valid('GPU', { tdpWatts: 200 }), true);
    assert.throws(() => valid('PSU', { wattage: 299 }), /wattage/);
    assert.equal(valid('PSU', { wattage: 300 }), true);
  });
  it('does not invent mandatory storage specifications', () => {
    assert.equal(valid('Storage', {}), true);
  });
});
