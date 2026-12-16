import 'dotenv/config';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { verifyJWT } from '../src/middleware/authMiddleware.js';
import { checkListingOwnershipOrAdmin } from '../src/middleware/ownershipMiddleware.js';
import { authorizeRoles } from '../src/middleware/roleMiddleware.js';
import Listing from '../src/models/Listing.js';
import User from '../src/models/User.js';

process.env.NODE_ENV = 'test';
const TEST_JWT_SECRET = 'rigmarket_unit_test_jwt_secret_12345';
process.env.JWT_SECRET = TEST_JWT_SECRET;

const TEST_MONGO_URI =
    process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/rigmarket_test';

let server;
let baseUrl;
let buyerUser;
let sellerUser;
let otherSellerUser;
let adminUser;
let inactiveUser;
let sellerListing;

const signToken = (payload, options = { expiresIn: '1h' }, secret = TEST_JWT_SECRET) =>
    jwt.sign(payload, secret, options);

before(async () => {
    await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });

    const app = createApp({
        registerExtraRoutes: (instance) => {
            // 1. verifyJWT probe
            instance.get('/api/_test/protected', verifyJWT, (req, res) => {
                res.status(200).json({ success: true, user: req.user });
            });

            // 2. authorizeRoles probes
            instance.get(
                '/api/_test/admin-only',
                verifyJWT,
                authorizeRoles('admin'),
                (req, res) => {
                    res.status(200).json({ success: true, user: req.user });
                }
            );

            instance.get(
                '/api/_test/seller-or-admin',
                verifyJWT,
                authorizeRoles('seller', 'admin'),
                (req, res) => {
                    res.status(200).json({ success: true, user: req.user });
                }
            );

            // Misconfigured route (authorizeRoles without verifyJWT)
            instance.get(
                '/api/_test/role-without-auth',
                authorizeRoles('admin'),
                (req, res) => {
                    res.status(200).json({ success: true });
                }
            );

            // 3. checkListingOwnershipOrAdmin probe
            instance.put(
                '/api/_test/listings/:id',
                verifyJWT,
                checkListingOwnershipOrAdmin,
                (req, res) => {
                    res.status(200).json({
                        success: true,
                        listingId: req.listing._id.toString(),
                        listingTitle: req.listing.title,
                        actedBy: req.user
                    });
                }
            );
        }
    });

    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
            baseUrl = `http://127.0.0.1:${server.address().port}`;
            resolve();
        });
    });
});

beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Listing.deleteMany({})]);

    [buyerUser, sellerUser, otherSellerUser, adminUser, inactiveUser] =
        await User.create([
            {
                fullName: 'Buyer One',
                email: 'buyer@rigmarket.pk',
                passwordHash: '$2b$10$secretHashBuyer',
                role: 'buyer',
                phone: '0300-0000001',
                city: 'Islamabad',
                isActive: true
            },
            {
                fullName: 'Seller One',
                email: 'seller1@rigmarket.pk',
                passwordHash: '$2b$10$secretHashSeller1',
                role: 'seller',
                phone: '0300-0000002',
                city: 'Islamabad',
                isActive: true
            },
            {
                fullName: 'Seller Two',
                email: 'seller2@rigmarket.pk',
                passwordHash: '$2b$10$secretHashSeller2',
                role: 'seller',
                phone: '0300-0000003',
                city: 'Rawalpindi',
                isActive: true
            },
            {
                fullName: 'Admin One',
                email: 'admin@rigmarket.pk',
                passwordHash: '$2b$10$secretHashAdmin',
                role: 'admin',
                phone: '0300-0000004',
                city: 'Islamabad',
                isActive: true
            },
            {
                fullName: 'Suspended Seller',
                email: 'inactive@rigmarket.pk',
                passwordHash: '$2b$10$secretHashInactive',
                role: 'seller',
                phone: '0300-0000005',
                city: 'Lahore',
                isActive: false
            }
        ]);

    sellerListing = await Listing.create({
        sellerId: sellerUser._id,
        title: 'Zotac RTX 5060 Ti 16GB',
        category: 'GPU',
        brand: 'Zotac',
        condition: 'Like New',
        price: 155000,
        description: 'Mint condition with box.',
        specs: {
            memoryType: 'GDDR6',
            capacityGB: 16,
            tdpWatts: 180,
            performanceScore: 86
        }
    });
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

