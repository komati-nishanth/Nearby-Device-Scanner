#!/usr/bin/env python3
"""
Nearby Device Scanner - Test & Simulation Tool
Simulates realistic BLE advertisements and Wi-Fi frame sightings without physical hardware.
Conforms strictly to the backend reading contract and heartbeat API.
"""

import argparse
import hashlib
import hmac
import json
import random
import sys
import time
from datetime import datetime, timezone

try:
    import urllib.request
    import urllib.error
except ImportError:
    pass

# Common manufacturer IDs for realistic BLE simulation
BLE_MANUFACTURERS = [
    76,   # Apple
    117,  # Samsung
    224,  # Google
    6,    # Microsoft
    135,  # Garmin
    343,  # Xiaomi
    10,   # Qualcomm
    205   # Tile
]

WIFI_FRAME_TYPES = ["probe_req", "data", "null_func"]
WIFI_CHANNELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]


class DeviceSimulator:
    def __init__(self, device_id: int, secret_salt: str = "nearby_scanner_default_salt"):
        # Generate pseudo-mac and derive 16-hex HMAC deviceKey
        mac_raw = f"02:{device_id:02x}:{(device_id * 3) % 256:02x}:{(device_id * 7) % 256:02x}:{(device_id * 11) % 256:02x}:{(device_id * 13) % 256:02x}"
        self.mac = mac_raw
        self.device_key = hmac.new(
            secret_salt.encode(), mac_raw.encode(), hashlib.sha256
        ).hexdigest()[:16]

        # Device traits
        self.has_ble = random.random() < 0.85
        self.has_wifi = random.random() < 0.70
        # If somehow neither, force BLE
        if not self.has_ble and not self.has_wifi:
            self.has_ble = True

        self.ble_mfr = random.choice(BLE_MANUFACTURERS) if random.random() < 0.75 else None
        # Mean distance in dBm (e.g. -45 immediate, -58 near, -72 room, -84 far)
        self.baseline_rssi = random.choice([-46, -55, -62, -71, -78, -84])
        self.current_rssi = float(self.baseline_rssi)
        self.seq_num = random.randint(100, 4000)

    def step(self):
        # Random walk for RSSI with reversion to baseline
        noise = random.gauss(0, 2.2)
        reversion = (self.baseline_rssi - self.current_rssi) * 0.1
        self.current_rssi += reversion + noise
        self.current_rssi = max(-98.0, min(-35.0, self.current_rssi))
        self.seq_num = (self.seq_num + random.randint(1, 5)) % 4096

    def emit_reading(self, sensor_id: str):
        self.step()
        sources = []
        if self.has_ble:
            sources.append("ble")
        if self.has_wifi:
            sources.append("wifi")

        source = random.choice(sources)
        now_iso = datetime.now(timezone.utc).isoformat()

        if source == "ble":
            meta = {
                "ble": {
                    "addressType": "random" if random.random() < 0.9 else "public"
                }
            }
            if self.ble_mfr:
                meta["ble"]["manufacturerId"] = self.ble_mfr
        else:
            meta = {
                "wifi": {
                    "frameType": random.choice(WIFI_FRAME_TYPES) if random.random() < 0.8 else "probe_req",
                    "channel": random.choice(WIFI_CHANNELS),
                    "seq": self.seq_num
                }
            }

        return {
            "sensorId": sensor_id,
            "source": source,
            "deviceKey": self.device_key,
            "rssi": round(self.current_rssi),
            "ts": now_iso,
            "meta": meta
        }


def post_json(url: str, payload: dict | list) -> tuple[int, str]:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            return response.status, response.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8")
    except Exception as e:
        return 0, str(e)


def main():
    parser = argparse.ArgumentParser(description="Nearby Device Scanner - Reading Simulator")
    parser.add_argument("--devices", type=int, default=12, help="Number of distinct simulated devices")
    parser.add_argument("--duration", type=int, default=600, help="Duration to run in seconds (0 for infinite)")
    parser.add_argument("--interval", type=float, default=1.0, help="Batch send interval in seconds")
    parser.add_argument("--backend", type=str, default="http://localhost:4000", help="Backend base URL")
    parser.add_argument("--sensor", type=str, default="esp32-sim-1", help="Sensor identifier")
    args = parser.parse_args()

    print("=" * 65)
    print(" Nearby Device Scanner - Simulation Tool")
    print(f" Target Backend: {args.backend}")
    print(f" Sensor ID:      {args.sensor}")
    print(f" Device Count:   {args.devices} simulated devices")
    print(f" Batch Interval: {args.interval}s")
    print(f" Duration:       {'Infinite' if args.duration == 0 else f'{args.duration}s'}")
    print("=" * 65)

    # Initialize device pool
    devices = [DeviceSimulator(i + 1) for i in range(args.devices)]
    start_time = time.time()
    last_heartbeat = 0
    batch_count = 0
    total_readings = 0

    batch_url = f"{args.backend.rstrip('/')}/api/readings/batch"
    heartbeat_url = f"{args.backend.rstrip('/')}/api/sensors/heartbeat"

    try:
        while True:
            now = time.time()
            elapsed = now - start_time
            if args.duration > 0 and elapsed >= args.duration:
                print(f"\n[Simulator] Completed duration of {args.duration} seconds.")
                break

            # 1. Send periodic heartbeat every 5 seconds
            if now - last_heartbeat >= 5.0:
                hb_payload = {
                    "sensorId": args.sensor,
                    "heap": random.randint(180000, 220000),
                    "dropped": 0,
                    "uptimeMs": int(elapsed * 1000),
                    "firmwareVersion": "1.0.0-sim",
                    "label": "ESP32 (Simulated)"
                }
                status, resp = post_json(heartbeat_url, hb_payload)
                if status == 200:
                    pass
                else:
                    print(f"[!] Heartbeat warning (status {status}): {resp}")
                last_heartbeat = now

            # 2. Pick a random subset of active devices to emit in this cycle
            active_subset_size = random.randint(max(1, int(len(devices) * 0.4)), len(devices))
            active_devices = random.sample(devices, active_subset_size)
            batch = [d.emit_reading(args.sensor) for d in active_devices]

            # 3. POST batch to backend
            status, resp = post_json(batch_url, batch)
            batch_count += 1
            total_readings += len(batch)

            if status == 200:
                print(f"[{datetime.now().strftime('%H:%M:%S')}] Batch #{batch_count:04d} -> Sent {len(batch)} readings (Total: {total_readings}) - OK")
            else:
                print(f"[{datetime.now().strftime('%H:%M:%S')}] Batch #{batch_count:04d} -> Status {status}: {resp}")

            time.sleep(args.interval)

    except KeyboardInterrupt:
        print("\n[Simulator] Stopped by user.")

    print(f"[Simulator] Summary: {batch_count} batches sent, {total_readings} total readings.")


if __name__ == "__main__":
    main()
