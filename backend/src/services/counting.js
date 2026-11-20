const Device = require('../models/Device');

/**
 * Calculate estimated nearby device count and breakdown within the active window.
 *
 * @param {number} windowSeconds
 * @returns {Promise<object>}
 */
async function getDeviceCountEstimate(windowSeconds = 120) {
  const cutoff = new Date(Date.now() - windowSeconds * 1000);

  // Find all devices active within the window that are not infrastructure
  const activeDevices = await Device.find({
    lastSeen: { $gte: cutoff },
    isInfrastructure: false
  }).lean();

  const totalRawKeys = activeDevices.length;

  let bleCount = 0;
  let wifiCount = 0;
  let bothCount = 0;

  const byBand = {
    immediate: 0,
    near: 0,
    room: 0,
    far: 0
  };

  const byType = {
    phone: 0,
    watch: 0,
    earbuds: 0,
    laptop: 0,
    tracker: 0,
    unknown: 0
  };

  for (const d of activeDevices) {
    const hasBle = d.sources && d.sources.includes('ble');
    const hasWifi = d.sources && d.sources.includes('wifi');

    if (hasBle && hasWifi) {
      bothCount++;
    } else if (hasBle) {
      bleCount++;
    } else if (hasWifi) {
      wifiCount++;
    }

    if (d.proximityBand && byBand[d.proximityBand] !== undefined) {
      byBand[d.proximityBand]++;
    } else {
      byBand.room++;
    }

    if (d.deviceType && byType[d.deviceType] !== undefined) {
      byType[d.deviceType]++;
    } else {
      byType.unknown++;
    }
  }

  // Statistical adjustment for MAC address randomization
  // In a short window (60-120s), most phones emit 1 active randomized key, but occasional
  // address rotation can introduce duplicate keys.
  // We model uncertainty as a range:
  // Low estimate assumes ~20% of ephemeral sightings are duplicated rotations.
  // High estimate is raw unique keys detected.
  const low = Math.max(0, Math.round(totalRawKeys * 0.8));
  const high = totalRawKeys;
  const estimate = Math.round((low + high) / 2);

  return {
    isEstimate: true,
    estimate,
    low,
    high,
    rawUniqueKeys: totalRawKeys,
    activeWindowSeconds: windowSeconds,
    note: 'Count is an approximation based on passive RF broadcast density. Due to MAC address randomization on modern iOS and Android devices, temporary bursts of randomized MAC addresses may cause the estimate to exceed physical device counts. RSSI fluctuations also affect detection range.',
    breakdown: {
      ble: bleCount + bothCount,
      wifi: wifiCount + bothCount,
      exclusiveBle: bleCount,
      exclusiveWifi: wifiCount,
      dualSource: bothCount,
      byBand,
      byType
    }
  };
}

module.exports = {
  getDeviceCountEstimate
};
