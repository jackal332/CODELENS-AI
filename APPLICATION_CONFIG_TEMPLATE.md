# AI Code Review Platform - Configuration Template

Copy the environment variables below and update them with your actual values for your deployment environment.

## Server Configuration

```bash
# Server Port
SERVER_PORT=8080
```

## Database Configuration

```bash
# MySQL Database
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/code_review
SPRING_DATASOURCE_USERNAME=code_review
SPRING_DATASOURCE_PASSWORD=code_review
SPRING_DATASOURCE_DRIVER_CLASS_NAME=com.mysql.cj.jdbc.Driver

# JPA/Hibernate Configuration
SPRING_JPA_HIBERNATE_DDL_AUTO=update
SPRING_JPA_SHOW_SQL=false
SPRING_JPA_PROPERTIES_HIBERNATE_DIALECT=org.hibernate.dialect.MySQLDialect
SPRING_JPA_PROPERTIES_HIBERNATE_FORMAT_SQL=true
SPRING_JPA_OPEN_IN_VIEW=false
```

## JWT (Authentication) Configuration

```bash
# Generate a secure random string (at least 64 characters for production)
# Example: openssl rand -base64 48
APP_JWT_SECRET=change-me-to-a-64-char-random-string-for-local-dev-only-xxxxxxxxxxxxxxxxxxxx

# Token expiration times
APP_JWT_ACCESS_TTL=24h
APP_JWT_REFRESH_TTL=7d
```

## Encryption Configuration

```bash
# Encryption key for sensitive data (32 hex characters)
# Example: openssl rand -hex 16
APP_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef
```

## AI Service Configuration

```bash
# AI Service (Python backend)
APP_AI_BASE_URL=http://localhost:8000
APP_AI_SHARED_SECRET=change-me-internal-shared-secret

# Timeout and circuit breaker settings
APP_AI_TIMEOUT=30s
APP_AI_CIRCUIT_FAILURES=3
APP_AI_COOLDOWN=5m
```

## GitHub OAuth Configuration

```bash
# GitHub OAuth App Credentials
# Create at: https://github.com/settings/developers
APP_GITHUB_CLIENT_ID=your-github-client-id
APP_GITHUB_CLIENT_SECRET=your-github-client-secret
APP_GITHUB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/github/callback

# GitHub API base URL
APP_GITHUB_API_BASE=https://api.github.com
```

## Email Configuration (SMTP)

```bash
# Email Service Settings
APP_EMAIL_ENABLED=true
APP_EMAIL_FROM=noreply@codebuddies.dev
APP_EMAIL_FROM_NAME=CodeLens AI

# SMTP Configuration
APP_EMAIL_SMTP_ENABLED=true
APP_EMAIL_SMTP_HOST=smtp.gmail.com
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
APP_EMAIL_SMTP_PASSWORD=your-app-password
APP_EMAIL_SMTP_PROTOCOL=smtp

# AWS SES Configuration (optional alternative to SMTP)
APP_EMAIL_AWS_SES_ENABLED=false
APP_EMAIL_AWS_SES_REGION=us-east-1
APP_EMAIL_AWS_SES_ACCESS_KEY=your-aws-access-key
APP_EMAIL_AWS_SES_SECRET_KEY=your-aws-secret-key
```

## Code Review Configuration

```bash
# Review Quality Gates
APP_REVIEW_DEFAULT_PASS_THRESHOLD=80
APP_REVIEW_DEFAULT_BLOCK_THRESHOLD=50
APP_REVIEW_DEFAULT_CONFIDENCE_THRESHOLD=0.6

# File Processing Limits
APP_REVIEW_MAX_AI_FILES=60
APP_REVIEW_MAX_AI_LINES=3000
```

## Database Seeding Configuration

```bash
# Initial Admin User
APP_SEED_ADMIN_EMAIL=admin@codebuddies.dev
APP_SEED_ADMIN_PASSWORD=ChangeMe!Admin1
```

## Logging Configuration

```bash
# Logging Levels
LOGGING_LEVEL_COM_CODEBUDDIES_REVIEW=INFO
LOGGING_LEVEL_ORG_SPRINGFRAMEWORK_SECURITY=INFO
LOGGING_LEVEL_ORG_SPRINGFRAMEWORK_WEB=INFO
```

## Application Configuration

```bash
# Application Name and Metadata
SPRING_APPLICATION_NAME=review-platform
```

## Flyway Database Migration

```bash
# Flyway Configuration
SPRING_FLYWAY_ENABLED=false
```

---

## Setup Instructions by Environment

### Local Development

1. **Copy environment variables** from the `SMTP Configuration` section (Gmail)
2. **Generate Gmail App Password**:
   - Enable 2FA on your Google Account
   - Visit: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Copy the 16-character password

3. **Update variables**:
   ```bash
   APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
   APP_EMAIL_SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx
   ```

4. **Generate JWT Secret**:
   ```bash
   # On macOS/Linux
   openssl rand -base64 48
   # Copy the output to APP_JWT_SECRET
   ```

