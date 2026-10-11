package com.codebuddies.review.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

/**
 * Email configuration for SMTP and AWS SES.
 */
@Configuration
public class EmailConfig {

    private final AppProperties appProperties;

    public EmailConfig(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    /**
     * Configure JavaMailSender for SMTP if enabled.
     */
    @Bean
    @ConditionalOnProperty(name = "app.email.smtp.enabled", havingValue = "true")
    public JavaMailSender mailSender() {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        AppProperties.Email.Smtp smtpConfig = appProperties.getEmail().getSmtp();

        mailSender.setHost(smtpConfig.getHost());
        mailSender.setPort(smtpConfig.getPort());
        mailSender.setUsername(smtpConfig.getUsername());
        mailSender.setPassword(smtpConfig.getPassword());

        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", smtpConfig.getProtocol());
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.connectiontimeout", "5000");
        props.put("mail.smtp.timeout", "5000");
        props.put("mail.smtp.writetimeout", "5000");

        return mailSender;
    }

    /**
     * Fallback JavaMailSender bean for non-SMTP environments.
     */
    @Bean
    @ConditionalOnProperty(name = "app.email.smtp.enabled", havingValue = "false", matchIfMissing = true)
    public JavaMailSender noOpMailSender() {
        return new NoOpJavaMailSender();
    }
}
