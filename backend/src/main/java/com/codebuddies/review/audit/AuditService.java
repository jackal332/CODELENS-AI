package com.codebuddies.review.audit;

import com.codebuddies.review.domain.AuditLog;
import com.codebuddies.review.repo.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class AuditService {

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(UUID actorId, String action, String entityType, String entityId, Map<String, Object> details) {
        repository.save(AuditLog.of(actorId, action, entityType, entityId, details));
    }
}
