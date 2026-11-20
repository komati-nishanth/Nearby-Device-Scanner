#include "ble_scan.h"
#include "emitter.h"
#include "../include/config.h"
#include <NimBLEDevice.h>
#include <string.h>

static NimBLEScan* s_pBLEScan = NULL;

class SightingScanCallbacks : public NimBLEAdvertisedDeviceCallbacks {
    void onResult(NimBLEAdvertisedDevice* advertisedDevice) override {
        int8_t rssi = advertisedDevice->getRSSI();
        if (rssi < RSSI_MIN) return;

        RawSighting sighting;
        sighting.src = 0; // BLE
        sighting.rssi = rssi;
        sighting.uptimeMs = millis();
        sighting.channel = 0;
        sighting.frameType = 0;
        sighting.seq = 0;

        // Native 6-byte MAC address from NimBLE
        const uint8_t* nativeMac = advertisedDevice->getAddress().getNative();
        memcpy(sighting.mac, nativeMac, 6);

        // Address type (Public vs Random)
        sighting.addressType = (advertisedDevice->getAddressType() == BLE_ADDR_RANDOM) ? 1 : 0;

        // Manufacturer ID (first 2 bytes of manufacturer data in little-endian)
        if (advertisedDevice->haveManufacturerData()) {
            std::string mfrData = advertisedDevice->getManufacturerData();
            if (mfrData.length() >= 2) {
                sighting.mfrId = (uint8_t)mfrData[0] | (((uint8_t)mfrData[1]) << 8);
            } else {
                sighting.mfrId = 0xFFFF;
            }
        } else {
            sighting.mfrId = 0xFFFF;
        }

        pushSighting(sighting);
    }
};

static SightingScanCallbacks s_scanCallbacks;

void initBleScan() {
    NimBLEDevice::init("");
    s_pBLEScan = NimBLEDevice::getScan();
    s_pBLEScan->setAdvertisedDeviceCallbacks(&s_scanCallbacks);
    s_pBLEScan->setActiveScan(false); // Strictly passive scanning (no scan request transmissions)
    s_pBLEScan->setInterval(97);      // 60.625 ms scan interval
    s_pBLEScan->setWindow(97);        // 60.625 ms scan window (100% duty cycle while BLE active)
    s_pBLEScan->setMaxResults(0);     // Continuous callback processing without caching
}

void startBleScan(uint32_t durationMs) {
    if (!s_pBLEScan) return;
    uint32_t seconds = (durationMs + 999) / 1000;
    if (seconds == 0) seconds = 1;
    s_pBLEScan->start(seconds, false);
}

void stopBleScan() {
    if (s_pBLEScan) {
        s_pBLEScan->stop();
    }
}
