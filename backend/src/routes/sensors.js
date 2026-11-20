const express = require('express');
const router = express.Router();
const Sensor = require('../models/Sensor');

/**
 * POST /api/sensors/heartbeat
 * Heartbeat forwarded by bridge or direct sensor reporting.
 */
router.post('/heartbeat', async (req, res) => {
  try {
    const { sensorId, heap, dropped, uptimeMs, firmwareVersion, label } = req.body;
    if (!sensorId || typeof sensorId !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid sensorId' });
    }

    const sensor = await Sensor.findOneAndUpdate(
      { sensorId: sensorId.trim() },
      {
        $set: {
          lastHeartbeat: new Date(),
          status: 'online',
          heap: heap !== undefined ? Number(heap) : 0,
          dropped: dropped !== undefined ? Number(dropped) : 0,
          uptimeMs: uptimeMs !== undefined ? Number(uptimeMs) : 0,
          firmwareVersion: firmwareVersion || '1.0.0',
          label: label || `ESP32 (${sensorId})`
        }
      },
      { upsert: true, new: true }
    );

    return res.status(200).json({ status: 'ok', sensor });
  } catch (err) {
    console.error('[API] /sensors/heartbeat error:', err);
    return res.status(500).json({ error: 'Failed to record sensor heartbeat' });
  }
});

/**
 * GET /api/sensors
 * Return list of all sensors with dynamic online/stale/offline status.
 */
router.get('/', async (req, res) => {
  try {
    const sensors = await Sensor.find().lean();
    const now = Date.now();

    const formatted = sensors.map((s) => {
      const lastHbMs = s.lastHeartbeat ? new Date(s.lastHeartbeat).getTime() : 0;
      const ageSec = Math.floor((now - lastHbMs) / 1000);

      let status = 'online';
      if (ageSec > 35) {
        status = 'offline';
      } else if (ageSec > 15) {
        status = 'stale';
      }

      return {
        ...s,
        status,
        lastSeenSecondsAgo: ageSec
      };
    });

    return res.status(200).json({ sensors: formatted });
  } catch (err) {
    console.error('[API] /sensors error:', err);
    return res.status(500).json({ error: 'Failed to retrieve sensors' });
  }
});

module.exports = router;
