const config = require('../config');

// In-memory sliding window cache per deviceKey: { deviceKey: [ { rssi, ts } ] }
const deviceWindows = new Map();

/**
 * Computes the median of an array of numbers.
 */
function computeMedian(values) {
  if (!values || values.length === 0) return -70;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return sorted[mid];
  }
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Clean up old window entries for devices not seen in the last 15 minutes.
 */
function pruneWindows(maxAgeMs = 15 * 60 * 1000) {
  const now = Date.now();
  for (const [key, window] of deviceWindows.entries()) {
    if (window.length === 0 || (now - window[window.length - 1].ts) > maxAgeMs) {
      deviceWindows.delete(key);
    }
  }
}

// Run window pruning periodically
setInterval(pruneWindows, 60000).unref();

/**
 * Smooth an incoming RSSI reading using Median filtering and EMA (Exponential Moving Average).
 * Rejects outliers that deviate by more than outlierThresholdDb from current baseline.
 *
 * @param {string} deviceKey
 * @param {number} newRssi
 * @param {Date|number} ts
 * @param {number|null} previousSmoothed
 * @returns {number} smoothedRssi
 */
function smoothRssi(deviceKey, newRssi, ts = Date.now(), previousSmoothed = null) {
  const { windowSize, windowDurationMs, emaAlpha, outlierThresholdDb } = config.smoothing;
  const timestamp = typeof ts === 'number' ? ts : new Date(ts).getTime();

  if (!deviceWindows.has(deviceKey)) {
    deviceWindows.set(deviceKey, []);
  }

  const window = deviceWindows.get(deviceKey);

  // Expire entries older than windowDurationMs
  const cutoff = timestamp - windowDurationMs;
  while (window.length > 0 && window[0].ts < cutoff) {
    window.shift();
  }

  // Check for outlier rejection against window median
  if (window.length >= 3) {
    const baselineMedian = computeMedian(window.map((w) => w.rssi));
    if (Math.abs(newRssi - baselineMedian) > outlierThresholdDb) {
      // Outlier detected: clamp towards median + threshold rather than hard spiking
      const clampedRssi = newRssi > baselineMedian
        ? baselineMedian + outlierThresholdDb
        : baselineMedian - outlierThresholdDb;
      newRssi = clampedRssi;
    }
  }

  // Push new reading and keep window within size limit
  window.push({ rssi: newRssi, ts: timestamp });
  if (window.length > windowSize) {
    window.shift();
  }

  // Step 1: Median Filter over the current active window
  const medianFiltered = computeMedian(window.map((w) => w.rssi));

  // Step 2: Exponential Moving Average (EMA)
  if (previousSmoothed === null || previousSmoothed === undefined || isNaN(previousSmoothed)) {
    return medianFiltered;
  }

  const smoothed = emaAlpha * medianFiltered + (1 - emaAlpha) * previousSmoothed;
  return Math.round(smoothed * 10) / 10;
}

module.exports = {
  smoothRssi,
  computeMedian,
  deviceWindows,
  pruneWindows
};
