#include "hashing.h"
#include "../include/secrets.h"
#include <mbedtls/md.h>
#include <string.h>
#include <stdio.h>

void hashMacToKey(const uint8_t* macBytes, char* outHex16) {
    if (!macBytes || !outHex16) return;

    uint8_t hmacResult[32]; // SHA-256 output is 32 bytes
    const size_t saltLen = strlen(HASH_SALT);

    mbedtls_md_context_t ctx;
    mbedtls_md_type_t md_type = MBEDTLS_MD_SHA256;

    mbedtls_md_init(&ctx);
    mbedtls_md_setup(&ctx, mbedtls_md_info_from_type(md_type), 1); // 1 = HMAC enabled
    mbedtls_md_hmac_starts(&ctx, (const unsigned char*)HASH_SALT, saltLen);
    mbedtls_md_hmac_update(&ctx, (const unsigned char*)macBytes, 6);
    mbedtls_md_hmac_finish(&ctx, hmacResult);
    mbedtls_md_free(&ctx);

    // Format the first 8 bytes as 16 hexadecimal characters
    for (int i = 0; i < 8; i++) {
        sprintf(outHex16 + (i * 2), "%02x", hmacResult[i]);
    }
    outHex16[16] = '\0';
}
