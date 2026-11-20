const express = require('express');
const router = express.Router();
const Device = require('../models/Device');
const Reading = require('../models/Reading');

/**
 * GET /api/devices?window=300
 * Fetch devices observed within the last `window` seconds (default 300).
 */
router.get('/', async (req, res) => {
  try {
    const windowSeconds = parseInt(req.query.window, 10) || 300;
    const cutoff = new Date(Date.now() - windowSeconds * 1000);

    const devices = await Device.find({
      lastSeen: { $gte: cutoff }
    })
      .sort({ lastSeen: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      windowSeconds,
      count: devices.length,
      devices
    });
  } catch (err) {
    console.error('[API] /devices error:', err);
    return res.status(500).json({ error: 'Failed to retrieve active devices' });
  }
});

/**
 * GET /api/devices/:deviceKey/history?window=900
 * Fetch recent RSSI readings time series for a single deviceKey.
 */
router.get('/:deviceKey/history', async (req, res) => {
  try {
    const { deviceKey } = req.params;
    const windowSeconds = parseInt(req.query.window, 10) || 900;
    const cutoff = new Date(Date.now() - windowSeconds * 1000);

    if (!deviceKey || !/^[a-fA-F0-9]{16}$/.test(deviceKey)) {
      return res.status(400).json({ error: 'Invalid 16-hex deviceKey parameter' });
    }

    const readings = await Reading.find({
      deviceKey: deviceKey.toLowerCase(),
      ts: { $gte: cutoff }
    })
      .sort({ ts: 1 })
      .limit(500)
      .select('rssi ts source sensorId -_id')
      .lean();

    const device = await Device.findOne({ deviceKey: deviceKey.toLowerCase() }).lean();

    return res.status(200).json({
      deviceKey: deviceKey.toLowerCase(),
      windowSeconds,
      device: device || null,
      historyCount: readings.length,
      history: readings
    });
  } catch (err) {
    console.error('[API] /devices/:deviceKey/history error:', err);
    return res.status(500).json({ error: 'Failed to retrieve device history' });
  }
});

module.exports = router;
