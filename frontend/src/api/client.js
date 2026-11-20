import { io } from 'socket.io-client';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';

export const socket = io(BACKEND_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000
});

export async function fetchStats(windowSeconds = 120) {
  const res = await fetch(`${BACKEND_URL}/api/stats/count?window=${windowSeconds}`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function fetchDevices(windowSeconds = 300) {
  const res = await fetch(`${BACKEND_URL}/api/devices?window=${windowSeconds}`);
  if (!res.ok) throw new Error('Failed to fetch devices');
  return res.json();
}

export async function fetchDeviceHistory(deviceKey, windowSeconds = 900) {
  const res = await fetch(`${BACKEND_URL}/api/devices/${deviceKey}/history?window=${windowSeconds}`);
  if (!res.ok) throw new Error('Failed to fetch device history');
  return res.json();
}

export async function fetchTimeline(bucketSeconds = 60, windowSeconds = 3600) {
  const res = await fetch(`${BACKEND_URL}/api/stats/timeline?bucket=${bucketSeconds}&window=${windowSeconds}`);
  if (!res.ok) throw new Error('Failed to fetch timeline');
  return res.json();
}

export async function fetchSensors() {
  const res = await fetch(`${BACKEND_URL}/api/sensors`);
  if (!res.ok) throw new Error('Failed to fetch sensors');
  return res.json();
}
