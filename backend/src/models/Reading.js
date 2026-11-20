const mongoose = require('mongoose');
const config = require('../config');

const readingSchema = new mongoose.Schema(
  {
    sensorId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    source: {
      type: String,
      required: true,
      enum: ['ble', 'wifi'],
      index: true
    },
    deviceKey: {
      type: String,
      required: true,
      index: true,
      trim: true,
      validate: {
        validator: (v) => /^[a-fA-F0-9]{16}$/.test(v),
        message: (props) => `${props.value} is not a valid 16-hex HMAC deviceKey!`
      }
    },
    rssi: {
      type: Number,
      required: true,
      min: -120,
      max: 0
    },
    ts: {
      type: Date,
      required: true,
      default: Date.now
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: false,
    versionKey: false
  }
);

// TTL Index: automatically expire readings after configured duration
readingSchema.index({ ts: 1 }, { expireAfterSeconds: config.readingsTtlSeconds });
// Compound query index for fast timeline and per-device queries
readingSchema.index({ deviceKey: 1, ts: -1 });
readingSchema.index({ sensorId: 1, ts: -1 });

module.exports = mongoose.model('Reading', readingSchema);
