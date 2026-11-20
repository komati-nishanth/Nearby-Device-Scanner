#include "wifi_sniff.h"
#include "emitter.h"
#include "../include/config.h"
#include <esp_wifi.h>
#include <esp_event.h>
#include <esp_system.h>
#include <string.h>

/**
 * Minimal FreeRTOS ISR-safe Wi-Fi promiscuous RX callback.
 * Pushes raw sighting into the queue without any Serial I/O, hashing, or heap allocations.
 */
static void IRAM_ATTR wifiPromiscuousRxCb(void* buf, wifi_promiscuous_pkt_type_t type) {
    if (buf == NULL) return;

    const wifi_promiscuous_pkt_t* pkt = (const wifi_promiscuous_pkt_t*)buf;
    const int8_t rssi = pkt->rx_ctrl.rssi;

    // Filter weak frames
    if (rssi < RSSI_MIN) return;

    const uint16_t sigLen = pkt->rx_ctrl.sig_len;
    if (sigLen < 24) return; // Minimum 802.11 MAC header length

    const uint8_t* payload = pkt->payload;
    const uint16_t fc = payload[0] | (payload[1] << 8);

    const uint8_t frameTypeVal = (fc >> 2) & 0x03;
    const uint8_t subTypeVal   = (fc >> 4) & 0x0F;
    const uint8_t toDs         = (fc >> 8) & 0x01;
    const uint8_t fromDs       = (fc >> 9) & 0x01;

    RawSighting sighting;
    sighting.src = 1; // Wi-Fi
    sighting.rssi = rssi;
    sighting.channel = pkt->rx_ctrl.channel;
    sighting.uptimeMs = millis();
    sighting.mfrId = 0xFFFF;
    sighting.addressType = 0;

    // Sequence control is at offset 22
    sighting.seq = ((payload[22] | (payload[23] << 8)) >> 4) & 0x0FFF;

    // Filter 1: Probe Request (Management frame, subtype 4)
    if (frameTypeVal == 0 && subTypeVal == 4) {
        sighting.frameType = FT_PROBE_REQ;
        // Transmitter address (TA) is addr2 at offset 10
        const uint8_t* ta = payload + 10;
        // Ignore multicast / broadcast transmitter
        if (ta[0] & 0x01) return;
        memcpy(sighting.mac, ta, 6);
        pushSightingFromISR(sighting);
        return;
    }

    // Filter 2: Station Data / Null-Function frames
    // Client stations transmitting to AP have To-DS = 1 and From-DS = 0
    if (frameTypeVal == 2 && toDs == 1 && fromDs == 0) {
        if (subTypeVal == 0) {
            sighting.frameType = FT_DATA;
        } else if (subTypeVal == 4) {
            sighting.frameType = FT_NULL_FUNC;
        } else {
            return;
        }

        // Transmitter address (TA) is addr2 at offset 10
        const uint8_t* ta = payload + 10;
        // Ignore multicast / broadcast transmitter
        if (ta[0] & 0x01) return;
        memcpy(sighting.mac, ta, 6);
        pushSightingFromISR(sighting);
        return;
    }
}

void initWifiSniff() {
    esp_event_loop_create_default();
    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    esp_wifi_init(&cfg);
    esp_wifi_set_storage(WIFI_STORAGE_RAM);
    esp_wifi_set_mode(WIFI_MODE_NULL);
    esp_wifi_start();

    // Configure promiscuous filter: catch management and data frames
    wifi_promiscuous_filter_t filter = {
        .filter_mask = WIFI_PROMIS_FILTER_MASK_MGMT | WIFI_PROMIS_FILTER_MASK_DATA
    };
    esp_wifi_set_promiscuous_filter(&filter);
    esp_wifi_set_promiscuous_rx_cb(&wifiPromiscuousRxCb);
}

void startWifiSniff(uint8_t channel) {
    esp_wifi_set_channel(channel, WIFI_SECOND_CHAN_NONE);
    esp_wifi_set_promiscuous(true);
}

void stopWifiSniff() {
    esp_wifi_set_promiscuous(false);
}
