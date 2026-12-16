import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    BOTTLENECK_STATUSES,
    CompatibilityInputError,
    evaluateBuildCompatibility
} from '../src/services/compatibilityEngine.js';

const makeCPU = (specs = {}) => ({
    _id: 'cpu-1',
    title: 'AMD Ryzen 7 7700',
    category: 'CPU',
    specs: {
        socket: 'AM5',
        tdpWatts: 65,
        performanceScore: 84,
        ...specs
    }
});

const makeMotherboard = (specs = {}) => ({
    _id: 'mobo-1',
    title: 'MSI PRO B650-S WIFI',
    category: 'Motherboard',
    specs: {
        socket: 'AM5',
        memoryType: 'DDR5',
        ...specs
    }
});

const makeRAM = (specs = {}) => ({
    _id: 'ram-1',
    title: 'Lexar Thor 32GB DDR5',
    category: 'RAM',
    specs: {
        memoryType: 'DDR5',
        capacityGB: 32,
        ...specs
    }
});

const makeGPU = (specs = {}) => ({
    _id: 'gpu-1',
    title: 'Zotac RTX 5060 Ti 16GB',
    category: 'GPU',
    specs: {
        memoryType: 'GDDR6',
        capacityGB: 16,
        tdpWatts: 180,
        performanceScore: 85,
        ...specs
    }
});

const makePSU = (specs = {}) => ({
    _id: 'psu-1',
    title: 'Corsair RM750e 750W',
    category: 'PSU',
    specs: {
        wattage: 750,
        ...specs
    }
});

const makeStorage = (specs = {}) => ({
    _id: 'storage-1',
    title: 'Kingston NV2 1TB NVMe',
    category: 'Storage',
    specs: {
        capacityGB: 1000,
        ...specs
    }
});

describe('Compatibility Engine — Rule 1: CPU-Motherboard Socket', () => {
    it('marks matching sockets (case-insensitive) as compatible', () => {
        const report = evaluateBuildCompatibility([
            makeCPU({ socket: 'am5' }),
            makeMotherboard({ socket: ' AM5 ' }),
            makeRAM(),
            makeGPU(),
            makePSU()
        ]);

        assert.equal(report.isCompatible, true);
        assert.deepEqual(report.issues, []);
        assert.deepEqual(report.warnings, []);
    });

    it('flags mismatching sockets as incompatible with both sockets in issue', () => {
        const report = evaluateBuildCompatibility([
            makeCPU({ socket: 'AM4' }),
            makeMotherboard({ socket: 'AM5' }),
            makePSU({ wattage: 650 })
        ]);

        assert.equal(report.isCompatible, false);
        assert.equal(report.issues.length, 1);
        assert.match(report.issues[0], /AM4/);
        assert.match(report.issues[0], /AM5/);
    });
});

describe('Compatibility Engine — Rule 2: RAM-Motherboard Memory Type', () => {
    it('marks matching memory generations as compatible and ignores GPU GDDR6X', () => {
        const report = evaluateBuildCompatibility([
            makeCPU(),
            makeMotherboard({ memoryType: 'DDR5' }),
            makeRAM({ memoryType: 'DDR5' }),
            makeGPU({ memoryType: 'GDDR6X' }),
            makePSU(),
            makeStorage()
        ]);

        assert.equal(report.isCompatible, true);
        assert.deepEqual(report.issues, []);
        assert.deepEqual(report.warnings, []);
    });

    it('flags mismatching RAM and Motherboard memory generations as incompatible', () => {
        const report = evaluateBuildCompatibility([
            makeMotherboard({ memoryType: 'DDR5' }),
            makeRAM({ memoryType: 'DDR4' })
        ]);

        assert.equal(report.isCompatible, false);
        assert.equal(report.issues.length, 1);
        assert.match(report.issues[0], /DDR4/);
        assert.match(report.issues[0], /DDR5/);
    });
});

