const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: parseInt(process.env.PORT, 10) || 4000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/nearby_scan',
  readingsTtlSeconds: parseInt(process.env.READINGS_TTL_SECONDS, 10) || 86400, // 24 hours
  activeWindowSeconds: parseInt(process.env.ACTIVE_WINDOW_SECONDS, 10) || 120, // 2 minutes for active presence
  smoothing: {
    windowSize: 10,
    windowDurationMs: 10000,
    emaAlpha: 0.3,
    outlierThresholdDb: 15
  },
  proximityBands: {
    immediate: -50,
    near: -65,
    room: -80
  },
  pathLoss: {
    ble: { txPower1m: -59, n: 2.5 },
    wifi: { txPower1m: -45, n: 2.5 }
  }
};
