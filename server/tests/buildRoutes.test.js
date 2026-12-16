import 'dotenv/config';
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Listing from '../src/models/Listing.js';
import SavedBuild from '../src/models/SavedBuild.js';

process.env.NODE_ENV = 'test';
const TEST_JWT_SECRET = 'rigmarket_build_api_test_secret_12345';
process.env.JWT_SECRET = TEST_JWT_SECRET;

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/rigmarket_test';

let server;
let baseUrl;
let buyerA;
let buyerB;
let seller;
let buyerAToken;
let buyerBToken;

let cpuAm5;
let cpuAm4;
let moboAm5;
let ramDdr5;
let gpu;
let psu;
let storage;
let soldGpu;
let removedRam;
let reservedPsu;

const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, TEST_JWT_SECRET, {
    expiresIn: '1h'
  });

const jsonRequest = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json();
  return { status: res.status, data };
};

before(async () => {
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const app = createApp();

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Listing.deleteMany({}),
    SavedBuild.deleteMany({})
  ]);

  [buyerA, buyerB, seller] = await User.create([
    {
      fullName: 'Buyer Alpha',
      email: 'buyera@rigmarket.pk',
      passwordHash: '$2b$10$hashA',
      role: 'buyer',
      phone: '0300-1111111',
      city: 'Islamabad'
    },
    {
      fullName: 'Buyer Beta',
      email: 'buyerb@rigmarket.pk',
      passwordHash: '$2b$10$hashB',
      role: 'buyer',
      phone: '0300-2222222',
      city: 'Rawalpindi'
    },
    {
      fullName: 'Hardware Seller',
      email: 'seller@rigmarket.pk',
      passwordHash: '$2b$10$hashS',
      role: 'seller',
      phone: '0300-9999999',
      city: 'Islamabad'
    }
  ]);

  buyerAToken = signToken(buyerA);
  buyerBToken = signToken(buyerB);

  [
    cpuAm5,
    cpuAm4,
    moboAm5,
    ramDdr5,
    gpu,
    psu,
    storage,
    soldGpu,
    removedRam,
    reservedPsu
  ] = await Listing.create([
    {
      sellerId: seller._id,
      title: 'AMD Ryzen 7 7700',
      category: 'CPU',
      brand: 'AMD',
      condition: 'Used - Good',
      price: 68000,
      description: 'Clean AM5 chip.',
      specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'AMD Ryzen 5 5600',
      category: 'CPU',
      brand: 'AMD',
      condition: 'Used - Good',
      price: 30000,
      description: 'Clean AM4 chip.',
      specs: { socket: 'AM4', tdpWatts: 65, performanceScore: 68 },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'MSI PRO B650-S WIFI',
      category: 'Motherboard',
      brand: 'MSI',
      condition: 'Like New',
      price: 46000,
      description: 'Complete box.',
      specs: { socket: 'AM5', memoryType: 'DDR5' },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'Lexar Thor 32GB DDR5',
      category: 'RAM',
      brand: 'Lexar',
      condition: 'Like New',
      price: 29000,
      description: '6000MHz CL36 kit.',
      specs: { memoryType: 'DDR5', capacityGB: 32 },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'Zotac RTX 5060 Ti 16GB',
      category: 'GPU',
      brand: 'Zotac',
      condition: 'Like New',
      price: 155000,
      description: 'Mint card.',
      specs: {
        memoryType: 'GDDR6',
        capacityGB: 16,
        tdpWatts: 180,
        performanceScore: 86
      },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'Corsair RM750e 750W',
      category: 'PSU',
      brand: 'Corsair',
      condition: 'Used - Good',
      price: 26000,
      description: '80+ Gold modular.',
      specs: { wattage: 750 },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'Kingston NV2 1TB',
      category: 'Storage',
      brand: 'Kingston',
      condition: 'Used - Good',
      price: 17000,
      description: 'Gen4 NVMe SSD.',
      specs: { capacityGB: 1000 },
      status: 'available'
    },
    {
      sellerId: seller._id,
      title: 'Sold RTX 3070',
      category: 'GPU',
      brand: 'MSI',
      condition: 'Used - Fair',
      price: 85000,
      description: 'Already sold.',
      specs: { memoryType: 'GDDR6', tdpWatts: 220, performanceScore: 76 },
      status: 'sold'
    },
    {
      sellerId: seller._id,
      title: 'Removed RAM Kit',
      category: 'RAM',
      brand: 'Corsair',
      condition: 'Used - Good',
      price: 18000,
      description: 'Removed listing.',
      specs: { memoryType: 'DDR5', capacityGB: 16 },
      status: 'removed'
    },
    {
      sellerId: seller._id,
      title: 'Reserved 650W PSU',
      category: 'PSU',
      brand: 'XPG',
      condition: 'Used - Good',
      price: 19000,
      description: 'Reserved via accepted offer.',
      specs: { wattage: 650 },
      status: 'reserved'
    }
  ]);
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('POST /api/builds/validate', () => {
  it('validates a complete 6-part compatible build publicly and returns 200 OK', async () => {
    const ids = [cpuAm5, moboAm5, ramDdr5, gpu, psu, storage].map((p) =>
      p._id.toString()
    );
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: { listingIds: ids }
    });

    assert.equal(status, 200);
    assert.equal(data.parts.length, 6);
    assert.equal(data.totalPrice, 68000 + 46000 + 29000 + 155000 + 26000 + 17000);
    assert.equal(data.compatibilityReport.isCompatible, true);
    assert.equal(data.compatibilityReport.estimatedWattage, 345);
    assert.equal(data.compatibilityReport.recommendedPsuWatts, 450);
    assert.equal(data.compatibilityReport.bottleneckStatus, 'Balanced');
    assert.deepEqual(data.compatibilityReport.issues, []);
    assert.deepEqual(data.compatibilityReport.warnings, []);
    // Populates public seller info without leaking phone or passwordHash
    assert.equal(data.parts[0].sellerId.fullName, 'Hardware Seller');
    assert.equal(data.parts[0].sellerId.city, 'Islamabad');
    assert.equal(data.parts[0].sellerId.phone, undefined);
    assert.equal(data.parts[0].sellerId.passwordHash, undefined);
  });

  it('returns 200 OK with isCompatible: false when hardware conflicts exist', async () => {
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: { listingIds: [cpuAm4._id.toString(), moboAm5._id.toString()] }
    });

    assert.equal(status, 200);
    assert.equal(data.compatibilityReport.isCompatible, false);
    assert.equal(data.compatibilityReport.issues.length, 1);
    assert.match(data.compatibilityReport.issues[0], /AM4.*AM5/);
  });

  it('validates a partial build (CPU + Motherboard + RAM) with Incomplete Build and PSU warning', async () => {
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: {
        listingIds: [
          cpuAm5._id.toString(),
          moboAm5._id.toString(),
          ramDdr5._id.toString()
        ]
      }
    });

    assert.equal(status, 200);
    assert.equal(data.totalPrice, 68000 + 46000 + 29000);
    assert.equal(data.compatibilityReport.isCompatible, true);
    assert.equal(data.compatibilityReport.bottleneckStatus, 'Incomplete Build');
    assert.ok(
      data.compatibilityReport.warnings.some((w) => /450W/.test(w))
    );
  });

  it('returns 404 when one or more listings do not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: { listingIds: [cpuAm5._id.toString(), missingId] }
    });

    assert.equal(status, 404);
    assert.equal(data.success, false);
  });

  it('returns 400 for invalid ObjectIds (including 12-char non-hex strings)', async () => {
    for (const badId of ['not-an-id', '123456789012']) {
      const { status, data } = await jsonRequest('/api/builds/validate', {
        method: 'POST',
        body: { listingIds: [cpuAm5._id.toString(), badId] }
      });
      assert.equal(status, 400);
      assert.equal(data.success, false);
    }
  });

  it('returns 400 for duplicate listing IDs', async () => {
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: { listingIds: [cpuAm5._id.toString(), cpuAm5._id.toString()] }
    });

    assert.equal(status, 400);
    assert.equal(data.success, false);
    assert.match(data.message, /Duplicate listing IDs/i);
  });

  it('returns 400 for duplicate hardware categories (two CPUs)', async () => {
    const { status, data } = await jsonRequest('/api/builds/validate', {
      method: 'POST',
      body: { listingIds: [cpuAm5._id.toString(), cpuAm4._id.toString()] }
    });

    assert.equal(status, 400);
    assert.equal(data.success, false);
    assert.ok(data.errors.some((e) => /Duplicate category.*CPU/i.test(e)));
  });

  it('returns 400 for non-array or fewer than 2 IDs', async () => {
    for (const listingIds of [null, 'abc', [cpuAm5._id.toString()]]) {
      const { status, data } = await jsonRequest('/api/builds/validate', {
        method: 'POST',
        body: { listingIds }
      });
      assert.equal(status, 400);
      assert.equal(data.success, false);
    }
  });

  it('returns 409 Conflict for sold, removed, or reserved listings', async () => {
    const unavailableCases = [
      { listing: soldGpu, expectedStatus: 'sold' },
      { listing: removedRam, expectedStatus: 'removed' },
      { listing: reservedPsu, expectedStatus: 'reserved' }
    ];

    for (const { listing, expectedStatus } of unavailableCases) {
      const { status, data } = await jsonRequest('/api/builds/validate', {
        method: 'POST',
        body: { listingIds: [cpuAm5._id.toString(), listing._id.toString()] }
      });

      assert.equal(status, 409);
      assert.equal(data.success, false);
      assert.ok(
        data.errors.some((e) => e.includes(expectedStatus)),
        `Expected error mentioning ${expectedStatus}`
      );
    }
  });
});

