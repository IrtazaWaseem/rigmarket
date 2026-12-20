import 'dotenv/config';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import Listing from '../src/models/Listing.js';
import User from '../src/models/User.js';

process.env.NODE_ENV = 'test';
const TEST_JWT_SECRET = 'rigmarket_listings_api_test_secret_12345';
process.env.JWT_SECRET = TEST_JWT_SECRET;

const TEST_MONGO_URI =
    process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/rigmarket_test';

let server;
let baseUrl;
let buyer;
let sellerIsb;
let sellerLhr;
let admin;
let buyerToken;
let sellerIsbToken;
let sellerLhrToken;
let adminToken;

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
    await Promise.all([User.deleteMany({}), Listing.deleteMany({})]);

    [buyer, sellerIsb, sellerLhr, admin] = await User.create([
        {
            fullName: 'Buyer User',
            email: 'buyer@rigmarket.pk',
            passwordHash: '$2b$10$hashB',
            role: 'buyer',
            phone: '0300-1000001',
            city: 'Islamabad'
        },
        {
            fullName: 'Islamabad Seller',
            email: 'isb@rigmarket.pk',
            passwordHash: '$2b$10$hashI',
            role: 'seller',
            phone: '0300-1000002',
            city: 'Islamabad'
        },
        {
            fullName: 'Lahore Seller',
            email: 'lhr@rigmarket.pk',
            passwordHash: '$2b$10$hashL',
            role: 'seller',
            phone: '0300-1000003',
            city: 'Lahore'
        },
        {
            fullName: 'Platform Admin',
            email: 'admin@rigmarket.pk',
            passwordHash: '$2b$10$hashA',
            role: 'admin',
            phone: '0300-1000004',
            city: 'Rawalpindi'
        }
    ]);

    buyerToken = signToken(buyer);
    sellerIsbToken = signToken(sellerIsb);
    sellerLhrToken = signToken(sellerLhr);
    adminToken = signToken(admin);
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

describe('POST /api/listings — Auth & Category-Aware Validation', () => {
    it('blocks unauthenticated (401) and buyer (403) listing creation', async () => {
        const payload = {
            title: 'Ryzen 7 7700',
            category: 'CPU',
            brand: 'AMD',
            condition: 'Used - Good',
            price: 68000,
            description: 'Clean AM5 chip.',
            specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 }
        };

        const unauth = await request('/api/listings', { method: 'POST', body: payload });
        assert.equal(unauth.status, 401);

        const asBuyer = await request('/api/listings', {
            method: 'POST',
            token: buyerToken,
            body: payload
        });
        assert.equal(asBuyer.status, 403);
    });

    it('allows seller and admin to create valid listings across all 6 categories and forces status=available', async () => {
        const samples = [
            {
                title: 'Ryzen 7 7700',
                category: 'cpu',
                brand: 'AMD',
                condition: 'Used - Good',
                price: 68000,
                description: 'Tested.',
                specs: { socket: 'am5', tdpWatts: 65 },
                status: 'sold'
            },
            {
                title: 'RTX 5060 Ti',
                category: 'GPU',
                brand: 'Zotac',
                condition: 'Like New',
                price: 155000,
                description: 'With box.',
                specs: { memoryType: 'GDDR6', tdpWatts: 180 }
            },
            {
                title: 'MSI B650-S',
                category: 'Motherboard',
                brand: 'MSI',
                condition: 'Like New',
                price: 46000,
                description: 'WIFI included.',
                specs: { socket: 'AM5', memoryType: 'ddr5' }
            },
            {
                title: 'Lexar Thor 32GB',
                category: 'RAM',
                brand: 'Lexar',
                condition: 'Like New',
                price: 29000,
                description: '6000MHz.',
                specs: { memoryType: 'DDR5' }
            },
            {
                title: 'Corsair RM750e',
                category: 'PSU',
                brand: 'Corsair',
                condition: 'Used - Good',
                price: 26000,
                description: 'Modular.',
                specs: { wattage: 750 }
            },
            {
                title: 'Kingston NV2 1TB',
                category: 'Storage',
                brand: 'Kingston',
                condition: 'Used - Fair',
                price: 16000,
                description: 'No mandatory specs required.',
                specs: {}
            }
        ];

        for (let i = 0; i < samples.length; i += 1) {
            const token = i === 5 ? adminToken : sellerIsbToken;
            const res = await request('/api/listings', {
                method: 'POST',
                token,
                body: samples[i]
            });

            assert.equal(res.status, 201, `Failed for ${samples[i].title}`);
            assert.equal(res.data.listing.status, 'available');
            assert.equal(res.data.listing.sellerId.phone, undefined);
            assert.equal(res.data.listing.sellerId.passwordHash, undefined);
        }
    });

    it('rejects invalid category-aware specs with 400', async () => {
        const invalidPayloads = [
            { category: 'CPU', specs: { tdpWatts: 65 } },
            { category: 'CPU', specs: { socket: 'AM5', tdpWatts: 0 } },
            { category: 'Motherboard', specs: { memoryType: 'DDR5' } },
            { category: 'Motherboard', specs: { socket: 'AM5', memoryType: 'GDDR6' } },
            { category: 'RAM', specs: { memoryType: 'N/A' } },
            { category: 'GPU', specs: { tdpWatts: 0 } },
            { category: 'PSU', specs: { wattage: 299 } },
            { category: 'Storage', specs: 'not-an-object' }
        ];

        for (const override of invalidPayloads) {
            const res = await request('/api/listings', {
                method: 'POST',
                token: sellerIsbToken,
                body: {
                    title: 'Invalid Part',
                    brand: 'Test',
                    condition: 'Used - Good',
                    price: 10000,
                    description: 'Validation check.',
                    ...override
                }
            });
            assert.equal(res.status, 400);
            assert.equal(res.data.success, false);
        }
    });
});

