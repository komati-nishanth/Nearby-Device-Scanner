const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const config = require('./config');
const { connectDB, closeDB } = require('./db');
const readingsRouter = require('./routes/readings');
const devicesRouter = require('./routes/devices');
const statsRouter = require('./routes/stats');
const sensorsRouter = require('./routes/sensors');

const Device = require('./models/Device');
const Sensor = require('./models/Sensor');
const { getDeviceCountEstimate } = require('./services/counting');

const app = express();
const server = http.createServer(app);

// CORS configuration to allow local Vite frontend
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Mount modular routes
app.use('/api/readings', readingsRouter);
app.use('/api/devices', devicesRouter);
app.use('/api/stats', statsRouter);
app.use('/api/sensors', sensorsRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Real-time Socket.IO Connection & Periodic Broadcast
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  // Send an immediate snapshot to the freshly connected client
  sendSnapshotToClient(socket);

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

async function sendSnapshotToClient(target) {
  try {
    const windowSeconds = config.activeWindowSeconds;
    const cutoff = new Date(Date.now() - windowSeconds * 1000);

    const [stats, activeDevices, sensors] = await Promise.all([
      getDeviceCountEstimate(windowSeconds),
      Device.find({ lastSeen: { $gte: cutoff } })
        .sort({ lastSeen: -1 })
        .limit(100)
        .lean(),
      Sensor.find().lean()
    ]);

    const snapshot = {
      timestamp: new Date().toISOString(),
      stats,
      devices: activeDevices,
      sensors: sensors.map((s) => ({
        ...s,
        status: (Date.now() - new Date(s.lastHeartbeat || 0).getTime()) < 35000 ? 'online' : 'offline'
      }))
    };

    target.emit('snapshot', snapshot);
  } catch (err) {
    console.error('[Snapshot Error]', err.message);
  }
}

// Broadcast snapshot to all connected clients every 1500ms
const broadcastInterval = setInterval(() => {
  if (io.engine.clientsCount > 0) {
    sendSnapshotToClient(io);
  }
}, 1500);

let isShuttingDown = false;
async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('\n[Server] Shutting down gracefully...');
  clearInterval(broadcastInterval);
  io.close();
  server.close(async () => {
    await closeDB();
    console.log('[Server] Shutdown complete.');
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function start() {
  try {
    await connectDB();
    server.listen(config.port, () => {
      console.log(`===================================================`);
      console.log(` Nearby Device Scanner Backend listening on :${config.port}`);
      console.log(` Environment: Active window ${config.activeWindowSeconds}s | TTL ${config.readingsTtlSeconds}s`);
      console.log(` REST endpoints: /api/readings/batch, /api/devices, /api/stats/count, /api/sensors`);
      console.log(` Socket.IO enabled with periodic 'snapshot' broadcast`);
      console.log(`===================================================`);
    });
  } catch (err) {
    console.error('[Fatal] Server failed to start:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = { app, server, io, start, shutdown };
