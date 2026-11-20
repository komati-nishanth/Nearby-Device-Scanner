const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const mongoose = require('mongoose');
const config = require('../src/config');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : null;
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

test('Integration Test Suite - Complete API & Ingestion Flow', async () => {
  // Connect mongoose inside test runner process if not connected
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(config.mongoUri);
  }

  const Reading = require('../src/models/Reading');
  const Device = require('../src/models/Device');
  const Sensor = require('../src/models/Sensor');

  // Clear collections for clean test
  await Reading.deleteMany({});
  await Device.deleteMany({});
  await Sensor.deleteMany({});

  const nowIso = new Date().toISOString();

  // 1. Test POST /api/sensors/heartbeat
  const hbRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/sensors/heartbeat',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      sensorId: 'esp32-unit-1',
      heap: 215000,
      dropped: 0,
      uptimeMs: 60000,
      firmwareVersion: '1.0.0',
      label: 'Main Lab Sensor'
    }
  );
  assert.equal(hbRes.status, 200);
  assert.equal(hbRes.body.status, 'ok');
  assert.equal(hbRes.body.sensor.sensorId, 'esp32-unit-1');

  // 2. Test POST /api/readings/batch
  const batchData = [
    {
      sensorId: 'esp32-unit-1',
      source: 'ble',
      deviceKey: 'a1b2c3d4e5f60001',
      rssi: -45, // immediate
      ts: nowIso,
      meta: { ble: { manufacturerId: 76, addressType: 'random' } }
    },
    {
      sensorId: 'esp32-unit-1',
      source: 'wifi',
      deviceKey: 'b2c3d4e5f6a10002',
      rssi: -72, // room
      ts: nowIso,
      meta: { wifi: { frameType: 'probe_req', channel: 6, seq: 120 } }
    },
    {
      sensorId: 'esp32-unit-1',
      source: 'ble',
      deviceKey: 'c3d4e5f6a1b20003',
      rssi: -58, // near
      ts: nowIso,
      meta: { ble: { manufacturerId: 135, addressType: 'random' } }
    }
  ];

  const batchRes = await request(
    {
      hostname: 'localhost',
      port: 4000,
      path: '/api/readings/batch',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    batchData
  );
  assert.equal(batchRes.status, 200);
  assert.equal(batchRes.body.accepted, 3);
  assert.equal(batchRes.body.rejected, 0);

  // 3. Test GET /api/stats/count
  const countRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/stats/count?window=300',
    method: 'GET'
  });
  assert.equal(countRes.status, 200);
  assert.equal(countRes.body.isEstimate, true);
  assert.ok(countRes.body.estimate >= 2);
  assert.ok(typeof countRes.body.note === 'string');
  assert.equal(countRes.body.rawUniqueKeys, 3);
  assert.equal(countRes.body.breakdown.ble, 2);
  assert.equal(countRes.body.breakdown.wifi, 1);

  // 4. Test GET /api/devices
  const devRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/devices?window=300',
    method: 'GET'
  });
  assert.equal(devRes.status, 200);
  assert.equal(devRes.body.count, 3);

  // Verify classified device types & proximity bands
  const appleDevice = devRes.body.devices.find((d) => d.deviceKey === 'a1b2c3d4e5f60001');
  assert.ok(appleDevice);
  assert.equal(appleDevice.vendor, 'Apple Inc.');
  assert.equal(appleDevice.proximityBand, 'immediate');

  const garminDevice = devRes.body.devices.find((d) => d.deviceKey === 'c3d4e5f6a1b20003');
  assert.ok(garminDevice);
  assert.equal(garminDevice.vendor, 'Garmin International');
  assert.equal(garminDevice.deviceType, 'watch');
  assert.equal(garminDevice.proximityBand, 'near');

  // 5. Test GET /api/devices/:deviceKey/history
  const histRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/devices/a1b2c3d4e5f60001/history?window=900',
    method: 'GET'
  });
  assert.equal(histRes.status, 200);
  assert.equal(histRes.body.historyCount, 1);
  assert.equal(histRes.body.history[0].rssi, -45);

  // 6. Test GET /api/stats/timeline
  const timeRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/stats/timeline?bucket=60&window=3600',
    method: 'GET'
  });
  assert.equal(timeRes.status, 200);
  assert.equal(timeRes.body.isEstimate, true);
  assert.ok(Array.isArray(timeRes.body.timeline));
  assert.ok(timeRes.body.timeline.length > 0);

  // 7. Test GET /api/sensors
  const sensorsRes = await request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/sensors',
    method: 'GET'
  });
  assert.equal(sensorsRes.status, 200);
  assert.ok(sensorsRes.body.sensors.length >= 1);
  assert.equal(sensorsRes.body.sensors[0].sensorId, 'esp32-unit-1');
  assert.equal(sensorsRes.body.sensors[0].status, 'online');

  await mongoose.disconnect();
});
