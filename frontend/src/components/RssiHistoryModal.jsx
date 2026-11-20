import React, { useEffect, useState } from 'react';
import { X, Activity, Radio, Clock, ShieldCheck } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { fetchDeviceHistory } from '../api/client';

export default function RssiHistoryModal({ deviceKey, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const res = await fetchDeviceHistory(deviceKey, 900);
        if (active) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const interval = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [deviceKey]);

  const history = data?.history || [];
  const chartPoints = history.map((h) => {
    const d = new Date(h.ts);
    return {
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      rssi: h.rssi,
      source: h.source
    };
  });

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '1.5rem'
    }}>
      <div className="glass-card" style={{
        maxWidth: '750px',
        width: '100%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
        border: '1px solid rgba(255, 255, 255, 0.15)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} color="#60a5fa" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Signal Strength (RSSI) History</h2>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
              Device Key: <span className="mono" style={{ color: '#93c5fd' }}>{deviceKey}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: 'none',
              borderRadius: '6px',
              padding: '0.4rem',
              color: 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
          {loading && !data ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)' }}>
              Loading signal history...
            </div>
          ) : error ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f87171' }}>
              {error}
            </div>
          ) : chartPoints.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)' }}>
              No history samples recorded for this device in the last 15 minutes.
            </div>
          ) : (
            <div style={{ width: '100%', height: '320px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartPoints} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                  <XAxis dataKey="time" stroke="var(--text-dim)" fontSize={11} tickLine={false} />
                  <YAxis domain={[-100, -30]} stroke="var(--text-dim)" fontSize={11} tickLine={false} unit=" dBm" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  {/* Reference threshold lines */}
                  <ReferenceLine y={-50} stroke="rgba(16, 185, 129, 0.5)" strokeDasharray="3 3" label={{ value: 'Immediate (-50)', fill: '#10b981', fontSize: 10 }} />
                  <ReferenceLine y={-65} stroke="rgba(59, 130, 246, 0.5)" strokeDasharray="3 3" label={{ value: 'Near (-65)', fill: '#3b82f6', fontSize: 10 }} />
                  <ReferenceLine y={-80} stroke="rgba(245, 158, 11, 0.5)" strokeDasharray="3 3" label={{ value: 'Room (-80)', fill: '#f59e0b', fontSize: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="rssi"
                    stroke="#60a5fa"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#3b82f6' }}
                    activeDot={{ r: 5 }}
                    name="RSSI (dBm)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div style={{
          marginTop: '1rem',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--text-dim)'
        }}>
          <div>
            Total recorded samples: <span className="mono" style={{ color: '#ffffff' }}>{history.length}</span>
          </div>
          <div>
            Auto-refreshing every 3s via REST polling
          </div>
        </div>
      </div>
    </div>
  );
}