5. **Start the application**:
   ```bash
   cd backend
   export APP_JWT_SECRET="your-generated-secret"
   export APP_EMAIL_SMTP_PASSWORD="your-app-password"
   mvn spring-boot:run
   ```

### Docker Deployment

Create a `.env` file in the project root:

```bash
# database
SPRING_DATASOURCE_URL=jdbc:mysql://mysql:3306/code_review
SPRING_DATASOURCE_USERNAME=code_review
SPRING_DATASOURCE_PASSWORD=code_review

# jwt
APP_JWT_SECRET=your-secure-random-string

# email
APP_EMAIL_SMTP_HOST=smtp.gmail.com
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
APP_EMAIL_SMTP_PASSWORD=your-app-password

# github
APP_GITHUB_CLIENT_ID=your-client-id
APP_GITHUB_CLIENT_SECRET=your-client-secret
APP_GITHUB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/github/callback

# ai service
APP_AI_BASE_URL=http://ai-service:8000
```

Then run:
```bash
docker-compose up
```

### Production Deployment

1. **Security**:
   - Generate new JWT secret: `openssl rand -base64 48`
   - Generate encryption key: `openssl rand -hex 16`
   - Use strong database password (min 16 characters)

2. **Email Configuration**:
   - Use production SMTP server (not Gmail)
   - Or use AWS SES with proper IAM credentials
   - Verify sender domain

3. **GitHub OAuth**:
   - Create GitHub OAuth app with production URL
   - Update `APP_GITHUB_OAUTH_REDIRECT` to production domain

4. **Kubernetes Secrets**:
   ```bash
   kubectl create secret generic app-secrets \
     --from-literal=JWT_SECRET=your-secret \
     --from-literal=ENCRYPTION_KEY=your-key \
     --from-literal=DB_PASSWORD=your-db-password \
     --from-literal=SMTP_PASSWORD=your-smtp-password
   ```

5. **Environment Variables**:
   ```yaml
   env:
     - name: APP_JWT_SECRET
       valueFrom:
         secretKeyRef:
           name: app-secrets
           key: JWT_SECRET
     - name: SPRING_DATASOURCE_URL
       value: jdbc:mysql://mysql-service:3306/code_review
     - name: APP_AI_BASE_URL
       value: http://ai-service:8000
   ```

---

## Verify Configuration

### Test Database Connection

```bash
mysql -h localhost -u code_review -pcode_review -e "SELECT 1;"
```

### Test SMTP Connection

```bash
# Using telnet (if available)
telnet smtp.gmail.com 587

# Or using curl
curl -v smtp://smtp.gmail.com:587 --user your-email@gmail.com:app-password
```

### Test GitHub OAuth

```bash
curl https://github.com/login/oauth/authorize \
  ?client_id=YOUR_CLIENT_ID \
  &redirect_uri=http://localhost:8080/api/auth/oauth/github/callback \
  &scope=repo,user:email
```

### Health Check

```bash
curl http://localhost:8080/actuator/health
```

---

## Common Issues and Solutions

### Email Not Sending

**Problem**: "Authentication failed" error

**Solution**:
- For Gmail: Use 16-character App Password, not account password
- For Outlook: Use full email address as username
- Check SMTP credentials in application.yml

### Database Connection Refused

**Problem**: "Connection refused" error

**Solution**:
- Verify MySQL is running: `docker ps`
- Check database credentials match
- Verify database exists: `mysql -u root -p -e "SHOW DATABASES;"`

### JWT Token Errors

**Problem**: "Invalid token" on login

**Solution**:
- Ensure `APP_JWT_SECRET` is set and same across instances
- Check token hasn't expired
- Verify JWT secret is at least 64 characters

### GitHub OAuth Redirect URI Mismatch

**Problem**: "Invalid redirect_uri" error

**Solution**:
- Ensure `APP_GITHUB_OAUTH_REDIRECT` matches GitHub OAuth app settings exactly
- Include protocol (http/https) and port if needed
- For production: use https

---

## Security Checklist

- [ ] Change all default passwords
- [ ] Generate new JWT secret (min 64 chars)
- [ ] Generate new encryption key (32 hex chars)
- [ ] Use HTTPS in production
- [ ] Enable 2FA on GitHub OAuth app
- [ ] Store secrets in Kubernetes Secrets or AWS Secrets Manager
- [ ] Rotate credentials regularly
- [ ] Never commit credentials to git
- [ ] Use `.gitignore` to exclude `application.properties` and `.env`

---

## Additional Resources

- **Email Setup**: See `EMAIL_SETUP_GUIDE.md` for detailed email configuration
- **Database**: MySQL 8.0+ recommended
- **Java**: JDK 21+ required
- **Node.js**: 18+ required for frontend

---

## Support

For configuration issues, check:
1. Backend logs: `docker logs backend` or console output
2. Database logs: `docker logs mysql`
3. Frontend logs: Browser console (F12)
4. Email setup guide: `EMAIL_SETUP_GUIDE.md`
