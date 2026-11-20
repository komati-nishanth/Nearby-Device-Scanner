const test = require('node:test');
const assert = require('node:assert/strict');

const { computeMedian, smoothRssi } = require('../src/services/smoothing');
const { getProximityBand, calculateDistanceM } = require('../src/services/distance');
const { classifyDevice } = require('../src/services/classify');

test('Smoothing Service - computeMedian', () => {
  assert.equal(computeMedian([-80, -70, -60]), -70);
  assert.equal(computeMedian([-80, -60]), -70);
  assert.equal(computeMedian([-50]), -50);
  assert.equal(computeMedian([]), -70);
});

test('Smoothing Service - smoothRssi outlier rejection and EMA', () => {
  const deviceKey = 'testkey000000001';
  // Baseline initial readings
  smoothRssi(deviceKey, -70, Date.now() - 3000);
  smoothRssi(deviceKey, -72, Date.now() - 2000);
  smoothRssi(deviceKey, -68, Date.now() - 1000);

  // Introduce a massive outlier spike (+40 dBm sudden change from -70 baseline)
  const smoothed = smoothRssi(deviceKey, -20, Date.now(), -70);
  // It should be clamped by outlier threshold (15 dB), not jump all the way to -20
  assert.ok(smoothed < -45, `Expected outlier clamped, but got ${smoothed}`);
});

test('Distance Service - getProximityBand', () => {
  assert.equal(getProximityBand(-42), 'immediate');
  assert.equal(getProximityBand(-50), 'near'); // -50 is in near range (-50 to -65)
  assert.equal(getProximityBand(-60), 'near');
  assert.equal(getProximityBand(-65), 'room');
  assert.equal(getProximityBand(-75), 'room');
  assert.equal(getProximityBand(-85), 'far');
  assert.equal(getProximityBand(-95), 'far');
});

test('Distance Service - calculateDistanceM', () => {
  const dImmediate = calculateDistanceM(-45, 'ble');
  const dFar = calculateDistanceM(-85, 'ble');
  assert.ok(dImmediate < dFar, 'Immediate RSSI should yield shorter distance than far RSSI');
  assert.ok(dImmediate > 0.1 && dImmediate < 2.0, `Expected close distance, got ${dImmediate}`);
  assert.ok(dFar > 5.0, `Expected distant range, got ${dFar}`);
});

test('Classify Service - classifyDevice', () => {
  // Apple BLE
  const apple = classifyDevice('ble', { manufacturerId: 76 });
  assert.equal(apple.vendor, 'Apple Inc.');
  assert.equal(apple.deviceType, 'phone');
  assert.ok(apple.typeConfidence >= 0.8);

  // Garmin BLE
  const garmin = classifyDevice('ble', { manufacturerId: 135 });
  assert.equal(garmin.vendor, 'Garmin International');
  assert.equal(garmin.deviceType, 'watch');

  // WiFi probe_req
  const probe = classifyDevice('wifi', { frameType: 'probe_req' });
  assert.equal(probe.deviceType, 'phone');

  // WiFi station data
  const data = classifyDevice('wifi', { frameType: 'data' });
  assert.equal(data.deviceType, 'laptop');
});
