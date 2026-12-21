import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app.js';
import {
  connectTestDB,
  clearTestCollections,
  teardownTestDB
} from '../src/config/testDb.js';
import User from '../src/models/User.js';
import Listing from '../src/models/Listing.js';
import SavedBuild from '../src/models/SavedBuild.js';
import Offer from '../src/models/Offer.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'rigmarket_e2e_journey_test_secret_12345';

let server;
let baseUrl;

// Shared state across the 7 sequential end-to-end user journey scenarios
const state = {
  sellerToken: '',
  buyer1Token: '',
  buyer1Id: '',
  buyer2Token: '',
  adminToken: '',
  cpuAm5Id: '',
  gpuId: '',
  moboAm5Id: '',
  ramDdr5Id: '',
  psu750Id: '',
  savedBuildId: '',
  offer1Id: '',
  offer2Id: '',
  fraudListingId: ''
};

const api = async (path, { method = 'GET', token, body } = {}) => {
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
  await connectTestDB();
  await clearTestCollections();
  await Promise.all([
    User.syncIndexes(),
    Listing.syncIndexes(),
    SavedBuild.syncIndexes(),
    Offer.syncIndexes()
  ]);

  // Pre-seed one admin account in test DB (public registration blocks role='admin')
  const adminHash = await bcrypt.hash('AdminTest@2026', 10);
  await User.create({
    fullName: 'E2E Admin',
    email: 'admin.e2e@rigmarket.test',
    passwordHash: adminHash,
    role: 'admin',
    phone: '0300-9000001',
    city: 'Islamabad',
    isActive: true
  });

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await teardownTestDB({ drop: true });
});

