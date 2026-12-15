# Local Development Setup - PostgreSQL 17.12

## ✅ Current Configuration

### Database
- **Type**: PostgreSQL 17.12
- **Host**: localhost
- **Port**: 5432
- **Database**: code_review
- **User**: TECHKING
- **Password**: 66alb45nu@s

### Services
- **Backend**: Spring Boot (port 8080)
- **Frontend**: Angular 18 (port 4200)
- **AI Service**: FastAPI (port 8000)

---

## 🚀 Quick Start (3 Commands)

### 1. Load Environment Variables
```bash
cd "/home/albunus/Music/new project/ai-code-review"
set -a; source .env; set +a
```

### 2. Start Backend
```bash
cd backend
mvn spring-boot:run -DskipTests
```

Wait for:
```
Started ReviewPlatformApplication in X.XXX seconds
```

### 3. In Another Terminal, Start Frontend
```bash
cd frontend
npm install  # (first time only)
npm start
```

Access: **http://localhost:4200**

---

## 📋 Detailed Setup Steps

### Prerequisites
✅ Java 21+
✅ Node.js 18+
✅ PostgreSQL 17.12 (already running)
✅ Maven 3.8+

### Verify PostgreSQL Connection

```bash
# Test connection with psql
psql -h localhost -U TECHKING -d code_review -c "SELECT 1;"

# Should return:
# (1 row)
```

If you get "password authentication failed":
```bash
# Try with explicit password prompt
psql -h localhost -U TECHKING -d code_review --password
# Enter: 66alb45nu@s
```

### Environment Variables

Your `.env` file contains:
```properties
# Database
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/code_review
SPRING_DATASOURCE_USERNAME=TECHKING
SPRING_DATASOURCE_PASSWORD=66alb45nu@s

# AI Service (needs configuration)
APP_AI_BASE_URL=http://localhost:8000
APP_AI_API_KEY=sk-ant-xxxxx

# GitHub OAuth (needs configuration)
APP_GITHUB_CLIENT_ID=your-id
APP_GITHUB_CLIENT_SECRET=your-secret

# Email (optional)
APP_EMAIL_ENABLED=false
```

### Configuration Files

| File | Purpose |
|------|---------|
| `.env` | Environment variables (local secrets) |
| `application.properties` | Spring Boot config (all properties) |
| `docker-compose.yml` | Container services (not used locally) |

---

## 🎯 Backend Setup

### Step 1: Navigate to Backend
```bash
cd "/home/albunus/Music/new project/ai-code-review/backend"
```

### Step 2: Load Environment
```bash
set -a; source ../.env; set +a
```

### Step 3: Build (Optional)
```bash
mvn clean package -DskipTests
```

### Step 4: Run
```bash
mvn spring-boot:run -DskipTests
```

### Success Indicators
- Tomcat starts on port 8080
- Flyway migrations run
- "Started ReviewPlatformApplication" message
- No connection errors

### Access Points
- **API**: http://localhost:8080
- **Swagger UI**: http://localhost:8080/swagger-ui.html
- **Health Check**: http://localhost:8080/health

---

## 🎨 Frontend Setup

### Step 1: Navigate to Frontend
```bash
cd "/home/albunus/Music/new project/ai-code-review/frontend"
```

### Step 2: Install Dependencies (First Time Only)
```bash
npm install
```

### Step 3: Start Dev Server
```bash
npm start
```

### Success Indicators
- Angular dev server starts
- Webpack compiles successfully
- Browser opens to http://localhost:4200
- No connection errors to backend

### Access Application
- **URL**: http://localhost:4200
- **Login**: Use default credentials (from APP_SEED_ADMIN_*)

---

## 🤖 AI Service Setup (Optional)

The AI Service is optional for local development. Without it, code reviews will use heuristic fallback.

### Setup Steps

```bash
cd ai-service

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export APP_AI_API_KEY=sk-ant-xxxxxxxxxxxxx  # Get from https://console.anthropic.com
export APP_AI_SHARED_SECRET=change-me-internal-shared-secret
export APP_AI_MODEL=claude-3-5-sonnet-20241022
export APP_AI_PROVIDER=anthropic

# Run
python -m uvicorn app.main:app --port 8000
```

---

## 📂 Project Structure

```
project/
├── .env                          # Your local secrets (git-ignored)
├── application.properties        # Spring config
├── docker-compose.yml            # For containerized deployment
│
├── backend/                      # Spring Boot API
│   ├── src/
│   │   ├── main/java/           # Java source
│   │   ├── main/resources/
│   │   │   ├── application.properties
│   │   │   └── db/migration/    # Flyway SQL scripts
│   │   └── test/
│   ├── pom.xml                  # Maven config
│   └── target/                  # Compiled classes
│
├── frontend/                     # Angular 18 app
│   ├── src/
│   │   ├── app/
│   │   ├── assets/
│   │   └── index.html
│   ├── package.json
│   └── angular.json
│
└── ai-service/                  # FastAPI Python service
    ├── app/
    │   ├── main.py
    │   └── reviewer.py
    ├── requirements.txt
    └── .venv/
```

---

## 🔧 Configuration by Component

### Database Connection
```bash
# In .env or as environment variables:
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/code_review
SPRING_DATASOURCE_USERNAME=TECHKING
SPRING_DATASOURCE_PASSWORD=66alb45nu@s
```

### AI Service
```bash
# Optional - for code review intelligence
APP_AI_BASE_URL=http://localhost:8000
APP_AI_PROVIDER=anthropic
APP_AI_API_KEY=sk-ant-xxxxx
APP_AI_MODEL=claude-3-5-sonnet-20241022
```

