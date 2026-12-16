export const VALID_CATEGORIES = Object.freeze([
  'CPU',
  'GPU',
  'Motherboard',
  'RAM',
  'PSU',
  'Storage'
]);

export const ALLOWED_MEMORY_TYPES = Object.freeze([
  'DDR4',
  'DDR5',
  'GDDR6',
  'GDDR6X',
  'N/A'
]);

export const SYSTEM_MEMORY_TYPES = Object.freeze(['DDR4', 'DDR5']);

export const BOTTLENECK_STATUSES = Object.freeze([
  'Balanced',
  'Minor CPU Bottleneck',
  'Severe CPU Bottleneck',
  'Minor GPU Bottleneck',
  'Severe GPU Bottleneck',
  'Incomplete Build'
]);

export const MIN_BUILD_LISTINGS = 2;
export const MAX_BUILD_LISTINGS = 6;
export const BASE_SYSTEM_OVERHEAD_WATTS = 100;
export const PSU_HEADROOM_MULTIPLIER = 1.25;
export const MIN_RECOMMENDED_PSU_WATTS = 450;

export class CompatibilityInputError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.name = 'CompatibilityInputError';
    this.statusCode = 400;
    this.isOperational = true;
    this.errors = Array.isArray(errors) ? errors : [errors];
  }
}

const isPlainObjectLike = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const normalizeText = (value) =>
  typeof value === 'string' ? value.trim().toUpperCase() : '';

const validateSpecFields = (specs, categoryLabel, validationErrors) => {
  if (specs === undefined) {
    return;
  }

  if (!isPlainObjectLike(specs)) {
    validationErrors.push(`${categoryLabel}: specs must be an object`);
    return;
  }

  const {
    socket,
    memoryType,
    capacityGB,
    tdpWatts,
    wattage,
    performanceScore
  } = specs;

  if (socket !== undefined && typeof socket !== 'string') {
    validationErrors.push(`${categoryLabel}: specs.socket must be a string`);
  }

  if (memoryType !== undefined) {
    if (typeof memoryType !== 'string') {
      validationErrors.push(`${categoryLabel}: specs.memoryType must be a string`);
    } else {
      const normalizedMemory = memoryType.trim().toUpperCase();
      if (
        normalizedMemory !== '' &&
        !ALLOWED_MEMORY_TYPES.includes(normalizedMemory)
      ) {
        validationErrors.push(
          `${categoryLabel}: specs.memoryType '${memoryType}' is not supported`
        );
      }
    }
  }

  if (
    capacityGB !== undefined &&
    (typeof capacityGB !== 'number' || !Number.isFinite(capacityGB) || capacityGB < 1)
  ) {
    validationErrors.push(`${categoryLabel}: specs.capacityGB must be a number >= 1`);
  }

  if (
    tdpWatts !== undefined &&
    (typeof tdpWatts !== 'number' || !Number.isFinite(tdpWatts) || tdpWatts < 0)
  ) {
    validationErrors.push(`${categoryLabel}: specs.tdpWatts must be a non-negative number`);
  }

  if (
    wattage !== undefined &&
    (typeof wattage !== 'number' || !Number.isFinite(wattage) || wattage < 0)
  ) {
    validationErrors.push(`${categoryLabel}: specs.wattage must be a non-negative number`);
  }

  if (
    performanceScore !== undefined &&
    (typeof performanceScore !== 'number' ||
      !Number.isFinite(performanceScore) ||
      performanceScore < 1 ||
      performanceScore > 100)
  ) {
    validationErrors.push(
      `${categoryLabel}: specs.performanceScore must be a number between 1 and 100`
    );
  }
};

