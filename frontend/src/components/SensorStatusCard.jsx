import React from 'react';
import { Cpu, CheckCircle2, AlertTriangle, XCircle, HardDrive, Clock } from 'lucide-react';

export default function SensorStatusCard({ sensors = [] }) {
  if (sensors.length === 0) {
    return (
      <div className="glass-card" style={{ height: '100%' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Sensor Telemetry</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
          No sensor active yet. Start Python serial bridge or run simulator tool.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Cpu size={18} color="#34d399" />
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Hardware / Sensor Telemetry</h2>
        </div>
        <span className="badge badge-emerald">{sensors.length} Active Node</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflowY: 'auto' }}>
        {sensors.map((s) => {
          const isOnline = s.status === 'online';
          const isStale = s.status === 'stale';

          return (
            <div
              key={s.sensorId}
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.85rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span
                    className="pulse-dot"
                    style={{ background: isOnline ? '#10b981' : isStale ? '#f59e0b' : '#f43f5e' }}
                  />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.label || s.sensorId}</span>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    [{s.sensorId}]
                  </span>
                </div>
                <span className={`badge ${isOnline ? 'badge-emerald' : isStale ? 'badge-amber' : 'badge-rose'}`}>
                  {s.status}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <div>
                  Free Heap: <span className="mono" style={{ color: '#ffffff' }}>{(s.heap / 1024).toFixed(1)} KB</span>
                </div>
                <div>
                  Dropped Pkts: <span className="mono" style={{ color: s.dropped > 0 ? '#f87171' : '#ffffff' }}>{s.dropped || 0}</span>
                </div>
                <div>
                  Total Rx: <span className="mono" style={{ color: '#ffffff' }}>{s.readingsReceived || 0}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
