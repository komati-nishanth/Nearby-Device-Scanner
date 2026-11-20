#!/usr/bin/env python3
"""
Nearby Device Scanner - Python Serial Bridge
Reads JSON-line serial messages from ESP32 DevKit V1, transforms sightings into
standardized backend reading payloads, and posts them via the non-blocking uploader.
"""

import argparse
import json
import logging
import re
import sys
import time
from datetime import datetime, timezone

try:
    import serial
    import serial.tools.list_ports
except ImportError:
    serial = None

from config import (
    BACKEND_URL,
    SENSOR_ID,
    SERIAL_PORT,
    SERIAL_BAUD,
    BATCH_MAX_SIZE,
    BATCH_MAX_INTERVAL_SEC,
    RECONNECT_DELAY_SEC
)
from uploader import BatchUploader

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S"
)
logger = logging.getLogger("Bridge")

HEX_KEY_REGEX = re.compile(r"^[a-fA-F0-9]{16}$")


def parse_and_convert_line(line_str: str, sensor_id: str) -> tuple[str, dict | None]:
    """
    Parses a single JSON line from ESP32 serial output.
    Returns (msg_type, payload), where msg_type is 'sighting', 'heartbeat', or 'unknown'.
    """
    line_clean = line_str.strip()
    if not line_clean or not line_clean.startswith("{") or not line_clean.endswith("}"):
        return "malformed", None

    try:
        obj = json.loads(line_clean)
    except json.JSONDecodeError:
        return "malformed", None

    # Case 1: Heartbeat
    if "hb" in obj:
        hb_payload = {
            "sensorId": sensor_id,
            "heap": obj.get("heap", 0),
            "dropped": obj.get("dropped", 0),
            "uptimeMs": obj.get("ms", 0),
            "firmwareVersion": "1.0.0",
            "label": f"ESP32 ({sensor_id})"
        }
        return "heartbeat", hb_payload

    # Case 2: Wireless Sighting (BLE or Wi-Fi)
    src = obj.get("src")
    k = obj.get("k")
    rssi = obj.get("rssi")

    if src not in ("ble", "wifi") or not k or rssi is None:
        return "malformed", None

    if not HEX_KEY_REGEX.match(str(k)):
        return "malformed", None

    try:
        rssi_val = int(rssi)
        if rssi_val > 0 or rssi_val < -120:
            return "malformed", None
    except (ValueError, TypeError):
        return "malformed", None

    now_iso = datetime.now(timezone.utc).isoformat()

    if src == "ble":
        meta = {
            "ble": {
                "addressType": obj.get("at", "random"),
            }
        }
        if "mfr" in obj and obj["mfr"] is not None:
            meta["ble"]["manufacturerId"] = obj["mfr"]
    else:  # wifi
        meta = {
            "wifi": {
                "frameType": obj.get("ft", "probe_req"),
                "channel": obj.get("ch", 1),
                "seq": obj.get("seq", 0)
            }
        }

    reading_payload = {
        "sensorId": sensor_id,
        "source": src,
        "deviceKey": str(k).lower(),
        "rssi": rssi_val,
        "ts": now_iso,
        "meta": meta
    }

    return "sighting", reading_payload


def list_available_ports():
    if not serial:
        print("pyserial is not installed.")
        return
    ports = list(serial.tools.list_ports.comports())
    print("\n--- Available Serial Ports ---")
    if not ports:
        print("No serial ports found. Check USB connection and CP2102/CH340 drivers.")
    for p in ports:
        print(f" • {p.device}: {p.description}")
    print("------------------------------\n")


def run_bridge(port: str, baud: int, backend_url: str, sensor_id: str):
    if not serial:
        logger.error("pyserial is required to run the serial bridge. Install with: pip install pyserial requests")
        sys.exit(1)

    uploader = BatchUploader(
        backend_url=backend_url,
        max_batch_size=BATCH_MAX_SIZE,
        max_interval=BATCH_MAX_INTERVAL_SEC
    )
    uploader.start()

    logger.info("=" * 60)
    logger.info(" Nearby Device Scanner - Python Serial Bridge")
    logger.info(f" Connecting to: {port} @ {baud} baud")
    logger.info(f" Target Backend: {backend_url}")
    logger.info(f" Sensor ID:      {sensor_id}")
    logger.info("=" * 60)

    try:
        while True:
            ser = None
            try:
                logger.info(f"Attempting to open serial port {port}...")
                ser = serial.Serial(port=port, baudrate=baud, timeout=1.0)
                logger.info(f"Serial port {port} opened successfully! Reading live RF sightings...")

                while True:
                    raw_line = ser.readline()
                    if not raw_line:
                        continue

                    try:
                        line_str = raw_line.decode("utf-8", errors="replace")
                    except Exception:
                        continue

                    msg_type, payload = parse_and_convert_line(line_str, sensor_id)

                    if msg_type == "sighting":
                        uploader.enqueue_reading(payload)
                    elif msg_type == "heartbeat":
                        logger.info(f"Heartbeat from ESP32: heap={payload.get('heap')} dropped={payload.get('dropped')}")
                        uploader.send_heartbeat(payload)
                    else:
                        # Malformed or debug line (skip quietly)
                        pass

            except (serial.SerialException, OSError) as e:
                logger.warning(f"Serial connection error on {port}: {e}")
                if ser and ser.is_open:
                    ser.close()
                logger.info(f"Waiting {RECONNECT_DELAY_SEC}s before auto-reconnect attempt...")
                time.sleep(RECONNECT_DELAY_SEC)

    except KeyboardInterrupt:
        logger.info("\nStopping serial bridge...")
    finally:
        uploader.stop()
        logger.info("Bridge terminated cleanly.")


def main():
    parser = argparse.ArgumentParser(description="Nearby Device Scanner - Serial Bridge")
    parser.add_argument("--port", type=str, default=SERIAL_PORT, help="Serial port (e.g. COM3 or /dev/ttyUSB0)")
    parser.add_argument("--baud", type=int, default=SERIAL_BAUD, help="Baud rate (default 921600)")
    parser.add_argument("--backend", type=str, default=BACKEND_URL, help="Backend URL (default http://localhost:4000)")
    parser.add_argument("--sensor", type=str, default=SENSOR_ID, help="Sensor ID (default esp32-1)")
    parser.add_argument("--list-ports", action="store_true", help="List all available COM/serial ports and exit")
    args = parser.parse_args()

    if args.list_ports:
        list_available_ports()
        return

    run_bridge(args.port, args.baud, args.backend, args.sensor)


if __name__ == "__main__":
    main()
