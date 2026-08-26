package com.codebuddies.review.analysis;

import com.codebuddies.review.orchestration.CandidateFinding;

import java.util.List;
import java.util.Map;

public interface StaticAnalysisAdapter {

    String toolName();

    boolean supports(String path);

    List<CandidateFinding> analyze(Map<String, String> diffs);
}
