package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public record CandidateFinding(
        FindingCategory category,
        FindingSeverity severity,
        String filePath,
        int lineStart,
        int lineEnd,
        String message,
        String suggestedFix,
        BigDecimal confidence,
        FindingSource source,
        List<String> toolSources,
        String ruleId
) {
    public CandidateFinding {
        toolSources = toolSources == null ? List.of() : List.copyOf(toolSources);
    }

    public CandidateFinding mergeWith(CandidateFinding other) {
        FindingSeverity higher = severity.rank() >= other.severity.rank() ? severity : other.severity;
        List<String> combined = new ArrayList<>(toolSources);
        for (String s : other.toolSources) {
            if (!combined.contains(s)) {
                combined.add(s);
            }
        }
        FindingSource mergedSource = source == other.source ? source : FindingSource.MERGED;
        String combinedMessage = message.equals(other.message) ? message : message + " | " + other.message;
        BigDecimal conf = confidence;
        if (other.confidence != null && (conf == null || other.confidence.compareTo(conf) > 0)) {
            conf = other.confidence;
        }
        return new CandidateFinding(
                category, higher, filePath,
                Math.min(lineStart, other.lineStart),
                Math.max(lineEnd, other.lineEnd),
                combinedMessage,
                suggestedFix != null ? suggestedFix : other.suggestedFix,
                conf,
                mergedSource,
                combined,
                ruleId != null ? ruleId : other.ruleId
        );
    }

    public boolean overlaps(CandidateFinding other) {
        if (!filePath.equals(other.filePath) || category != other.category) {
            return false;
        }
        return lineStart <= other.lineEnd && other.lineStart <= lineEnd;
    }
}
