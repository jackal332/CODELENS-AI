# Setup Guide - PostgreSQL Only with application.properties

## Overview
✅ **Database**: PostgreSQL only (MySQL completely removed)  
✅ **Configuration**: Centralized in `application.properties`  
✅ **Environment Variables**: All settings override-able via env vars  
✅ **Easy Deploy**: Docker Compose with environment file support

---

## Quick Start (5 Minutes)

### 1. Copy Environment Template
```bash
cp .env.example .env
```

### 2. Fill in Your Secrets
Edit `.env` and add:
- **Anthropic API Key**: Get from https://console.anthropic.com
- **GitHub OAuth**: Get from https://github.com/settings/developers
- **Email (optional)**: Gmail app password or SendGrid key

### 3. Start Everything
```bash
docker-compose up -d
```

### 4. Access Application
- **Frontend**: http://localhost:4200
- **Backend**: http://localhost:8080
- **API Docs**: http://localhost:8080/swagger-ui.html

---

## Configuration

### All Settings in One File: `application.properties`

The file contains **all** configuration sections:

```
📋 application.properties
├── Database (PostgreSQL)
├── AI Service (Claude/Anthropic)
├── Email (SMTP/SES)
├── GitHub OAuth
├── Security (JWT, Encryption)
├── Code Review Settings
├── Logging
└── Server
```

### Override via Environment Variables

Any property in `application.properties` can be overridden:

```bash
# Format: PROPERTY_NAME_WITH_UNDERSCORES=value
export SPRING_DATASOURCE_URL=jdbc:postgresql://my-db:5432/code_review
export APP_AI_API_KEY=sk-ant-xxxxx
export APP_EMAIL_SMTP_HOST=smtp.sendgrid.net

# Then start:
java -jar backend/target/review-platform-0.1.0-SNAPSHOT.jar
```

---

## Configuration by Section

### 1️⃣ Database (PostgreSQL)

**File**: `application.properties`
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/code_review
spring.datasource.username=code_review
spring.datasource.password=code_review
```

**Environment Variables**:
```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db:5432/code_review
export SPRING_DATASOURCE_USERNAME=prod_user
export SPRING_DATASOURCE_PASSWORD=your-secure-password
```

**Verify Connection**:
```bash
psql -h localhost -U code_review -d code_review
```

---

### 2️⃣ AI Service (Claude)

**File**: `application.properties`
```properties
app.ai.base-url=http://localhost:8000
app.ai.provider=anthropic
app.ai.model=claude-3-5-sonnet-20241022
app.ai.api-key=sk-ant-xxxxxxxxxxxxx
app.ai.shared-secret=change-me-internal-shared-secret
```

**Setup Steps**:
1. Go to https://console.anthropic.com/account/keys
2. Create API key
3. Add to `.env`:
   ```bash
   export APP_AI_API_KEY=sk-ant-xxxxxxxxxxxxx
   ```

**Test Connection**:
```bash
curl http://localhost:8000/health
```

---

### 3️⃣ Email Configuration

#### Option A: Gmail + SMTP

**File**: `application.properties`
```properties
app.email.enabled=true
app.email.smtp.enabled=true
app.email.smtp.host=smtp.gmail.com
app.email.smtp.port=587
app.email.smtp.username=your-email@gmail.com
app.email.smtp.password=xxxx-xxxx-xxxx-xxxx
```

**Setup Steps**:
1. Enable 2-Step Verification: https://myaccount.google.com/security
2. Create App Password: https://myaccount.google.com/apppasswords
3. Add to `.env`:
   ```bash
   export APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
   export APP_EMAIL_SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx
   ```

#### Option B: SendGrid

**File**: `application.properties`
```properties
app.email.enabled=true
app.email.smtp.enabled=true
app.email.smtp.host=smtp.sendgrid.net
app.email.smtp.port=587
app.email.smtp.username=apikey
app.email.smtp.password=SG.xxxxxxxxxxxxx
```

**Setup Steps**:
1. Create SendGrid account
2. Create API key
3. Add to `.env`:
   ```bash
   export APP_EMAIL_SMTP_USERNAME=apikey
   export APP_EMAIL_SMTP_PASSWORD=SG.xxxxxxxxxxxxx
   ```

#### Option C: AWS SES

**File**: `application.properties`
```properties
app.email.enabled=true
app.email.aws-ses.enabled=true
app.email.aws-ses.region=us-east-1
app.email.aws-ses.access-key=AKIAIOSFODNN7EXAMPLE
app.email.aws-ses.secret-key=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

