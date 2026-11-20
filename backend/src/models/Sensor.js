const mongoose = require('mongoose');

const sensorSchema = new mongoose.Schema(
  {
    sensorId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    label: {
      type: String,
      default: 'ESP32 Scanner'
    },
    lastHeartbeat: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['online', 'stale', 'offline'],
      default: 'online'
    },
    uptimeMs: {
      type: Number,
      default: 0
    },
    heap: {
      type: Number,
      default: 0
    },
    dropped: {
      type: Number,
      default: 0
    },
    readingsReceived: {
      type: Number,
      default: 0
    },
    firmwareVersion: {
      type: String,
      default: '1.0.0'
    },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

module.exports = mongoose.model('Sensor', sensorSchema);
