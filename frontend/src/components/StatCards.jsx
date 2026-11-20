import React from 'react';
import { Users, Bluetooth, Wifi, Radio, HelpCircle, Layers } from 'lucide-react';

export default function StatCards({ stats }) {
  const estimate = stats?.estimate ?? 0;
  const low = stats?.low ?? 0;
  const high = stats?.high ?? 0;
  const bleCount = stats?.breakdown?.ble ?? 0;
  const wifiCount = stats?.breakdown?.wifi ?? 0;
  const rawUnique = stats?.rawUniqueKeys ?? 0;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '1.25rem',
      marginBottom: '1.5rem'
    }}>
      {/* Primary Card: Estimated Count */}
      <div className="glass-card" style={{
        background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.8) 100%)',
        borderColor: 'rgba(59, 130, 246, 0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Estimated Active Devices
          </span>
          <span className="badge badge-amber" title="Count is statistically adjusted for MAC rotation">
            Estimate
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
          <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.03em' }}>
            ~{estimate}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            range: <span className="mono" style={{ color: '#93c5fd' }}>{low} – {high}</span>
          </span>
        </div>
        <p style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.4rem', lineHeight: '1.3' }}>
          Distinct MACs observed in the last {stats?.activeWindowSeconds || 120}s window with randomization compensation.
        </p>
      </div>

      {/* BLE Devices */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            BLE Devices
          </span>
          <div style={{ padding: '0.35rem', background: 'rgba(59, 130, 246, 0.15)', borderRadius: '6px' }}>
            <Bluetooth size={18} color="#60a5fa" />
          </div>
        </div>
        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#60a5fa', letterSpacing: '-0.02em' }}>
          {bleCount}
        </div>
        <p style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.4rem' }}>
          Smartphones, smartwatches, earbuds, beacons
        </p>
      </div>

      {/* Wi-Fi Devices */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Wi-Fi Devices
          </span>
          <div style={{ padding: '0.35rem', background: 'rgba(139, 92, 246, 0.15)', borderRadius: '6px' }}>
            <Wifi size={18} color="#a78bfa" />
          </div>
        </div>
        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#a78bfa', letterSpacing: '-0.02em' }}>
          {wifiCount}
        </div>
        <p style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.4rem' }}>
          2.4 GHz probe requests & client station frames
        </p>
      </div>

      {/* Unique Keys */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Raw RF Identifiers
          </span>
          <div style={{ padding: '0.35rem', background: 'rgba(16, 185, 129, 0.15)', borderRadius: '6px' }}>
            <Layers size={18} color="#34d399" />
          </div>
        </div>
        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#34d399', letterSpacing: '-0.02em' }}>
          {rawUnique}
        </div>
        <p style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: '0.4rem' }}>
          HMAC-SHA256 anonymized keys in memory
        </p>
      </div>
    </div>
  );
}
