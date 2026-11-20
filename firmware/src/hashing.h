#pragma once

#include <Arduino.h>

/**
 * Computes HMAC-SHA256 of a 6-byte MAC address using HASH_SALT.
 * Writes the first 8 bytes of the digest as 16 lowercase hex characters + null terminator.
 *
 * @param macBytes 6-byte raw MAC address
 * @param outHex16 Output buffer of at least 17 bytes (16 hex chars + \0)
 */
void hashMacToKey(const uint8_t* macBytes, char* outHex16);