---

### 4️⃣ GitHub OAuth

**File**: `application.properties`
```properties
app.github.client-id=Ov23liynFSznuubwXP8M
app.github.client-secret=b1077abb4232343f746e64b6a4784f1d73fb9160
app.github.oauth-redirect=http://localhost:8080/api/auth/oauth/github/callback
```

**Setup Steps**:
1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in:
   - Application name: CodeLens AI
   - Homepage URL: http://localhost:4200
   - Authorization callback: http://localhost:8080/api/auth/oauth/github/callback
4. Copy Client ID & Client Secret
5. Add to `.env`:
   ```bash
   export APP_GITHUB_CLIENT_ID=your-client-id
   export APP_GITHUB_CLIENT_SECRET=your-client-secret
   ```

---

### 5️⃣ Security

**File**: `application.properties`
```properties
app.jwt.secret=your-64-char-secret
app.encryption.key=your-32-hex-key
```

**Generate Secure Keys**:
```bash
# Generate 64-char JWT secret
openssl rand -base64 48

# Generate 32-hex encryption key
openssl rand -hex 16
```

**Add to `.env`**:
```bash
export APP_JWT_SECRET=your-64-char-random-string
export APP_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef
```

---

## Development Workflow

### Local Development (Without Docker)

**1. Start PostgreSQL**:
```bash
docker-compose up -d postgres
```

**2. Load environment variables**:
```bash
source .env
```

**3. Build and run backend**:
```bash
cd backend
mvn clean package -DskipTests
java -jar target/review-platform-0.1.0-SNAPSHOT.jar
```

**4. In another terminal, start AI service**:
```bash
cd ai-service
source .venv/bin/activate
python -m uvicorn app.main:app --port 8000
```

**5. In another terminal, start frontend**:
```bash
cd frontend
npm install
npm start
```

### Docker Compose Deployment

**1. Create `.env` file**:
```bash
cp .env.example .env
# Edit .env with your values
```

**2. Start all services**:
```bash
docker-compose up -d
```

**3. View logs**:
```bash
docker-compose logs -f backend
docker-compose logs -f postgres
docker-compose logs -f ai-service
```

**4. Stop all services**:
```bash
docker-compose down
```

---

## File Structure

```
project/
├── application.properties          ← All configuration here
├── .env                            ← Your secrets (git-ignored)
├── .env.example                    ← Template for .env
├── CONFIGURATION_GUIDE.md          ← Detailed config docs
├── SETUP.md                        ← This file
├── docker-compose.yml              ← Uses .env variables
│
├── backend/
│   ├── src/main/resources/
│   │   ├── application.properties  ← Configuration
│   │   └── db/migration/
│   │       └── V1__init.sql        ← PostgreSQL schema
│   └── pom.xml                     ← Maven (PostgreSQL only)
│
├── frontend/                       ← Angular 18 app
├── ai-service/                     ← Python FastAPI service
└── scripts/                        ← Helper scripts
```

---

## Verification Checklist

After starting services, verify:

```bash
# 1. PostgreSQL is running
docker-compose ps postgres
# Should show: postgres ... healthy

# 2. Database is accessible
psql -h localhost -U code_review -d code_review -c "SELECT 1"
# Should return: 1

# 3. AI service is healthy
curl http://localhost:8000/health
# Should return: OK or similar

# 4. Backend is running
curl http://localhost:8080/health
# Should return: UP

# 5. Frontend is accessible
curl http://localhost:4200
# Should return: HTML page
```

---

## Troubleshooting

### PostgreSQL Connection Failed
```bash
# Check container is running
docker-compose ps postgres

# View logs
docker-compose logs postgres

# Test connection
docker-compose exec postgres psql -U code_review -d code_review -c "SELECT 1"

# Reset database
docker-compose down -v
docker-compose up -d postgres
```