describe('PUT & DELETE /api/listings/:id — Ownership, Partial Updates & Soft Delete', () => {
    it('enforces ownership/admin, merges partial updates without overwriting omitted fields, and soft deletes', async () => {
        const created = await request('/api/listings', {
            method: 'POST',
            token: sellerIsbToken,
            body: {
                title: 'Ryzen 7 7700',
                category: 'CPU',
                brand: 'AMD',
                condition: 'Used - Good',
                price: 68000,
                description: 'Original description.',
                specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 }
            }
        });
        const listingId = created.data.listing._id;

        // Non-owner seller and buyer forbidden
        assert.equal(
            (
                await request(`/api/listings/${listingId}`, {
                    method: 'PUT',
                    token: sellerLhrToken,
                    body: { price: 60000 }
                })
            ).status,
            403
        );
        assert.equal(
            (
                await request(`/api/listings/${listingId}`, {
                    method: 'DELETE',
                    token: buyerToken
                })
            ).status,
            403
        );

        // Partial update preserves omitted top-level & spec fields
        const partialRes = await request(`/api/listings/${listingId}`, {
            method: 'PUT',
            token: sellerIsbToken,
            body: { price: 64000, specs: { tdpWatts: 88 } }
        });
        assert.equal(partialRes.status, 200);
        assert.equal(partialRes.data.listing.price, 64000);
        assert.equal(partialRes.data.listing.title, 'Ryzen 7 7700');
        assert.equal(partialRes.data.listing.description, 'Original description.');
        assert.equal(partialRes.data.listing.specs.socket, 'AM5');
        assert.equal(partialRes.data.listing.specs.tdpWatts, 88);
        assert.equal(partialRes.data.listing.specs.performanceScore, 84);

        // Partial update violating merged spec rules fails with 400
        const badMerge = await request(`/api/listings/${listingId}`, {
            method: 'PUT',
            token: sellerIsbToken,
            body: { specs: { tdpWatts: 0 } }
        });
        assert.equal(badMerge.status, 400);

        // Admin override works without resending category/specs
        const adminMod = await request(`/api/listings/${listingId}`, {
            method: 'PUT',
            token: adminToken,
            body: { price: 63000 }
        });
        assert.equal(adminMod.status, 200);
        assert.equal(adminMod.data.listing.price, 63000);

        // Soft delete sets status = removed without deleting DB doc
        const delRes = await request(`/api/listings/${listingId}`, {
            method: 'DELETE',
            token: sellerIsbToken
        });
        assert.equal(delRes.status, 200);
        assert.equal(delRes.data.message, 'Listing deleted');

        const stored = await Listing.findById(listingId);
        assert.ok(stored, 'Document must remain in database after soft delete');
        assert.equal(stored.status, 'removed');

        // Removed listing returns 404 on GET /:id and is excluded from GET /
        assert.equal((await request(`/api/listings/${listingId}`)).status, 404);
        const browse = await request('/api/listings');
        assert.equal(browse.data.count, 0);
    });
});