describe('Compatibility Engine — Rule 3: Power Supply Wattage & Headroom', () => {
    it('marks PSU below estimated system wattage as critical incompatibility', () => {
        // 125W CPU + 320W GPU + 100W = 545W estimated; recommended = ceil(545 * 1.25) = 682W
        const report = evaluateBuildCompatibility([
            makeCPU({ tdpWatts: 125 }),
            makeGPU({ tdpWatts: 320 }),
            makePSU({ wattage: 500 })
        ]);

        assert.equal(report.estimatedWattage, 545);
        assert.equal(report.recommendedPsuWatts, 682);
        assert.equal(report.isCompatible, false);
        assert.equal(report.issues.length, 1);
        assert.match(report.issues[0], /500W/);
        assert.match(report.issues[0], /545W/);
    });

    it('adds non-blocking warning when PSU >= estimatedWattage but < recommendedPsuWatts', () => {
        // 125W CPU + 320W GPU + 100W = 545W estimated; recommended = 682W; PSU = 600W
        const report = evaluateBuildCompatibility([
            makeCPU({ tdpWatts: 125 }),
            makeGPU({ tdpWatts: 320 }),
            makePSU({ wattage: 600 })
        ]);

        assert.equal(report.estimatedWattage, 545);
        assert.equal(report.recommendedPsuWatts, 682);
        assert.equal(report.isCompatible, true);
        assert.deepEqual(report.issues, []);
        assert.equal(report.warnings.length, 1);
        assert.match(report.warnings[0], /600W/);
        assert.match(report.warnings[0], /682W/);
    });

    it('produces no PSU warning when PSU >= recommendedPsuWatts', () => {
        // 125W + 320W + 100W = 545W; recommended = 682W; exact boundary 682W
        const report = evaluateBuildCompatibility([
            makeCPU({ tdpWatts: 125 }),
            makeGPU({ tdpWatts: 320 }),
            makePSU({ wattage: 682 })
        ]);

        assert.equal(report.isCompatible, true);
        assert.deepEqual(report.issues, []);
        assert.deepEqual(report.warnings, []);
    });

    it('adds warning with minimum 450W floor when PSU is missing on low-wattage build', () => {
        // 65W CPU + 180W GPU + 100W = 345W; ceil(345 * 1.25) = 432 -> floor 450W
        const report = evaluateBuildCompatibility([
            makeCPU({ tdpWatts: 65 }),
            makeGPU({ tdpWatts: 180 })
        ]);

        assert.equal(report.estimatedWattage, 345);
        assert.equal(report.recommendedPsuWatts, 450);
        assert.equal(report.isCompatible, true);
        assert.deepEqual(report.issues, []);
        assert.equal(report.warnings.length, 1);
        assert.match(report.warnings[0], /450W/);
    });
});

describe('Compatibility Engine — Partial Builds', () => {
    it('handles partial build without GPU (CPU + Motherboard + RAM)', () => {
        const report = evaluateBuildCompatibility([
            makeCPU({ tdpWatts: 65 }),
            makeMotherboard(),
            makeRAM()
        ]);

        assert.equal(report.isCompatible, true);
        assert.equal(report.estimatedWattage, 165);
        assert.equal(report.recommendedPsuWatts, 450);
        assert.equal(report.bottleneckStatus, 'Incomplete Build');
        assert.deepEqual(report.issues, []);
        assert.ok(report.warnings.some((w) => /partial.*GPU/i.test(w)));
        assert.ok(report.warnings.some((w) => /No PSU selected.*450W/i.test(w)));
    });

    it('handles partial build without CPU (GPU + PSU)', () => {
        const report = evaluateBuildCompatibility([
            makeGPU({ tdpWatts: 250 }),
            makePSU({ wattage: 650 })
        ]);

        assert.equal(report.isCompatible, true);
        assert.equal(report.estimatedWattage, 350);
        assert.equal(report.recommendedPsuWatts, 450);
        assert.equal(report.bottleneckStatus, 'Incomplete Build');
        assert.deepEqual(report.issues, []);
        assert.ok(report.warnings.some((w) => /partial.*CPU/i.test(w)));
    });

    it('handles build missing both CPU and GPU (Motherboard + RAM + Storage)', () => {
        const report = evaluateBuildCompatibility([
            makeMotherboard(),
            makeRAM(),
            makeStorage()
        ]);

        assert.equal(report.isCompatible, true);
        assert.equal(report.estimatedWattage, 100);
        assert.equal(report.recommendedPsuWatts, 450);
        assert.equal(report.bottleneckStatus, 'Incomplete Build');
        assert.deepEqual(report.issues, []);
        assert.ok(report.warnings.some((w) => /both CPU and GPU/i.test(w)));
        assert.ok(report.warnings.some((w) => /No PSU selected.*450W/i.test(w)));
    });
});

