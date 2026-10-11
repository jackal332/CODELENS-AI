package com.codebuddies.review.email;

import com.codebuddies.review.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.util.List;
import java.util.Map;

/**
 * SMTP-based email service implementation.
 */
@Service
public class SmtpEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailService.class);

    private final JavaMailSender mailSender;
    private final AppProperties properties;
    private final TemplateRenderer templateRenderer;

    public SmtpEmailService(JavaMailSender mailSender, AppProperties properties, TemplateRenderer templateRenderer) {
        this.mailSender = mailSender;
        this.properties = properties;
        this.templateRenderer = templateRenderer;
    }

    @Override
    public void send(String to, String subject, String template, Map<String, Object> variables) {
        sendBatch(List.of(to), subject, template, variables);
    }

    @Override
    public void sendBatch(List<String> to, String subject, String template, Map<String, Object> variables) {
        if (!isEnabled()) {
            log.warn("Email service is disabled. Skipping email to {}", to);
            return;
        }

        try {
            String htmlContent = templateRenderer.render(template, variables);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(properties.getEmail().getFrom(), properties.getEmail().getFromName());
            helper.setTo(to.toArray(new String[0]));
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Email sent to {} with subject: {}", to, subject);
        } catch (Exception e) {
            log.error("Failed to send email to {}", to, e);
        }
    }

    @Override
    public boolean isEnabled() {
        return properties.getEmail().isEnabled() && properties.getEmail().getSmtp().isEnabled();
    }
}
