import 'dotenv/config';
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { AUTH_RATE_LIMIT_MAX } from '../src/middleware/rateLimitMiddleware.js';

process.env.NODE_ENV = 'test';
const TEST_JWT_SECRET = 'rigmarket_auth_api_test_secret_12345';
process.env.JWT_SECRET = TEST_JWT_SECRET;

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/rigmarket_test';

let server;
let baseUrl;
let rateLimitCallsUsed = 0;

const authRequest = async (
  path,
  { method = 'GET', token, body, counted = false } = {}
) => {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (counted) {
    rateLimitCallsUsed += 1;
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
  await User.syncIndexes();

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

beforeEach(async () => {
  await User.deleteMany({});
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

describe('POST /api/auth/register', () => {
  it('registers buyer and seller, hashes password with bcrypt, and hides passwordHash', async () => {
    const buyerRes = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: {
        fullName: 'Irtaza Buyer',
        email: 'Buyer@RigMarket.pk',
        password: 'StrongPassword123',
        role: 'buyer',
        phone: '0300-1111111',
        city: 'Islamabad'
      }
    });

    assert.equal(buyerRes.status, 201);
    assert.ok(buyerRes.data.token);
    assert.equal(buyerRes.data.user.email, 'buyer@rigmarket.pk');
    assert.equal(buyerRes.data.user.role, 'buyer');
    assert.equal(buyerRes.data.user.passwordHash, undefined);

    const decoded = jwt.verify(buyerRes.data.token, TEST_JWT_SECRET);
    assert.equal(decoded.id, buyerRes.data.user._id);
    assert.equal(decoded.role, 'buyer');

    const stored = await User.findById(buyerRes.data.user._id).select(
      '+passwordHash'
    );
    assert.notEqual(stored.passwordHash, 'StrongPassword123');
    assert.equal(
      await bcrypt.compare('StrongPassword123', stored.passwordHash),
      true
    );

    const sellerRes = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: {
        fullName: 'Ali Seller',
        email: 'seller@rigmarket.pk',
        password: 'StrongPassword123',
        role: 'seller',
        phone: '0300-2222222',
        city: 'Rawalpindi'
      }
    });
    assert.equal(sellerRes.status, 201);
    assert.equal(sellerRes.data.user.role, 'seller');
  });

  it('defaults omitted role to buyer', async () => {
    const res = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: {
        fullName: 'Default Role User',
        email: 'default@rigmarket.pk',
        password: 'StrongPassword123',
        phone: '0300-3333333',
        city: 'Lahore'
      }
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, 'buyer');
  });

  it('rejects duplicate email with 409 Conflict', async () => {
    const payload = {
      fullName: 'Dup User',
      email: 'dup@rigmarket.pk',
      password: 'StrongPassword123',
      role: 'buyer',
      phone: '0300-4444444',
      city: 'Islamabad'
    };

    const first = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: payload
    });
    assert.equal(first.status, 201);

    const second = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: { ...payload, email: 'DUP@rigmarket.pk' }
    });
    assert.equal(second.status, 409);
    assert.equal(second.data.success, false);
  });

  it('blocks admin self-registration and invalid inputs with 400', async () => {
    const adminAttempt = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: {
        fullName: 'Sneaky Admin',
        email: 'admin@rigmarket.pk',
        password: 'StrongPassword123',
        role: 'admin',
        phone: '0300-5555555',
        city: 'Islamabad'
      }
    });
    assert.equal(adminAttempt.status, 400);
    assert.equal(adminAttempt.data.success, false);

    const shortPassword = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: {
        fullName: 'Short Pass',
        email: 'short@rigmarket.pk',
        password: '123',
        phone: '0300-5555555',
        city: 'Islamabad'
      }
    });
    assert.equal(shortPassword.status, 400);

    const missingFields = await authRequest('/api/auth/register', {
      method: 'POST',
      counted: true,
      body: { email: 'only@rigmarket.pk' }
    });
    assert.equal(missingFields.status, 400);
  });
});

describe('POST /api/auth/login & GET /api/auth/me', () => {
  it('logs in active user, rejects bad credentials and inactive user, and returns /me without passwordHash', async () => {
    const passwordHash = await bcrypt.hash('CorrectPass123', 10);
    const activeUser = await User.create({
      fullName: 'Active Buyer',
      email: 'active@rigmarket.pk',
      passwordHash,
      role: 'buyer',
      phone: '0300-6666666',
      city: 'Islamabad',
      isActive: true
    });

    await User.create({
      fullName: 'Suspended Buyer',
      email: 'suspended@rigmarket.pk',
      passwordHash,
      role: 'buyer',
      phone: '0300-7777777',
      city: 'Karachi',
      isActive: false
    });

    const loginOk = await authRequest('/api/auth/login', {
      method: 'POST',
      counted: true,
      body: { email: 'ACTIVE@rigmarket.pk', password: 'CorrectPass123' }
    });
    assert.equal(loginOk.status, 200);
    assert.ok(loginOk.data.token);
    assert.equal(loginOk.data.user.passwordHash, undefined);
    assert.equal(loginOk.data.user._id, activeUser._id.toString());

    const wrongPass = await authRequest('/api/auth/login', {
      method: 'POST',
      counted: true,
      body: { email: 'active@rigmarket.pk', password: 'WrongPassword' }
    });
    assert.equal(wrongPass.status, 401);

    const inactiveRes = await authRequest('/api/auth/login', {
      method: 'POST',
      counted: true,
      body: { email: 'suspended@rigmarket.pk', password: 'CorrectPass123' }
    });
    assert.equal(inactiveRes.status, 401);
    assert.match(inactiveRes.data.message, /deactivated/i);

    const missingBody = await authRequest('/api/auth/login', {
      method: 'POST',
      counted: true,
      body: { email: 'active@rigmarket.pk' }
    });
    assert.equal(missingBody.status, 400);

    // GET /api/auth/me
    const meOk = await authRequest('/api/auth/me', {
      token: loginOk.data.token
    });
    assert.equal(meOk.status, 200);
    assert.equal(meOk.data.user.email, 'active@rigmarket.pk');
    assert.equal(meOk.data.user.passwordHash, undefined);

    const meNoToken = await authRequest('/api/auth/me');
    assert.equal(meNoToken.status, 401);
  });
});

describe('authRateLimiter', () => {
  it('returns 429 with standard error contract after exceeding auth request limit', async () => {
    const remainingAllowed = Math.max(0, AUTH_RATE_LIMIT_MAX - rateLimitCallsUsed);

    for (let i = 0; i < remainingAllowed; i += 1) {
      const res = await authRequest('/api/auth/login', {
        method: 'POST',
        counted: true,
        body: { email: 'nobody@rigmarket.pk', password: 'WrongPassword' }
      });
      assert.equal(res.status, 401);
    }

    const blocked = await authRequest('/api/auth/login', {
      method: 'POST',
      counted: true,
      body: { email: 'nobody@rigmarket.pk', password: 'WrongPassword' }
    });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.data.success, false);
    assert.deepEqual(blocked.data.errors, []);
  });
});
