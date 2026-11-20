#pragma once

#include <Arduino.h>

// Time-slicing scheduler timings (in milliseconds)
#define BLE_SCAN_MS        1000   // Window to passively scan for BLE advertisements
#define WIFI_DWELL_MS      250    // Time to dwell on each 2.4 GHz Wi-Fi channel
#define HEARTBEAT_MS       5000   // Periodic health & status interval

// Wi-Fi channels to sniff (1, 6, 11 are non-overlapping 2.4 GHz channels)
// Channels 1-13 are allowed in India and Europe; 1, 6, 11 capture ~80% of client traffic
static const uint8_t WIFI_CHANNELS[] = {1, 6, 11};
static const size_t WIFI_CHANNEL_COUNT = sizeof(WIFI_CHANNELS) / sizeof(WIFI_CHANNELS[0]);

// Filtering & Rate-limiting
#define RSSI_MIN           -95    // Drop frames weaker than -95 dBm
#define EMIT_MIN_INTERVAL  500    // Minimum ms between serial emissions for the same deviceKey
#define QUEUE_SIZE         128    // Sighting queue capacity between ISR/callbacks and emitter task
#define DEDUPE_TABLE_SIZE  128    // LRU deduplication cache entries
#define SERIAL_BAUD        921600 // High-speed serial baud rate for zero line buffer delays