### GitHub OAuth
```bash
# Required for GitHub login
APP_GITHUB_CLIENT_ID=your-oauth-app-id
APP_GITHUB_CLIENT_SECRET=your-oauth-app-secret
APP_GITHUB_OAUTH_REDIRECT=http://localhost:8080/api/auth/oauth/github/callback
```

### Email (Optional)
```bash
# For sending verification emails
APP_EMAIL_ENABLED=true
APP_EMAIL_SMTP_ENABLED=true
APP_EMAIL_SMTP_HOST=smtp.gmail.com
APP_EMAIL_SMTP_PORT=587
APP_EMAIL_SMTP_USERNAME=your-email@gmail.com
APP_EMAIL_SMTP_PASSWORD=your-app-password
```

### 2FA (Two-Factor Authentication)
```bash
# Email-based OTP (default, no setup needed)
APP_MFA_EMAIL_ENABLED=true

# Optional: SMS via Twilio
APP_MFA_SMS_TWILIO_ENABLED=false
APP_MFA_SMS_TWILIO_ACCOUNT_SID=ACxxxx
APP_MFA_SMS_TWILIO_AUTH_TOKEN=xxxx
APP_MFA_SMS_TWILIO_PHONE_NUMBER=+1234567890

# Optional: WhatsApp via Meta API
APP_MFA_WHATSAPP_META_ENABLED=false
APP_MFA_WHATSAPP_META_PHONE_NUMBER_ID=120xxxx
APP_MFA_WHATSAPP_META_ACCESS_TOKEN=EAAxxx
```

---

## 🐛 Troubleshooting

### Backend Won't Start: "password authentication failed"

**Solution**: Verify PostgreSQL credentials
```bash
# Test connection
psql -h localhost -U TECHKING -d code_review -c "SELECT 1;"

# If fails, check .env
cat .env | grep SPRING_DATASOURCE

# Reload .env
set -a; source .env; set +a
```

### Backend Won't Start: "port 8080 already in use"

```bash
# Find process using port 8080
lsof -i :8080

# Kill it
kill -9 <PID>

# Or use different port
mvn spring-boot:run -DskipTests -Dspring-boot.run.arguments="--server.port=9000"
```

### Frontend Won't Start: "dependencies not installed"

```bash
# Clear cache and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### "Cannot connect to AI Service"

```bash
# AI Service is optional
# If not running, code reviews will use heuristic fallback
# No action needed unless you want intelligent reviews

# To enable, start it:
cd ai-service
source .venv/bin/activate
python -m uvicorn app.main:app --port 8000
```

### Database Migrations Failed

```bash
# Check Flyway status
psql -h localhost -U TECHKING -d code_review -c "SELECT * FROM flyway_schema_history;"

# If corrupted, reset (WARNING: deletes data)
psql -h localhost -U TECHKING -d code_review -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;"

# Backend will re-run migrations on startup
```

---

## 📊 Monitoring

### Check Backend Health
```bash
curl http://localhost:8080/health
```

Expected response:
```json
{"status":"UP"}
```

### Check Database Connection
```bash
curl http://localhost:8080/health | grep db
```

### View Backend Logs
```bash
# Already running in terminal, or:
tail -f backend/logs/application.log
```

### View Frontend Build Errors
```bash
# Check the ng serve terminal for compilation errors
# Most errors show immediately when you save files
```

---

## 🚢 When Ready to Deploy

### Build Production Artifacts

**Backend:**
```bash
cd backend
mvn clean package
# Creates: target/review-platform-0.1.0-SNAPSHOT.jar
```

**Frontend:**
```bash
cd frontend
npm run build
# Creates: dist/frontend/
```

### Production Configuration
See: `CONFIGURATION_GUIDE.md` and `SETUP.md`

---

## 📚 Documentation Index

| Document | Purpose |
|----------|---------|
| `README.md` | Project overview |
| `LOCAL_SETUP.md` | This file - local development |
| `SETUP.md` | Docker/production setup |
| `CONFIGURATION_GUIDE.md` | Detailed config sections |
| `2FA_SETUP_GUIDE.md` | Two-factor auth setup |
| `POSTGRES_MIGRATION.md` | Database migration info |

---

## ✅ Verification Checklist

- [ ] PostgreSQL 17.12 running (`psql -h localhost -U TECHKING -d code_review`)
- [ ] Backend compiles (`mvn clean compile`)
- [ ] Backend starts (`mvn spring-boot:run -DskipTests`)
- [ ] Frontend installs (`npm install`)
- [ ] Frontend starts (`npm start`)
- [ ] Can access http://localhost:4200
- [ ] Can login with default credentials
- [ ] Database migrations completed

---

## 🎯 Next Steps

1. ✅ Verify PostgreSQL connection
2. ✅ Run backend: `mvn spring-boot:run -DskipTests`
3. ✅ Run frontend: `npm start`
4. ✅ Login at http://localhost:4200
5. ✅ Configure GitHub OAuth (optional)
6. ✅ Configure AI Service (optional)
7. ✅ Configure Email (optional)

---

## 💡 Tips

- **Keep terminals open**: One for backend, one for frontend, one for AI service
- **Use `set -a; source .env; set +a`**: To load env vars in current shell
- **Watch compilation**: Frontend errors show in ng serve terminal
- **Check logs**: Backend logs show in Maven terminal
- **Refresh browser**: If frontend shows blank page, hard refresh (Ctrl+Shift+R)

---

**Last Updated**: October 2026  
**PostgreSQL Version**: 17.12  
**Java Version**: 21+  
**Node Version**: 18+  
**Status**: ✅ Ready for local development