describe('Compatibility Engine — Rule 4: CPU-GPU Bottleneck', () => {
    it('classifies difference <= 15 as Balanced (0 and 15 boundaries)', () => {
        const equalReport = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 80 }),
            makeGPU({ performanceScore: 80 }),
            makePSU()
        ]);
        assert.equal(equalReport.bottleneckStatus, 'Balanced');

        const boundaryReport = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 65 }),
            makeGPU({ performanceScore: 80 }),
            makePSU()
        ]);
        assert.equal(boundaryReport.bottleneckStatus, 'Balanced');
    });

    it('classifies lower CPU score with difference 16-30 as Minor CPU Bottleneck', () => {
        const lowerBoundary = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 64 }),
            makeGPU({ performanceScore: 80 }),
            makePSU()
        ]);
        assert.equal(lowerBoundary.bottleneckStatus, 'Minor CPU Bottleneck');

        const upperBoundary = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 50 }),
            makeGPU({ performanceScore: 80 }),
            makePSU()
        ]);
        assert.equal(upperBoundary.bottleneckStatus, 'Minor CPU Bottleneck');
    });

    it('classifies lower CPU score with difference > 30 as Severe CPU Bottleneck', () => {
        const report = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 45 }),
            makeGPU({ performanceScore: 85 }),
            makePSU()
        ]);
        assert.equal(report.bottleneckStatus, 'Severe CPU Bottleneck');
        assert.ok(BOTTLENECK_STATUSES.includes(report.bottleneckStatus));
    });

    it('classifies lower GPU score with difference 16-30 as Minor GPU Bottleneck', () => {
        const lowerBoundary = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 80 }),
            makeGPU({ performanceScore: 64 }),
            makePSU()
        ]);
        assert.equal(lowerBoundary.bottleneckStatus, 'Minor GPU Bottleneck');

        const upperBoundary = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 80 }),
            makeGPU({ performanceScore: 50 }),
            makePSU()
        ]);
        assert.equal(upperBoundary.bottleneckStatus, 'Minor GPU Bottleneck');
    });

    it('classifies lower GPU score with difference > 30 as Severe GPU Bottleneck', () => {
        const report = evaluateBuildCompatibility([
            makeCPU({ performanceScore: 90 }),
            makeGPU({ performanceScore: 50 }),
            makePSU()
        ]);
        assert.equal(report.bottleneckStatus, 'Severe GPU Bottleneck');
        assert.ok(BOTTLENECK_STATUSES.includes(report.bottleneckStatus));
    });
});

