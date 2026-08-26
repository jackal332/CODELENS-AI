package com.codebuddies.review.github;

import java.util.List;
import java.util.Map;

public interface GithubClient {

    Map<String, String> fetchPullRequestDiffs(String fullName, int number, String token);

    void postOrUpdateSummaryComment(String fullName, int number, String token, Long existingCommentId, String body);

    void postInlineComment(String fullName, int number, String commitSha, String token,
                           String path, int line, String body);

    void setCommitStatus(String fullName, String sha, String token, String state, String description);

    record ChangedFile(String path, String patch, String language, int additions, int deletions) {
    }

    default List<ChangedFile> unused() {
        return List.of();
    }
}
