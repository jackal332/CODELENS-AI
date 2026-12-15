# Application Configuration Guide

## Overview
All application configuration is centralized in `application.properties`. This file defines database, email, AI service, security, and other settings.

## Configuration Methods (Priority Order)

1. **Environment Variables** (Highest Priority)
   - Override any property
   - Useful for Docker/Kubernetes deployments
   
2. **Command-Line Arguments**
   - `java -jar app.jar --server.port=9000`
   
3. **application.properties** (Default)
   - Main configuration file
   - Contains all property definitions
   
4. **Built-in Defaults** (Lowest Priority)
   - Fallback values using `${VAR:default}`

## Configuration Sections

### 1. Database Configuration (PostgreSQL)

```properties
# Connection Details
spring.datasource.url=jdbc:postgresql://localhost:5432/code_review
spring.datasource.username=code_review
spring.datasource.password=code_review

# Connection Pool
spring.datasource.hikari.maximum-pool-size=10
spring.datasource.hikari.minimum-idle=2

# Flyway Migrations
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration
```

**Environment Variables:**
```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db:5432/code_review
export SPRING_DATASOURCE_USERNAME=prod_user
export SPRING_DATASOURCE_PASSWORD=prod_password
export SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=20
```

**Docker Example:**
```bash
docker run -e SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/code_review \
           -e SPRING_DATASOURCE_USERNAME=code_review \
           -e SPRING_DATASOURCE_PASSWORD=secure_password \
           my-app:latest
```

---

### 2. AI Service Configuration

The backend communicates with the AI service (Claude via Anthropic API) through a FastAPI service.

```properties
# AI Service Connection
app.ai.base-url=http://localhost:8000
app.ai.shared-secret=change-me-internal-shared-secret

# Model Settings
app.ai.model=claude-3-5-sonnet-20241022
app.ai.provider=anthropic
app.ai.api-key=sk-ant-xxxxxxxx...

# Service Behavior
app.ai.timeout=30s
app.ai.circuit-failures=3
app.ai.cooldown=5m
```

**Environment Variables:**
```bash
export APP_AI_BASE_URL=http://ai-service:8000
export APP_AI_PROVIDER=anthropic
export APP_AI_MODEL=claude-3-5-sonnet-20241022
export APP_AI_API_KEY=sk-ant-xxxxxxxxxxxxx
export APP_AI_SHARED_SECRET=your-shared-secret-here
export APP_AI_TIMEOUT=60s
```

**Setup Instructions:**

1. **Get Anthropic API Key:**
   - Go to https://console.anthropic.com
   - Create an account and generate API key
   - Set `APP_AI_API_KEY` environment variable

2. **Configure AI Service:**
   - AI Service runs separately at port 8000
   - Set `APP_AI_BASE_URL` to point to it
   - Ensure `APP_AI_SHARED_SECRET` matches between backend and AI service

---

### 3. Email Configuration

Choose one: **SMTP** or **AWS SES**

#### Option A: SMTP (Gmail, Outlook, Custom)

```properties
# Enable Email
app.email.enabled=true
app.email.from=noreply@codebuddies.dev
app.email.from-name=CodeLens AI

# SMTP Settings
app.email.smtp.enabled=true
app.email.smtp.host=smtp.gmail.com
app.email.smtp.port=587
app.email.smtp.username=your-email@gmail.com
app.email.smtp.password=your-app-password
app.email.smtp.protocol=smtp
```

**Gmail Setup:**
1. Enable 2-Step Verification
2. Go to https://myaccount.google.com/apppasswords
3. Generate "App Password" for Mail
4. Use this password in configuration

**Environment Variables:**
```bash
export APP_EMAIL_SMTP_ENABLED=true
export APP_EMAIL_SMTP_HOST=smtp.gmail.com
export APP_EMAIL_SMTP_PORT=587
export APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
export APP_EMAIL_SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

#### Option B: AWS SES

```properties
# Enable Email
app.email.enabled=true

# AWS SES Settings
app.email.aws-ses.enabled=true
app.email.aws-ses.region=us-east-1
app.email.aws-ses.access-key=AKIAIOSFODNN7EXAMPLE
app.email.aws-ses.secret-key=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

