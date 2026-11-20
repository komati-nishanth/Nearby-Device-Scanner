/**
 * Bluetooth SIG Manufacturer Company Identifiers (Assigned Numbers)
 */
const BLE_MANUFACTURERS = {
  76: { vendor: 'Apple Inc.', defaultType: 'phone' },
  117: { vendor: 'Samsung Electronics', defaultType: 'phone' },
  224: { vendor: 'Google LLC', defaultType: 'phone' },
  6: { vendor: 'Microsoft', defaultType: 'laptop' },
  135: { vendor: 'Garmin International', defaultType: 'watch' },
  343: { vendor: 'Xiaomi Communications', defaultType: 'phone' },
  911: { vendor: 'Xiaomi Communications', defaultType: 'watch' },
  10: { vendor: 'Qualcomm Technologies', defaultType: 'earbuds' },
  210: { vendor: 'Dialog Semiconductor', defaultType: 'tracker' },
  89: { vendor: 'Nordic Semiconductor', defaultType: 'tracker' },
  720: { vendor: 'Amazon Technologies', defaultType: 'phone' },
  205: { vendor: 'Tile Inc.', defaultType: 'tracker' }
};

/**
 * Classify a device based on source and metadata.
 *
 * @param {'ble'|'wifi'} source
 * @param {object} meta
 * @returns {{ deviceType: string, vendor: string, typeConfidence: number }}
 */
function classifyDevice(source, meta = {}) {
  if (source === 'ble') {
    const bleMeta = meta.ble || meta;
    const mfrId = bleMeta.manufacturerId || bleMeta.mfr;

    if (mfrId !== undefined && BLE_MANUFACTURERS[mfrId]) {
      const info = BLE_MANUFACTURERS[mfrId];
      return {
        deviceType: info.defaultType,
        vendor: info.vendor,
        typeConfidence: 0.8
      };
    }

    if (bleMeta.addressType === 'random') {
      return {
        deviceType: 'phone', // Modern smartphones almost universally use BLE random resolvable/non-resolvable addresses
        vendor: 'Unknown (BLE Private)',
        typeConfidence: 0.5
      };
    }

    return {
      deviceType: 'unknown',
      vendor: 'Unknown',
      typeConfidence: 0.2
    };
  }

  if (source === 'wifi') {
    const wifiMeta = meta.wifi || meta;
    const frameType = wifiMeta.frameType || wifiMeta.ft;

    // Probe requests from portable devices
    if (frameType === 'probe_req') {
      return {
        deviceType: 'phone',
        vendor: 'Unknown (Wi-Fi Probe)',
        typeConfidence: 0.6
      };
    }

    if (frameType === 'data' || frameType === 'null_func') {
      return {
        deviceType: 'laptop',
        vendor: 'Unknown (Station Data)',
        typeConfidence: 0.4
      };
    }

    return {
      deviceType: 'unknown',
      vendor: 'Unknown',
      typeConfidence: 0.2
    };
  }

  return {
    deviceType: 'unknown',
    vendor: 'Unknown',
    typeConfidence: 0
  };
}

module.exports = {
  classifyDevice,
  BLE_MANUFACTURERS
};
