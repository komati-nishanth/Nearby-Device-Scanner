const config = require('../config');

/**
 * Categorize smoothed RSSI into discrete proximity bands.
 * Immediate: > -50 dBm
 * Near:      -50 to -65 dBm
 * Room:      -65 to -80 dBm
 * Far:       < -80 dBm
 *
 * @param {number} rssi
 * @returns {'immediate'|'near'|'room'|'far'}
 */
function getProximityBand(rssi) {
  const { immediate, near, room } = config.proximityBands;
  if (rssi > immediate) return 'immediate';
  if (rssi > near) return 'near';
  if (rssi >= room) return 'room';
  return 'far';
}

/**
 * Estimate physical distance using the Log-Distance Path Loss Model:
 * d = 10 ^ ((txPower1m - rssi) / (10 * n))
 *
 * Note: RSSI is heavily affected by multi-path interference, obstacles, antenna orientation,
 * and device power modes. This calculation provides an illustrative approximation only.
 *
 * @param {number} rssi
 * @param {'ble'|'wifi'} source
 * @returns {number} distance in meters (rounded to 1 decimal place)
 */
function calculateDistanceM(rssi, source = 'ble') {
  if (rssi >= 0 || rssi < -110) return null;

  const profile = config.pathLoss[source] || config.pathLoss.ble;
  const { txPower1m, n } = profile;

  const exponent = (txPower1m - rssi) / (10 * n);
  const distance = Math.pow(10, exponent);

  // Cap within reasonable physical bounds (0.1m - 35m)
  const clamped = Math.max(0.1, Math.min(35.0, distance));
  return Math.round(clamped * 10) / 10;
}

module.exports = {
  getProximityBand,
  calculateDistanceM
};
