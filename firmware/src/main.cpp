#include <Arduino.h>
#include "../include/config.h"
#include "emitter.h"
#include "ble_scan.h"
#include "wifi_sniff.h"

// Tell Arduino ESP32 core 3.x NOT to release BLE controller memory during boot
extern "C" bool bleInUse(void) {
    return true;
}

static uint32_t s_lastHeartbeatMs = 0;

void setup() {
    // 1. Initialize High-Speed Serial at 921600 baud
    Serial.begin(SERIAL_BAUD);

    // Give serial a moment to stabilize
    delay(200);

    // 2. Initialize Queue & Emitter Background Task (Pinned to Core 1)
    initEmitter();

    // 3. Initialize BLE passive scanning (NimBLE-Arduino)
    initBleScan();

    // 4. Initialize Wi-Fi promiscuous sniffer
    initWifiSniff();

    s_lastHeartbeatMs = millis();
}

void loop() {
    uint32_t now = millis();

    // 1. Check and emit periodic heartbeat every HEARTBEAT_MS (5s)
    if (now - s_lastHeartbeatMs >= HEARTBEAT_MS) {
        emitHeartbeat();
        s_lastHeartbeatMs = now;
    }

    // 2. Time-Sliced BLE Window (Shared 2.4 GHz radio)
    // Run passive BLE advertisement scan
    startBleScan(BLE_SCAN_MS);
    delay(BLE_SCAN_MS);
    stopBleScan();

    // Check heartbeat again if window exceeded interval
    if (millis() - s_lastHeartbeatMs >= HEARTBEAT_MS) {
        emitHeartbeat();
        s_lastHeartbeatMs = millis();
    }

    // 3. Time-Sliced Wi-Fi Promiscuous Window
    // Hop through primary 2.4 GHz non-overlapping channels (1, 6, 11)
    for (size_t i = 0; i < WIFI_CHANNEL_COUNT; i++) {
        uint8_t ch = WIFI_CHANNELS[i];
        startWifiSniff(ch);
        delay(WIFI_DWELL_MS);

        if (millis() - s_lastHeartbeatMs >= HEARTBEAT_MS) {
            emitHeartbeat();
            s_lastHeartbeatMs = millis();
        }
    }
    stopWifiSniff();
}
