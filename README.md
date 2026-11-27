# Nearby Device Scanner (ESP32 BLE + Wi-Fi Promiscuous Sniffer)

An end-to-end passive RF proximity and device estimation system built for college project reviews, academic demonstrations, and RF telemetry research.

The system detects nearby wireless devices broadcasting over **Bluetooth Low Energy (BLE)** and **2.4 GHz Wi-Fi** using an **ESP32 DevKit V1**, hashes all identifiers directly in hardware for privacy, streams sightings over high-speed USB serial to a Python bridge, aggregates readings in a Node.js/Express backend, and displays real-time counts, proximity bands, signal strength history, and timelines on a modern React/Vite dashboard.

---

## 1. System Architecture & Data Flow

```
+-------------------------------------------------------------------------------+
| ESP32 DevKit V1 Firmware (PlatformIO / Arduino C++)                            |
|  - Passive BLE 4.2 Scanner (NimBLE-Arduino)                                   |
|  - 2.4 GHz Promiscuous Mode Wi-Fi Sniffer (Channels 1, 6, 11)                 |
|  - Time-Sliced Radio Scheduler (1000 ms BLE <-> 750 ms Wi-Fi sweep)           |
|  - mbedTLS HMAC-SHA256 Anonymization (raw MACs NEVER leave board)              |
|  - FreeRTOS Sighting Queue + Rate-Limiting LRU Deduplication                  |
+-------------------------------------------------------------------------------+
                                     |
                         USB Serial (JSON Lines, 921600 baud)
                                     v
+-------------------------------------------------------------------------------+
| Python Serial Bridge (bridge/serial_bridge.py)                                 |
|  - Non-blocking line parser & validator                                       |
|  - Attaches sensorId & UTC ISO-8601 timestamp                                 |
|  - Multi-threaded batch uploader with exponential backoff retry               |
|  - Automatic serial reconnection & port auto-discovery                        |
+-------------------------------------------------------------------------------+
                                     |
                        HTTP POST /api/readings/batch
                                     v
+-------------------------------------------------------------------------------+
| Node.js & Express Backend (backend/)                                          |
|  - Input validation & schema enforcement                                      |
|  - MongoDB TTL index for automatic expiration (default 24h)                   |
|  - Median Filter + EMA Smoothing (alpha = 0.3) & 15 dB outlier clamping       |
|  - Discrete Proximity Bands (Immediate > -50, Near, Room, Far < -80 dBm)     |
|  - MAC Randomization statistical compensation (range estimate low-high)       |
|  - Bluetooth SIG Vendor & device type classification                          |
|  - Real-time Socket.IO periodic snapshot broadcaster                          |
+-------------------------------------------------------------------------------+
                         /                       \
        REST APIs & Socket.IO               REST APIs & Socket.IO
                       v                           v
+--------------------------------+       +------------------------------------+
| React + Vite Web Dashboard     |       | Simulation Tool                    |
|  - Total estimated count range |       | (tools/simulate_readings.py)       |
|  - BLE & Wi-Fi device counts   |       |  - Fully test backend & frontend   |
|  - Proximity band progress     |       |    without physical ESP32 hardware |
|  - Recharts timeline & RSSI    |       +------------------------------------+
|  - Interactive device table    |
|  - Sensor status telemetry     |
+--------------------------------+
```

---

## 2. Project Folder Structure