describe('GET /api/listings & GET /api/listings/:id — Filters & Pagination', () => {
    it('supports all query filters, city matching via User, pagination, keyword escaping, and empty results', async () => {
        const baseTime = Date.now();
        await Listing.create([
            {
                sellerId: sellerIsb._id,
                title: 'AMD Ryzen 7 7700',
                category: 'CPU',
                brand: 'AMD',
                condition: 'Used - Good',
                price: 68000,
                description: 'AM5 gaming processor (box).',
                specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 },
                status: 'available',
                createdAt: new Date(baseTime - 3000)
            },
            {
                sellerId: sellerIsb._id,
                title: 'MSI PRO B650-S WIFI',
                category: 'Motherboard',
                brand: 'MSI',
                condition: 'Like New',
                price: 46000,
                description: 'DDR5 AM5 board.',
                specs: { socket: 'AM5', memoryType: 'DDR5' },
                status: 'available',
                createdAt: new Date(baseTime - 2000)
            },
            {
                sellerId: sellerLhr._id,
                title: 'AMD Ryzen 5 5600',
                category: 'CPU',
                brand: 'AMD',
                condition: 'Used - Fair',
                price: 29000,
                description: 'Budget AM4 CPU.',
                specs: { socket: 'AM4', tdpWatts: 65, performanceScore: 68 },
                status: 'available',
                createdAt: new Date(baseTime - 1000)
            },
            {
                sellerId: sellerLhr._id,
                title: 'G.Skill 32GB DDR4',
                category: 'RAM',
                brand: 'G.Skill',
                condition: 'Used - Good',
                price: 18000,
                description: '3200MHz kit.',
                specs: { memoryType: 'DDR4', capacityGB: 32 },
                status: 'available',
                createdAt: new Date(baseTime)
            },
            {
                sellerId: sellerIsb._id,
                title: 'Reserved RTX 3080',
                category: 'GPU',
                brand: 'EVGA',
                condition: 'Used - Good',
                price: 120000,
                description: 'Reserved.',
                specs: { tdpWatts: 320 },
                status: 'reserved'
            },
            {
                sellerId: sellerIsb._id,
                title: 'Sold RTX 3070',
                category: 'GPU',
                brand: 'Zotac',
                condition: 'Used - Good',
                price: 85000,
                description: 'Sold.',
                specs: { tdpWatts: 220 },
                status: 'sold'
            },
            {
                sellerId: sellerIsb._id,
                title: 'Removed RAM',
                category: 'RAM',
                brand: 'Corsair',
                condition: 'Used - Fair',
                price: 12000,
                description: 'Removed.',
                specs: { memoryType: 'DDR4' },
                status: 'removed'
            }
        ]);

        // Default: only 4 available, sorted newest first, page 1 limit 12
        const defaultRes = await request('/api/listings');
        assert.equal(defaultRes.status, 200);
        assert.equal(defaultRes.data.count, 4);
        assert.equal(defaultRes.data.page, 1);
        assert.equal(defaultRes.data.limit, 12);
        assert.equal(defaultRes.data.totalPages, 1);
        assert.equal(defaultRes.data.listings[0].title, 'G.Skill 32GB DDR4');
        assert.equal(defaultRes.data.listings[0].sellerId.fullName, 'Lahore Seller');
        assert.equal(defaultRes.data.listings[0].sellerId.city, 'Lahore');
        assert.equal(defaultRes.data.listings[0].sellerId.phone, undefined);

        // Pagination
        const paged = await request('/api/listings?page=2&limit=2');
        assert.equal(paged.data.count, 4);
        assert.equal(paged.data.page, 2);
        assert.equal(paged.data.limit, 2);
        assert.equal(paged.data.totalPages, 2);
        assert.equal(paged.data.listings.length, 2);

        // Category + price range + condition
        const combo = await request(
            '/api/listings?category=cpu&minPrice=30000&maxPrice=70000&condition=Used%20-%20Good'
        );
        assert.equal(combo.data.count, 1);
        assert.equal(combo.data.listings[0].title, 'AMD Ryzen 7 7700');

        // City filter via User.city
        const cityRes = await request('/api/listings?city=islamabad');
        assert.equal(cityRes.data.count, 2);

        // Socket & memoryType filters
        const socketRes = await request('/api/listings?socket=am5');
        assert.equal(socketRes.data.count, 2);
        const memRes = await request('/api/listings?memoryType=ddr5');
        assert.equal(memRes.data.count, 1);
        assert.equal(memRes.data.listings[0].title, 'MSI PRO B650-S WIFI');

        // Keyword search across title, brand, description (with regex chars)
        const kwRes = await request('/api/listings?keyword=%28box%29');
        assert.equal(kwRes.data.count, 1);
        assert.equal(kwRes.data.listings[0].title, 'AMD Ryzen 7 7700');

        const brandKw = await request('/api/listings?keyword=msi');
        assert.equal(brandKw.data.count, 1);

        // Zero matches -> 200 with empty array
        const emptyRes = await request('/api/listings?city=Peshawar');
        assert.equal(emptyRes.status, 200);
        assert.equal(emptyRes.data.count, 0);
        assert.equal(emptyRes.data.totalPages, 0);
        assert.deepEqual(emptyRes.data.listings, []);

        // Invalid query params -> 400
        assert.equal(
            (await request('/api/listings?minPrice=50000&maxPrice=10000')).status,
            400
        );
        assert.equal((await request('/api/listings?minPrice=-10')).status, 400);
        assert.equal((await request('/api/listings?category=Monitor')).status, 400);

        // Malformed & missing ID on GET /:id
        assert.equal((await request('/api/listings/123456789012')).status, 400);
        assert.equal(
            (await request(`/api/listings/${new mongoose.Types.ObjectId()}`)).status,
            404
        );
    });
});
