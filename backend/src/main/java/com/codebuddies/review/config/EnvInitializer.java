package com.codebuddies.review.config;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;

import java.nio.file.Paths;

/**
 * Initializes environment variables from .env file at the very start of application boot.
 * This runs before any other initialization, ensuring properties are available early.
 */
public class EnvInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        try {
            System.out.println("\n========================================");
            System.out.println("EnvInitializer: Loading .env file...");
            System.out.println("Current directory: " + System.getProperty("user.dir"));
            System.out.println("========================================\n");
            
            // Load .env file from parent directory (project root)
            Dotenv dotenv = Dotenv.configure()
                    .directory(Paths.get("..").toAbsolutePath().toString())
                    .ignoreIfMissing()
                    .load();

            // Key OAuth properties to load
            String[] oauthKeys = {
                "APP_GITHUB_CLIENT_ID", "APP_GITHUB_CLIENT_SECRET", "APP_GITHUB_OAUTH_REDIRECT",
                "APP_GITLAB_CLIENT_ID", "APP_GITLAB_CLIENT_SECRET", "APP_GITLAB_OAUTH_REDIRECT",
                "APP_GOOGLE_CLIENT_ID", "APP_GOOGLE_CLIENT_SECRET", "APP_GOOGLE_OAUTH_REDIRECT"
            };
            
            System.out.println("=== OAuth Credentials from .env ===");
            int loaded = 0;
            for (String key : oauthKeys) {
                String value = dotenv.get(key);
                if (value != null && !value.isEmpty()) {
                    System.setProperty(key, value);
                    String displayValue = value.length() > 20 ? value.substring(0, 20) + "..." : value;
                    System.out.println("✓ " + key + " = " + displayValue);
                    loaded++;
                } else {
                    System.out.println("✗ " + key + " = (not found)");
                }
            }
            System.out.println("===================================");
            System.out.println("Loaded " + loaded + " OAuth properties\n");
            
        } catch (Exception e) {
            System.out.println("⚠ EnvInitializer error: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
