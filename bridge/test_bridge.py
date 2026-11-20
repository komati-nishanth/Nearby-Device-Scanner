#!/usr/bin/env python3
import unittest
from serial_bridge import parse_and_convert_line


class TestSerialBridge(unittest.TestCase):
    def setUp(self):
        self.sensor_id = "esp32-test-1"

    def test_parse_ble_sighting(self):
        line = '{"src":"ble","k":"a3f9c1d27b04e8aa","rssi":-63,"mfr":76,"at":"random","ms":183422}\n'
        msg_type, payload = parse_and_convert_line(line, self.sensor_id)
        self.assertEqual(msg_type, "sighting")
        self.assertIsNotNone(payload)
        self.assertEqual(payload["sensorId"], self.sensor_id)
        self.assertEqual(payload["source"], "ble")
        self.assertEqual(payload["deviceKey"], "a3f9c1d27b04e8aa")
        self.assertEqual(payload["rssi"], -63)
        self.assertEqual(payload["meta"]["ble"]["manufacturerId"], 76)
        self.assertEqual(payload["meta"]["ble"]["addressType"], "random")

    def test_parse_wifi_sighting(self):
        line = '{"src":"wifi","k":"5be21c90d3a7f611","rssi":-71,"ch":6,"ft":"probe_req","seq":1342,"ms":184010}\n'
        msg_type, payload = parse_and_convert_line(line, self.sensor_id)
        self.assertEqual(msg_type, "sighting")
        self.assertIsNotNone(payload)
        self.assertEqual(payload["sensorId"], self.sensor_id)
        self.assertEqual(payload["source"], "wifi")
        self.assertEqual(payload["deviceKey"], "5be21c90d3a7f611")
        self.assertEqual(payload["rssi"], -71)
        self.assertEqual(payload["meta"]["wifi"]["frameType"], "probe_req")
        self.assertEqual(payload["meta"]["wifi"]["channel"], 6)
        self.assertEqual(payload["meta"]["wifi"]["seq"], 1342)

    def test_parse_heartbeat(self):
        line = '{"hb":1,"ms":185000,"heap":214320,"dropped":0}\n'
        msg_type, payload = parse_and_convert_line(line, self.sensor_id)
        self.assertEqual(msg_type, "heartbeat")
        self.assertIsNotNone(payload)
        self.assertEqual(payload["sensorId"], self.sensor_id)
        self.assertEqual(payload["heap"], 214320)
        self.assertEqual(payload["dropped"], 0)
        self.assertEqual(payload["uptimeMs"], 185000)

    def test_skip_malformed_lines(self):
        bad_lines = [
            "",
            "rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)",
            "ets Jun  8 2016 00:22:57",
            '{"src":"ble"}',  # missing k and rssi
            '{"src":"cellular","k":"1234567812345678","rssi":-70}',  # invalid src
            '{"src":"ble","k":"shortkey","rssi":-70}',  # invalid key length
            '{"src":"ble","k":"a3f9c1d27b04e8zz","rssi":-70}',  # non-hex key
            '{"src":"ble","k":"a3f9c1d27b04e8aa","rssi":20}',  # positive RSSI
            "{broken json line..."
        ]
        for bad in bad_lines:
            msg_type, payload = parse_and_convert_line(bad, self.sensor_id)
            self.assertEqual(msg_type, "malformed", f"Line was not detected as malformed: {bad}")
            self.assertIsNone(payload)


if __name__ == "__main__":
    unittest.main()
