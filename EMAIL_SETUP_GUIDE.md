# Email Service Configuration Guide

This guide covers setting up email delivery for the AI Code Review Platform.

## Overview

The platform supports multiple email delivery methods:
- **SMTP** (Simple Mail Transfer Protocol) - for Gmail, Outlook, custom mail servers
- **AWS SES** (Simple Email Service) - for AWS-hosted applications
- **Disabled** - for development/testing without email

## Quick Start (Gmail SMTP)

For local development with Gmail:

### 1. Create a Gmail App Password

1. Enable 2-Step Verification on your Google Account
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Select "Mail" and "Windows Computer" (or your device)
4. Copy the 16-character password

### 2. Update `.env` (or `application.yml`)

```bash
APP_EMAIL_ENABLED=true
APP_EMAIL_FROM=your-email@gmail.com
APP_EMAIL_FROM_NAME="CodeLens AI"
APP_EMAIL_SMTP_ENABLED=true
APP_EMAIL_SMTP_HOST=smtp.gmail.com
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
APP_EMAIL_SMTP_PASSWORD=xxxx xxxx xxxx xxxx
APP_EMAIL_SMTP_PROTOCOL=smtp
```

### 3. Restart the Backend

```bash
cd backend
mvn spring-boot:run
```

## Configuration Methods

### Via Environment Variables (Recommended for Docker/Production)

Set these environment variables:

```bash
# Enable/Disable email
APP_EMAIL_ENABLED=true
APP_EMAIL_FROM=noreply@example.com
APP_EMAIL_FROM_NAME="Your Company"

# SMTP Configuration
APP_EMAIL_SMTP_ENABLED=true
APP_EMAIL_SMTP_HOST=smtp.example.com
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=username
APP_EMAIL_SMTP_PASSWORD=password
APP_EMAIL_SMTP_PROTOCOL=smtp

# AWS SES Configuration (alternative to SMTP)
APP_EMAIL_AWS_SES_ENABLED=false
APP_EMAIL_AWS_SES_REGION=us-east-1
APP_EMAIL_AWS_SES_ACCESS_KEY=your-access-key
APP_EMAIL_AWS_SES_SECRET_KEY=your-secret-key
```

### Via `application.yml` (Local Development)

Edit `backend/src/main/resources/application.yml`:

```yaml
app:
  email:
    enabled: true
    from: noreply@codebuddies.dev
    from-name: CodeLens AI
    smtp:
      enabled: true
      host: smtp.gmail.com
      port: 587
      username: your-email@gmail.com
      password: app-password-here
      protocol: smtp
    aws-ses:
      enabled: false
      region: us-east-1
      access-key: ${AWS_ACCESS_KEY_ID:}
      secret-key: ${AWS_SECRET_ACCESS_KEY:}
```

## Provider-Specific Setup

### Gmail (SMTP)

**Host:** `smtp.gmail.com`  
**Port:** `587` (TLS) or `465` (SSL)  
**Authentication:** App Password (16-char code from Google Account settings)

Steps:
1. Enable 2FA on Google Account
2. Generate app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Use the 16-character password (without spaces)

### Outlook/Office 365 (SMTP)

**Host:** `smtp.office365.com`  
**Port:** `587`  
**Username:** Your full email address  
**Password:** Your account password

### AWS SES

**Region:** Choose appropriate region (e.g., `us-east-1`)  
**Access Key ID & Secret Key:** From AWS IAM

Steps:
1. Create IAM user with `AmazonSESFullAccess` policy
2. Generate access keys
3. Verify sender email/domain in SES console
4. Set environment variables with credentials

### Custom SMTP Server

Use your organization's mail server:
- Contact IT for SMTP host, port, username, password
- Common ports: `587` (TLS), `465` (SSL), `25` (unencrypted)

## Using the Email Service

### In Your Code

Inject `EmailService` and send emails:

```java
@Service
public class PasswordResetService {
    
    private final EmailService emailService;
    
    public PasswordResetService(EmailService emailService) {
        this.emailService = emailService;
    }
    
    public void sendResetLink(String email, String resetToken) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("userName", "John Doe");
        variables.put("resetLink", "https://example.com/reset/" + resetToken);
        
        emailService.send(
            email,
            "Password Reset Request",
            "password-reset",  // Template name
            variables
        );
    }
}
```

### Creating Email Templates

Templates are Thymeleaf files in `src/main/resources/templates/email/`

Example: `password-reset.html`

```html
<!DOCTYPE html>
<html xmlns:th="http://www.thymeleaf.org">
<head>
    <meta charset="UTF-8">
</head>
<body>
    <p>Hello <span th:text="${userName}">User</span>,</p>
    <p>Click the link below to reset your password:</p>
    <a th:href="${resetLink}">Reset Password</a>
</body>
</html>
```

Variables passed to `emailService.send()` are automatically available in templates via `${variableName}`.

## Troubleshooting

### "Connection refused" Error

- Check SMTP host and port are correct
- Verify firewall allows outbound SMTP connections
- Test connectivity: `telnet smtp.gmail.com 587`

### "Authentication failed" Error

- Verify username and password
- For Gmail: Use 16-character App Password, not account password
- Check credentials in `.env` or `application.yml`

### Emails Not Sending

- Check logs: `docker logs backend` or console output
- Verify `APP_EMAIL_ENABLED=true`
- Verify `APP_EMAIL_SMTP_ENABLED=true`
- Check email service is enabled: `emailService.isEnabled()` returns `true`

### SMTP Timeout

- Increase timeout values in `EmailConfig`:
  ```yaml
  mail.smtp.connectiontimeout: 10000
  mail.smtp.timeout: 10000
  ```

## Disabling Email (Development)

To disable email without removing configuration:

```bash
APP_EMAIL_ENABLED=false
```

The application will log that emails are being skipped.

## Testing Email

### Manual Test

Send a test email via endpoint:

```bash
curl -X POST http://localhost:8080/api/admin/email/test \
  -H "Content-Type: application/json" \
  -d '{"to": "user@example.com", "subject": "Test", "template": "notification"}'
```

### Check Email Service Status

```bash
curl http://localhost:8080/api/admin/email/status
```

## Production Deployment

### Docker Compose

Add environment variables to `docker-compose.yml`:

```yaml
backend:
  environment:
    APP_EMAIL_ENABLED: "true"
    APP_EMAIL_FROM: "noreply@domain.com"
    APP_EMAIL_FROM_NAME: "CodeLens AI"
    APP_EMAIL_SMTP_ENABLED: "true"
    APP_EMAIL_SMTP_HOST: "smtp.domain.com"
    APP_EMAIL_SMTP_PORT: "587"
    APP_EMAIL_SMTP_USERNAME: "${SMTP_USERNAME}"
    APP_EMAIL_SMTP_PASSWORD: "${SMTP_PASSWORD}"
```

### Kubernetes

Create a secret:

```bash
kubectl create secret generic email-config \
  --from-literal=SMTP_USERNAME=user \
  --from-literal=SMTP_PASSWORD=pass
```

Reference in deployment:

```yaml
env:
  - name: APP_EMAIL_ENABLED
    value: "true"
  - name: APP_EMAIL_SMTP_USERNAME
    valueFrom:
      secretKeyRef:
        name: email-config
        key: SMTP_USERNAME
```

## Security Best Practices

1. **Never commit credentials** - Use environment variables or secrets management
2. **Use TLS/SSL** - Always use encrypted connections (port 587 or 465)
3. **Rotate credentials** - Regularly update app passwords and API keys
4. **Validate email addresses** - Sanitize user input before sending
5. **Rate limiting** - Implement rate limits to prevent abuse
6. **Test headers** - Validate email headers to prevent injection attacks

## Support

For issues or questions:
1. Check logs: `docker logs backend | grep -i email`
2. Verify SMTP credentials
3. Test SMTP connection manually
4. Review this guide's troubleshooting section
