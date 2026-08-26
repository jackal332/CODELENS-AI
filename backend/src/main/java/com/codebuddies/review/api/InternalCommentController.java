package com.codebuddies.review.api;

import com.codebuddies.review.github.CommentPoster;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
public class InternalCommentController {

    private final CommentPoster commentPoster;

    public InternalCommentController(CommentPoster commentPoster) {
        this.commentPoster = commentPoster;
    }

    @PostMapping("/api/internal/comments/post")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> post(@RequestBody PostRequest request) {
        commentPoster.post(request.reviewId());
        return Map.of("status", "posted");
    }

    public record PostRequest(UUID reviewId) {
    }
}
