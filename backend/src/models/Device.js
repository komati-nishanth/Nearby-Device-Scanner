const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema(
  {
    deviceKey: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    sources: {
      type: [String],
      default: []
    },
    firstSeen: {
      type: Date,
      required: true,
      default: Date.now
    },
    lastSeen: {
      type: Date,
      required: true,
      default: Date.now,
      index: true
    },
    sightings: {
      type: Number,
      default: 1
    },
    rssiSmoothed: {
      type: Number,
      required: true,
      default: -70
    },
    rssiRaw: {
      type: Number,
      default: -70
    },
    proximityBand: {
      type: String,
      enum: ['immediate', 'near', 'room', 'far'],
      default: 'room'
    },
    approxDistanceM: {
      type: Number,
      default: null
    },
    deviceType: {
      type: String,
      enum: ['phone', 'watch', 'earbuds', 'laptop', 'tracker', 'unknown'],
      default: 'unknown'
    },
    vendor: {
      type: String,
      default: 'Unknown'
    },
    typeConfidence: {
      type: Number,
      default: 0
    },
    isInfrastructure: {
      type: Boolean,
      default: false
    },
    lastSensorId: {
      type: String,
      default: 'esp32-1'
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

deviceSchema.index({ lastSeen: -1, proximityBand: 1 });

module.exports = mongoose.model('Device', deviceSchema);
