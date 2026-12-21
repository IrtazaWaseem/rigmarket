import mongoose from 'mongoose';

export const DEFAULT_TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/rigmarket_test';

export const getTestMongoUri = () => {
  const uri = process.env.MONGO_TEST_URI?.trim() || DEFAULT_TEST_MONGO_URI;
  const dbNameMatch = uri.match(/\/([^/?]+)(?:\?|$)/);
  const dbName = (dbNameMatch?.[1] || '').toLowerCase();

  if (!dbName.includes('test')) {
    throw new Error(
      `Unsafe test database target '${dbName}'. MONGO_TEST_URI must point to a dedicated test database (name containing 'test').`
    );
  }

  return uri;
};

export const connectTestDB = async (options = {}) => {
  const uri = getTestMongoUri();
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    ...options
  });
};

export const clearTestCollections = async () => {
  if (mongoose.connection.readyState !== 1) return;
  const dbName = (mongoose.connection.name || '').toLowerCase();
  if (!dbName.includes('test')) {
    throw new Error(`Refusing to clear non-test database '${dbName}'.`);
  }

  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

export const teardownTestDB = async ({ drop = true } = {}) => {
  if (mongoose.connection.readyState !== 1) return;

  if (drop) {
    const dbName = (mongoose.connection.name || '').toLowerCase();
    if (!dbName.includes('test')) {
      throw new Error(`Refusing to drop non-test database '${dbName}'.`);
    }
    await mongoose.connection.dropDatabase();
  }

  await mongoose.disconnect();
};
