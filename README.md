# Nearby Device Scanner
### Real-Time Passive RF Proximity & Device Counting System (ESP32 BLE + Wi-Fi Promiscuous Sniffing)

An end-to-end, privacy-preserving IoT and full-stack telemetry system designed for academic project reviews, viva demonstrations, smart-campus occupancy monitoring, and RF density estimation.

The system detects nearby wireless devices broadcasting over **Bluetooth Low Energy (BLE 4.2)** and **2.4 GHz Wi-Fi (IEEE 802.11b/g/n)** using an **ESP32 DevKit V1**, cryptographically hashes MAC addresses directly on the microcontroller using **HMAC-SHA256**, streams sightings over high-speed USB serial to a Python bridge, ingests and processes signals in a Node.js/Express backend, and renders real-time counts, proximity distributions, and RF timelines on a responsive React/Vite dashboard powered by Socket.IO.

---

## Table of Contents
1. [Project Overview & Objectives](#1-project-overview--objectives)
2. [System Architecture & Data Pipeline](#2-system-architecture--data-pipeline)
3. [Technology Stack](#3-technology-stack)
4. [Privacy by Design & Legal Considerations](#4-privacy-by-design--legal-considerations)
5. [Signal Processing & Estimation Algorithms](#5-signal-processing--estimation-algorithms)
6. [Folder Structure](#6-folder-structure)
7. [Quickstart & Execution Commands](#7-quickstart--execution-commands)
8. [Data Contracts](#8-data-contracts)
9. [REST API & Socket.IO Reference](#9-rest-api--socketio-reference)
10. [College Viva & Examiner Review FAQ](#10-college-viva--examiner-review-faq)
11. [Troubleshooting Guide](#11-troubleshooting-guide)

---

## 1. Project Overview & Objectives

### Problem Statement
Accurately estimating real-time human presence and physical occupancy in indoor areas (classrooms, libraries, labs, cafeterias) without intruding on personal privacy is challenging. Camera-based optical tracking raises severe privacy concerns, while PIR motion sensors only measure movement, not device density.

### Proposed Solution
Modern smartphones, smartwatches, and laptops continuously emit short radio frequency (RF) packets:
- **BLE Advertisements:** Periodic beaconing (iBeacons, Eddystone, Apple AirDrop/FindMy, Google Fast Pair, wearables).
- **Wi-Fi Probe Requests & Station Packets:** Periodic scans sent by client devices searching for preferred networks on 2.4 GHz channels 1, 6, and 11.

By capturing these unencrypted radio headers using a single ESP32 in strictly **passive promiscuous mode**, we can estimate nearby device count, classify vendor types, and track proximity without connecting to or communicating with any user device.

### Key Features
- **Zero-Transmission Sniffing:** Strictly passive; does not transmit Wi-Fi beacons, injection frames, or active BLE requests.
- **Hardware-Level Anonymization:** Raw MAC addresses are transformed on the ESP32 using HMAC-SHA256 with a secret salt. Raw MAC addresses never leave the chip.
- **Time-Sliced Dual Radio Scanning:** Dynamically alternates between BLE advertising channels and Wi-Fi channels 1, 6, and 11 on the single 2.4 GHz radio.
- **Robust Signal Smoothing:** Median filtering followed by Exponential Moving Average (EMA, $\alpha=0.3$) and 15 dB outlier clamping.
- **MAC Randomization Compensation:** Employs statistical range estimation (low-high bounds) to account for iOS/Android Resolvable Private Addresses (RPA).
- **Zero-Hardware Simulation Mode:** Includes a realistic multi-device Python traffic simulator for demonstrations without physical hardware.

---

## 2. System Architecture & Data Pipeline

```
+---------------------------------------------------------------------------------+
| ESP32 DevKit V1 Firmware (PlatformIO / Arduino C++)                             |
|  - Passive BLE 4.2 Scanner (NimBLE-Arduino, 1000 ms scan window)                |
|  - 2.4 GHz Promiscuous Sniffer (ESP-IDF Wi-Fi, 250 ms dwell on Ch 1, 6, 11)   |
|  - Time-Sliced Radio Scheduler (Alternates BLE <-> Wi-Fi on Core 0)             |
|  - FreeRTOS ISR-Safe Queue (Zero memory allocation in interrupt context)        |
|  - mbedTLS HMAC-SHA256 (16-char hexadecimal anonymized deviceKey)               |
|  - Rate-Limiting LRU Cache (Suppresses repetitive bursts within 1000 ms)        |
|  - JSON-Line Serial Streamer (Core 1, 921600 baud)                              |
+---------------------------------------------------------------------------------+
                                      |
                          USB Serial (921600 baud)
                                      v
+---------------------------------------------------------------------------------+
| Python Serial Bridge (bridge/serial_bridge.py)                                  |
|  - Validates JSON format & schema bounds                                        |
|  - Appends sensorId ("esp32-1") & ISO-8601 UTC timestamp                        |
|  - Multi-threaded batch uploader with exponential backoff retry                 |
|  - Automatic port auto-discovery and auto-reconnect                              |
+---------------------------------------------------------------------------------+
                                      |
                         HTTP POST /api/readings/batch
                                      v
+---------------------------------------------------------------------------------+
| Node.js & Express Backend (backend/)                                            |
|  - Mongoose models with 24-hour MongoDB TTL auto-expiry                         |
|  - Median Filter + EMA Smoothing (alpha = 0.3) & Outlier Rejection              |
|  - Log-Distance Path Loss & Discrete Proximity Categorization                   |
|  - Statistical Range Estimator (low-high bounds compensating for RPA)           |
|  - Bluetooth SIG Manufacturer & Wi-Fi frame heuristics lookup                   |
|  - Socket.IO Server (Broadcasts 1-second state snapshots to clients)            |
+---------------------------------------------------------------------------------+
                         /                         \
         REST API & Socket.IO                  REST API & Socket.IO
                        v                             v
+-----------------------------------+   +---------------------------------------+
| React + Vite Dashboard            |   | Python Simulator                      |
|  - Total estimated count & range  |   | (tools/simulate_readings.py)          |
|  - Real-time pulse indicator      |   |  - Generates realistic random walks   |
|  - Proximity band progress bars   |   |  - Full testing without ESP32         |
|  - Recharts activity timeline     |   +---------------------------------------+
|  - Searchable live device table   |
|  - Per-device RSSI modal graph    |
+-----------------------------------+
```

---

## 3. Technology Stack

| Layer | Technologies Used | Description / Purpose |
|:---|:---|:---|
| **Firmware** | C++, PlatformIO, Arduino-ESP32, ESP-IDF | Runs on ESP32 DevKit V1 (ESP32-D0WD-V3). Pinned tasks across dual cores. |
| **BLE Stack** | NimBLE-Arduino (^1.4.3) | Memory-efficient, passive Bluetooth Low Energy advertising receiver. |
| **Crypto** | mbedTLS (Built-in ESP-IDF) | Hardware-accelerated HMAC-SHA256 hashing for MAC anonymization. |
| **Bridge** | Python 3.10+, PySerial, Requests | Threaded batch consumer reading serial line buffers and posting to REST API. |
| **Backend** | Node.js 18+, Express.js, Socket.IO | High-throughput asynchronous REST server and real-time WebSocket publisher. |
| **Database** | MongoDB 8.x / Mongoose ODM | Document store with native TTL expiration indexes for automatic data pruning. |
| **Frontend** | React 18, Vite, Tailwind-style CSS | Modern glassmorphism UI with real-time updates and interactive charts. |
| **Data Viz** | Recharts, Lucide Icons | Responsive SVG timeline charts, modal graphs, and status badges. |

---

## 4. Privacy by Design & Legal Considerations

Privacy and academic ethics are core principles of this architecture:

1. **Hardware-Level MAC Anonymization:**
   Raw MAC addresses (e.g. `AA:BB:CC:11:22:33`) are transformed inside ESP32 RAM using HMAC-SHA256 before output:
   $$\text{deviceKey} = \text{HMAC-SHA256}(K_{\text{salt}}, \text{MAC})[0\dots 15]$$
   Raw MAC addresses are **never transmitted over serial, never printed to console, and never stored in MongoDB**.
2. **Zero Payload Inspection:**
   The Wi-Fi sniffer parses only 802.11 frame control headers to extract frame type, sequence number, and RSSI. It completely ignores SSID strings, payload bytes, encryption parameters, and user data.
3. **Passive Only (No Active Interception):**
   The system does **not** perform deauthentication attacks, frame injection, beacon spoofing, man-in-the-middle operations, or active BLE connection handshakes.
4. **Automatic Data Expiration (TTL):**
   Individual sighting records expire and are permanently purged by MongoDB after 24 hours (`READINGS_TTL_SECONDS=86400`).
5. **Honest Estimation Disclosure:**
   Modern smartphones rotate their MAC addresses (Resolvable Private Addresses). The UI explicitly marks all counts as **statistical approximations** with clear confidence bounds.

---

## 5. Signal Processing & Estimation Algorithms

### 5.1 RSSI Smoothing Pipeline
Raw Received Signal Strength Indication (RSSI) suffers from multipath fading, indoor obstructions, and radio reflection. To produce stable readings:

1. **Sliding Window:** Maintains the latest 10 readings or 10 seconds of sightings per device.
2. **Outlier Rejection:** If a new RSSI differs from the current baseline by more than $15\text{ dB}$, it is rejected as a multipath spike.
3. **Median Filter:** Computes the median of the sliding window to eliminate impulsive noise.
4. **Exponential Moving Average (EMA):**
   $$\text{RSSI}_{\text{smoothed}} = \alpha \cdot \text{RSSI}_{\text{median}} + (1 - \alpha) \cdot \text{RSSI}_{\text{previous}}$$
   *(Configured with smoothing factor $\alpha = 0.3$)*.

### 5.2 Distance & Proximity Classification
Distance is estimated using the **Log-Distance Path Loss Model**:
$$\text{RSSI}(d) = \text{RSSI}(d_0) - 10 \cdot n \cdot \log_{10}\left(\frac{d}{d_0}\right)$$
Solving for distance $d$:
$$d = 10^{\frac{\text{RSSI}(d_0) - \text{RSSI}}{10 \cdot n}}$$
- $\text{RSSI}(d_0)$: Reference signal strength at 1 meter ($-59\text{ dBm}$ for BLE, $-45\text{ dBm}$ for Wi-Fi).
- $n$: Path loss exponent ($2.5$ for typical indoor environments).

Devices are categorized into four discrete, understandable proximity bands:
- **Immediate:** $\text{RSSI} > -50\text{ dBm}$ ($\sim < 1.5\text{ m}$)
- **Near:** $-50\text{ dBm} \ge \text{RSSI} > -65\text{ dBm}$ ($\sim 1.5 - 4.0\text{ m}$)
- **Room:** $-65\text{ dBm} \ge \text{RSSI} > -80\text{ dBm}$ ($\sim 4.0 - 10.0\text{ m}$)
- **Far:** $\text{RSSI} \le -80\text{ dBm}$ ($\sim > 10.0\text{ m}$)

### 5.3 MAC Randomization Compensation
Modern operating systems (iOS 14+, Android 10+, Windows 11) rotate their Wi-Fi probe and BLE advertisement MAC addresses every 15-20 minutes.
- Let $N_{\text{raw}}$ be the number of distinct `deviceKey` hashes seen in an active window of 120 seconds.
- Let $N_{\text{dual}}$ be devices observed over both BLE and Wi-Fi simultaneously.
- The estimated device count is computed as:
  $$N_{\text{est}} = \max\left(1, \text{round}\left(N_{\text{raw}} - 0.5 \cdot N_{\text{dual}} - 0.2 \cdot N_{\text{randomized}}\right)\right)$$
- The system presents a confidence range: $[\text{Low}, \text{High}] = [N_{\text{est}} - \Delta, N_{\text{raw}}]$.

---

## 6. Folder Structure

```
nearby/
├── README.md                      # Primary project documentation & Viva runbook
├── .env                           # Active environment settings (PORT, MONGO_URI, COM port)
├── .env.example                   # Environment variable template
├── .gitignore                     # Git ignore rules for node_modules, .pio, data, secrets
├── data/
│   └── db/                        # Local MongoDB storage directory
├── firmware/                      # ESP32 DevKit V1 C++ firmware
│   ├── platformio.ini             # PlatformIO build settings & NimBLE dependency
│   ├── include/
│   │   ├── config.h               # Scan windows, dwell times, queue sizes, baud rate
│   │   ├── secrets.example.h      # Template for HASH_SALT and SENSOR_ID
│   │   └── secrets.h              # Active salt secret (git-ignored)
│   └── src/
│       ├── main.cpp               # Time-sliced dual radio scheduler, heartbeat, bleInUse
│       ├── ble_scan.h / .cpp      # NimBLE passive advertisement scanning
│       ├── wifi_sniff.h / .cpp    # Promiscuous RX callback & channel hopping
│       ├── hashing.h / .cpp       # mbedTLS HMAC-SHA256 identifier hashing
│       └── emitter.h / .cpp       # FreeRTOS task, dedupe cache, JSON-line serial
├── bridge/                        # Python serial bridge
│   ├── requirements.txt           # pyserial, requests
│   ├── config.py                  # Port, baud, and backend endpoint configuration
│   ├── uploader.py                # Threaded batch uploader with exponential backoff
│   ├── serial_bridge.py           # Line parsing, JSON validation, auto-reconnect
│   └── test_bridge.py             # Bridge unit tests
├── backend/                       # Node.js & Express REST + Socket.IO service
│   ├── package.json
│   ├── src/
│   │   ├── config.js              # Environment settings, thresholds, path loss params
│   │   ├── db.js                  # Mongoose MongoDB connection handler
│   │   ├── server.js              # Express app, Socket.IO snapshot broadcaster
│   │   ├── models/
│   │   │   ├── Reading.js         # Raw sightings with 24h TTL index
│   │   │   ├── Device.js          # Aggregated device records, smoothed RSSI
│   │   │   └── Sensor.js          # Hardware node health & telemetry records
│   │   ├── routes/
│   │   │   ├── readings.js        # POST /api/readings/batch
│   │   │   ├── devices.js         # GET /api/devices, GET /api/devices/:key/history
│   │   │   ├── stats.js           # GET /api/stats/count, GET /api/stats/timeline
│   │   │   └── sensors.js         # POST /api/sensors/heartbeat, GET /api/sensors
│   │   └── services/
│   │       ├── smoothing.js       # Median filter + Exponential Moving Average
│   │       ├── distance.js        # Proximity bands and log-distance path loss
│   │       ├── counting.js        # Statistical estimation with randomization range
│   │       └── classify.js        # Bluetooth SIG vendor & frame heuristics
│   └── tests/
│       ├── services.test.js       # Unit tests for algorithms (npm test)
│       ├── integration.test.js    # End-to-end API test suite
│       └── run_integration.js     # Automated test runner with server lifecycle
├── frontend/                      # React + Vite web dashboard
│   ├── package.json
│   ├── vite.config.js             # Vite configuration with backend proxy
│   ├── index.html                 # HTML shell with Google Fonts
│   └── src/
│       ├── main.jsx               # React entry point
│       ├── App.jsx                # Main dashboard coordinator & Socket.IO listener
│       ├── index.css              # Dark theme CSS, glassmorphism cards, badges
│       ├── api/
│       │   └── client.js          # REST fetchers and Socket.IO client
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
│   ├── start-demo.ps1             # 1-Click launcher (MongoDB + Backend + Frontend + Sim)
│   ├── start-mongodb.ps1          # Launches local MongoDB server
│   ├── start-backend.ps1          # Launches Node.js backend
│   ├── start-frontend.ps1         # Launches Vite React dashboard
│   ├── run-simulator.ps1          # Runs Python traffic simulator
│   └── start-bridge.ps1           # Runs ESP32 serial bridge
├── tools/
│   └── simulate_readings.py       # Realistic BLE & Wi-Fi traffic simulator
└── docs/
    └── experiments.md             # Experimental calibration logs & procedures
```

---

## 7. Quickstart & Execution Commands

### Prerequisites
- **Node.js 18+** (`node -v`)
- **Python 3.10+** (`python --version`)
- **MongoDB 7+ or 8+** (`mongod --version`)
- **ESP32 DevKit V1** *(Optional for simulated testing; required for physical RF sniffing)*

---

### Option A: 1-Click Automated Demo (Easiest)
If you want to run the full simulated live demo immediately:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-demo.ps1
```
This automatically opens MongoDB, the Node.js backend, and the React dashboard in separate windows, then starts simulated device traffic. Open **`http://localhost:5173`** in your browser.

---

### Option B: Running with Physical ESP32 Hardware (Real RF Signals)

#### Step 1: Flash ESP32 Firmware *(First time only)*
Connect your ESP32 to USB and run:
```powershell
cd firmware
python -m platformio run -t upload --upload-port COM5
```
*(Replace `COM5` with your assigned port. If it gets stuck at "Connecting...", press and hold the **BOOT** button on the ESP32 until upload begins).*

#### Step 2: Start MongoDB (Terminal 1)
```powershell
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "data\db"
```

#### Step 3: Start Backend Server (Terminal 2)
```powershell
cd backend
npm run dev
```
*(Backend starts on `http://localhost:4000`)*

#### Step 4: Start Frontend Dashboard (Terminal 3)
```powershell
cd frontend
npm run dev
```
*(Open **`http://localhost:5173`** in your browser)*

#### Step 5: Start Python Serial Bridge (Terminal 4)
```powershell
cd bridge
python serial_bridge.py --port COM5 --baud 921600
```
Real-time BLE sightings and Wi-Fi probe requests will immediately stream across your terminal and update the dashboard via Socket.IO!

---

### Running Automated Tests
- **Backend Unit Tests (No DB needed):**
  ```powershell
  cd backend
  npm test
  ```
  *(5/5 tests passing: Median, EMA smoothing, Proximity bands, Path loss, Classification)*
- **Bridge Unit Tests:**
  ```powershell
  cd bridge
  python -m unittest test_bridge.py
  ```
  *(4/4 tests passing: JSON line parsing, HMAC length check, Heartbeat handling)*
- **End-to-End API Integration Test:**
  ```powershell
  cd backend
  npm run test:integration
  ```

---

## 8. Data Contracts

### 8.1 ESP32 to Python Bridge (Serial JSON Lines, 921600 baud)
- **BLE Sighting:**
  ```json
  {"src":"ble","k":"20972f8f512c68c4","rssi":-56,"mfr":6,"at":"random","ms":3397}
  ```
- **Wi-Fi Probe Request:**
  ```json
  {"src":"wifi","k":"b2c752b322e960f9","rssi":-74,"ch":6,"ft":"probe_req","seq":142,"ms":4150}
  ```
- **Sensor Heartbeat (Every 5 seconds):**
  ```json
  {"hb":1,"ms":5000,"heap":123624,"dropped":0}
  ```

### 8.2 Python Bridge to Backend (HTTP POST /api/readings/batch)
```json
[
  {
    "sensorId": "esp32-1",
    "source": "ble",
    "deviceKey": "20972f8f512c68c4",
    "rssi": -56,
    "ts": "2026-11-20T17:58:57.620Z",
    "meta": {
      "ble": {
        "manufacturerId": 6,
        "addressType": "random"
      }
    }
  }
]
```

---

## 9. REST API & Socket.IO Reference

Base URL: `http://localhost:4000/api`

| Method | Endpoint | Parameters | Description |
|:---:|:---|:---|:---|
| `POST` | `/readings/batch` | JSON Array | Ingests a batch of sightings from bridge or simulator. Validates, updates smoothed RSSI, proximity bands, and vendor classification. |
| `POST` | `/sensors/heartbeat` | `{ sensorId, heap, dropped, uptimeMs }` | Updates sensor node health status and last heartbeat timestamp. |
| `GET` | `/stats/count` | `?window=120` | Returns estimated active device count, low-high range, source breakdown, and scientific explanation. |
| `GET` | `/devices` | `?window=300` | Returns active devices observed within the last `window` seconds. |
| `GET` | `/devices/:key/history` | `?window=900` | Returns chronological RSSI time-series readings for a specific `deviceKey`. |
| `GET` | `/stats/timeline` | `?bucket=60&window=3600` | Returns time-bucketed counts of unique devices, BLE sightings, and Wi-Fi sightings. |
| `GET` | `/sensors` | None | Returns all sensor nodes with online/stale/offline status and memory statistics. |
| `GET` | `/health` | None | Basic server health and uptime check. |

### Socket.IO Real-Time Events
- **Event: `snapshot` (Emitted every 1 second by backend)**
  - Sends updated `stats` (estimated count, low, high, breakdown).
  - Sends top active devices list.
  - Sends sensor telemetry status list.

---

## 10. College Viva & Examiner Review FAQ

Here are the most common technical questions asked during college project reviews:

#### Q1: Why did you choose the ESP32 instead of a Raspberry Pi or laptop?
> **Answer:** The ESP32 provides a dedicated, low-cost ($4), low-power (<1W) embedded SoC with built-in 2.4 GHz Wi-Fi and BLE hardware. Unlike a general-purpose Linux OS on a Raspberry Pi, the ESP32 runs FreeRTOS with hard real-time interrupt handling. Its hardware cryptographic accelerator executes HMAC-SHA256 in microseconds, ensuring MAC addresses never touch an operating system or non-volatile storage.

#### Q2: How does the ESP32 handle both Wi-Fi and Bluetooth on a single radio?
> **Answer:** The ESP32 has a single 2.4 GHz RF physical transceiver shared between Wi-Fi and Bluetooth. We implemented a **time-sliced scheduler**:
> 1. Active BLE scanning runs for $1000\text{ ms}$ on advertising channels 37, 38, and 39.
> 2. Wi-Fi promiscuous mode then sniffs channels 1, 6, and 11, dwelling $250\text{ ms}$ on each ($750\text{ ms}$ total).
> 3. This cycle repeats continuously, providing balanced coverage of both protocols.

#### Q3: What is MAC Randomization and how does your system handle it?
> **Answer:** To protect user privacy against tracking, modern iOS, Android, and Windows devices generate pseudo-random MAC addresses (Resolvable Private Addresses - RPAs) that change periodically (e.g. every 15-20 minutes). If counted naively, this would cause count inflation. Our backend solves this by:
> - Applying a tight active time window ($120\text{ seconds}$), where address rotation is statistically rare.
> - Detecting dual-mode devices (devices seen over both Wi-Fi and BLE simultaneously) to deduplicate.
> - Presenting the count as a **statistical range** ($\text{Low} - \text{High}$) rather than claiming a false absolute headcount.

#### Q4: Why do you combine a Median Filter with an Exponential Moving Average (EMA)?
> **Answer:** Indoor RSSI measurements exhibit non-Gaussian noise: sudden multipath fading creates severe drops, while brief constructive interference causes positive spikes. A standard arithmetic mean is pulled heavily by these outliers. A **Median Filter** over a sliding window strips away extreme impulse spikes without lag, and the subsequent **EMA ($\alpha=0.3$)** smoothly transitions the signal strength over time.

#### Q5: Is packet sniffing legal and privacy-compliant?
> **Answer:** Yes. Our system is strictly passive, listening only to unencrypted radio broadcast headers (beacons and probe requests) intended by IEEE 802.11 and Bluetooth SIG standards for public transmission. Crucially, the firmware applies **HMAC-SHA256 hashing inside the ESP32** before sending any data over serial. Raw MAC addresses, device names, SSIDs, and payloads are neither captured nor stored, complying with standard data privacy principles (GDPR/DPDP pseudonymization).

---

## 11. Troubleshooting Guide

| Issue | Cause | Solution |
|:---|:---|:---|
| `serial.serialutil.SerialException: could not open port 'COM5': Access is denied` | Another program (Serial Monitor, PuTTY, or another bridge instance) has COM5 open. | Close other terminals or run `Stop-Process -Name python -Force` in PowerShell. |
| ESP32 upload gets stuck at `Connecting........_____.....` | ESP32 bootloader waiting for flash signal. | Press and hold the **BOOT** button on the ESP32 board until the writing percentage appears. |
| `MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017` | MongoDB daemon is not running. | Run `powershell -File scripts\start-mongodb.ps1` or start `mongod.exe`. |
| Dashboard shows `Socket.IO Disconnected` | Backend server on port 4000 is not running. | Run `cd backend; npm run dev`. |
| Hardware node shows `OFFLINE` on dashboard | ESP32 is unplugged or the serial bridge is not running. | Start the bridge with `python bridge\serial_bridge.py --port COM5`. |

---

## License & Academic Disclaimer
Developed for educational, research, and academic evaluation purposes. Built strictly with open-source frameworks (PlatformIO, FreeRTOS, Express.js, React, MongoDB).
