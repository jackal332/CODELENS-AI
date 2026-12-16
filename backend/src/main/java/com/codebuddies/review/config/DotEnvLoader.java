package com.codebuddies.review.config;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * Loads environment variables from .env file at application startup.
 * This allows Spring Boot to pick up environment-specific configurations.
 */
public class DotEnvLoader implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        try {
            // Load .env from project root - java-dotenv automatically looks for .env in current directory
            Dotenv dotenv = Dotenv.configure()
                    .ignoreIfMissing()
                    .load();

            System.out.println("✓ DotEnvLoader activated");
            
            // Key OAuth properties to load
            String[] oauthKeys = {
                "APP_GITHUB_CLIENT_ID", "APP_GITHUB_CLIENT_SECRET", "APP_GITHUB_OAUTH_REDIRECT",
                "APP_GITLAB_CLIENT_ID", "APP_GITLAB_CLIENT_SECRET", "APP_GITLAB_OAUTH_REDIRECT",
                "APP_GOOGLE_CLIENT_ID", "APP_GOOGLE_CLIENT_SECRET", "APP_GOOGLE_OAUTH_REDIRECT"
            };
            
            System.out.println("\n=== Loading OAuth Credentials ===");
            for (String key : oauthKeys) {
                String value = dotenv.get(key);
                if (value != null && !value.isEmpty()) {
                    // Set as system property so Spring can pick it up
                    System.setProperty(key, value);
                    String displayValue = value.length() > 20 ? value.substring(0, 20) + "..." : value;
                    System.out.println("✓ " + key + " = " + displayValue);
                } else {
                    System.out.println("✗ " + key + " = NOT FOUND");
                }
            }
            System.out.println("===================================\n");
            
        } catch (Exception e) {
            System.out.println("ℹ Error in DotEnvLoader: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