```
nearby/
├── README.md                      # Primary project documentation & runbook
├── .env.example                   # Backend and bridge environment templates
├── .gitignore                     # Git ignore rules for node_modules, .pio, secrets
├── data/
│   └── db/                        # Local MongoDB database storage directory
├── firmware/                      # ESP32 DevKit V1 C++ firmware
│   ├── platformio.ini             # PlatformIO build configuration & dependencies
│   ├── include/
│   │   ├── config.h               # Scan windows, dwell times, queue sizes, baud
│   │   ├── secrets.example.h      # Template for HASH_SALT and SENSOR_ID
│   │   └── secrets.h              # Active secrets (git-ignored)
│   └── src/
│       ├── main.cpp               # Setup, time-slicing radio scheduler, heartbeat
│       ├── ble_scan.h / .cpp      # NimBLE passive advertisement scanning
│       ├── wifi_sniff.h / .cpp    # Promiscuous RX callback & channel hopping
│       ├── hashing.h / .cpp       # mbedTLS HMAC-SHA256 identifier hashing
│       └── emitter.h / .cpp       # FreeRTOS task, dedupe table, JSON-line serial
├── bridge/                        # Python serial bridge
│   ├── requirements.txt           # pyserial, requests
│   ├── config.py                  # Port, baud, and backend endpoint configuration
│   ├── uploader.py                # Asynchronous worker thread with batching & retries
│   ├── serial_bridge.py           # CLI entry point, line parsing, auto-reconnect
│   └── test_bridge.py             # Unit tests for message parsing & error handling
├── backend/                       # Node.js & Express REST + Socket.IO service
│   ├── package.json
│   ├── src/
│   │   ├── config.js              # Environment settings, thresholds, path loss
│   │   ├── db.js                  # Mongoose connection with error handling
│   │   ├── server.js              # Express app, Socket.IO snapshot broadcaster
│   │   ├── models/
│   │   │   ├── Reading.js         # TTL-indexed raw sighting records
│   │   │   ├── Device.js          # Aggregated devices, smoothed RSSI, bands
│   │   │   └── Sensor.js          # Sensor heartbeat and telemetry records
│   │   ├── routes/
│   │   │   ├── readings.js        # POST /api/readings/batch
│   │   │   ├── devices.js         # GET /api/devices, GET /api/devices/:key/history
│   │   │   ├── stats.js           # GET /api/stats/count, GET /api/stats/timeline
│   │   │   └── sensors.js         # POST /api/sensors/heartbeat, GET /api/sensors
│   │   └── services/
│   │       ├── smoothing.js       # Median filter + Exponential Moving Average
│   │       ├── distance.js        # Proximity bands and log-distance path loss
│   │       ├── counting.js        # Statistical estimation with randomization range
│   │       └── classify.js        # BLE manufacturer ID & Wi-Fi frame heuristics
│   └── tests/
│       ├── services.test.js       # Unit tests for algorithm correctness
│       ├── integration.test.js    # End-to-end API & database test suite
│       └── run_integration.js     # Automated test runner with server lifecycle
├── frontend/                      # React + Vite web dashboard
│   ├── package.json
│   ├── vite.config.js             # Vite configuration with backend proxy
│   ├── index.html                 # HTML shell with Google Fonts
│   └── src/
│       ├── main.jsx               # React entry point
│       ├── App.jsx                # Main dashboard coordinator
│       ├── index.css              # Dark modern UI styles, glass cards, animations
│       ├── api/
│       │   └── client.js          # REST fetchers and Socket.IO client setup
│       └── components/
│           ├── Navbar.jsx         # Header with live pulse status and hardware badges
│           ├── StatCards.jsx      # Estimated count range, BLE/Wi-Fi totals, raw keys
│           ├── ProximityBandsCard.jsx # Immediate, Near, Room, Far distribution
│           ├── SensorStatusCard.jsx   # Free heap, dropped frames, node health
│           ├── ActivityTimelineChart.jsx # Recharts area timeline of RF traffic
│           ├── DeviceTable.jsx    # Interactive table with search, filters, RSSI bars
│           ├── RssiHistoryModal.jsx   # Live time-series RSSI graph for single device
│           └── FooterNotice.jsx   # Privacy and estimation methodology disclosure
├── scripts/                       # Convenience PowerShell launchers
│   ├── start-demo.ps1             # 1-Click launcher (MongoDB + Backend + Frontend + Simulator)
│   ├── start-mongodb.ps1          # Launches local MongoDB server
│   ├── start-backend.ps1          # Launches Node.js backend
│   ├── start-frontend.ps1         # Launches Vite React dashboard
│   ├── run-simulator.ps1          # Runs Python traffic simulator
│   └── start-bridge.ps1           # Runs ESP32 serial bridge
├── tools/
│   └── simulate_readings.py       # Realistic BLE & Wi-Fi traffic simulator
└── docs/
    └── experiments.md             # Experimental validation procedures & logs
```

---

## 3. Step-by-Step Quickstart Guide

### Prerequisites
- **Node.js 18+** (`node -v`)
- **Python 3.10+** (`python --version`)
- **MongoDB** (local community server or MongoDB Atlas)
- **ESP32 DevKit V1** (Optional for simulation; required for physical RF scanning)

---

