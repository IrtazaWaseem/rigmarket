import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { AppError } from '../src/utils/AppError.js';
import { asyncHandler } from '../src/utils/asyncHandler.js';

process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173';

let server;
let baseUrl;

before(async () => {
    const app = createApp({
        registerExtraRoutes: (instance) => {
            // Echo route to verify JSON parsing
            instance.post('/api/_test/echo', (req, res) => {
                res.status(200).json({ success: true, received: req.body });
            });

            // Probe routes for each centralized error category
            instance.get('/api/_test/cast-error', (req, res, next) => {
                const err = new Error('Cast to ObjectId failed');
                err.name = 'CastError';
                err.path = '_id';
                err.value = 'not-an-object-id';
                next(err);
            });

            instance.get('/api/_test/validation-error', (req, res, next) => {
                const err = new Error('Listing validation failed');
                err.name = 'ValidationError';
                err.errors = {
                    price: { message: 'Price must be at least 500 PKR' },
                    title: { message: 'Title is required' }
                };
                next(err);
            });

            instance.get('/api/_test/duplicate-error', (req, res, next) => {
                const err = new Error('E11000 duplicate key error');
                err.code = 11000;
                err.keyValue = { email: 'user@example.com' };
                next(err);
            });

            instance.get(
                '/api/_test/operational-error',
                asyncHandler(async () => {
                    throw new AppError('Listing ownership required', 403, ['Forbidden action']);
                })
            );

            instance.get('/api/_test/unknown-error', (req, res, next) => {
                next(new Error('Unexpected database socket crash'));
            });
        }
    });

    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
});

describe('RigMarket Foundational Backend', () => {
    it('1. GET /api/health returns 200 OK with security and CORS headers', async () => {
        const res = await fetch(`${baseUrl}/api/health`, {
            headers: { Origin: 'http://localhost:5173' }
        });
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.equal(body.success, true);
        assert.equal(body.service, 'rigmarket-api');
        assert.equal(body.status, 'ok');
        assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
        assert.ok(res.headers.get('x-content-type-options'), 'Helmet header missing');
    });

    it('2. Unknown route returns 404 in standard error contract', async () => {
        const res = await fetch(`${baseUrl}/api/non-existent-route`);
        const body = await res.json();

        assert.equal(res.status, 404);
        assert.equal(body.success, false);
        assert.match(body.message, /Route not found/);
        assert.deepEqual(body.errors, []);
    });

    it('3. MongoDB connection failure rejects cleanly on missing or unreachable URI', async () => {
        await assert.rejects(
            () => connectDB(''),
            /MONGO_URI is not defined/
        );

        await assert.rejects(
            () =>
                connectDB('mongodb://127.0.0.1:27999/rigmarket_unreachable', {
                    serverSelectionTimeoutMS: 500,
                    connectTimeoutMS: 500
                }),
            (err) => Boolean(err && err.message)
        );
    });

    it('4a. JSON parsing accepts valid JSON payloads', async () => {
        const res = await fetch(`${baseUrl}/api/_test/echo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ part: 'RTX 5060 Ti', tdpWatts: 180 })
        });
        const body = await res.json();

        assert.equal(res.status, 200);
        assert.deepEqual(body.received, { part: 'RTX 5060 Ti', tdpWatts: 180 });
    });

    it('4b. JSON parsing rejects malformed JSON with 400 and error contract', async () => {
        const res = await fetch(`${baseUrl}/api/_test/echo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{"part": "broken-json"'
        });
        const body = await res.json();

        assert.equal(res.status, 400);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Invalid JSON payload');
        assert.ok(Array.isArray(body.errors) && body.errors.length > 0);
    });

    it('4c. JSON parsing rejects payloads larger than 100kb with 413', async () => {
        const oversizedPayload = JSON.stringify({ data: 'x'.repeat(110 * 1024) });
        const res = await fetch(`${baseUrl}/api/_test/echo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: oversizedPayload
        });
        const body = await res.json();

        assert.equal(res.status, 413);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Request payload too large');
    });

    it('5a. Centralized error handler maps Mongoose CastError -> 400', async () => {
        const res = await fetch(`${baseUrl}/api/_test/cast-error`);
        const body = await res.json();

        assert.equal(res.status, 400);
        assert.equal(body.success, false);
        assert.match(body.message, /Invalid _id/);
        assert.ok(Array.isArray(body.errors) && body.errors.length === 1);
    });

    it('5b. Centralized error handler maps Mongoose ValidationError -> 400', async () => {
        const res = await fetch(`${baseUrl}/api/_test/validation-error`);
        const body = await res.json();

        assert.equal(res.status, 400);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Validation failed');
        assert.equal(body.errors.length, 2);
    });

    it('5c. Centralized error handler maps MongoDB duplicate key 11000 -> 409', async () => {
        const res = await fetch(`${baseUrl}/api/_test/duplicate-error`);
        const body = await res.json();

        assert.equal(res.status, 409);
        assert.equal(body.success, false);
        assert.match(body.message, /Duplicate value for email/);
        assert.deepEqual(body.errors, ['email already exists']);
    });

    it('5d. Centralized error handler preserves custom operational AppError status', async () => {
        const res = await fetch(`${baseUrl}/api/_test/operational-error`);
        const body = await res.json();

        assert.equal(res.status, 403);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Listing ownership required');
        assert.deepEqual(body.errors, ['Forbidden action']);
    });

    it('5e. Centralized error handler masks unknown errors as 500', async () => {
        const res = await fetch(`${baseUrl}/api/_test/unknown-error`);
        const body = await res.json();

        assert.equal(res.status, 500);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Internal server error');
        assert.deepEqual(body.errors, []);
    });
});