describe('Protected Saved Build Endpoints (POST, GET /my, GET /:id, DELETE /:id)', () => {
  it('returns 401 for unauthenticated access to all protected build endpoints', async () => {
    const dummyId = new mongoose.Types.ObjectId().toString();

    const postRes = await jsonRequest('/api/builds', {
      method: 'POST',
      body: {
        buildName: 'Unauth Rig',
        listingIds: [cpuAm5._id.toString(), moboAm5._id.toString()]
      }
    });
    assert.equal(postRes.status, 401);

    const myRes = await jsonRequest('/api/builds/my');
    assert.equal(myRes.status, 401);

    const getRes = await jsonRequest(`/api/builds/${dummyId}`);
    assert.equal(getRes.status, 401);

    const delRes = await jsonRequest(`/api/builds/${dummyId}`, {
      method: 'DELETE'
    });
    assert.equal(delRes.status, 401);
  });

  it('saves a build (201), lists only owner builds (/my), retrieves populated snapshot (/:id), and deletes (/:id)', async () => {
    // 1. Buyer A saves a build
    const createA = await jsonRequest('/api/builds', {
      method: 'POST',
      token: buyerAToken,
      body: {
        buildName: 'AM5 1440p Gaming Rig',
        listingIds: [
          cpuAm5._id.toString(),
          moboAm5._id.toString(),
          gpu._id.toString(),
          psu._id.toString()
        ]
      }
    });

    assert.equal(createA.status, 201);
    const buildA = createA.data.savedBuild;
    assert.equal(buildA.buildName, 'AM5 1440p Gaming Rig');
    assert.equal(buildA.totalPrice, 68000 + 46000 + 155000 + 26000);
    assert.equal(buildA.compatibilityReport.isCompatible, true);
    assert.equal(buildA.compatibilityReport.bottleneckStatus, 'Balanced');

    // 2. Buyer B saves a separate build
    const createB = await jsonRequest('/api/builds', {
      method: 'POST',
      token: buyerBToken,
      body: {
        buildName: 'Starter Combo',
        listingIds: [cpuAm5._id.toString(), moboAm5._id.toString()]
      }
    });
    assert.equal(createB.status, 201);

    // 3. GET /api/builds/my returns only Buyer A's build
    const myA = await jsonRequest('/api/builds/my', { token: buyerAToken });
    assert.equal(myA.status, 200);
    assert.equal(myA.data.builds.length, 1);
    assert.equal(myA.data.builds[0]._id, buildA._id);

    // 4. Modify underlying listing price & status after saving to verify snapshot immutability
    await Listing.findByIdAndUpdate(gpu._id, { price: 199000, status: 'sold' });

    const getA = await jsonRequest(`/api/builds/${buildA._id}`, {
      token: buyerAToken
    });
    assert.equal(getA.status, 200);
    assert.equal(getA.data.savedBuild.listingIds.length, 4);
    assert.equal(getA.data.savedBuild.listingIds[0].title, 'AMD Ryzen 7 7700');
    // Stored snapshot is preserved, not recalculated
    assert.equal(
      getA.data.savedBuild.totalPrice,
      68000 + 46000 + 155000 + 26000
    );
    assert.equal(getA.data.savedBuild.compatibilityReport.isCompatible, true);

    // 5. Buyer B gets 403 on Buyer A's build (GET & DELETE)
    const forbiddenGet = await jsonRequest(`/api/builds/${buildA._id}`, {
      token: buyerBToken
    });
    assert.equal(forbiddenGet.status, 403);
    assert.equal(forbiddenGet.data.success, false);

    const forbiddenDelete = await jsonRequest(`/api/builds/${buildA._id}`, {
      method: 'DELETE',
      token: buyerBToken
    });
    assert.equal(forbiddenDelete.status, 403);
    assert.equal(forbiddenDelete.data.success, false);

    // 6. Buyer A deletes their own build
    const deleteA = await jsonRequest(`/api/builds/${buildA._id}`, {
      method: 'DELETE',
      token: buyerAToken
    });
    assert.equal(deleteA.status, 200);
    assert.equal(deleteA.data.message, 'Saved build removed');

    // 7. Deleted build now returns 404
    const afterDelete = await jsonRequest(`/api/builds/${buildA._id}`, {
      token: buyerAToken
    });
    assert.equal(afterDelete.status, 404);
  });

  it('rejects saving build with missing buildName (400) or reserved listing (409)', async () => {
    const badNameRes = await jsonRequest('/api/builds', {
      method: 'POST',
      token: buyerAToken,
      body: {
        buildName: '   ',
        listingIds: [cpuAm5._id.toString(), moboAm5._id.toString()]
      }
    });
    assert.equal(badNameRes.status, 400);

    const reservedRes = await jsonRequest('/api/builds', {
      method: 'POST',
      token: buyerAToken,
      body: {
        buildName: 'Reserved Part Build',
        listingIds: [cpuAm5._id.toString(), reservedPsu._id.toString()]
      }
    });
    assert.equal(reservedRes.status, 409);
  });

  it('returns 400 for malformed :id and 404 for nonexistent :id on GET/DELETE', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const badGet = await jsonRequest('/api/builds/invalid-id', {
      token: buyerAToken
    });
    assert.equal(badGet.status, 400);

    const missingGet = await jsonRequest(`/api/builds/${missingId}`, {
      token: buyerAToken
    });
    assert.equal(missingGet.status, 404);

    const missingDel = await jsonRequest(`/api/builds/${missingId}`, {
      method: 'DELETE',
      token: buyerAToken
    });
    assert.equal(missingDel.status, 404);
  });
});
