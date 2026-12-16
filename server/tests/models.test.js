import 'dotenv/config';
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Listing from '../src/models/Listing.js';
import SavedBuild from '../src/models/SavedBuild.js';
import Offer from '../src/models/Offer.js';

const getTestMongoUri = () => {
  if (process.env.MONGO_TEST_URI) {
    return process.env.MONGO_TEST_URI;
  }
  return 'mongodb://127.0.0.1:27017/rigmarket_test';
};

before(async () => {
  await mongoose.connect(getTestMongoUri(), { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    User.syncIndexes(),
    Listing.syncIndexes(),
    SavedBuild.syncIndexes(),
    Offer.syncIndexes()
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Listing.deleteMany({}),
    SavedBuild.deleteMany({}),
    Offer.deleteMany({})
  ]);
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Collection names & indexes', () => {
  it('resolves exact collection names: users, listings, savedbuilds, offers', () => {
    assert.equal(User.collection.collectionName, 'users');
    assert.equal(Listing.collection.collectionName, 'listings');
    assert.equal(SavedBuild.collection.collectionName, 'savedbuilds');
    assert.equal(Offer.collection.collectionName, 'offers');
  });

  it('creates required compound index { category: 1, status: 1, price: 1 } on listings', async () => {
    const indexes = await Listing.collection.indexes();
    const hasCompoundIndex = indexes.some(
      (idx) =>
        idx.key &&
        idx.key.category === 1 &&
        idx.key.status === 1 &&
        idx.key.price === 1
    );
    assert.equal(hasCompoundIndex, true);
  });
});

describe('User Model', () => {
  const validUserData = {
    fullName: '  Irtaza Waseem  ',
    email: '  IRTAZA@Example.com  ',
    passwordHash: '$2b$10$hashedpasswordplaceholder',
    phone: '0300-1234567',
    city: 'Islamabad'
  };

  it('saves valid user with defaults, normalization, and hidden passwordHash', async () => {
    const created = await User.create(validUserData);

    assert.equal(created.fullName, 'Irtaza Waseem');
    assert.equal(created.email, 'irtaza@example.com');
    assert.equal(created.role, 'buyer');
    assert.equal(created.isActive, true);
    assert.ok(created.createdAt instanceof Date);
    assert.ok(created.updatedAt instanceof Date);
    assert.equal(created.toJSON().passwordHash, undefined);

    const queriedDefault = await User.findById(created._id);
    assert.equal(queriedDefault.passwordHash, undefined);

    const queriedWithPassword = await User.findById(created._id).select('+passwordHash');
    assert.equal(queriedWithPassword.passwordHash, validUserData.passwordHash);
  });

  it('rejects invalid fullName length, invalid role, and missing required fields', async () => {
    const shortNameUser = new User({ ...validUserData, fullName: 'Al' });
    await assert.rejects(() => shortNameUser.validate(), /at least 3 characters/);

    const longNameUser = new User({ ...validUserData, fullName: 'A'.repeat(81) });
    await assert.rejects(() => longNameUser.validate(), /cannot exceed 80 characters/);

    const badRoleUser = new User({ ...validUserData, role: 'moderator' });
    await assert.rejects(() => badRoleUser.validate(), /Role must be buyer, seller, or admin/);

    const missingPhoneUser = new User({ ...validUserData, phone: '' });
    await assert.rejects(() => missingPhoneUser.validate(), /Phone number is required/);
  });

  it('enforces unique email constraint (duplicate key 11000)', async () => {
    await User.create(validUserData);
    await assert.rejects(
      () => User.create({ ...validUserData, email: 'irtaza@example.com' }),
      (err) => err.code === 11000
    );
  });
});

