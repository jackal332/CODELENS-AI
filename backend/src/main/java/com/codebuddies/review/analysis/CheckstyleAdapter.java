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
public class CheckstyleAdapter implements StaticAnalysisAdapter {

    private static final int MAX_LINE = 120;

    @Override
    public String toolName() {
        return "checkstyle";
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
                    if (line.length() > MAX_LINE) {
                        findings.add(finding(path, newLine, FindingSeverity.LOW, FindingCategory.STYLE,
                                "Line longer than " + MAX_LINE + " characters", "LineLength"));
                    }
                    if (line.contains("\t")) {
                        findings.add(finding(path, newLine, FindingSeverity.INFO, FindingCategory.STYLE,
                                "Tab character used; prefer spaces", "FileTabCharacter"));
                    }
                    if (Pattern.compile("catch\\s*\\([^)]*\\)\\s*\\{\\s*\\}").matcher(line).find()) {
                        findings.add(finding(path, newLine, FindingSeverity.MEDIUM, FindingCategory.MAINTAINABILITY,
                                "Empty catch block", "EmptyCatchBlock"));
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

    private CandidateFinding finding(String path, int line, FindingSeverity severity, FindingCategory category,
                                     String message, String ruleId) {
        return new CandidateFinding(category, severity, path, line, line, message, null, BigDecimal.ONE,
                FindingSource.STATIC, List.of(toolName()), ruleId);
    }
}