**Environment Variables:**
```bash
export APP_EMAIL_AWS_SES_ENABLED=true
export APP_EMAIL_AWS_SES_REGION=us-east-1
export APP_EMAIL_AWS_SES_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE
export APP_EMAIL_AWS_SES_SECRET_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

---

### 4. GitHub OAuth Configuration

```properties
app.github.client-id=Ov23liynFSznuubwXP8M
app.github.client-secret=b1077abb4232343f746e64b6a4784f1d73fb9160
app.github.oauth-redirect=http://localhost:8080/api/auth/oauth/github/callback
```

**Setup Instructions:**

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in:
   - **Application name**: CodeLens AI
   - **Homepage URL**: http://localhost:4200
   - **Authorization callback URL**: http://localhost:8080/api/auth/oauth/github/callback
4. Copy Client ID and Client Secret

**Environment Variables:**
```bash
export APP_GITHUB_CLIENT_ID=your-client-id
export APP_GITHUB_CLIENT_SECRET=your-client-secret
export APP_GITHUB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/github/callback
```

---

### 5. Security Configuration

```properties
# JWT
app.jwt.secret=dev-secret-key-change-in-production-min-64-chars-long-for-security
app.jwt.access-ttl=24h
app.jwt.refresh-ttl=7d

# Encryption (for storing sensitive data)
app.encryption.key=0123456789abcdef0123456789abcdef
```

**Generate Secure Keys:**

```bash
# Generate 64-char JWT secret
openssl rand -base64 48

# Generate 32-hex encryption key
openssl rand -hex 16
```

**Environment Variables:**
```bash
export APP_JWT_SECRET=your-64-char-random-string
export APP_JWT_ACCESS_TTL=24h
export APP_JWT_REFRESH_TTL=7d
export APP_ENCRYPTION_KEY=your-32-hex-string
```

---

### 6. Code Review Configuration

```properties
# Quality Thresholds
app.review.default-pass-threshold=80
app.review.default-block-threshold=50
app.review.default-confidence-threshold=0.6

# Processing Limits
app.review.max-ai-files=60
app.review.max-ai-lines=3000
```

**What These Mean:**
- **pass-threshold**: Score above this is marked PASS
- **block-threshold**: Score below this is marked BLOCK
- **confidence-threshold**: Minimum confidence for findings (0-1)
- **max-ai-files**: Max files to send to AI per review
- **max-ai-lines**: Max lines of code to send to AI per review

---

## Development Setup

### Quick Start - Local Development

```bash
# 1. Create .env file for environment variables
cat > .env << 'EOF'
# Database
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/code_review
export SPRING_DATASOURCE_USERNAME=code_review
export SPRING_DATASOURCE_PASSWORD=code_review

# AI Service
export APP_AI_BASE_URL=http://localhost:8000
export APP_AI_PROVIDER=anthropic
export APP_AI_MODEL=claude-3-5-sonnet-20241022
export APP_AI_API_KEY=sk-ant-xxxxxxxxxxxxx
export APP_AI_SHARED_SECRET=change-me-internal-shared-secret

# GitHub OAuth
export APP_GITHUB_CLIENT_ID=your-client-id
export APP_GITHUB_CLIENT_SECRET=your-client-secret

# Email
export APP_EMAIL_SMTP_ENABLED=true
export APP_EMAIL_SMTP_HOST=smtp.gmail.com
export APP_EMAIL_SMTP_PORT=587
export APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
export APP_EMAIL_SMTP_PASSWORD=your-app-password

# JWT & Security
export APP_JWT_SECRET=your-64-char-random-string
export APP_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef
EOF

# 2. Load environment variables
source .env

# 3. Start PostgreSQL
docker-compose up -d postgres

# 4. Build backend
cd backend && mvn clean package -DskipTests && cd ..

# 5. Run backend
java -jar backend/target/review-platform-0.1.0-SNAPSHOT.jar

# 6. In another terminal, start AI service
cd ai-service
source .venv/bin/activate
python -m uvicorn app.main:app --port 8000

# 7. In another terminal, start frontend
cd frontend
npm install && npm start
```

---

## Production Deployment

### Docker Compose

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: code_review
      POSTGRES_USER: code_review
      POSTGRES_PASSWORD: ${SPRING_DATASOURCE_PASSWORD}
    ports:
      - "5432:5432"

  backend:
    image: code-review-backend:latest
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/code_review
      SPRING_DATASOURCE_USERNAME: code_review
      SPRING_DATASOURCE_PASSWORD: ${SPRING_DATASOURCE_PASSWORD}
      APP_JWT_SECRET: ${APP_JWT_SECRET}
      APP_AI_BASE_URL: http://ai-service:8000
      APP_EMAIL_SMTP_ENABLED: "true"
      APP_EMAIL_SMTP_HOST: ${APP_EMAIL_SMTP_HOST}
      APP_EMAIL_SMTP_USERNAME: ${APP_EMAIL_SMTP_USERNAME}
      APP_EMAIL_SMTP_PASSWORD: ${APP_EMAIL_SMTP_PASSWORD}
    ports:
      - "8080:8080"
    depends_on:
      - postgres
```

