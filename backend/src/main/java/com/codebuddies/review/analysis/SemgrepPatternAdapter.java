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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Always-on security pattern scanner (Semgrep-style rules) so reviews work without
 * installing ESLint/Checkstyle/SpotBugs/Semgrep locally. Tool adapters wrap the same schema.
 */
@Component
public class SemgrepPatternAdapter implements StaticAnalysisAdapter {

    private record Rule(String id, Pattern pattern, FindingSeverity severity, FindingCategory category, String message) {
    }

    private static final List<Rule> RULES = List.of(
            new Rule("sec.hardcoded-secret", Pattern.compile("(?i)(api[_-]?key|secret|password)\\s*[=:]\\s*['\"][^'\"]{8,}['\"]"),
                    FindingSeverity.CRITICAL, FindingCategory.SECURITY, "Possible hardcoded secret"),
            new Rule("sec.eval", Pattern.compile("\\beval\\s*\\("),
                    FindingSeverity.HIGH, FindingCategory.SECURITY, "Use of eval()"),
            new Rule("sec.innerhtml", Pattern.compile("innerHTML\\s*="),
                    FindingSeverity.HIGH, FindingCategory.SECURITY, "Unsanitized innerHTML assignment"),
            new Rule("bug.npe", Pattern.compile("\\bnull\\s*\\."),
                    FindingSeverity.MEDIUM, FindingCategory.BUG, "Possible null dereference"),
            new Rule("bug.empty-catch", Pattern.compile("catch\\s*\\([^)]*\\)\\s*\\{\\s*\\}"),
                    FindingSeverity.LOW, FindingCategory.MAINTAINABILITY, "Empty catch block"),
            new Rule("java.sql-concat", Pattern.compile("(?i)(execute(Query|Update)?\\s*\\(\\s*[\"'].*\\+|Statement.*\\+)"),
                    FindingSeverity.HIGH, FindingCategory.SECURITY, "Possible SQL string concatenation")
    );

    @Override
    public String toolName() {
        return "semgrep-patterns";
    }

    @Override
    public boolean supports(String path) {
        return path.endsWith(".java") || path.endsWith(".js") || path.endsWith(".ts")
                || path.endsWith(".tsx") || path.endsWith(".jsx");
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
                        String rest = raw.substring(plus + 1);
                        String num = rest.split("[^0-9]")[0];
                        if (!num.isBlank()) {
                            newLine = Integer.parseInt(num);
                        }
                    }
                    continue;
                }
                if (raw.startsWith("+") && !raw.startsWith("+++")) {
                    String line = raw.substring(1);
                    for (Rule rule : RULES) {
                        Matcher matcher = rule.pattern.matcher(line);
                        if (matcher.find()) {
                            findings.add(new CandidateFinding(
                                    rule.category, rule.severity, path, newLine, newLine,
                                    rule.message, null, BigDecimal.ONE, FindingSource.STATIC,
                                    List.of(toolName()), rule.id));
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
