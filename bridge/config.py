import os
import sys

# Load environment variables if available
BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:4000")
SENSOR_ID = os.environ.get("SENSOR_ID", "esp32-1")
SERIAL_PORT = os.environ.get("SERIAL_PORT", "COM5")
SERIAL_BAUD = int(os.environ.get("SERIAL_BAUD", 921600))

# Batching & upload settings
BATCH_MAX_SIZE = int(os.environ.get("BATCH_MAX_SIZE", 150))
BATCH_MAX_INTERVAL_SEC = float(os.environ.get("BATCH_MAX_INTERVAL_SEC", 1.5))
RECONNECT_DELAY_SEC = float(os.environ.get("RECONNECT_DELAY_SEC", 2.0))
HTTP_TIMEOUT_SEC = float(os.environ.get("HTTP_TIMEOUT_SEC", 4.0))
