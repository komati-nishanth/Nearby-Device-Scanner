import json
import logging
import queue
import threading
import time
import requests

logger = logging.getLogger("Uploader")


class BatchUploader:
    """
    Asynchronous, non-blocking HTTP batch uploader with exponential backoff retry.
    Serial reading threads enqueue readings into this worker queue.
    """

    def __init__(self, backend_url: str, max_batch_size: int = 150, max_interval: float = 1.5, timeout: float = 4.0):
        self.backend_url = backend_url.rstrip("/")
        self.batch_url = f"{self.backend_url}/api/readings/batch"
        self.heartbeat_url = f"{self.backend_url}/api/sensors/heartbeat"
        self.max_batch_size = max_batch_size
        self.max_interval = max_interval
        self.timeout = timeout

        self.reading_queue = queue.Queue(maxsize=5000)
        self.running = False
        self.worker_thread = None

    def start(self):
        self.running = True
        self.worker_thread = threading.Thread(target=self._worker_loop, daemon=True)
        self.worker_thread.start()
        logger.info(f"Batch uploader worker started targeting {self.batch_url}")

    def stop(self):
        self.running = False
        if self.worker_thread and self.worker_thread.is_alive():
            self.worker_thread.join(timeout=2.0)
        logger.info("Batch uploader worker stopped.")

    def enqueue_reading(self, reading: dict) -> bool:
        try:
            self.reading_queue.put_nowait(reading)
            return True
        except queue.Full:
            logger.warning("Uploader queue full! Dropping reading.")
            return False

    def send_heartbeat(self, payload: dict) -> bool:
        """Sends sensor heartbeat in a background task or inline."""
        try:
            resp = requests.post(self.heartbeat_url, json=payload, timeout=self.timeout)
            return resp.status_code == 200
        except Exception as e:
            logger.warning(f"Heartbeat upload failed: {e}")
            return False

    def _worker_loop(self):
        batch = []
        last_flush = time.time()

        while self.running:
            try:
                # Wait up to 0.2s for new readings
                timeout = max(0.05, self.max_interval - (time.time() - last_flush))
                reading = self.reading_queue.get(timeout=timeout)
                batch.append(reading)
            except queue.Empty:
                pass

            now = time.time()
            # Flush conditions: batch reaches max size OR max time interval elapsed
            if len(batch) >= self.max_batch_size or (batch and (now - last_flush) >= self.max_interval):
                self._flush_batch(batch)
                batch = []
                last_flush = now

        # Flush any remaining items before exiting
        if batch:
            self._flush_batch(batch)

    def _flush_batch(self, batch: list):
        if not batch:
            return

        retries = 3
        backoff = 0.5
        for attempt in range(1, retries + 1):
            try:
                resp = requests.post(self.batch_url, json=batch, timeout=self.timeout)
                if resp.status_code == 200:
                    data = resp.json()
                    logger.info(f"Uploaded batch of {len(batch)} readings (Accepted: {data.get('accepted')}, Rejected: {data.get('rejected')})")
                    return
                else:
                    logger.warning(f"Batch upload returned HTTP {resp.status_code}: {resp.text}")
            except Exception as e:
                logger.warning(f"Batch upload error (attempt {attempt}/{retries}): {e}")

            if attempt < retries:
                time.sleep(backoff)
                backoff *= 2.0

        logger.error(f"Failed to upload batch of {len(batch)} readings after {retries} retries.")
