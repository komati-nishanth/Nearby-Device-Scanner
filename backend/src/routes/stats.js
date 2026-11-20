const express = require('express');
const router = express.Router();
const Reading = require('../models/Reading');
const { getDeviceCountEstimate } = require('../services/counting');

/**
 * GET /api/stats/count?window=300
 * Returns estimated device count with uncertainty range, breakdown, and plain-language explanation.
 */
router.get('/count', async (req, res) => {
  try {
    const windowSeconds = parseInt(req.query.window, 10) || 120;
    const result = await getDeviceCountEstimate(windowSeconds);
    return res.status(200).json(result);
  } catch (err) {
    console.error('[API] /stats/count error:', err);
    return res.status(500).json({ error: 'Failed to compute device count estimate' });
  }
});

/**
 * GET /api/stats/timeline?bucket=60&window=3600
 * Time-bucketed statistics of sightings and unique devices.
 */
router.get('/timeline', async (req, res) => {
  try {
    const windowSeconds = parseInt(req.query.window, 10) || 3600; // default 1 hour
    const bucketSeconds = parseInt(req.query.bucket, 10) || 60; // default 1 min
    const bucketMs = bucketSeconds * 1000;
    const cutoff = new Date(Date.now() - windowSeconds * 1000);

    // MongoDB aggregation pipeline for time bucketing
    const pipeline = [
      {
        $match: {
          ts: { $gte: cutoff }
        }
      },
      {
        $group: {
          _id: {
            $toDate: {
              $subtract: [
                { $toLong: '$ts' },
                { $mod: [{ $toLong: '$ts' }, bucketMs] }
              ]
            }
          },
          readingsCount: { $sum: 1 },
          uniqueDevices: { $addToSet: '$deviceKey' },
          bleCount: {
            $sum: { $cond: [{ $eq: ['$source', 'ble'] }, 1, 0] }
          },
          wifiCount: {
            $sum: { $cond: [{ $eq: ['$source', 'wifi'] }, 1, 0] }
          },
          avgRssi: { $avg: '$rssi' }
        }
      },
      {
        $project: {
          timestamp: '$_id',
          readingsCount: 1,
          uniqueDevicesCount: { $size: '$uniqueDevices' },
          bleCount: 1,
          wifiCount: 1,
          avgRssi: { $round: ['$avgRssi', 1] }
        }
      },
      {
        $sort: { timestamp: 1 }
      }
    ];

    const buckets = await Reading.aggregate(pipeline);

    return res.status(200).json({
      isEstimate: true,
      windowSeconds,
      bucketSeconds,
      timeline: buckets
    });
  } catch (err) {
    console.error('[API] /stats/timeline error:', err);
    return res.status(500).json({ error: 'Failed to generate timeline statistics' });
  }
});

module.exports = router;
