const mongoose = require('mongoose');
const config = require('./config');

/**
 * Connect to MongoDB.
 */
async function connectDB(explicitUri) {
  const uri = explicitUri || config.mongoUri || 'mongodb://localhost:27017/nearby_scan';

  mongoose.connection.on('connected', () => {
    console.log(`[DB] Connected to MongoDB at: ${uri}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('[DB] MongoDB disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000
  });

  return { uri };
}

async function closeDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, closeDB };
