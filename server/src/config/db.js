import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

export const connectDB = async (uri = process.env.MONGO_URI, options = {}) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    ...options
  });

  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );

  return connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('MongoDB connection closed');
  }
};

export const getDBStatus = () =>
  READY_STATES[mongoose.connection.readyState] || 'unknown';
