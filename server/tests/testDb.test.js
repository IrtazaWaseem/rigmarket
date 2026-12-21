import 'dotenv/config';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
    clearTestCollections,
    connectTestDB,
    DEFAULT_TEST_MONGO_URI,
    getTestMongoUri,
    teardownTestDB
} from '../src/config/testDb.js';
import User from '../src/models/User.js';

const ORIGINAL_TEST_URI = process.env.MONGO_TEST_URI;

afterEach(() => {
    if (ORIGINAL_TEST_URI === undefined) {
        delete process.env.MONGO_TEST_URI;
    } else {
        process.env.MONGO_TEST_URI = ORIGINAL_TEST_URI;
    }
});

describe('testDb.js — Test Database Configuration & Safety Guards', () => {
    it('returns DEFAULT_TEST_MONGO_URI when MONGO_TEST_URI is unset', () => {
        delete process.env.MONGO_TEST_URI;
        assert.equal(getTestMongoUri(), DEFAULT_TEST_MONGO_URI);
    });

    it('rejects any URI whose database name does not include "test"', () => {
        process.env.MONGO_TEST_URI = 'mongodb://127.0.0.1:27017/rigmarket';
        assert.throws(() => getTestMongoUri(), /Unsafe test database target/i);
    });

    it('connects to rigmarket_test, clears collections, and tears down cleanly', async () => {
        process.env.MONGO_TEST_URI = DEFAULT_TEST_MONGO_URI;

        await connectTestDB();
        assert.equal(mongoose.connection.readyState, 1);
        assert.equal(mongoose.connection.name, 'rigmarket_test');

        await User.create({
            fullName: 'Test DB Probe',
            email: 'probe@rigmarket.test',
            passwordHash: '$2b$10$dummyhash',
            role: 'buyer',
            phone: '0300-0000999',
            city: 'Islamabad'
        });
        assert.equal(await User.countDocuments(), 1);

        await clearTestCollections();
        assert.equal(await User.countDocuments(), 0);

        await teardownTestDB({ drop: true });
        assert.equal(mongoose.connection.readyState, 0);
    });
});