describe('verifyJWT middleware', () => {
    it('returns 401 when Authorization header is missing', async () => {
        const res = await fetch(`${baseUrl}/api/_test/protected`);
        const body = await res.json();

        assert.equal(res.status, 401);
        assert.equal(body.success, false);
        assert.ok(Array.isArray(body.errors));
    });

    it('returns 401 when Authorization header is malformed (non-Bearer or empty token)', async () => {
        const badHeaders = ['Basic abc123', 'Bearer', 'Bearer   ', 'Bearer a b'];

        for (const header of badHeaders) {
            const res = await fetch(`${baseUrl}/api/_test/protected`, {
                headers: { Authorization: header }
            });
            const body = await res.json();
            assert.equal(res.status, 401);
            assert.equal(body.success, false);
        }
    });

    it('returns 401 for malformed JWT string or invalid signature', async () => {
        const wrongSecretToken = signToken(
            { id: buyerUser._id.toString(), role: 'buyer' },
            { expiresIn: '1h' },
            'wrong_secret_key'
        );

        for (const token of ['not.a.valid.jwt', wrongSecretToken]) {
            const res = await fetch(`${baseUrl}/api/_test/protected`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const body = await res.json();
            assert.equal(res.status, 401);
            assert.equal(body.success, false);
        }
    });

    it('returns 401 for expired token', async () => {
        const expiredToken = signToken(
            { id: buyerUser._id.toString(), role: 'buyer' },
            { expiresIn: -10 }
        );

        const res = await fetch(`${baseUrl}/api/_test/protected`, {
            headers: { Authorization: `Bearer ${expiredToken}` }
        });
        const body = await res.json();

        assert.equal(res.status, 401);
        assert.equal(body.success, false);
        assert.match(body.message, /expired/i);
    });

    it('returns 401 when user referenced by valid token no longer exists', async () => {
        const deletedUserId = new mongoose.Types.ObjectId().toString();
        const token = signToken({ id: deletedUserId, role: 'buyer' });

        const res = await fetch(`${baseUrl}/api/_test/protected`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const body = await res.json();

        assert.equal(res.status, 401);
        assert.equal(body.success, false);
    });

    it('returns 401 when user isActive is false', async () => {
        const token = signToken({ id: inactiveUser._id.toString(), role: 'seller' });

        const res = await fetch(`${baseUrl}/api/_test/protected`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const body = await res.json();

        assert.equal(res.status, 401);
        assert.equal(body.success, false);
        assert.match(body.message, /deactivated/i);
    });

    it('attaches req.user = { id, role } from DB, ignores forged role claim, and never exposes passwordHash', async () => {
        // Forged role='admin' in JWT payload, but DB user is 'buyer'
        const token = signToken({ id: buyerUser._id.toString(), role: 'admin' });

        const res = await fetch(`${baseUrl}/api/_test/protected`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.deepEqual(body.user, {
            id: buyerUser._id.toString(),
            role: 'buyer'
        });
        assert.equal(body.user.passwordHash, undefined);
    });
});

describe('authorizeRoles middleware factory', () => {
    it('returns 401 if invoked without verifyJWT (missing req.user)', async () => {
        const res = await fetch(`${baseUrl}/api/_test/role-without-auth`);
        const body = await res.json();

        assert.equal(res.status, 401);
        assert.equal(body.success, false);
    });

    it('allows admin on authorizeRoles("admin") and blocks buyer/seller with 403', async () => {
        const adminToken = signToken({ id: adminUser._id.toString() });
        const sellerToken = signToken({ id: sellerUser._id.toString() });
        const buyerToken = signToken({ id: buyerUser._id.toString() });

        const adminRes = await fetch(`${baseUrl}/api/_test/admin-only`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(adminRes.status, 200);

        for (const token of [sellerToken, buyerToken]) {
            const res = await fetch(`${baseUrl}/api/_test/admin-only`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const body = await res.json();
            assert.equal(res.status, 403);
            assert.equal(body.success, false);
        }
    });

    it('allows both seller and admin on authorizeRoles("seller", "admin") and blocks buyer with 403', async () => {
        const sellerToken = signToken({ id: sellerUser._id.toString() });
        const adminToken = signToken({ id: adminUser._id.toString() });
        const buyerToken = signToken({ id: buyerUser._id.toString() });

        for (const token of [sellerToken, adminToken]) {
            const res = await fetch(`${baseUrl}/api/_test/seller-or-admin`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            assert.equal(res.status, 200);
        }

        const buyerRes = await fetch(`${baseUrl}/api/_test/seller-or-admin`, {
            headers: { Authorization: `Bearer ${buyerToken}` }
        });
        const body = await buyerRes.json();
        assert.equal(buyerRes.status, 403);
        assert.equal(body.success, false);
    });
});

describe('checkListingOwnershipOrAdmin middleware', () => {
    it('allows listing owner and attaches req.listing', async () => {
        const ownerToken = signToken({ id: sellerUser._id.toString() });

        const res = await fetch(
            `${baseUrl}/api/_test/listings/${sellerListing._id.toString()}`,
            {
                method: 'PUT',
                headers: { Authorization: `Bearer ${ownerToken}` }
            }
        );
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.equal(body.listingId, sellerListing._id.toString());
        assert.equal(body.listingTitle, 'Zotac RTX 5060 Ti 16GB');
    });

    it('allows admin override on another user listing and attaches req.listing', async () => {
        const adminToken = signToken({ id: adminUser._id.toString() });

        const res = await fetch(
            `${baseUrl}/api/_test/listings/${sellerListing._id.toString()}`,
            {
                method: 'PUT',
                headers: { Authorization: `Bearer ${adminToken}` }
            }
        );
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.equal(body.listingId, sellerListing._id.toString());
        assert.equal(body.actedBy.role, 'admin');
    });

    it('returns 403 for non-owner seller or buyer', async () => {
        const otherSellerToken = signToken({ id: otherSellerUser._id.toString() });
        const buyerToken = signToken({ id: buyerUser._id.toString() });

        for (const token of [otherSellerToken, buyerToken]) {
            const res = await fetch(
                `${baseUrl}/api/_test/listings/${sellerListing._id.toString()}`,
                {
                    method: 'PUT',
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            const body = await res.json();
            assert.equal(res.status, 403);
            assert.equal(body.success, false);
        }
    });

    it('returns 404 when listing does not exist', async () => {
        const ownerToken = signToken({ id: sellerUser._id.toString() });
        const missingId = new mongoose.Types.ObjectId().toString();

        const res = await fetch(`${baseUrl}/api/_test/listings/${missingId}`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${ownerToken}` }
        });
        const body = await res.json();

        assert.equal(res.status, 404);
        assert.equal(body.success, false);
        assert.match(body.message, /not found/i);
    });

    it('returns 400 when listing :id is a malformed ObjectId (via CastError handler)', async () => {
        const ownerToken = signToken({ id: sellerUser._id.toString() });

        const res = await fetch(`${baseUrl}/api/_test/listings/not-a-valid-id`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${ownerToken}` }
        });
        const body = await res.json();

        assert.equal(res.status, 400);
        assert.equal(body.success, false);
    });
});
