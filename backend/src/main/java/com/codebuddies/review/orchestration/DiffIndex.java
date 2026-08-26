package com.codebuddies.review.orchestration;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class DiffIndex {

    private static final Pattern HUNK = Pattern.compile("^@@ -\\d+(?:,\\d+)? \\+(\\d+)(?:,(\\d+))? @@");

    public record FileLines(Set<Integer> newLines, int addedLineCount) {
    }

    public Map<String, FileLines> index(Map<String, String> pathToUnifiedDiff) {
        Map<String, FileLines> index = new HashMap<>();
        pathToUnifiedDiff.forEach((path, diff) -> index.put(path, parse(diff)));
        return index;
    }

    public FileLines parse(String unifiedDiff) {
        Set<Integer> lines = new HashSet<>();
        int added = 0;
        if (unifiedDiff == null) {
            return new FileLines(lines, added);
        }
        int newLine = 0;
        for (String raw : unifiedDiff.split("\\R")) {
            Matcher hunk = HUNK.matcher(raw);
            if (hunk.find()) {
                newLine = Integer.parseInt(hunk.group(1));
                continue;
            }
            if (raw.startsWith("+++") || raw.startsWith("---") || raw.startsWith("diff ") || raw.startsWith("index ")) {
                continue;
            }
            if (raw.startsWith("+")) {
                lines.add(newLine);
                added++;
                newLine++;
            } else if (raw.startsWith("-")) {
                // removed from old file; new-file cursor unchanged
            } else if (raw.startsWith("\\")) {
                // "\ No newline at end of file"
            } else {
                newLine++;
            }
        }
        return new FileLines(lines, added);
    }

    public boolean contains(Map<String, FileLines> index, String path, int line) {
        FileLines file = index.get(path);
        if (file == null) {
            return false;
        }
        return file.newLines().contains(line);
    }
}
