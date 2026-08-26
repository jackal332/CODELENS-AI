package com.codebuddies.review.orchestration;

import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AiFindingValidatorTest {

    private final AiFindingValidator validator = new AiFindingValidator();
    private final DiffIndex diffIndex = new DiffIndex();

    @Test
    void dropsFindingWhoseFileOrLineIsNotInTheDiff() {
        String patch = """
                @@ -1,3 +1,4 @@
                 keep
                +added
                 still
                """;
        Map<String, DiffIndex.FileLines> index = Map.of("src/A.java", diffIndex.parse(patch));
        CandidateFinding valid = new CandidateFinding(
                FindingCategory.BUG, FindingSeverity.MEDIUM, "src/A.java", 2, 2, "ok", null,
                BigDecimal.ONE, FindingSource.AI, List.of("ai"), null);
        CandidateFinding hallucinated = new CandidateFinding(
                FindingCategory.BUG, FindingSeverity.MEDIUM, "src/Missing.java", 99, 99, "nope",
                null, BigDecimal.ONE, FindingSource.AI, List.of("ai"), null);
        List<CandidateFinding> kept = validator.keepValid(List.of(valid, hallucinated), index);
        assertEquals(1, kept.size());
        assertEquals("src/A.java", kept.getFirst().filePath());
    }
}
