package com.codebuddies.review.orchestration;

import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class SecretRedactor {

    private static final Pattern[] PATTERNS = new Pattern[]{
            Pattern.compile("(?i)(api[_-]?key|secret|token|password|passwd)\\s*[=:]\\s*['\"]?([A-Za-z0-9/+=_\\-.]{12,})"),
            Pattern.compile("-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
            Pattern.compile("(?i)postgres(?:ql)?://[^\\s]+"),
            Pattern.compile("(?i)mongodb(?:\\+srv)?://[^\\s]+"),
            Pattern.compile("ghp_[A-Za-z0-9]{20,}"),
            Pattern.compile("sk-[A-Za-z0-9]{20,}")
    };

    public String redact(String text) {
        if (text == null || text.isBlank()) {
            return text;
        }
        String redacted = text;
        for (Pattern pattern : PATTERNS) {
            Matcher matcher = pattern.matcher(redacted);
            redacted = matcher.replaceAll("[REDACTED]");
        }
        return redacted;
    }

    public Map<String, String> redactFiles(Map<String, String> diffs) {
        Map<String, String> out = new LinkedHashMap<>();
        diffs.forEach((path, diff) -> out.put(path, redact(diff)));
        return out;
    }

    public boolean looksGenerated(String path) {
        String lower = path.toLowerCase();
        return lower.endsWith(".lock")
                || lower.endsWith("-lock.json")
                || lower.endsWith(".min.js")
                || lower.endsWith(".min.css")
                || lower.contains("/dist/")
                || lower.contains("/generated/")
                || Set.of("package-lock.json", "yarn.lock", "pnpm-lock.yaml").contains(path.substring(path.lastIndexOf('/') + 1));
    }
}
