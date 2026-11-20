import React from 'react';
import { Compass, Signal } from 'lucide-react';

const BANDS = [
  { key: 'immediate', label: 'Immediate', range: '> -50 dBm', desc: '< 1.5 m', color: 'var(--band-immediate)', bg: 'rgba(16, 185, 129, 0.1)' },
  { key: 'near', label: 'Near', range: '-50 to -65 dBm', desc: '1.5 - 4 m', color: 'var(--band-near)', bg: 'rgba(59, 130, 246, 0.1)' },
  { key: 'room', label: 'Room', range: '-65 to -80 dBm', desc: '4 - 10 m', color: 'var(--band-room)', bg: 'rgba(245, 158, 11, 0.1)' },
  { key: 'far', label: 'Far', range: '< -80 dBm', desc: '> 10 m', color: 'var(--band-far)', bg: 'rgba(107, 114, 128, 0.1)' },
];

export default function ProximityBandsCard({ byBand = {} }) {
  const total = Object.values(byBand).reduce((acc, v) => acc + (v || 0), 0) || 1;

  return (
    <div className="glass-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Signal size={18} color="#60a5fa" />
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Proximity Distribution</h2>
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Smoothed RSSI</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', flex: 1, justifyContent: 'space-around' }}>
        {BANDS.map((b) => {
          const count = byBand[b.key] || 0;
          const percent = Math.round((count / total) * 100);

          return (
            <div key={b.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
                <div>
                  <span style={{ fontWeight: 600, color: b.color, marginRight: '0.5rem' }}>{b.label}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>({b.range} • ~{b.desc})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                  <span className="mono" style={{ fontWeight: 700, fontSize: '1.05rem', color: '#ffffff' }}>{count}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', width: '32px', textAlign: 'right' }}>{percent}%</span>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{
                height: '8px',
                width: '100%',
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  height: '100%',
                  width: `${percent}%`,
                  background: b.color,
                  borderRadius: '4px',
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
