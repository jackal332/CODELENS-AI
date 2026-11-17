package com.codebuddies.review.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
public class ConfigController {

    @GetMapping("/api/config/feature-flags")
    public Map<String, Object> featureFlags() {
        Map<String, Object> flags = new HashMap<>();
        flags.put("github-oauth", true);
        flags.put("gitlab-oauth", false);
        flags.put("code-review", true);
        flags.put("team-collaboration", true);
        flags.put("notifications", true);
        return flags;
    }
}
