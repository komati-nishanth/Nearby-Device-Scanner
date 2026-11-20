import React from 'react';
import { Radio, Wifi, Bluetooth, Activity, ShieldCheck } from 'lucide-react';

export default function Navbar({ isConnected, lastUpdate, activeSensors }) {
  const hasSimulated = activeSensors.some((s) => s.sensorId && s.sensorId.includes('sim'));

  return (
    <header style={{
      borderBottom: '1px solid var(--border-color)',
      background: 'rgba(11, 15, 25, 0.85)',
      backdropFilter: 'blur(10px)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.9rem 1.5rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
            padding: '0.55rem',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(59, 130, 246, 0.4)'
          }}>
            <Radio size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                Nearby Device Scanner
              </h1>
              <span className="badge badge-blue">ESP32 DevKit V1</span>
              {hasSimulated && (
                <span className="badge badge-sim">Simulated Data Active</span>
              )}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Passive BLE 4.2 Advertisements & 2.4 GHz 802.11 Sniffing Monitor
            </p>
          </div>
        </div>

        {/* Live Status Indicators */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
            <span
              className="pulse-dot"
              style={{ background: isConnected ? '#10b981' : '#f43f5e' }}
            />
            <span style={{ color: isConnected ? '#34d399' : '#f87171', fontWeight: 600 }}>
              {isConnected ? 'Socket.IO Live' : 'Disconnected'}
            </span>
          </div>

          <div style={{
            fontSize: '0.75rem',
            color: 'var(--text-dim)',
            borderLeft: '1px solid var(--border-color)',
            paddingLeft: '1rem'
          }}>
            Last snapshot: <span className="mono" style={{ color: 'var(--text-muted)' }}>{lastUpdate || 'Waiting...'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