const validateAndIndexListings = (listings) => {
  if (!Array.isArray(listings)) {
    throw new CompatibilityInputError('Invalid build input', [
      'listings must be an array of hardware listing objects'
    ]);
  }

  if (
    listings.length < MIN_BUILD_LISTINGS ||
    listings.length > MAX_BUILD_LISTINGS
  ) {
    throw new CompatibilityInputError('Invalid build input', [
      `A build must contain between ${MIN_BUILD_LISTINGS} and ${MAX_BUILD_LISTINGS} listings`
    ]);
  }

  const validationErrors = [];
  const partsByCategory = {};

  listings.forEach((item, index) => {
    const label = `Listing[${index}]`;

    if (!isPlainObjectLike(item)) {
      validationErrors.push(`${label}: must be a valid listing object`);
      return;
    }

    if (typeof item.category !== 'string' || !VALID_CATEGORIES.includes(item.category)) {
      validationErrors.push(
        `${label}: invalid or missing category '${String(item.category)}'`
      );
      return;
    }

    if (partsByCategory[item.category]) {
      validationErrors.push(
        `Duplicate category: at most one ${item.category} listing is allowed per build`
      );
      return;
    }

    validateSpecFields(item.specs, `${label} (${item.category})`, validationErrors);
    partsByCategory[item.category] = item;
  });

  if (validationErrors.length > 0) {
    throw new CompatibilityInputError('Invalid build input', validationErrors);
  }

  return partsByCategory;
};

// Rule 1: CPU-Motherboard Socket Match
const evaluateSocketCompatibility = (cpu, motherboard, issues) => {
  if (!cpu || !motherboard) {
    return;
  }

  const cpuSocket = normalizeText(cpu.specs?.socket);
  const moboSocket = normalizeText(motherboard.specs?.socket);

  if (!cpuSocket || !moboSocket) {
    issues.push(
      `Missing socket specification: cannot verify CPU-Motherboard compatibility (CPU: ${cpuSocket || 'missing'}, Motherboard: ${moboSocket || 'missing'})`
    );
    return;
  }

  if (cpuSocket !== moboSocket) {
    issues.push(
      `Socket mismatch: CPU uses ${cpuSocket} while Motherboard requires ${moboSocket}`
    );
  }
};

// Rule 2: RAM-Motherboard Memory Generation Match
const evaluateMemoryCompatibility = (ram, motherboard, issues) => {
  if (!ram || !motherboard) {
    return;
  }

  const ramMemory = normalizeText(ram.specs?.memoryType);
  const moboMemory = normalizeText(motherboard.specs?.memoryType);

  const isRamMissing = !ramMemory || ramMemory === 'N/A';
  const isMoboMissing = !moboMemory || moboMemory === 'N/A';

  if (isRamMissing || isMoboMissing) {
    issues.push(
      `Missing memory type specification: cannot verify RAM-Motherboard compatibility (RAM: ${isRamMissing ? 'missing' : ramMemory}, Motherboard: ${isMoboMissing ? 'missing' : moboMemory})`
    );
    return;
  }

  if (
    !SYSTEM_MEMORY_TYPES.includes(ramMemory) ||
    !SYSTEM_MEMORY_TYPES.includes(moboMemory)
  ) {
    issues.push(
      `Invalid memory type specification: RAM uses ${ramMemory} and Motherboard uses ${moboMemory}; expected DDR4 or DDR5`
    );
    return;
  }

  if (ramMemory !== moboMemory) {
    issues.push(
      `Memory type mismatch: RAM uses ${ramMemory} while Motherboard requires ${moboMemory}`
    );
  }
};