describe('Listing Model', () => {
  const dummySellerId = new mongoose.Types.ObjectId();

  const validListingData = {
    sellerId: dummySellerId,
    title: 'AMD Ryzen 7 7700',
    category: 'CPU',
    brand: 'AMD',
    condition: 'Used - Good',
    price: 68000,
    description: 'Used for 6 months, never overclocked, original box available.',
    specs: {
      socket: 'am5',
      tdpWatts: 65,
      performanceScore: 84
    }
  };

  it('saves valid listing, uppercases socket, applies defaults, and keeps capacityGB optional', async () => {
    const listing = await Listing.create(validListingData);

    assert.equal(listing.specs.socket, 'AM5');
    assert.equal(listing.specs.memoryType, 'N/A');
    assert.equal(listing.specs.capacityGB, undefined);
    assert.equal(listing.specs.wattage, 0);
    assert.equal(listing.status, 'available');
    assert.ok(listing.createdAt instanceof Date);
  });

  it('rejects price < 500, invalid category/condition/memoryType, and out-of-range specs', async () => {
    await assert.rejects(
      () => new Listing({ ...validListingData, price: 499 }).validate(),
      /at least 500 PKR/
    );

    await assert.rejects(
      () => new Listing({ ...validListingData, category: 'Monitor' }).validate(),
      /Invalid hardware category/
    );

    await assert.rejects(
      () => new Listing({ ...validListingData, condition: 'Broken' }).validate(),
      /Condition must be/
    );

    await assert.rejects(
      () =>
        new Listing({
          ...validListingData,
          specs: { ...validListingData.specs, memoryType: 'DDR3' }
        }).validate(),
      /Invalid memory type/
    );

    await assert.rejects(
      () =>
        new Listing({
          ...validListingData,
          specs: { ...validListingData.specs, performanceScore: 101 }
        }).validate(),
      /cannot exceed 100/
    );

    await assert.rejects(
      () =>
        new Listing({
          ...validListingData,
          specs: { ...validListingData.specs, capacityGB: 0 }
        }).validate(),
      /at least 1 GB/
    );

    await assert.rejects(
      () =>
        new Listing({
          ...validListingData,
          description: 'D'.repeat(1001)
        }).validate(),
      /cannot exceed 1000 characters/
    );
  });
});

describe('SavedBuild Model', () => {
  const userId = new mongoose.Types.ObjectId();
  const makeIds = (count) =>
    Array.from({ length: count }, () => new mongoose.Types.ObjectId());

  const validReport = {
    isCompatible: true,
    estimatedWattage: 345,
    recommendedPsuWatts: 450,
    bottleneckStatus: 'Balanced',
    issues: [],
    warnings: ['No PSU selected; recommended minimum PSU is 450W']
  };

  it('accepts valid build with 2 to 6 listings and exact bottleneckStatus enum', async () => {
    const build = await SavedBuild.create({
      userId,
      buildName: '1440p AM5 Rig',
      listingIds: makeIds(3),
      totalPrice: 185000,
      compatibilityReport: validReport
    });

    assert.equal(build.listingIds.length, 3);
    assert.equal(build.compatibilityReport.bottleneckStatus, 'Balanced');
    assert.deepEqual(build.compatibilityReport.issues, []);
    assert.ok(build.createdAt instanceof Date);
  });

  it('enforces 2-6 listingIds, non-negative prices/watts, and valid bottleneckStatus', async () => {
    // Fewer than 2 listings
    await assert.rejects(
      () =>
        new SavedBuild({
          userId,
          buildName: 'Too Small',
          listingIds: makeIds(1),
          totalPrice: 50000,
          compatibilityReport: validReport
        }).validate(),
      /between 2 and 6 listings/
    );

    // More than 6 listings
    await assert.rejects(
      () =>
        new SavedBuild({
          userId,
          buildName: 'Too Big',
          listingIds: makeIds(7),
          totalPrice: 300000,
          compatibilityReport: validReport
        }).validate(),
      /between 2 and 6 listings/
    );

    // Invalid bottleneckStatus
    await assert.rejects(
      () =>
        new SavedBuild({
          userId,
          buildName: 'Bad Enum',
          listingIds: makeIds(2),
          totalPrice: 90000,
          compatibilityReport: { ...validReport, bottleneckStatus: 'Heavy Bottleneck' }
        }).validate(),
      /Invalid bottleneck status/
    );

    // Negative totalPrice
    await assert.rejects(
      () =>
        new SavedBuild({
          userId,
          buildName: 'Negative Price',
          listingIds: makeIds(2),
          totalPrice: -10,
          compatibilityReport: validReport
        }).validate(),
      /cannot be negative/
    );
  });
});