### Environment File (.env.production)

```bash
# Database (use production RDS, Cloud SQL, etc.)
SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db-host:5432/code_review
SPRING_DATASOURCE_USERNAME=prod_user
SPRING_DATASOURCE_PASSWORD=production_password_here

# Security
APP_JWT_SECRET=your-production-64-char-secret
APP_ENCRYPTION_KEY=your-production-32-hex-key

# AI Service
APP_AI_BASE_URL=http://ai-service-internal:8000
APP_AI_PROVIDER=anthropic
APP_AI_MODEL=claude-3-5-sonnet-20241022
APP_AI_API_KEY=sk-ant-prod-key

# Email
APP_EMAIL_SMTP_HOST=smtp.sendgrid.net
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=apikey
APP_EMAIL_SMTP_PASSWORD=SG.xxxxxxxxxxx

# GitHub OAuth
APP_GITHUB_CLIENT_ID=prod-client-id
APP_GITHUB_CLIENT_SECRET=prod-client-secret
APP_GITHUB_OAUTH_REDIRECT=https://your-domain.com/api/auth/oauth/github/callback

# URLs
APP_PUBLIC_BASE_URL=https://your-domain.com
APP_FRONTEND_URL=https://your-domain.com
```

---

## Troubleshooting

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Test connection
psql -h localhost -U code_review -d code_review

# Verify environment variables
echo $SPRING_DATASOURCE_URL
```

### "AI Service not responding"
```bash
# Check AI service is running
curl http://localhost:8000/health

# Check shared secret matches
# Backend: APP_AI_SHARED_SECRET
# AI Service: AI_SERVICE_TOKEN
```

### "Email not sending"
```bash
# Test SMTP configuration
# 1. Verify credentials
echo "SMTP Host: $APP_EMAIL_SMTP_HOST"
echo "SMTP Port: $APP_EMAIL_SMTP_PORT"
echo "SMTP User: $APP_EMAIL_SMTP_USERNAME"

# 2. Check logs
docker-compose logs -f backend | grep -i mail
```

### "GitHub OAuth callback fails"
```bash
# Ensure redirect URL matches exactly
# GitHub Setting: https://github.com/settings/developers -> OAuth Apps
# Redirect URL in settings must match APP_GITHUB_OAUTH_REDIRECT

# Verify CORS is not blocking
# Check browser console for CORS errors
```

---

## Property Reference

| Property | Purpose | Example |
|----------|---------|---------|
| `spring.datasource.url` | Database connection | `jdbc:postgresql://localhost:5432/code_review` |
| `spring.datasource.username` | DB username | `code_review` |
| `spring.datasource.password` | DB password | `secure_password` |
| `app.jwt.secret` | JWT signing key | Random 64+ char string |
| `app.encryption.key` | Data encryption key | Random 32 hex chars |
| `app.ai.base-url` | AI service URL | `http://localhost:8000` |
| `app.ai.api-key` | Anthropic API key | `sk-ant-xxxxx` |
| `app.github.client-id` | GitHub OAuth ID | From GitHub app settings |
| `app.github.client-secret` | GitHub OAuth secret | From GitHub app settings |
| `app.email.smtp.host` | SMTP server | `smtp.gmail.com` |
| `app.email.smtp.username` | SMTP username | Your email |
| `app.email.smtp.password` | SMTP password | App password from Gmail |
| `server.port` | Backend port | `8080` |

---

## Next Steps

1. ✅ Create `.env` file with your credentials
2. ✅ Set up PostgreSQL database
3. ✅ Obtain GitHub OAuth credentials
4. ✅ Get Anthropic API key
5. ✅ Configure email (SMTP or SES)
6. ✅ Build and deploy

Need help? Check logs:
```bash
# Backend logs
docker-compose logs -f backend

# Database logs
docker-compose logs -f postgres

# AI service logs
docker-compose logs -f ai-service
```
