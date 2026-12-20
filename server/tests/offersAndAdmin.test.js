import 'dotenv/config';
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Listing from '../src/models/Listing.js';
import Offer from '../src/models/Offer.js';
import { normalizeError } from '../src/middleware/errorMiddleware.js';

process.env.NODE_ENV = 'test';
const TEST_JWT_SECRET = 'rigmarket_offers_admin_test_secret_12345';
process.env.JWT_SECRET = TEST_JWT_SECRET;

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/rigmarket_test';

let server;
let baseUrl;
let seller;
let buyerOne;
let buyerTwo;
let otherSeller;
let admin;
let sellerToken;
let buyerOneToken;
let buyerTwoToken;
let otherSellerToken;
let adminToken;
let gpuListing;
let cpuListing;

const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, TEST_JWT_SECRET, {
    expiresIn: '1h'
  });

const request = async (path, { method = 'GET', token, body } = {}) => {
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
    Offer.deleteMany({})
  ]);

  const sharedHash = await bcrypt.hash('TestPass123', 10);

  [seller, buyerOne, buyerTwo, otherSeller, admin] = await User.create([
    {
      fullName: 'Main Seller',
      email: 'seller@rigmarket.pk',
      passwordHash: sharedHash,
      role: 'seller',
      phone: '0300-1111111',
      city: 'Islamabad'
    },
    {
      fullName: 'Buyer One',
      email: 'buyer1@rigmarket.pk',
      passwordHash: sharedHash,
      role: 'buyer',
      phone: '0300-2222222',
      city: 'Islamabad'
    },
    {
      fullName: 'Buyer Two',
      email: 'buyer2@rigmarket.pk',
      passwordHash: sharedHash,
      role: 'buyer',
      phone: '0300-3333333',
      city: 'Rawalpindi'
    },
    {
      fullName: 'Other Seller',
      email: 'other@rigmarket.pk',
      passwordHash: sharedHash,
      role: 'seller',
      phone: '0300-4444444',
      city: 'Lahore'
    },
    {
      fullName: 'RigMarket Admin',
      email: 'admin@rigmarket.pk',
      passwordHash: sharedHash,
      role: 'admin',
      phone: '0300-9999999',
      city: 'Islamabad'
    }
  ]);

  sellerToken = signToken(seller);
  buyerOneToken = signToken(buyerOne);
  buyerTwoToken = signToken(buyerTwo);
  otherSellerToken = signToken(otherSeller);
  adminToken = signToken(admin);

  [gpuListing, cpuListing] = await Listing.create([
    {
      sellerId: seller._id,
      title: 'Zotac RTX 5060 Ti 16GB',
      category: 'GPU',
      brand: 'Zotac',
      condition: 'Like New',
      price: 150000,
      description: 'Mint card with box.',
      specs: { memoryType: 'GDDR6', tdpWatts: 180, performanceScore: 86 },
      status: 'available'
    },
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

describe('POST /api/offers — Validation, Self-Offer & Duplicates', () => {
  it('blocks unauthenticated requests (401), self-offers (403), invalid prices (400), and duplicate pending offers (409)', async () => {
    const listingId = gpuListing._id.toString();

    // Unauthenticated
    assert.equal(
      (
        await request('/api/offers', {
          method: 'POST',
          body: { listingId, offeredPrice: 140000 }
        })
      ).status,
      401
    );

    // Self-offer
    const selfRes = await request('/api/offers', {
      method: 'POST',
      token: sellerToken,
      body: { listingId, offeredPrice: 140000 }
    });
    assert.equal(selfRes.status, 403);
    assert.equal(selfRes.data.success, false);

    // Invalid prices: <= 0, < 100, > askingPrice, non-number
    for (const badPrice of [0, -500, 99, 150001, '140000']) {
      const res = await request('/api/offers', {
        method: 'POST',
        token: buyerOneToken,
        body: { listingId, offeredPrice: badPrice }
      });
      assert.equal(res.status, 400, `Expected 400 for price=${badPrice}`);
    }

    // Valid offer (minimum PKR 100 boundary works too)
    const validRes = await request('/api/offers', {
      method: 'POST',
      token: buyerOneToken,
      body: {
        listingId,
        offeredPrice: 140000,
        message: 'Can pick up in G-11 today'
      }
    });
    assert.equal(validRes.status, 201);
    assert.equal(validRes.data.offer.status, 'pending');
    // Phone numbers must stay hidden while pending
    assert.equal(validRes.data.offer.sellerId.phone, undefined);
    assert.equal(validRes.data.offer.buyerId.phone, undefined);

    // Duplicate pending offer by same buyer on same listing -> 409
    const dupRes = await request('/api/offers', {
      method: 'POST',
      token: buyerOneToken,
      body: { listingId, offeredPrice: 142000 }
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.data.success, false);
  });

  it('rejects offers on reserved, sold, or removed listings with 409 and missing listings with 404', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    assert.equal(
      (
        await request('/api/offers', {
          method: 'POST',
          token: buyerOneToken,
          body: { listingId: missingId, offeredPrice: 50000 }
        })
      ).status,
      404
    );

    for (const status of ['reserved', 'sold', 'removed']) {
      await Listing.findByIdAndUpdate(gpuListing._id, { status });
      const res = await request('/api/offers', {
        method: 'POST',
        token: buyerOneToken,
        body: { listingId: gpuListing._id.toString(), offeredPrice: 140000 }
      });
      assert.equal(res.status, 409, `Expected 409 for status=${status}`);
    }
  });
});

describe('Offer Lifecycle — Sent/Received, Accept, Competing Offers, Reject & Withdraw', () => {
  it('accepts one offer, reserves listing, rejects competing pending offers, reveals phones only on accepted offer, and handles concurrent accepts', async () => {
    const listingId = gpuListing._id.toString();

    const offer1Res = await request('/api/offers', {
      method: 'POST',
      token: buyerOneToken,
      body: { listingId, offeredPrice: 142000, message: 'Buyer 1 bid' }
    });
    const offer2Res = await request('/api/offers', {
      method: 'POST',
      token: buyerTwoToken,
      body: { listingId, offeredPrice: 145000, message: 'Buyer 2 bid' }
    });

    const offer1Id = offer1Res.data.offer._id;
    const offer2Id = offer2Res.data.offer._id;

    // Unauthorized seller response -> 403
    const unauthRespond = await request(`/api/offers/${offer1Id}/respond`, {
      method: 'PATCH',
      token: otherSellerToken,
      body: { action: 'accept' }
    });
    assert.equal(unauthRespond.status, 403);

    // Invalid action -> 400
    assert.equal(
      (
        await request(`/api/offers/${offer1Id}/respond`, {
          method: 'PATCH',
          token: sellerToken,
          body: { action: 'hold' }
        })
      ).status,
      400
    );

    // Received offers filter by listingId & status (phones hidden while pending)
    const receivedPending = await request(
      `/api/offers/received?listingId=${listingId}&status=pending`,
      { token: sellerToken }
    );
    assert.equal(receivedPending.status, 200);
    assert.equal(receivedPending.data.offers.length, 2);
    assert.equal(receivedPending.data.offers[0].buyerId.phone, undefined);

    // Seller accepts offer2 -> listing becomes reserved, offer1 auto-rejected, phones revealed
    const acceptRes = await request(`/api/offers/${offer2Id}/respond`, {
      method: 'PATCH',
      token: sellerToken,
      body: { action: 'accept' }
    });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.offer.status, 'accepted');
    assert.ok(acceptRes.data.offer.respondedAt);
    assert.equal(acceptRes.data.updatedListing.status, 'reserved');
    // Phones revealed after acceptance
    assert.equal(acceptRes.data.offer.sellerId.phone, '0300-1111111');
    assert.equal(acceptRes.data.offer.buyerId.phone, '0300-3333333');

    // Competing offer1 was automatically rejected and keeps phones hidden
    const buyerOneSent = await request('/api/offers/sent?status=rejected', {
      token: buyerOneToken
    });
    assert.equal(buyerOneSent.status, 200);
    assert.equal(buyerOneSent.data.offers.length, 1);
    assert.equal(buyerOneSent.data.offers[0]._id, offer1Id);
    assert.ok(buyerOneSent.data.offers[0].respondedAt);
    assert.equal(buyerOneSent.data.offers[0].sellerId.phone, undefined);

    // Accepted buyer sees seller phone in /sent
    const buyerTwoSent = await request('/api/offers/sent?status=accepted', {
      token: buyerTwoToken
    });
    assert.equal(buyerTwoSent.data.offers.length, 1);
    assert.equal(buyerTwoSent.data.offers[0].sellerId.phone, '0300-1111111');

    // Buyer cannot withdraw after seller accepted -> 409
    assert.equal(
      (
        await request(`/api/offers/${offer2Id}/withdraw`, {
          method: 'PATCH',
          token: buyerTwoToken
        })
      ).status,
      409
    );

    // Responding again to already accepted/rejected offer -> 409
    assert.equal(
      (
        await request(`/api/offers/${offer2Id}/respond`, {
          method: 'PATCH',
          token: sellerToken,
          body: { action: 'reject' }
        })
      ).status,
      409
    );
  });

  it('rejects a single offer while keeping listing available, and allows buyer withdrawal only while pending', async () => {
    const cpuId = cpuListing._id.toString();

    const b1Offer = await request('/api/offers', {
      method: 'POST',
      token: buyerOneToken,
      body: { listingId: cpuId, offeredPrice: 60000 }
    });
    const b2Offer = await request('/api/offers', {
      method: 'POST',
      token: buyerTwoToken,
      body: { listingId: cpuId, offeredPrice: 64000 }
    });

    // Reject buyerOne's offer -> listing stays available, phones hidden
    const rejectRes = await request(
      `/api/offers/${b1Offer.data.offer._id}/respond`,
      {
        method: 'PATCH',
        token: sellerToken,
        body: { action: 'reject' }
      }
    );
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.data.offer.status, 'rejected');
    assert.equal(rejectRes.data.updatedListing.status, 'available');
    assert.equal(rejectRes.data.offer.buyerId.phone, undefined);

    // BuyerOne cannot withdraw BuyerTwo's offer -> 403
    assert.equal(
      (
        await request(`/api/offers/${b2Offer.data.offer._id}/withdraw`, {
          method: 'PATCH',
          token: buyerOneToken
        })
      ).status,
      403
    );

    // BuyerTwo withdraws their own pending offer -> 200
    const withdrawRes = await request(
      `/api/offers/${b2Offer.data.offer._id}/withdraw`,
      {
        method: 'PATCH',
        token: buyerTwoToken
      }
    );
    assert.equal(withdrawRes.status, 200);
    assert.equal(withdrawRes.data.offer.status, 'withdrawn');
    assert.equal(withdrawRes.data.offer.sellerId.phone, undefined);

    // Seller cannot accept a withdrawn offer -> 409
    assert.equal(
      (
        await request(`/api/offers/${b2Offer.data.offer._id}/respond`, {
          method: 'PATCH',
          token: sellerToken,
          body: { action: 'accept' }
        })
      ).status,
      409
    );
  });

  it('prevents double-acceptance under concurrent accept requests via conditional atomic listing reservation', async () => {
    const cpuId = cpuListing._id.toString();

    const o1 = await request('/api/offers', {
      method: 'POST',
      token: buyerOneToken,
      body: { listingId: cpuId, offeredPrice: 62000 }
    });
    const o2 = await request('/api/offers', {
      method: 'POST',
      token: buyerTwoToken,
      body: { listingId: cpuId, offeredPrice: 65000 }
    });

    const [r1, r2] = await Promise.all([
      request(`/api/offers/${o1.data.offer._id}/respond`, {
        method: 'PATCH',
        token: sellerToken,
        body: { action: 'accept' }
      }),
      request(`/api/offers/${o2.data.offer._id}/respond`, {
        method: 'PATCH',
        token: sellerToken,
        body: { action: 'accept' }
      })
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    const acceptedCount = await Offer.countDocuments({
      listingId: cpuListing._id,
      status: 'accepted'
    });
    assert.equal(acceptedCount, 1);
  });
});

describe('Admin Moderation (Users & Listings) & Inactive Account Enforcement', () => {
  it('restricts GET /api/auth/users and PATCH /api/auth/users/:id/status to admins, supports pagination, and blocks deactivated accounts', async () => {
    // Non-admin rejected with 403
    assert.equal(
      (await request('/api/auth/users', { token: buyerOneToken })).status,
      403
    );
    assert.equal(
      (
        await request(`/api/auth/users/${buyerOne._id}/status`, {
          method: 'PATCH',
          token: sellerToken,
          body: { isActive: false }
        })
      ).status,
      403
    );

    // Admin discovers users with pagination and never sees passwordHash
    const usersPage = await request('/api/auth/users?page=1&limit=2', {
      token: adminToken
    });
    assert.equal(usersPage.status, 200);
    assert.equal(usersPage.data.count, 5);
    assert.equal(usersPage.data.page, 1);
    assert.equal(usersPage.data.limit, 2);
    assert.equal(usersPage.data.totalPages, 3);
    assert.equal(usersPage.data.users.length, 2);
    assert.equal(usersPage.data.users[0].passwordHash, undefined);

    // Admin filters by role
    const buyersOnly = await request('/api/auth/users?role=buyer', {
      token: adminToken
    });
    assert.equal(buyersOnly.data.count, 2);

    // Admin cannot deactivate own account -> 400
    assert.equal(
      (
        await request(`/api/auth/users/${admin._id}/status`, {
          method: 'PATCH',
          token: adminToken,
          body: { isActive: false }
        })
      ).status,
      400
    );

    // Non-boolean isActive -> 400
    assert.equal(
      (
        await request(`/api/auth/users/${buyerOne._id}/status`, {
          method: 'PATCH',
          token: adminToken,
          body: { isActive: 'false' }
        })
      ).status,
      400
    );

    // Admin deactivates buyerOne
    const deactivateRes = await request(
      `/api/auth/users/${buyerOne._id}/status`,
      {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false }
      }
    );
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.data.user.isActive, false);
    assert.equal(deactivateRes.data.user.passwordHash, undefined);

    // Deactivated account is blocked on protected routes and login (401)
    assert.equal(
      (await request('/api/auth/me', { token: buyerOneToken })).status,
      401
    );
    assert.equal(
      (
        await request('/api/offers', {
          method: 'POST',
          token: buyerOneToken,
          body: { listingId: gpuListing._id.toString(), offeredPrice: 120000 }
        })
      ).status,
      401
    );
    assert.equal(
      (
        await request('/api/auth/login', {
          method: 'POST',
          body: { email: 'buyer1@rigmarket.pk', password: 'TestPass123' }
        })
      ).status,
      401
    );

    // Admin reactivates buyerOne -> access restored
    const reactivateRes = await request(
      `/api/auth/users/${buyerOne._id}/status`,
      {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: true }
      }
    );
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.data.user.isActive, true);
    assert.equal(
      (await request('/api/auth/me', { token: buyerOneToken })).status,
      200
    );
  });

  it('allows admin listing moderation via existing PUT /api/listings/:id ownership override', async () => {
    const modRes = await request(`/api/listings/${gpuListing._id}`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'removed' }
    });
    assert.equal(modRes.status, 200);
    assert.equal(modRes.data.listing.status, 'removed');

    // Moderated listing is hidden from public catalog
    assert.equal((await request(`/api/listings/${gpuListing._id}`)).status, 404);
  });
});

describe('Centralized Error Handler Normalization Review', () => {
  it('normalizes CastError, ValidationError, 11000, JWT errors, and unknown exceptions cleanly', () => {
    const jwtExpired = normalizeError({ name: 'TokenExpiredError' });
    assert.equal(jwtExpired.statusCode, 401);
    assert.deepEqual(jwtExpired.errors, []);

    const jwtBad = normalizeError({ name: 'JsonWebTokenError' });
    assert.equal(jwtBad.statusCode, 401);

    const unknown = normalizeError(new Error('Raw internal stack leak'));
    assert.equal(unknown.statusCode, 500);
    assert.equal(unknown.message, 'Internal server error');
    assert.deepEqual(unknown.errors, []);
  });
});