describe('Offer Model & Cross-Model Populate', () => {
  it('saves valid offer with defaults and supports populate across all four models', async () => {
    const seller = await User.create({
      fullName: 'Ali Seller',
      email: 'seller@rigmarket.pk',
      passwordHash: 'hash1',
      role: 'seller',
      phone: '0311-1111111',
      city: 'Islamabad'
    });

    const buyer = await User.create({
      fullName: 'Faisal Buyer',
      email: 'buyer@rigmarket.pk',
      passwordHash: 'hash2',
      role: 'buyer',
      phone: '0322-2222222',
      city: 'Rawalpindi'
    });

    const cpu = await Listing.create({
      sellerId: seller._id,
      title: 'Ryzen 7 7700',
      category: 'CPU',
      brand: 'AMD',
      condition: 'Used - Good',
      price: 68000,
      description: 'Tested working.',
      specs: { socket: 'AM5', tdpWatts: 65, performanceScore: 84 }
    });

    const mobo = await Listing.create({
      sellerId: seller._id,
      title: 'MSI PRO B650-S WIFI',
      category: 'Motherboard',
      brand: 'MSI',
      condition: 'Like New',
      price: 46000,
      description: 'Complete box.',
      specs: { socket: 'AM5', memoryType: 'DDR5' }
    });

    const offer = await Offer.create({
      listingId: cpu._id,
      buyerId: buyer._id,
      sellerId: seller._id,
      offeredPrice: 64000,
      message: 'Can pick up in Islamabad today'
    });

    assert.equal(offer.status, 'pending');
    assert.equal(offer.respondedAt, null);

    const populatedOffer = await Offer.findById(offer._id)
      .populate('listingId', 'title price')
      .populate('buyerId', 'fullName city')
      .populate('sellerId', 'fullName city');

    assert.equal(populatedOffer.listingId.title, 'Ryzen 7 7700');
    assert.equal(populatedOffer.buyerId.fullName, 'Faisal Buyer');
    assert.equal(populatedOffer.sellerId.fullName, 'Ali Seller');

    const savedBuild = await SavedBuild.create({
      userId: buyer._id,
      buildName: 'Starter AM5 Combo',
      listingIds: [cpu._id, mobo._id],
      totalPrice: 114000,
      compatibilityReport: {
        isCompatible: true,
        estimatedWattage: 165,
        recommendedPsuWatts: 450,
        bottleneckStatus: 'Incomplete Build',
        issues: [],
        warnings: ['No PSU selected; recommended minimum PSU is 450W']
      }
    });

    const populatedBuild = await SavedBuild.findById(savedBuild._id)
      .populate('userId', 'fullName')
      .populate('listingIds', 'title category');

    assert.equal(populatedBuild.userId.fullName, 'Faisal Buyer');
    assert.equal(populatedBuild.listingIds.length, 2);
    assert.equal(populatedBuild.listingIds[0].category, 'CPU');
  });

  it('rejects offeredPrice < 100, invalid status, and message > 300 chars', async () => {
    const baseOffer = {
      listingId: new mongoose.Types.ObjectId(),
      buyerId: new mongoose.Types.ObjectId(),
      sellerId: new mongoose.Types.ObjectId(),
      offeredPrice: 5000
    };

    await assert.rejects(
      () => new Offer({ ...baseOffer, offeredPrice: 99 }).validate(),
      /at least 100 PKR/
    );

    await assert.rejects(
      () => new Offer({ ...baseOffer, status: 'countered' }).validate(),
      /Offer status must be/
    );

    await assert.rejects(
      () => new Offer({ ...baseOffer, message: 'M'.repeat(301) }).validate(),
      /cannot exceed 300 characters/
    );
  });
});
