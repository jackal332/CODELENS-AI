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
public class EslintAdapter implements StaticAnalysisAdapter {

    private record Rule(String id, Pattern pattern, FindingSeverity severity, FindingCategory category, String message) {
    }

    private static final List<Rule> RULES = List.of(
            new Rule("eqeqeq", Pattern.compile("[^=!<>]=[^=]|[^=!]=[^=]"), FindingSeverity.LOW,
                    FindingCategory.STYLE, "Use === / !== instead of == / !="),
            new Rule("no-var", Pattern.compile("\\bvar\\s+\\w+"), FindingSeverity.LOW,
                    FindingCategory.STYLE, "Unexpected var; use let or const"),
            new Rule("no-eval", Pattern.compile("\\beval\\s*\\("), FindingSeverity.HIGH,
                    FindingCategory.SECURITY, "eval is not allowed"),
            new Rule("no-with", Pattern.compile("\\bwith\\s*\\("), FindingSeverity.MEDIUM,
                    FindingCategory.MAINTAINABILITY, "with statements are not allowed")
    );

    @Override
    public String toolName() {
        return "eslint";
    }

    @Override
    public boolean supports(String path) {
        return path.endsWith(".js") || path.endsWith(".jsx") || path.endsWith(".ts") || path.endsWith(".tsx");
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
                        if ("eqeqeq".equals(rule.id()) && !line.matches(".*[^=!<>]=[^=].*|.*[^=!]=[^=].*")) {
                            continue;
                        }
                        if (rule.pattern().matcher(line).find()) {
                            if ("eqeqeq".equals(rule.id()) && (line.contains("===") || line.contains("!=="))) {
                                if (!line.matches(".*[^=!<>]==[^=].*|.*[^=!]!=[^=].*")) {
                                    continue;
                                }
                            }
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