### Quickest Demo (1-Click Automated Launch)
If you just want to run the full simulated live demo immediately:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
```
This automatically launches MongoDB, the backend, the React dashboard, and starts the device traffic simulator in separate windows. Open **`http://localhost:5173`** to see the live updates!

---

### Step 1: Start MongoDB
If MongoDB is installed locally on Windows, start it pointing to the project `data/db` directory:
```powershell
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "C:\Users\Komati Nishanth\Desktop\code\nearby\data\db" --port 27017
```
*(Or use an existing MongoDB service or cloud MongoDB Atlas URI by setting `MONGO_URI` in `.env`)*.

---

### Step 2: Start Backend Server
In a new terminal window:
```powershell
cd backend
npm install
npm run dev
```
The backend starts on `http://localhost:4000` and initializes Socket.IO real-time broadcasts.

To run backend tests:
```powershell
npm test
```

---

### Step 3: Start Frontend Dashboard
In a new terminal window:
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser to view the live dashboard.

---

### Step 4: Run Simulator (Zero-Hardware Mode)
You can test the entire pipeline without an ESP32 connected:
```powershell
cd tools
python simulate_readings.py --devices 15 --duration 600 --interval 1.0
```
The simulator will generate realistic BLE and Wi-Fi sightings (including Apple, Samsung, Google, and Garmin manufacturer IDs, realistic RSSI random walk, and probe requests). Watch the React dashboard update in real time!

---

### Step 5: Run Python Serial Bridge (With ESP32 Connected)
Plug your ESP32 into a USB port using a data-capable micro-USB cable.

1. Find the assigned COM port:
```powershell
cd bridge
python serial_bridge.py --list-ports
```

2. Start the bridge:
```powershell
python serial_bridge.py --port COM3 --baud 921600
```
*(Replace `COM3` with your actual ESP32 COM port)*.

---

### Step 6: Build & Flash ESP32 Firmware
1. Open the `firmware/` directory in VS Code with the PlatformIO extension, or use the PlatformIO CLI:
```powershell
cd firmware
python -m platformio run -t upload
```
*(If the upload does not start automatically, press and hold the **BOOT** button on the ESP32 until the flashing progress begins).*

---

## 4. REST API Reference

Base URL: `http://localhost:4000/api`

| Method | Endpoint | Query / Body Params | Description |
|:---:|:---|:---|:---|
| **POST** | `/readings/batch` | JSON Array of readings | Ingests a batch of sightings from bridge or simulator. Validates, updates smoothed RSSI, proximity bands, and vendor classification. |
| **POST** | `/sensors/heartbeat` | `{ sensorId, heap, dropped, uptimeMs }` | Updates sensor node health status and last heartbeat timestamp. |
| **GET** | `/stats/count` | `?window=120` | Returns estimated active device count, low-high range, breakdown, and scientific explanation. |
| **GET** | `/devices` | `?window=300` | Returns active devices observed within the last `window` seconds. |
| **GET** | `/devices/:key/history` | `?window=900` | Returns chronological RSSI time-series readings for a specific `deviceKey`. |
| **GET** | `/stats/timeline` | `?bucket=60&window=3600` | Returns time-bucketed counts of unique devices, BLE sightings, and Wi-Fi sightings. |
| **GET** | `/sensors` | None | Returns all sensor nodes with online/stale/offline status and memory statistics. |
| **GET** | `/health` | None | Basic server health and uptime check. |

---

## 5. Privacy, Ethics & Academic Integrity

1. **Hardware-Level Hashing**: Raw MAC addresses are transformed inside the ESP32 using HMAC-SHA256:
   $$\text{deviceKey} = \text{HMAC-SHA256}(K_{\text{salt}}, \text{MAC})[0\dots 15]$$
   Raw MAC addresses never appear in serial strings, console logs, MongoDB databases, or network packets.
2. **No Payload Capture**: The sniffer ignores packet payloads, encrypted frames, SSIDs, and user content.
3. **Short-Term Data Retention**: MongoDB TTL indexes automatically drop raw sightings after 24 hours.
4. **Honest Estimation**: Mobile operating systems rotate MAC addresses periodically for privacy. The dashboard clearly presents device counts as **statistical approximations**, not exact headcounts or absolute physical locations.
#   N e a r b y - D e v i c e - S c a n n e r  
 