package com.codebuddies.review;

import com.codebuddies.review.config.EnvInitializer;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class ReviewPlatformApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(ReviewPlatformApplication.class);
        app.addInitializers(new EnvInitializer());
        app.run(args);
    }
}
