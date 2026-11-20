import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import StatCards from './components/StatCards';
import ProximityBandsCard from './components/ProximityBandsCard';
import SensorStatusCard from './components/SensorStatusCard';
import ActivityTimelineChart from './components/ActivityTimelineChart';
import DeviceTable from './components/DeviceTable';
import RssiHistoryModal from './components/RssiHistoryModal';
import FooterNotice from './components/FooterNotice';
import { socket, fetchStats, fetchDevices, fetchSensors, fetchTimeline } from './api/client';

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [stats, setStats] = useState(null);
  const [devices, setDevices] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [selectedDeviceKey, setSelectedDeviceKey] = useState(null);

  // Initial fetch via REST API
  useEffect(() => {
    let active = true;

    async function initialLoad() {
      try {
        const [statsData, devicesData, sensorsData, timelineData] = await Promise.all([
          fetchStats(120),
          fetchDevices(300),
          fetchSensors(),
          fetchTimeline(60, 3600)
        ]);
        if (active) {
          setStats(statsData);
          setDevices(devicesData.devices || []);
          setSensors(sensorsData.sensors || []);
          setTimeline(timelineData.timeline || []);
          setLastUpdate(new Date().toLocaleTimeString());
        }
      } catch (err) {
        console.warn('Initial REST load error:', err.message);
      }
    }

    initialLoad();

    // Socket.IO event listeners
    function onConnect() {
      setIsConnected(true);
    }
    function onDisconnect() {
      setIsConnected(false);
    }
    function onSnapshot(data) {
      if (data.stats) setStats(data.stats);
      if (data.devices) setDevices(data.devices);
      if (data.sensors) setSensors(data.sensors);
      setLastUpdate(new Date().toLocaleTimeString());
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('snapshot', onSnapshot);

    // Refresh timeline periodically via REST
    const timelineInterval = setInterval(async () => {
      try {
        const tl = await fetchTimeline(60, 3600);
        if (active) setTimeline(tl.timeline || []);
      } catch (e) {
        // ignore periodic error
      }
    }, 10000);

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('snapshot', onSnapshot);
      clearInterval(timelineInterval);
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar isConnected={isConnected} lastUpdate={lastUpdate} activeSensors={sensors} />

      <main className="container" style={{ flex: 1, paddingBottom: '2rem' }}>
        {/* Top Metric Cards */}
        <StatCards stats={stats} />

        {/* Mid-Row: Proximity Bands & Sensor Telemetry */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem'
        }}>
          <ProximityBandsCard byBand={stats?.breakdown?.byBand} />
          <SensorStatusCard sensors={sensors} />
        </div>

        {/* Activity Timeline Chart */}
        <div style={{ marginBottom: '1.5rem' }}>
          <ActivityTimelineChart timeline={timeline} />
        </div>

        {/* Detailed Devices Table */}
        <DeviceTable
          devices={devices}
          onSelectDevice={(key) => setSelectedDeviceKey(key)}
        />
      </main>

      <div className="container" style={{ paddingTop: 0 }}>
        <FooterNotice />
      </div>

      {/* RSSI History Modal */}
      {selectedDeviceKey && (
        <RssiHistoryModal
          deviceKey={selectedDeviceKey}
          onClose={() => setSelectedDeviceKey(null)}
        />
      )}
    </div>
  );
}
