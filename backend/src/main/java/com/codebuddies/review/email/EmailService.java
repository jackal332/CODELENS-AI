package com.codebuddies.review.email;

import java.util.Map;

/**
 * Service for sending transactional emails.
 */
public interface EmailService {

    /**
     * Send a transactional email.
     *
     * @param to        recipient email address
     * @param subject   email subject
     * @param template  template name (without extension)
     * @param variables template variables
     */
    void send(String to, String subject, String template, Map<String, Object> variables);

    /**
     * Send a transactional email to multiple recipients.
     *
     * @param to        recipient email addresses
     * @param subject   email subject
     * @param template  template name (without extension)
     * @param variables template variables
     */
    void sendBatch(java.util.List<String> to, String subject, String template, Map<String, Object> variables);

    /**
     * Check if email service is enabled.
     */
    boolean isEnabled();
}