describe('Compatibility Engine — Input Validation & Malformed Specs', () => {
    it('rejects duplicate categories (e.g., two CPUs or two RAM kits)', () => {
        assert.throws(
            () => evaluateBuildCompatibility([makeCPU(), makeCPU()]),
            (err) =>
                err instanceof CompatibilityInputError &&
                err.statusCode === 400 &&
                err.errors.some((e) => /Duplicate category.*CPU/i.test(e))
        );

        assert.throws(
            () => evaluateBuildCompatibility([makeRAM(), makeRAM(), makeMotherboard()]),
            (err) =>
                err instanceof CompatibilityInputError &&
                err.errors.some((e) => /Duplicate category.*RAM/i.test(e))
        );
    });

    it('rejects non-array, fewer than 2 listings, more than 6 listings, and invalid listing objects', () => {
        for (const badInput of [null, undefined, {}, 'CPU', [makeCPU()]]) {
            assert.throws(
                () => evaluateBuildCompatibility(badInput),
                (err) => err instanceof CompatibilityInputError && err.statusCode === 400
            );
        }

        // 7 items exceeds max 6
        assert.throws(
            () =>
                evaluateBuildCompatibility([
                    makeCPU(),
                    makeGPU(),
                    makeMotherboard(),
                    makeRAM(),
                    makePSU(),
                    makeStorage(),
                    makeStorage()
                ]),
            (err) => err instanceof CompatibilityInputError && err.statusCode === 400
        );

        // Null element and unknown category
        assert.throws(
            () => evaluateBuildCompatibility([makeCPU(), null]),
            (err) => err instanceof CompatibilityInputError && err.statusCode === 400
        );

        assert.throws(
            () => evaluateBuildCompatibility([makeCPU(), { category: 'Monitor', specs: {} }]),
            (err) => err instanceof CompatibilityInputError && err.statusCode === 400
        );
    });

    it('rejects malformed specification types and out-of-range numeric values', () => {
        const malformedCases = [
            [makeCPU({ tdpWatts: -10 }), makeMotherboard()],
            [makeCPU({ tdpWatts: '65W' }), makeMotherboard()],
            [makeCPU({ performanceScore: 105 }), makeGPU()],
            [makeCPU({ performanceScore: 0 }), makeGPU()],
            [makePSU({ wattage: -500 }), makeCPU()],
            [makeRAM({ memoryType: 'DDR3' }), makeMotherboard()],
            [{ category: 'CPU', specs: 'AM5' }, makeMotherboard()],
            [{ category: 'CPU', specs: null }, makeMotherboard()]
        ];

        for (const build of malformedCases) {
            assert.throws(
                () => evaluateBuildCompatibility(build),
                (err) => err instanceof CompatibilityInputError && err.statusCode === 400
            );
        }
    });
});

describe('Compatibility Engine — Missing Specification Values', () => {
    it('detects missing socket, memoryType, TDP, PSU wattage, and performanceScore cleanly', () => {
        const report = evaluateBuildCompatibility([
            { category: 'CPU', specs: { socket: '' } },
            { category: 'Motherboard', specs: { socket: 'AM5', memoryType: 'N/A' } },
            { category: 'RAM', specs: { memoryType: 'DDR5' } },
            { category: 'GPU', specs: {} },
            { category: 'PSU', specs: {} }
        ]);

        assert.equal(report.isCompatible, false);
        assert.equal(report.estimatedWattage, 100);
        assert.equal(report.recommendedPsuWatts, 450);
        assert.equal(report.bottleneckStatus, 'Incomplete Build');

        // Critical issues: missing CPU socket, missing Mobo memoryType, missing PSU wattage
        assert.ok(report.issues.some((i) => /Missing socket specification/i.test(i)));
        assert.ok(report.issues.some((i) => /Missing memory type specification/i.test(i)));
        assert.ok(report.issues.some((i) => /Missing PSU wattage specification/i.test(i)));

        // Warnings: missing CPU TDP, missing GPU TDP, missing performanceScore
        assert.ok(report.warnings.some((w) => /CPU TDP specification is missing/i.test(w)));
        assert.ok(report.warnings.some((w) => /GPU TDP specification is missing/i.test(w)));
        assert.ok(report.warnings.some((w) => /Missing performanceScore/i.test(w)));
    });

    it('handles listings where specs object is omitted completely', () => {
        const report = evaluateBuildCompatibility([
            { category: 'CPU' },
            { category: 'Motherboard' }
        ]);

        assert.equal(report.isCompatible, false);
        assert.equal(report.bottleneckStatus, 'Incomplete Build');
        assert.ok(report.issues.some((i) => /Missing socket specification/i.test(i)));
        assert.ok(report.warnings.some((w) => /No PSU selected.*450W/i.test(w)));
    });
});
