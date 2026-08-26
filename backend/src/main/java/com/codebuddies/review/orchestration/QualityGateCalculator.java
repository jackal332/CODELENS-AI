package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.GateResult;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class QualityGateCalculator {

    public record Result(int score, GateResult gate, boolean hasCritical, boolean hasHigh) {
    }

    public Result calculate(List<CandidateFinding> findings, double confidenceThreshold,
                            int passThreshold, int blockThreshold) {
        int score = 100;
        boolean hasCritical = false;
        boolean hasHigh = false;

        for (CandidateFinding finding : findings) {
            if (finding.source() == com.codebuddies.review.domain.FindingSource.AI
                    || finding.source() == com.codebuddies.review.domain.FindingSource.MERGED) {
                if (finding.confidence() != null
                        && finding.confidence().compareTo(BigDecimal.valueOf(confidenceThreshold)) < 0
                        && finding.source() == com.codebuddies.review.domain.FindingSource.AI) {
                    continue;
                }
            }
            if (finding.source() == com.codebuddies.review.domain.FindingSource.AI
                    && finding.confidence() != null
                    && finding.confidence().compareTo(BigDecimal.valueOf(confidenceThreshold)) < 0) {
                continue;
            }
            score -= finding.severity().scorePenalty();
            if (finding.severity() == FindingSeverity.CRITICAL) {
                hasCritical = true;
            }
            if (finding.severity() == FindingSeverity.HIGH) {
                hasHigh = true;
            }
        }
        score = Math.max(0, score);

        GateResult gate;
        if (hasCritical || score < blockThreshold) {
            gate = GateResult.BLOCK;
        } else if (hasHigh || score < passThreshold) {
            gate = GateResult.WARN;
        } else {
            gate = GateResult.PASS;
        }
        return new Result(score, gate, hasCritical, hasHigh);
    }

    public boolean excludedFromScore(CandidateFinding finding, double confidenceThreshold) {
        return finding.source() == com.codebuddies.review.domain.FindingSource.AI
                && finding.confidence() != null
                && finding.confidence().compareTo(BigDecimal.valueOf(confidenceThreshold)) < 0;
    }

    public Result fromPersisted(List<com.codebuddies.review.domain.Finding> findings,
                                int passThreshold, int blockThreshold) {
        int score = 100;
        boolean hasCritical = false;
        boolean hasHigh = false;
        for (com.codebuddies.review.domain.Finding finding : findings) {
            if (!finding.countsTowardScore()) {
                continue;
            }
            score -= finding.getSeverity().scorePenalty();
            if (finding.getSeverity() == FindingSeverity.CRITICAL) {
                hasCritical = true;
            }
            if (finding.getSeverity() == FindingSeverity.HIGH) {
                hasHigh = true;
            }
        }
        score = Math.max(0, score);
        GateResult gate;
        if (hasCritical || score < blockThreshold) {
            gate = GateResult.BLOCK;
        } else if (hasHigh || score < passThreshold) {
            gate = GateResult.WARN;
        } else {
            gate = GateResult.PASS;
        }
        return new Result(score, gate, hasCritical, hasHigh);
    }
}
