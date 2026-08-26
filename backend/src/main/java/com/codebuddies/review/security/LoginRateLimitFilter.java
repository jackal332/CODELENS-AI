package com.codebuddies.review.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class LoginRateLimitFilter extends OncePerRequestFilter {

    private static final int LIMIT = 20;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if ("POST".equalsIgnoreCase(request.getMethod()) && "/api/auth/login".equals(request.getRequestURI())) {
            String ip = request.getRemoteAddr();
            Window window = windows.computeIfAbsent(ip, k -> new Window());
            if (!window.allow()) {
                response.setStatus(429);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"error\":\"rate_limited\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private static final class Window {
        private volatile Instant start = Instant.now();
        private final AtomicInteger count = new AtomicInteger();

        synchronized boolean allow() {
            Instant now = Instant.now();
            if (now.isAfter(start.plusSeconds(60))) {
                start = now;
                count.set(0);
            }
            return count.incrementAndGet() <= LIMIT;
        }
    }
}
