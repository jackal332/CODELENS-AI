package com.codebuddies.review.analysis;

import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;
import com.codebuddies.review.orchestration.CandidateFinding;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Component
public class SpotBugsAdapter implements StaticAnalysisAdapter {

    private record Rule(String id, Pattern pattern, FindingSeverity severity, FindingCategory category, String message) {
    }

    private static final List<Rule> RULES = List.of(
            new Rule("NP_NULL_ON_SOME_PATH", Pattern.compile("\\.equals\\s*\\(\\s*null\\s*\\)|null\\s*\\.\\s*\\w+"),
                    FindingSeverity.HIGH, FindingCategory.BUG, "Possible null-pointer bug"),
            new Rule("DM_DEFAULT_ENCODING", Pattern.compile("new String\\s*\\([^)]*\\)|\\.getBytes\\s*\\(\\s*\\)"),
                    FindingSeverity.LOW, FindingCategory.BUG, "Default charset used"),
            new Rule("SQL_INJECTION", Pattern.compile("(?i)(createStatement\\s*\\(|executeQuery\\s*\\(\\s*\\\".*\\+)"),
                    FindingSeverity.CRITICAL, FindingCategory.SECURITY, "Possible SQL injection via concatenated query")
    );

    @Override
    public String toolName() {
        return "spotbugs";
    }

    @Override
    public boolean supports(String path) {
        return path.endsWith(".java");
    }

    @Override
    public List<CandidateFinding> analyze(Map<String, String> diffs) {
        List<CandidateFinding> findings = new ArrayList<>();
        diffs.forEach((path, diff) -> {
            if (!supports(path)) {
                return;
            }
            int newLine = 0;
            for (String raw : diff.split("\\R")) {
                if (raw.startsWith("@@")) {
                    int plus = raw.indexOf('+');
                    if (plus >= 0) {
                        String num = raw.substring(plus + 1).split("[^0-9]")[0];
                        if (!num.isBlank()) {
                            newLine = Integer.parseInt(num);
                        }
                    }
                    continue;
                }
                if (raw.startsWith("+") && !raw.startsWith("+++")) {
                    String line = raw.substring(1);
                    for (Rule rule : RULES) {
                        if (rule.pattern().matcher(line).find()) {
                            findings.add(new CandidateFinding(
                                    rule.category(), rule.severity(), path, newLine, newLine,
                                    rule.message(), null, BigDecimal.ONE, FindingSource.STATIC,
                                    List.of(toolName()), rule.id()));
                        }
                    }
                    newLine++;
                } else if (!raw.startsWith("-") && !raw.startsWith("\\")
                        && !raw.startsWith("diff ") && !raw.startsWith("index ")
                        && !raw.startsWith("---") && !raw.startsWith("+++")) {
                    newLine++;
                }
            }
        });
        return findings;
    }
}
