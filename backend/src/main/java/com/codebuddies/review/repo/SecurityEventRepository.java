package com.codebuddies.review.repo;

import com.codebuddies.review.domain.SecurityEvent;
import com.codebuddies.review.domain.SecurityEventType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SecurityEventRepository extends JpaRepository<SecurityEvent, UUID> {
    
    List<SecurityEvent> findByEmailOrderByCreatedAtDesc(String email);
    
    List<SecurityEvent> findByUserIdOrderByCreatedAtDesc(UUID userId);
    
    List<SecurityEvent> findByCreatedAtBetweenOrderByCreatedAtDesc(Instant from, Instant to);
    
    @Query("SELECT e FROM SecurityEvent e WHERE " +
           "(:email IS NULL OR e.email = :email) AND " +
           "(:success IS NULL OR e.success = :success) AND " +
           "(:from IS NULL OR e.createdAt >= :from) AND " +
           "(:to IS NULL OR e.createdAt <= :to) " +
           "ORDER BY e.createdAt DESC")
    List<SecurityEvent> findByFilters(
        @Param("email") String email,
        @Param("success") Boolean success,
        @Param("from") Instant from,
        @Param("to") Instant to
    );
    
    List<SecurityEvent> findTop100ByOrderByCreatedAtDesc();
    
    long countByEmailAndSuccessFalseAndCreatedAtAfter(String email, Instant after);
}