### AI Service Not Responding
```bash
# Check if running
docker-compose ps ai-service

# View logs
docker-compose logs ai-service

# Check port is open
curl http://localhost:8000/health

# Verify shared secret matches
grep APP_AI_SHARED_SECRET .env
```

### Email Not Sending
```bash
# Check SMTP credentials in .env
grep SMTP .env

# View backend logs for mail errors
docker-compose logs backend | grep -i mail

# Test SMTP manually (optional)
telnet smtp.gmail.com 587
```

### Application Won't Start
```bash
# Check all env vars are set
env | grep APP_

# View full backend logs
docker-compose logs -f backend --tail=100

# Check database migrations
docker-compose exec postgres psql -U code_review -d code_review \
  -c "SELECT * FROM flyway_schema_history"
```

---

## Production Deployment

### 1. Generate Secure Secrets
```bash
# 64-char JWT secret
JWT_SECRET=$(openssl rand -base64 48)

# 32-hex encryption key
ENC_KEY=$(openssl rand -hex 16)

# Generate AI shared secret
AI_SECRET=$(openssl rand -base64 32)

echo "JWT_SECRET=$JWT_SECRET"
echo "ENC_KEY=$ENC_KEY"
echo "AI_SECRET=$AI_SECRET"
```

### 2. Create `.env.production`
```bash
# Database (use managed service like RDS, Cloud SQL)
SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db-host:5432/code_review
SPRING_DATASOURCE_USERNAME=prod_user
SPRING_DATASOURCE_PASSWORD=your-secure-password

# Security
APP_JWT_SECRET=your-64-char-secret
APP_ENCRYPTION_KEY=your-32-hex-key

# AI Service
APP_AI_API_KEY=sk-ant-prod-key-here

# Email (use production provider)
APP_EMAIL_SMTP_HOST=smtp.sendgrid.net
APP_EMAIL_SMTP_USERNAME=apikey
APP_EMAIL_SMTP_PASSWORD=SG.production-key

# URLs
APP_PUBLIC_BASE_URL=https://your-domain.com
APP_FRONTEND_URL=https://your-domain.com
```

### 3. Deploy
```bash
# Load production secrets
export $(cat .env.production | xargs)

# Or use in docker-compose
docker-compose -f docker-compose.yml --env-file .env.production up -d
```

---

## Useful Commands

```bash
# View all configuration
grep -E "^[a-z]" backend/src/main/resources/application.properties

# Count config properties
grep -c "^app\." backend/src/main/resources/application.properties

# List all environment variable overrides
grep -E "\$\{" backend/src/main/resources/application.properties

# Validate application.properties syntax
mvn -f backend spring-boot:run -DskipTests -X 2>&1 | grep -i "property\|error"

# Export all env vars from .env
set -a; source .env; set +a

# Check if ports are in use
lsof -i :5432  # PostgreSQL
lsof -i :8080  # Backend
lsof -i :8000  # AI Service
lsof -i :4200  # Frontend
```

---

## Next Steps

1. ✅ Copy `.env.example` to `.env`
2. ✅ Fill in all required values
3. ✅ Run `docker-compose up -d`
4. ✅ Access http://localhost:4200
5. ✅ Login with default credentials

**Default Credentials**:
- Email: `admin@codebuddies.dev`
- Password: `ChangeMe!Admin1`

---

## Need Help?

📖 **Documentation**:
- Configuration: See `CONFIGURATION_GUIDE.md`
- Database Migration: See `POSTGRES_MIGRATION.md`
- API Docs: http://localhost:8080/swagger-ui.html

🐛 **Troubleshooting**:
1. Check logs: `docker-compose logs -f backend`
2. Verify env vars: `env | grep APP_`
3. Test services: `curl http://localhost:8000/health`
4. Check database: `psql -h localhost -U code_review -d code_review`

💡 **Tips**:
- Use `docker-compose down` to reset everything
- Use `docker-compose logs -f <service>` to watch logs
- Copy `.env` to `.env.backup` before making changes
- Keep `.env` file private (in `.gitignore`)

---

**Last Updated**: October 2026  
**Status**: ✅ PostgreSQL-only, fully configurable  
**Next Review**: Deployment to production
