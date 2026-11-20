const express = require('express');
const router = express.Router();
const Reading = require('../models/Reading');
const Device = require('../models/Device');
const Sensor = require('../models/Sensor');
const { smoothRssi } = require('../services/smoothing');
const { getProximityBand, calculateDistanceM } = require('../services/distance');
const { classifyDevice } = require('../services/classify');

/**
 * Validate a single reading item
 */
function validateReading(item) {
  if (!item || typeof item !== 'object') return 'Invalid reading payload';
  if (!item.sensorId || typeof item.sensorId !== 'string') return 'Missing or invalid sensorId';
  if (item.source !== 'ble' && item.source !== 'wifi') return 'source must be "ble" or "wifi"';
  if (!item.deviceKey || !/^[a-fA-F0-9]{16}$/.test(item.deviceKey)) {
    return 'deviceKey must be a 16-character hexadecimal HMAC string';
  }
  const rssi = Number(item.rssi);
  if (isNaN(rssi) || rssi > 0 || rssi < -120) {
    return 'rssi must be a negative number between -120 and 0 dBm';
  }
  return null;
}

/**
 * POST /api/readings/batch
 * Ingest a batch of readings from Python bridge or simulator.
 */
router.post('/batch', async (req, res) => {
  try {
    const rawReadings = Array.isArray(req.body) ? req.body : req.body.readings;
    if (!Array.isArray(rawReadings) || rawReadings.length === 0) {
      return res.status(400).json({ error: 'Body must be a non-empty array of readings' });
    }

    const validReadings = [];
    const errors = [];
    const now = new Date();

    for (let i = 0; i < rawReadings.length; i++) {
      const item = rawReadings[i];
      const err = validateReading(item);
      if (err) {
        errors.push({ index: i, error: err });
        continue;
      }

      let parsedTs = item.ts ? new Date(item.ts) : now;
      if (isNaN(parsedTs.getTime())) {
        parsedTs = now;
      }

      validReadings.push({
        sensorId: item.sensorId.trim(),
        source: item.source,
        deviceKey: item.deviceKey.toLowerCase().trim(),
        rssi: Math.round(Number(item.rssi)),
        ts: parsedTs,
        meta: item.meta || {}
      });
    }

    if (validReadings.length === 0) {
      return res.status(400).json({
        accepted: 0,
        rejected: errors.length,
        errors
      });
    }

    // 1. Bulk insert raw readings to MongoDB (with TTL index)
    await Reading.insertMany(validReadings, { ordered: false });

    // 2. Aggregate & update Device records
    // Group batch by deviceKey to reduce DB writes
    const deviceMap = new Map();
    for (const r of validReadings) {
      if (!deviceMap.has(r.deviceKey)) {
        deviceMap.set(r.deviceKey, []);
      }
      deviceMap.get(r.deviceKey).push(r);
    }

    const sensorCounts = new Map();

    for (const [deviceKey, readingsList] of deviceMap.entries()) {
      // Find existing device to fetch baseline smoothed RSSI
      const existing = await Device.findOne({ deviceKey });
      let currentSmoothed = existing ? existing.rssiSmoothed : null;
      let lastSeen = existing ? existing.lastSeen : new Date(0);
      let existingSources = new Set(existing ? existing.sources : []);
      let latestMeta = existing ? existing.meta : {};
      let primarySource = readingsList[0].source;
      let latestRssiRaw = readingsList[0].rssi;
      let sensorId = readingsList[0].sensorId;

      for (const r of readingsList) {
        existingSources.add(r.source);
        currentSmoothed = smoothRssi(deviceKey, r.rssi, r.ts, currentSmoothed);
        if (r.ts > lastSeen) {
          lastSeen = r.ts;
          latestMeta = r.meta;
          primarySource = r.source;
          latestRssiRaw = r.rssi;
          sensorId = r.sensorId;
        }

        sensorCounts.set(r.sensorId, (sensorCounts.get(r.sensorId) || 0) + 1);
      }

      const proximityBand = getProximityBand(currentSmoothed);
      const approxDistanceM = calculateDistanceM(currentSmoothed, primarySource);
      const classification = classifyDevice(primarySource, latestMeta);

      await Device.findOneAndUpdate(
        { deviceKey },
        {
          $setOnInsert: { firstSeen: readingsList[0].ts },
          $set: {
            lastSeen,
            rssiSmoothed: currentSmoothed,
            rssiRaw: latestRssiRaw,
            proximityBand,
            approxDistanceM,
            deviceType: classification.deviceType,
            vendor: classification.vendor,
            typeConfidence: classification.typeConfidence,
            lastSensorId: sensorId,
            meta: latestMeta
          },
          $addToSet: { sources: { $each: Array.from(existingSources) } },
          $inc: { sightings: readingsList.length }
        },
        { upsert: true, new: true }
      );
    }

    // 3. Update sensor received counts
    for (const [sId, count] of sensorCounts.entries()) {
      await Sensor.findOneAndUpdate(
        { sensorId: sId },
        {
          $inc: { readingsReceived: count },
          $set: { status: 'online', lastHeartbeat: now }
        },
        { upsert: true }
      );
    }

    return res.status(200).json({
      accepted: validReadings.length,
      rejected: errors.length,
      errors: errors.slice(0, 10)
    });
  } catch (err) {
    console.error('[API] /readings/batch error:', err);
    return res.status(500).json({ error: 'Internal server error processing readings batch' });
  }
});

module.exports = router;
