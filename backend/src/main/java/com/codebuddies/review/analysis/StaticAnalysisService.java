package com.codebuddies.review.analysis;

import com.codebuddies.review.orchestration.CandidateFinding;
import com.codebuddies.review.orchestration.SecretRedactor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StaticAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(StaticAnalysisService.class);
    private final List<StaticAnalysisAdapter> adapters;
    private final SecretRedactor redactor;

    public StaticAnalysisService(List<StaticAnalysisAdapter> adapters, SecretRedactor redactor) {
        this.adapters = adapters;
        this.redactor = redactor;
    }

    public List<CandidateFinding> analyze(Map<String, String> diffs, List<String> excludedPaths) {
        Map<String, String> filtered = new LinkedHashMap<>();
        diffs.forEach((path, diff) -> {
            if (redactor.looksGenerated(path) || excluded(path, excludedPaths)) {
                return;
            }
            filtered.put(path, diff);
        });
        List<CandidateFinding> all = new ArrayList<>();
        for (StaticAnalysisAdapter adapter : adapters) {
            try {
                all.addAll(adapter.analyze(filtered));
            } catch (Exception e) {
                log.warn("Static analysis adapter {} failed: {}", adapter.toolName(), e.getMessage());
            }
        }
        return all;
    }

    private boolean excluded(String path, List<String> patterns) {
        if (patterns == null) {
            return false;
        }
        for (String pattern : patterns) {
            if (path.contains(pattern.replace("*", ""))) {
                return true;
            }
        }
        return false;
    }
}
