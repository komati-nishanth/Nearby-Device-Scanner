import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp } from 'lucide-react';

export default function ActivityTimelineChart({ timeline = [] }) {
  const chartData = timeline.map((item) => {
    const d = new Date(item.timestamp);
    const timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return {
      time: timeLabel,
      devices: item.uniqueDevicesCount || 0,
      readings: item.readingsCount || 0,
      ble: item.bleCount || 0,
      wifi: item.wifiCount || 0
    };
  });

  return (
    <div className="glass-card" style={{ height: '320px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <TrendingUp size={18} color="#8b5cf6" />
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Device Activity Timeline</h2>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#60a5fa' }}>
            <span style={{ width: 8, height: 8, background: '#3b82f6', borderRadius: '2px' }} /> BLE Sightings
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#a78bfa' }}>
            <span style={{ width: 8, height: 8, background: '#8b5cf6', borderRadius: '2px' }} /> Wi-Fi Sightings
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#34d399' }}>
            <span style={{ width: 8, height: 8, background: '#10b981', borderRadius: '2px' }} /> Unique Devices
          </span>
        </div>
      </div>

      <div style={{ flex: 1, width: '100%' }}>
        {chartData.length === 0 ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
            Collecting timeline samples...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBle" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorWifi" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
              <XAxis dataKey="time" stroke="var(--text-dim)" fontSize={11} tickLine={false} />
              <YAxis stroke="var(--text-dim)" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111827',
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Area type="monotone" dataKey="ble" stroke="#3b82f6" fillOpacity={1} fill="url(#colorBle)" strokeWidth={2} name="BLE Frames" />
              <Area type="monotone" dataKey="wifi" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorWifi)" strokeWidth={2} name="Wi-Fi Frames" />
              <Area type="monotone" dataKey="devices" stroke="#10b981" fillOpacity={0} strokeWidth={2} strokeDasharray="4 4" name="Active Devices" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
