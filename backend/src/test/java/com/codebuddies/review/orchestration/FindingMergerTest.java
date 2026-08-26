package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class FindingMergerTest {

    private final FindingMerger merger = new FindingMerger();

    @Test
    void mergesSameFileLineAndCategoryKeepingHigherSeverity() {
        CandidateFinding a = new CandidateFinding(FindingCategory.SECURITY, FindingSeverity.MEDIUM, "Auth.java",
                10, 12, "sql concat", null, BigDecimal.ONE, FindingSource.STATIC, List.of("semgrep"), "sql");
        CandidateFinding b = new CandidateFinding(FindingCategory.SECURITY, FindingSeverity.HIGH, "Auth.java",
                11, 14, "injection", "use PreparedStatement", BigDecimal.valueOf(0.9), FindingSource.AI,
                List.of("ai"), null);
        List<CandidateFinding> merged = merger.merge(List.of(a, b));
        assertEquals(1, merged.size());
        assertEquals(FindingSeverity.HIGH, merged.getFirst().severity());
        assertEquals(FindingSource.MERGED, merged.getFirst().source());
        assertEquals(2, merged.getFirst().toolSources().size());
    }

    @Test
    void keepsDifferentCategoriesSeparate() {
        CandidateFinding style = new CandidateFinding(FindingCategory.STYLE, FindingSeverity.LOW, "A.java",
                4, 4, "line length", null, BigDecimal.ONE, FindingSource.STATIC, List.of("checkstyle"), "len");
        CandidateFinding security = new CandidateFinding(FindingCategory.SECURITY, FindingSeverity.HIGH, "A.java",
                4, 4, "eval", null, BigDecimal.ONE, FindingSource.STATIC, List.of("eslint"), "eval");
        assertEquals(2, merger.merge(List.of(style, security)).size());
    }
}
