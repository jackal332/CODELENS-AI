package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingCategory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class AiFindingValidator {

    private static final Set<String> CATEGORIES = Set.of(
            "BUG", "SECURITY", "PERFORMANCE", "STYLE", "MAINTAINABILITY");

    public List<CandidateFinding> keepValid(List<CandidateFinding> findings, Map<String, DiffIndex.FileLines> diffIndex) {
        List<CandidateFinding> kept = new ArrayList<>();
        for (CandidateFinding finding : findings) {
            if (finding.category() == null || !CATEGORIES.contains(finding.category().name())) {
                continue;
            }
            DiffIndex.FileLines file = diffIndex.get(finding.filePath());
            if (file == null) {
                continue;
            }
            boolean lineInDiff = false;
            for (int line = finding.lineStart(); line <= finding.lineEnd(); line++) {
                if (file.newLines().contains(line)) {
                    lineInDiff = true;
                    break;
                }
            }
            if (lineInDiff) {
                kept.add(finding);
            }
        }
        return kept;
    }

    public FindingCategory parseCategory(String raw) {
        if (raw == null) {
            return null;
        }
        try {
            return FindingCategory.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
