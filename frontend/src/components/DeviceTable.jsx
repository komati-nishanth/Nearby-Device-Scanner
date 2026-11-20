import React, { useState } from 'react';
import { Smartphone, Watch, Headphones, Laptop, Tag, HelpCircle, Search, Filter, Bluetooth, Wifi, Activity } from 'lucide-react';

const TYPE_ICONS = {
  phone: Smartphone,
  watch: Watch,
  earbuds: Headphones,
  laptop: Laptop,
  tracker: Tag,
  unknown: HelpCircle
};

export default function DeviceTable({ devices = [], onSelectDevice }) {
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [filterBand, setFilterBand] = useState('all');

  const filtered = devices.filter((d) => {
    // Search by key or vendor
    const matchesSearch =
      d.deviceKey.toLowerCase().includes(search.toLowerCase()) ||
      (d.vendor && d.vendor.toLowerCase().includes(search.toLowerCase())) ||
      (d.deviceType && d.deviceType.toLowerCase().includes(search.toLowerCase()));

    // Filter by source
    const matchesSource =
      filterSource === 'all' ||
      (filterSource === 'ble' && d.sources.includes('ble')) ||
      (filterSource === 'wifi' && d.sources.includes('wifi'));

    // Filter by band
    const matchesBand = filterBand === 'all' || d.proximityBand === filterBand;

    return matchesSearch && matchesSource && matchesBand;
  });

  return (
    <div className="glass-card">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Nearby Detected Devices</h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
            Showing {filtered.length} of {devices.length} active devices in proximity
          </p>
        </div>

        {/* Filters and Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          {/* Search Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '0.4rem 0.75rem',
            fontSize: '0.825rem'
          }}>
            <Search size={15} color="var(--text-dim)" />
            <input
              type="text"
              placeholder="Search key or vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                outline: 'none',
                width: '160px',
                fontSize: '0.825rem'
              }}
            />
          </div>

          {/* Source Filter */}
          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              padding: '0.4rem 0.6rem',
              color: 'var(--text-main)',
              fontSize: '0.8rem',
              outline: 'none'
            }}
          >
            <option value="all" style={{ background: '#111827' }}>All RF Sources</option>
            <option value="ble" style={{ background: '#111827' }}>BLE Only</option>
            <option value="wifi" style={{ background: '#111827' }}>Wi-Fi Only</option>
          </select>

          {/* Proximity Filter */}
          <select
            value={filterBand}
            onChange={(e) => setFilterBand(e.target.value)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              padding: '0.4rem 0.6rem',
              color: 'var(--text-main)',
              fontSize: '0.8rem',
              outline: 'none'
            }}
          >
            <option value="all" style={{ background: '#111827' }}>All Proximities</option>
            <option value="immediate" style={{ background: '#111827' }}>Immediate (&gt; -50)</option>
            <option value="near" style={{ background: '#111827' }}>Near (-50 to -65)</option>
            <option value="room" style={{ background: '#111827' }}>Room (-65 to -80)</option>
            <option value="far" style={{ background: '#111827' }}>Far (&lt; -80)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-dim)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '0.75rem 0.6rem' }}>Pseudonym Key</th>
              <th style={{ padding: '0.75rem 0.6rem' }}>Device Type</th>
              <th style={{ padding: '0.75rem 0.6rem' }}>Vendor / Source</th>
              <th style={{ padding: '0.75rem 0.6rem' }}>Proximity Band</th>
              <th style={{ padding: '0.75rem 0.6rem' }}>Smoothed RSSI</th>
              <th style={{ padding: '0.75rem 0.6rem' }}>Last Seen</th>
              <th style={{ padding: '0.75rem 0.6rem', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-dim)' }}>
                  No devices matching active filters or search criteria.
                </td>
              </tr>
            ) : (
              filtered.map((d) => {
                const IconComponent = TYPE_ICONS[d.deviceType] || HelpCircle;
                const secondsAgo = Math.max(0, Math.round((Date.now() - new Date(d.lastSeen).getTime()) / 1000));
                const rssi = Math.round(d.rssiSmoothed);
                // Signal strength bar (0 to 100% mapped between -100 and -40 dBm)
                const signalPct = Math.max(5, Math.min(100, Math.round(((rssi + 100) / 60) * 100)));

                let bandBadge = 'badge-gray';
                if (d.proximityBand === 'immediate') bandBadge = 'badge-emerald';
                else if (d.proximityBand === 'near') bandBadge = 'badge-blue';
                else if (d.proximityBand === 'room') bandBadge = 'badge-amber';

                return (
                  <tr
                    key={d.deviceKey}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {/* Key */}
                    <td style={{ padding: '0.75rem 0.6rem' }}>
                      <span className="mono" style={{ fontWeight: 600, color: '#93c5fd' }}>
                        {d.deviceKey.substring(0, 8)}…{d.deviceKey.substring(12)}
                      </span>
                    </td>

                    {/* Type */}
                    <td style={{ padding: '0.75rem 0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <IconComponent size={16} color="var(--text-muted)" />
                        <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>
                          {d.deviceType}
                        </span>
                      </div>
                    </td>

                    {/* Vendor & Source Badges */}
                    <td style={{ padding: '0.75rem 0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {d.vendor || 'Unknown'}
                        </span>
                        {d.sources.includes('ble') && (
                          <span className="badge badge-blue" style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem' }}>BLE</span>
                        )}
                        {d.sources.includes('wifi') && (
                          <span className="badge badge-purple" style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem' }}>Wi-Fi</span>
                        )}
                      </div>
                    </td>

                    {/* Band */}
                    <td style={{ padding: '0.75rem 0.6rem' }}>
                      <span className={`badge ${bandBadge}`}>
                        {d.proximityBand}
                      </span>
                      {d.approxDistanceM && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginLeft: '0.4rem' }}>
                          (~{d.approxDistanceM}m)
                        </span>
                      )}
                    </td>

                    {/* Smoothed RSSI with Visual Bar */}
                    <td style={{ padding: '0.75rem 0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span className="mono" style={{ minWidth: '48px', fontWeight: 600, color: '#ffffff' }}>
                          {rssi} dBm
                        </span>
                        <div style={{ width: '60px', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${signalPct}%`,
                            height: '100%',
                            background: rssi > -50 ? '#10b981' : rssi > -65 ? '#3b82f6' : rssi > -80 ? '#f59e0b' : '#6b7280',
                            borderRadius: '3px'
                          }} />
                        </div>
                      </div>
                    </td>

                    {/* Last Seen */}
                    <td style={{ padding: '0.75rem 0.6rem', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                      {secondsAgo < 5 ? (
                        <span style={{ color: '#34d399', fontWeight: 600 }}>Just now</span>
                      ) : (
                        `${secondsAgo}s ago`
                      )}
                    </td>

                    {/* Action */}
                    <td style={{ padding: '0.75rem 0.6rem', textAlign: 'center' }}>
                      <button
                        onClick={() => onSelectDevice(d.deviceKey)}
                        style={{
                          background: 'rgba(59, 130, 246, 0.1)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          color: '#60a5fa',
                          borderRadius: '6px',
                          padding: '0.3rem 0.6rem',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          transition: 'background 0.2s'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.25)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)')}
                      >
                        <Activity size={13} />
                        RSSI History
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