// Rule 3: Power Supply Wattage & Headroom
const evaluatePowerSupply = (cpu, gpu, psu, issues, warnings) => {
  let cpuTdp = 0;
  let gpuTdp = 0;

  if (!cpu && !gpu) {
    warnings.push(
      'Estimated wattage is partial because both CPU and GPU are omitted (base 100W overhead only)'
    );
  } else if (!gpu) {
    warnings.push('Estimated wattage is partial because GPU is omitted');
  } else if (!cpu) {
    warnings.push('Estimated wattage is partial because CPU is omitted');
  }

  if (cpu) {
    const rawCpuTdp = cpu.specs?.tdpWatts;
    if (typeof rawCpuTdp === 'number' && rawCpuTdp > 0) {
      cpuTdp = rawCpuTdp;
    } else {
      warnings.push(
        'CPU TDP specification is missing or 0W; wattage estimate may understate actual power draw'
      );
    }
  }

  if (gpu) {
    const rawGpuTdp = gpu.specs?.tdpWatts;
    if (typeof rawGpuTdp === 'number' && rawGpuTdp > 0) {
      gpuTdp = rawGpuTdp;
    } else {
      warnings.push(
        'GPU TDP specification is missing or 0W; wattage estimate may understate actual power draw'
      );
    }
  }

  const estimatedWattage = cpuTdp + gpuTdp + BASE_SYSTEM_OVERHEAD_WATTS;
  const recommendedPsuWatts = Math.max(
    MIN_RECOMMENDED_PSU_WATTS,
    Math.ceil(estimatedWattage * PSU_HEADROOM_MULTIPLIER)
  );

  if (!psu) {
    warnings.push(
      `No PSU selected; recommended minimum PSU is ${recommendedPsuWatts}W`
    );
    return { estimatedWattage, recommendedPsuWatts };
  }

  const psuWattage = psu.specs?.wattage;

  if (typeof psuWattage !== 'number' || psuWattage <= 0) {
    issues.push(
      `Missing PSU wattage specification: cannot verify power delivery against estimated ${estimatedWattage}W draw (recommended minimum ${recommendedPsuWatts}W)`
    );
    return { estimatedWattage, recommendedPsuWatts };
  }

  if (psuWattage < estimatedWattage) {
    issues.push(
      `Insufficient PSU wattage: selected PSU (${psuWattage}W) is below estimated system power draw (${estimatedWattage}W; recommended minimum ${recommendedPsuWatts}W)`
    );
  } else if (psuWattage < recommendedPsuWatts) {
    warnings.push(
      `Tight PSU headroom: selected PSU (${psuWattage}W) meets estimated ${estimatedWattage}W draw but is below the recommended ${recommendedPsuWatts}W`
    );
  }

  return { estimatedWattage, recommendedPsuWatts };
};

// Rule 4: CPU-GPU Bottleneck Estimation
const evaluateBottleneck = (cpu, gpu, warnings) => {
  if (!cpu || !gpu) {
    return 'Incomplete Build';
  }

  const cpuScore = cpu.specs?.performanceScore;
  const gpuScore = gpu.specs?.performanceScore;

  if (typeof cpuScore !== 'number' || typeof gpuScore !== 'number') {
    warnings.push(
      'Missing performanceScore specification for CPU or GPU; bottleneck status set to Incomplete Build'
    );
    return 'Incomplete Build';
  }

  const difference = Math.abs(cpuScore - gpuScore);

  if (difference <= 15) {
    return 'Balanced';
  }

  if (difference <= 30) {
    return cpuScore < gpuScore ? 'Minor CPU Bottleneck' : 'Minor GPU Bottleneck';
  }

  return cpuScore < gpuScore ? 'Severe CPU Bottleneck' : 'Severe GPU Bottleneck';
};

export const evaluateBuildCompatibility = (listings) => {
  const parts = validateAndIndexListings(listings);
  const { CPU: cpu, GPU: gpu, Motherboard: motherboard, RAM: ram, PSU: psu } = parts;

  const issues = [];
  const warnings = [];

  evaluateSocketCompatibility(cpu, motherboard, issues);
  evaluateMemoryCompatibility(ram, motherboard, issues);
  const { estimatedWattage, recommendedPsuWatts } = evaluatePowerSupply(
    cpu,
    gpu,
    psu,
    issues,
    warnings
  );
  const bottleneckStatus = evaluateBottleneck(cpu, gpu, warnings);

  return {
    isCompatible: issues.length === 0,
    estimatedWattage,
    recommendedPsuWatts,
    bottleneckStatus,
    issues,
    warnings
  };
};

export default evaluateBuildCompatibility;
