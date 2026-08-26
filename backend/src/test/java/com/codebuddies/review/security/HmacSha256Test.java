package com.codebuddies.review.security;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HmacSha256Test {

    @Test
    void acceptsMatchingGithubSignature() {
        byte[] body = "{\"action\":\"opened\"}".getBytes(StandardCharsets.UTF_8);
        String mac = HmacSha256.hexMac("whsec", body);
        assertTrue(HmacSha256.matches("whsec", body, "sha256=" + mac));
    }

    @Test
    void rejectsInvalidSignature() {
        byte[] body = "{\"action\":\"opened\"}".getBytes(StandardCharsets.UTF_8);
        assertFalse(HmacSha256.matches("whsec", body, "sha256=deadbeef"));
        assertFalse(HmacSha256.matches("whsec", body, null));
    }
}
