#include "emitter.h"
#include "hashing.h"
#include <string.h>

QueueHandle_t g_sightingQueue = NULL;
volatile uint32_t g_droppedCount = 0;

struct DedupeEntry {
    char keyHex[17];
    uint32_t lastEmitMs;
};

static DedupeEntry s_dedupeTable[DEDUPE_TABLE_SIZE];
static size_t s_dedupeHead = 0;

static bool checkDedupeAndRecord(const char* keyHex, uint32_t nowMs) {
    // 1. Search existing entries in the LRU table
    for (size_t i = 0; i < DEDUPE_TABLE_SIZE; i++) {
        if (s_dedupeTable[i].keyHex[0] != '\0' && strcmp(s_dedupeTable[i].keyHex, keyHex) == 0) {
            if ((nowMs - s_dedupeTable[i].lastEmitMs) < EMIT_MIN_INTERVAL) {
                return false; // Suppress rate-limited sighting
            }
            s_dedupeTable[i].lastEmitMs = nowMs;
            return true;
        }
    }

    // 2. Not found: insert into circular slot
    strncpy(s_dedupeTable[s_dedupeHead].keyHex, keyHex, 17);
    s_dedupeTable[s_dedupeHead].lastEmitMs = nowMs;
    s_dedupeHead = (s_dedupeHead + 1) % DEDUPE_TABLE_SIZE;
    return true;
}

static void emitterTask(void* pvParameters) {
    RawSighting sighting;
    char deviceKey[17];
    char serialBuffer[256];

    while (true) {
        if (xQueueReceive(g_sightingQueue, &sighting, portMAX_DELAY) == pdTRUE) {
            // Compute HMAC-SHA256 device key from raw MAC inside the ESP32
            hashMacToKey(sighting.mac, deviceKey);

            // Rate-limiting deduplication check
            if (!checkDedupeAndRecord(deviceKey, sighting.uptimeMs)) {
                continue; // Suppressed
            }

            // Format JSON-line output
            if (sighting.src == 0) { // BLE
                if (sighting.mfrId != 0xFFFF) {
                    snprintf(serialBuffer, sizeof(serialBuffer),
                        "{\"src\":\"ble\",\"k\":\"%s\",\"rssi\":%d,\"mfr\":%u,\"at\":\"%s\",\"ms\":%lu}\n",
                        deviceKey, sighting.rssi, sighting.mfrId,
                        sighting.addressType == 1 ? "random" : "public",
                        (unsigned long)sighting.uptimeMs);
                } else {
                    snprintf(serialBuffer, sizeof(serialBuffer),
                        "{\"src\":\"ble\",\"k\":\"%s\",\"rssi\":%d,\"at\":\"%s\",\"ms\":%lu}\n",
                        deviceKey, sighting.rssi,
                        sighting.addressType == 1 ? "random" : "public",
                        (unsigned long)sighting.uptimeMs);
                }
            } else { // Wi-Fi
                const char* ftStr = "probe_req";
                if (sighting.frameType == FT_DATA) ftStr = "data";
                else if (sighting.frameType == FT_NULL_FUNC) ftStr = "null_func";

                snprintf(serialBuffer, sizeof(serialBuffer),
                    "{\"src\":\"wifi\",\"k\":\"%s\",\"rssi\":%d,\"ch\":%u,\"ft\":\"%s\",\"seq\":%u,\"ms\":%lu}\n",
                    deviceKey, sighting.rssi, sighting.channel,
                    ftStr, sighting.seq, (unsigned long)sighting.uptimeMs);
            }

            Serial.print(serialBuffer);
        }
    }
}

void initEmitter() {
    memset(s_dedupeTable, 0, sizeof(s_dedupeTable));
    g_sightingQueue = xQueueCreate(QUEUE_SIZE, sizeof(RawSighting));

    // Pin emitter task to Core 1 so packet callbacks and scanning on Core 0 run with low latency
    xTaskCreatePinnedToCore(
        emitterTask,
        "emitterTask",
        4096,
        NULL,
        1,
        NULL,
        1
    );
}

bool pushSighting(const RawSighting& sighting) {
    if (!g_sightingQueue) return false;
    if (xQueueSend(g_sightingQueue, &sighting, 0) != pdTRUE) {
        g_droppedCount = g_droppedCount + 1;
        return false;
    }
    return true;
}

bool pushSightingFromISR(const RawSighting& sighting) {
    if (!g_sightingQueue) return false;
    BaseType_t xHigherPriorityTaskWoken = pdFALSE;
    if (xQueueSendFromISR(g_sightingQueue, &sighting, &xHigherPriorityTaskWoken) != pdTRUE) {
        g_droppedCount = g_droppedCount + 1;
        return false;
    }
    if (xHigherPriorityTaskWoken) {
        portYIELD_FROM_ISR();
    }
    return true;
}

void emitHeartbeat() {
    char hbBuffer[128];
    uint32_t nowMs = millis();
    uint32_t freeHeap = esp_get_free_heap_size();

    snprintf(hbBuffer, sizeof(hbBuffer),
        "{\"hb\":1,\"ms\":%lu,\"heap\":%lu,\"dropped\":%lu}\n",
        (unsigned long)nowMs, (unsigned long)freeHeap, (unsigned long)g_droppedCount);

    Serial.print(hbBuffer);
}
