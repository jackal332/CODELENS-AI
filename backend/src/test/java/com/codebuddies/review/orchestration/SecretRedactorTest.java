package com.codebuddies.review.orchestration;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecretRedactorTest {

    private final SecretRedactor redactor = new SecretRedactor();

    @Test
    void redactsPlantedSecretsBeforeAiPayload() {
        String diff = "+ const api_key = 'sk-abcdefghijklmnopqrstuvwxyz012345'\n+ url = postgres://user:pass@localhost/db\n";
        String redacted = redactor.redact(diff);
        assertFalse(redacted.contains("sk-abcdefghijklmnopqrstuvwxyz012345"));
        assertFalse(redacted.contains("postgres://user:pass@localhost/db"));
        assertTrue(redacted.contains("[REDACTED]"));
    }

    @Test
    void treatsLockfilesAsGenerated() {
        assertTrue(redactor.looksGenerated("frontend/package-lock.json"));
        assertFalse(redactor.looksGenerated("src/main/java/App.java"));
    }
}
