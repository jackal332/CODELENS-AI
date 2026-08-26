package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;
import com.codebuddies.review.domain.GateResult;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class QualityGateCalculatorTest {

    private final QualityGateCalculator calculator = new QualityGateCalculator();

    @Test
    void criticalFindingBlocksRegardlessOfScore() {
        CandidateFinding critical = new CandidateFinding(FindingCategory.SECURITY, FindingSeverity.CRITICAL, "a.java",
                1, 1, "x", null, BigDecimal.ONE, FindingSource.STATIC, List.of("static"), "r1");
        QualityGateCalculator.Result result = calculator.calculate(List.of(critical), 0.6, 80, 50);
        assertEquals(GateResult.BLOCK, result.gate());
        assertTrue(result.hasCritical());
    }

    @Test
    void lowConfidenceAiFindingDoesNotReduceScore() {
        CandidateFinding ai = new CandidateFinding(FindingCategory.BUG, FindingSeverity.HIGH, "a.js",
                3, 3, "maybe", null, BigDecimal.valueOf(0.4), FindingSource.AI, List.of("ai"), null);
        QualityGateCalculator.Result result = calculator.calculate(List.of(ai), 0.6, 80, 50);
        assertEquals(100, result.score());
        assertEquals(GateResult.PASS, result.gate());
        assertTrue(calculator.excludedFromScore(ai, 0.6));
    }

    @Test
    void highFindingProducesWarnWhenScoreAboveBlock() {
        CandidateFinding high = new CandidateFinding(FindingCategory.BUG, FindingSeverity.HIGH, "a.js",
                2, 2, "npe", null, BigDecimal.ONE, FindingSource.STATIC, List.of("eslint"), "no-undef");
        QualityGateCalculator.Result result = calculator.calculate(List.of(high), 0.6, 80, 50);
        assertEquals(88, result.score());
        assertEquals(GateResult.WARN, result.gate());
    }
}