describe('RigMarket End-to-End Integration Journey (Scenarios 1–7)', () => {
  it('SCENARIO 1: Register seller -> Login -> Create CPU listing (plus failure checks)', async () => {
    // Register seller
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'E2E Hardware Seller',
        email: 'seller.e2e@rigmarket.test',
        password: 'SellerPass@2026',
        role: 'seller',
        phone: '0300-1111001',
        city: 'Islamabad'
      }
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'seller');
    assert.equal(reg.data.user.passwordHash, undefined);

    // Negative check: wrong password -> 401
    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller.e2e@rigmarket.test', password: 'WrongPassword' }
    });
    assert.equal(badLogin.status, 401);

    // Real login -> capture JWT
    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller.e2e@rigmarket.test', password: 'SellerPass@2026' }
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    state.sellerToken = login.data.token;

    // Negative check: CPU missing socket -> 400
    const badCpu = await api('/api/listings', {
      method: 'POST',
      token: state.sellerToken,
      body: {
        title: 'Broken CPU Listing',
        category: 'CPU',
        brand: 'AMD',
        condition: 'Used - Good',
        price: 50000,
        description: 'Missing socket field.',
        specs: { tdpWatts: 65 }
      }
    });
    assert.equal(badCpu.status, 400);

    // Create valid AM5 CPU listing
    const cpuRes = await api('/api/listings', {
      method: 'POST',
      token: state.sellerToken,
      body: {
        title: 'AMD Ryzen 7 7700 AM5',
        category: 'CPU',
        brand: 'AMD',
        condition: 'Like New',
        price: 68000,
        description: 'Clean 8-core AM5 processor with box.',
        specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 }
      }
    });
    assert.equal(cpuRes.status, 201);
    assert.equal(cpuRes.data.listing.status, 'available');
    assert.equal(cpuRes.data.listing.specs.socket, 'AM5');
    state.cpuAm5Id = cpuRes.data.listing._id;
  });

  it('SCENARIO 2: Register buyer -> Login -> Browse -> Filter -> Open listing details', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'E2E Buyer One',
        email: 'buyer1.e2e@rigmarket.test',
        password: 'BuyerPass@2026',
        role: 'buyer',
        phone: '0300-2222001',
        city: 'Rawalpindi'
      }
    });
    assert.equal(reg.status, 201);
    state.buyer1Id = reg.data.user._id;

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'buyer1.e2e@rigmarket.test', password: 'BuyerPass@2026' }
    });
    assert.equal(login.status, 200);
    state.buyer1Token = login.data.token;

    // Negative check: buyer cannot create a listing -> 403
    const forbiddenCreate = await api('/api/listings', {
      method: 'POST',
      token: state.buyer1Token,
      body: {
        title: 'Unauthorized Listing',
        category: 'Storage',
        brand: 'Kingston',
        condition: 'Used - Good',
        price: 15000,
        description: 'Should fail RBAC.',
        specs: {}
      }
    });
    assert.equal(forbiddenCreate.status, 403);

    // Browse & multi-parameter filter (category + city + socket + price + keyword)
    const filtered = await api(
      '/api/listings?category=CPU&city=Islamabad&socket=AM5&minPrice=50000&maxPrice=80000&keyword=Ryzen'
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.count, 1);
    assert.equal(filtered.data.listings[0]._id, state.cpuAm5Id);
    assert.equal(filtered.data.listings[0].sellerId.city, 'Islamabad');
    assert.equal(filtered.data.listings[0].sellerId.phone, undefined);

    // Negative check: minPrice > maxPrice -> 400
    assert.equal(
      (await api('/api/listings?minPrice=90000&maxPrice=50000')).status,
      400
    );

    // Open listing details
    const detail = await api(`/api/listings/${state.cpuAm5Id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.listing.title, 'AMD Ryzen 7 7700 AM5');
    assert.equal(detail.data.listing.sellerId.phone, undefined);
  });

  it('SCENARIO 3: Select CPU+GPU+Motherboard+RAM+PSU -> Validate -> Save build -> Open saved build', async () => {
    // Seller lists remaining 4 compatible parts
    const [gpu, mobo, ram, psu] = await Promise.all([
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'ASUS RTX 4070 Super 12GB',
          category: 'GPU',
          brand: 'ASUS',
          condition: 'Like New',
          price: 178000,
          description: '1440p card.',
          specs: { memoryType: 'GDDR6X', tdpWatts: 220, performanceScore: 88 }
        }
      }),
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'MSI PRO B650-S WIFI',
          category: 'Motherboard',
          brand: 'MSI',
          condition: 'Like New',
          price: 46500,
          description: 'AM5 DDR5 motherboard.',
          specs: { socket: 'AM5', memoryType: 'DDR5' }
        }
      }),
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'Lexar Thor 32GB DDR5',
          category: 'RAM',
          brand: 'Lexar',
          condition: 'Like New',
          price: 29500,
          description: '6000MHz kit.',
          specs: { memoryType: 'DDR5', capacityGB: 32 }
        }
      }),
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'Corsair RM750e 750W',
          category: 'PSU',
          brand: 'Corsair',
          condition: 'Like New',
          price: 24500,
          description: '750W Gold PSU.',
          specs: { wattage: 750 }
        }
      })
    ]);

    assert.equal(gpu.status, 201);
    assert.equal(mobo.status, 201);
    assert.equal(ram.status, 201);
    assert.equal(psu.status, 201);

    state.gpuId = gpu.data.listing._id;
    state.moboAm5Id = mobo.data.listing._id;
    state.ramDdr5Id = ram.data.listing._id;
    state.psu750Id = psu.data.listing._id;

    const listingIds = [
      state.cpuAm5Id,
      state.gpuId,
      state.moboAm5Id,
      state.ramDdr5Id,
      state.psu750Id
    ];

    // Validate compatibility publicly
    const validation = await api('/api/builds/validate', {
      method: 'POST',
      body: { listingIds }
    });
    assert.equal(validation.status, 200);
    assert.equal(validation.data.totalPrice, 346500);
    assert.equal(validation.data.compatibilityReport.isCompatible, true);
    assert.equal(validation.data.compatibilityReport.estimatedWattage, 385);
    assert.equal(validation.data.compatibilityReport.recommendedPsuWatts, 482);
    assert.equal(validation.data.compatibilityReport.bottleneckStatus, 'Balanced');
    assert.deepEqual(validation.data.compatibilityReport.issues, []);

    // Negative check: unauthenticated save -> 401
    assert.equal(
      (
        await api('/api/builds', {
          method: 'POST',
          body: { buildName: 'Anon Rig', listingIds }
        })
      ).status,
      401
    );

    // Buyer saves build
    const saved = await api('/api/builds', {
      method: 'POST',
      token: state.buyer1Token,
      body: { buildName: 'E2E 1440p AM5 Rig', listingIds }
    });
    assert.equal(saved.status, 201);
    state.savedBuildId = saved.data.savedBuild._id;

    // Buyer opens saved builds list & individual build snapshot
    const myBuilds = await api('/api/builds/my', { token: state.buyer1Token });
    assert.equal(myBuilds.status, 200);
    assert.equal(myBuilds.data.builds.length, 1);

    const detail = await api(`/api/builds/${state.savedBuildId}`, {
      token: state.buyer1Token
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.savedBuild.buildName, 'E2E 1440p AM5 Rig');
    assert.equal(detail.data.savedBuild.listingIds.length, 5);
    assert.equal(detail.data.savedBuild.compatibilityReport.isCompatible, true);

    // Negative check: seller cannot open buyer1's saved build -> 403
    assert.equal(
      (
        await api(`/api/builds/${state.savedBuildId}`, {
          token: state.sellerToken
        })
      ).status,
      403
    );
  });

  it('SCENARIO 4: Select incompatible components -> Verify conflicts identified', async () => {
    const [cpuAm4, ramDdr4, psu350] = await Promise.all([
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'AMD Ryzen 5 5600 AM4',
          category: 'CPU',
          brand: 'AMD',
          condition: 'Used - Good',
          price: 29500,
          description: 'AM4 processor.',
          specs: { socket: 'AM4', tdpWatts: 65, performanceScore: 66 }
        }
      }),
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'Corsair 16GB DDR4',
          category: 'RAM',
          brand: 'Corsair',
          condition: 'Used - Good',
          price: 12500,
          description: 'DDR4 kit.',
          specs: { memoryType: 'DDR4', capacityGB: 16 }
        }
      }),
      api('/api/listings', {
        method: 'POST',
        token: state.sellerToken,
        body: {
          title: 'Budget 350W PSU',
          category: 'PSU',
          brand: 'Cooler Master',
          condition: 'Used - Fair',
          price: 6500,
          description: 'Low-wattage PSU.',
          specs: { wattage: 350 }
        }
      })
    ]);

    const conflictCheck = await api('/api/builds/validate', {
      method: 'POST',
      body: {
        listingIds: [
          cpuAm4.data.listing._id,
          state.moboAm5Id, // AM5 + DDR5
          ramDdr4.data.listing._id, // DDR4
          state.gpuId, // 220W TDP, score 88
          psu350.data.listing._id // 350W < 385W est
        ]
      }
    });

    assert.equal(conflictCheck.status, 200);
    const report = conflictCheck.data.compatibilityReport;
    assert.equal(report.isCompatible, false);
    assert.equal(report.bottleneckStatus, 'Minor CPU Bottleneck');
    assert.equal(report.issues.length, 3);
    assert.ok(report.issues.some((i) => /socket mismatch/i.test(i)));
    assert.ok(report.issues.some((i) => /memory type mismatch/i.test(i)));
    assert.ok(report.issues.some((i) => /insufficient psu wattage/i.test(i)));
  });

  it('SCENARIO 5: Competing offers -> Seller accepts -> Listing reserved & competing offers rejected', async () => {
    // Register second buyer
    const reg2 = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'E2E Buyer Two',
        email: 'buyer2.e2e@rigmarket.test',
        password: 'BuyerPass@2026',
        role: 'buyer',
        phone: '0300-3333001',
        city: 'Lahore'
      }
    });
    assert.equal(reg2.status, 201);
    state.buyer2Token = reg2.data.token;

    // Negative check: seller self-offer -> 403
    assert.equal(
      (
        await api('/api/offers', {
          method: 'POST',
          token: state.sellerToken,
          body: { listingId: state.gpuId, offeredPrice: 170000 }
        })
      ).status,
      403
    );

    // Negative check: offer above asking price -> 400
    assert.equal(
      (
        await api('/api/offers', {
          method: 'POST',
          token: state.buyer1Token,
          body: { listingId: state.gpuId, offeredPrice: 200000 }
        })
      ).status,
      400
    );

    // Buyer 1 & Buyer 2 submit competing offers
    const o1 = await api('/api/offers', {
      method: 'POST',
      token: state.buyer1Token,
      body: { listingId: state.gpuId, offeredPrice: 168000, message: 'Buyer 1 offer' }
    });
    const o2 = await api('/api/offers', {
      method: 'POST',
      token: state.buyer2Token,
      body: { listingId: state.gpuId, offeredPrice: 172000, message: 'Buyer 2 offer' }
    });
    assert.equal(o1.status, 201);
    assert.equal(o2.status, 201);
    assert.equal(o1.data.offer.sellerId.phone, undefined);
    state.offer1Id = o1.data.offer._id;
    state.offer2Id = o2.data.offer._id;

    // Seller sees both pending offers
    const received = await api(`/api/offers/received?listingId=${state.gpuId}`, {
      token: state.sellerToken
    });
    assert.equal(received.status, 200);
    assert.equal(received.data.offers.length, 2);

    // Negative check: buyer cannot accept an offer -> 403
    assert.equal(
      (
        await api(`/api/offers/${state.offer1Id}/respond`, {
          method: 'PATCH',
          token: state.buyer1Token,
          body: { action: 'accept' }
        })
      ).status,
      403
    );

    // Seller accepts Buyer 1's offer
    const accepted = await api(`/api/offers/${state.offer1Id}/respond`, {
      method: 'PATCH',
      token: state.sellerToken,
      body: { action: 'accept' }
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.data.offer.status, 'accepted');
    assert.equal(accepted.data.updatedListing.status, 'reserved');
    assert.equal(accepted.data.offer.buyerId.phone, '0300-2222001');
    assert.equal(accepted.data.offer.sellerId.phone, '0300-1111001');

    // Buyer 2's competing offer is auto-rejected and keeps phones hidden
    const buyer2Sent = await api('/api/offers/sent?status=rejected', {
      token: state.buyer2Token
    });
    assert.equal(buyer2Sent.status, 200);
    assert.equal(buyer2Sent.data.offers.length, 1);
    assert.equal(buyer2Sent.data.offers[0]._id, state.offer2Id);
    assert.equal(buyer2Sent.data.offers[0].sellerId.phone, undefined);

    // Negative check: no new offers on reserved listing -> 409
    assert.equal(
      (
        await api('/api/offers', {
          method: 'POST',
          token: state.buyer2Token,
          body: { listingId: state.gpuId, offeredPrice: 175000 }
        })
      ).status,
      409
    );
  });

  it('SCENARIO 6: Admin deactivates user -> Inactive user loses access to protected endpoints', async () => {
    // Admin logs in via real endpoint
    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin.e2e@rigmarket.test', password: 'AdminTest@2026' }
    });
    assert.equal(adminLogin.status, 200);
    state.adminToken = adminLogin.data.token;

    // Negative check: non-admin blocked from admin endpoints -> 403
    assert.equal(
      (await api('/api/auth/users', { token: state.sellerToken })).status,
      403
    );

    // Admin lists users & deactivates Buyer 1
    const users = await api('/api/auth/users?page=1&limit=10', {
      token: state.adminToken
    });
    assert.equal(users.status, 200);
    assert.ok(users.data.count >= 4);

    const deactivate = await api(`/api/auth/users/${state.buyer1Id}/status`, {
      method: 'PATCH',
      token: state.adminToken,
      body: { isActive: false }
    });
    assert.equal(deactivate.status, 200);
    assert.equal(deactivate.data.user.isActive, false);

    // Buyer 1 immediately loses access to all protected routes & login (401)
    assert.equal(
      (await api('/api/auth/me', { token: state.buyer1Token })).status,
      401
    );
    assert.equal(
      (await api('/api/offers/sent', { token: state.buyer1Token })).status,
      401
    );
    assert.equal(
      (await api('/api/builds/my', { token: state.buyer1Token })).status,
      401
    );
    assert.equal(
      (
        await api('/api/auth/login', {
          method: 'POST',
          body: { email: 'buyer1.e2e@rigmarket.test', password: 'BuyerPass@2026' }
        })
      ).status,
      401
    );
  });

  it('SCENARIO 7: Admin removes fraudulent listing -> Disappears from marketplace', async () => {
    // Seller posts a fraudulent listing
    const fraud = await api('/api/listings', {
      method: 'POST',
      token: state.sellerToken,
      body: {
        title: 'Fake RTX 5090 5000 PKR Scam',
        category: 'GPU',
        brand: 'Unknown',
        condition: 'Like New',
        price: 5000,
        description: 'Suspicious listing for moderation test.',
        specs: { tdpWatts: 450 }
      }
    });
    assert.equal(fraud.status, 201);
    state.fraudListingId = fraud.data.listing._id;

    // Visible publicly before moderation
    const beforeMod = await api('/api/listings?keyword=5090');
    assert.equal(beforeMod.data.count, 1);

    // Admin marks listing as removed via ownership override on PUT /api/listings/:id
    const moderated = await api(`/api/listings/${state.fraudListingId}`, {
      method: 'PUT',
      token: state.adminToken,
      body: { status: 'removed' }
    });
    assert.equal(moderated.status, 200);
    assert.equal(moderated.data.listing.status, 'removed');

    // Disappears from marketplace browse, returns 404 on detail, and blocks offers/builds (409)
    const afterMod = await api('/api/listings?keyword=5090');
    assert.equal(afterMod.status, 200);
    assert.equal(afterMod.data.count, 0);
    assert.deepEqual(afterMod.data.listings, []);

    assert.equal(
      (await api(`/api/listings/${state.fraudListingId}`)).status,
      404
    );
    assert.equal(
      (
        await api('/api/offers', {
          method: 'POST',
          token: state.buyer2Token,
          body: { listingId: state.fraudListingId, offeredPrice: 4000 }
        })
      ).status,
      409
    );
    assert.equal(
      (
        await api('/api/builds/validate', {
          method: 'POST',
          body: { listingIds: [state.cpuAm5Id, state.fraudListingId] }
        })
      ).status,
      409
    );
  });
});
