package com.codebuddies.review.config;

import java.io.InputStream;

import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessagePreparator;

import jakarta.mail.internet.MimeMessage;

/**
 * No-op JavaMailSender for environments where email is disabled.
 */
public class NoOpJavaMailSender implements JavaMailSender {

    @Override
    public MimeMessage createMimeMessage() {
        return null;
    }

    @Override
    public MimeMessage createMimeMessage(InputStream contentStream) throws MailException {
        return null;
    }

    @Override
    public void send(MimeMessage mimeMessage) throws MailException {
        // No-op
    }

    @Override
    public void send(MimeMessage... mimeMessages) throws MailException {
        // No-op
    }

    @Override
    public void send(MimeMessagePreparator mimeMessagePreparator) throws MailException {
        // No-op
    }

    @Override
    public void send(MimeMessagePreparator... mimeMessagePreparators) throws MailException {
        // No-op
    }

    @Override
    public void send(SimpleMailMessage simpleMessage) throws MailException {
        // No-op
    }

    @Override
    public void send(SimpleMailMessage... simpleMessages) throws MailException {
        // No-op
    }
}