#pragma once

#include <Arduino.h>
#include "../include/config.h"

enum FrameTypeCategory : uint8_t {
    FT_PROBE_REQ = 0,
    FT_DATA = 1,
    FT_NULL_FUNC = 2
};

struct RawSighting {
    uint8_t src;          // 0 = BLE, 1 = Wi-Fi
    uint8_t mac[6];       // Raw 6-byte MAC (never printed/stored; hashed inside emitter task)
    int8_t  rssi;         // RSSI in dBm
    uint32_t uptimeMs;    // Milliseconds since ESP32 boot
    uint8_t channel;      // Wi-Fi channel (1-13) or 0 for BLE
    uint8_t frameType;    // FrameTypeCategory
    uint16_t seq;         // 802.11 sequence number
    uint16_t mfrId;       // BLE Bluetooth SIG Manufacturer ID (0xFFFF if none)
    uint8_t addressType;  // 0 = public, 1 = random
};

extern QueueHandle_t g_sightingQueue;
extern volatile uint32_t g_droppedCount;

void initEmitter();
bool pushSighting(const RawSighting& sighting);
bool pushSightingFromISR(const RawSighting& sighting);
void emitHeartbeat();
