import React from 'react';
import { Shield, Info, Radio } from 'lucide-react';

export default function FooterNotice() {
  return (
    <footer style={{
      marginTop: '2.5rem',
      paddingTop: '1.5rem',
      borderTop: '1px solid var(--border-color)',
      color: 'var(--text-dim)',
      fontSize: '0.78rem',
      lineHeight: '1.6'
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Privacy Note */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ color: '#34d399', flexShrink: 0, marginTop: '0.15rem' }}>
            <Shield size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
              Privacy-by-Design Architecture
            </div>
            <p>
              Device MAC addresses are hashed inside the ESP32 micro-controller using HMAC-SHA256 before serial transmission. Raw MAC addresses, SSIDs, device names, and packet payloads are never stored, transmitted, or logged.
            </p>
          </div>
        </div>

        {/* Scientific Limitations */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ color: '#60a5fa', flexShrink: 0, marginTop: '0.15rem' }}>
            <Info size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
              Estimation Methodology & Limitations
            </div>
            <p>
              Detection is strictly passive over 2.4 GHz RF. Devices with both Wi-Fi and Bluetooth disabled or operating purely on 5 GHz / cellular cannot be detected. Counts represent an approximation subject to mobile OS MAC randomization cycles.
            </p>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.04)', paddingTop: '1rem' }}>
        Nearby Device Scanner Project • College Academic Demonstration • PlatformIO ESP32 DevKit V1 + React + Node.js
      </div>
    </footer>
  );
}
