package com.codebuddies.review.security;

import com.codebuddies.review.domain.SecurityEvent;
import com.codebuddies.review.domain.SecurityEventType;
import com.codebuddies.review.repo.SecurityEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class SecurityEventService {

    private final SecurityEventRepository securityEvents;

    public SecurityEventService(SecurityEventRepository securityEvents) {
        this.securityEvents = securityEvents;
    }

    /**
     * Log a security event in a new transaction (REQUIRES_NEW).
     * This ensures the event is saved even if the calling transaction is rolled back.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logEvent(UUID userId, String email, SecurityEventType eventType, 
                        boolean success, String ipAddress, String userAgent, String reason) {
        SecurityEvent event = SecurityEvent.create(userId, email, eventType, success, ipAddress, userAgent, reason);
        securityEvents.save(event);
    }
}
