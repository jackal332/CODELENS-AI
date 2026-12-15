# 🚀 AI Code Review Engineering Platform

A comprehensive full-stack application for automated code review and team collaboration using AI-powered insights and static analysis tools.

**Status: ✅ Enhanced with PostgreSQL 17.12 | 2FA Support | Production Ready**

## 📸 Key Features at a Glance

✨ **Intelligent Code Review** — AI-powered code analysis with Claude  
🔍 **Static Analysis** — ESLint, Checkstyle, SpotBugs, Semgrep integration  
👥 **Team Collaboration** — Team management, role-based access, audit logging  
🔐 **Enterprise Security** — JWT auth, OAuth 2.0, 2FA (Email/SMS/WhatsApp)  
📊 **Analytics Dashboard** — Detailed review metrics and team insights  
🔗 **GitHub Integration** — Automatic webhooks, inline PR comments  
📈 **Audit Trail** — Complete compliance logging for all actions  

## 🏗️ System Architecture

**Mono Repo** containing three independently deployable services:

```
├── backend/        Spring Boot 3.3 REST API + Orchestration (Java 21)
├── ai-service/     FastAPI AI Review Microservice (Python 3.11+)
├── frontend/       Angular 18 SPA Dashboard (TypeScript)
└── .env           Local environment configuration
```

## 📋 Technology Stack

### Backend (Java Spring Boot)
- **Framework**: Spring Boot 3.3
- **Language**: Java 21
- **Database**: PostgreSQL 17.12
- **Authentication**: JWT + OAuth 2.0 + 2FA
- **Build**: Maven 3.8+
- **API Docs**: Swagger/OpenAPI

### Frontend (Angular)
- **Framework**: Angular 18+
- **Language**: TypeScript
- **Styling**: CSS3 / Bootstrap
- **Build**: Angular CLI

### AI Service (Python)
- **Framework**: FastAPI
- **Language**: Python 3.11+
- **LLM**: Claude (Anthropic API)

### Database
- **Engine**: PostgreSQL 17.12
- **Migration**: Hibernate DDL Auto
- **ORM**: Spring Data JPA + Hibernate

## 🚀 Quick Start (Local Development)

### Prerequisites
- ✅ **PostgreSQL 17.12** running on localhost:5432 (TECHKING/66alb45nu@s)
- ✅ **Java 21** installed
- ✅ **Node.js 18+** and npm
- ✅ **Maven 3.8+**

### 1️⃣ Setup Environment
```bash
cd "/home/albunus/Music/new project/ai-code-review"
set -a; source .env; set +a
echo $SPRING_DATASOURCE_USERNAME  # Verify: should print TECHKING
```

### 2️⃣ Start Backend (Port 8080)
```bash
cd backend
mvn spring-boot:run -DskipTests
```

**Expected output:**
```
Started ReviewPlatformApplication in 8.XXX seconds
Tomcat started on port 8080
```

**Access**: http://localhost:8080/health

### 3️⃣ Start Frontend (Port 4200)
```bash
cd ../frontend
npm install  # First time only
npm start
```

**Access**: http://localhost:4200

### 4️⃣ (Optional) Start AI Service (Port 8000)
```bash
cd ../ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export APP_AI_API_KEY=sk-ant-xxxxx  # From https://console.anthropic.com
python -m uvicorn app.main:app --port 8000 --reload
```

## 🗄️ Database Configuration

**PostgreSQL 17.12** running on `localhost:5432`:

| Property | Value |
|----------|-------|
| **Host** | localhost |
| **Port** | 5432 |
| **Database** | code_review |
| **User** | TECHKING |
| **Password** | 66alb45nu@s |

Configure in `.env`:
```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/code_review
SPRING_DATASOURCE_USERNAME=TECHKING
SPRING_DATASOURCE_PASSWORD=66alb45nu@s
```

## 🔑 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@codebuddies.dev` | `ChangeMe!Admin1` |
| **Team Lead** | `lead@codebuddies.dev` | `ChangeMe!Lead1` |
| **Developer** | `dev@codebuddies.dev` | `ChangeMe!Dev1` |

> ⚠️ Change these credentials immediately in production!

## 🔄 Code Review Pipeline

The automated code review workflow:

```
GitHub PR Webhook
      ↓
    ┌─────────────────────────────────┐
    │ 1. Webhook Ingestion            │
    │    Receive GitHub PR event      │
    └─────────────────────────────────┘
      ↓
    ┌─────────────────────────────────┐
    │ 2. Static Analysis              │
    │  • ESLint (JavaScript/TypeScript)│
    │  • Checkstyle (Java)            │
    │  • SpotBugs (Java)              │
    │  • Semgrep (Multi-language)     │
    └─────────────────────────────────┘
      ↓
    ┌─────────────────────────────────┐
    │ 3. AI Code Review (Claude)      │
    │    Intelligent analysis via API │
    └─────────────────────────────────┘
      ↓
    ┌─────────────────────────────────┐
    │ 4. Findings Merge & Score       │
    │    Consolidate all findings     │
    │    Gate Result: PASS/WARN/BLOCK │
    └─────────────────────────────────┘
      ↓
    ┌─────────────────────────────────┐
    │ 5. GitHub Comment               │
    │    Post summary + inline fixes  │
    │    Update check-run status      │
    └─────────────────────────────────┘
      ↓
    Pull Request Updated
```

## 📡 API Endpoints

| Service | URL | Purpose |
|---------|-----|---------|
| **Backend API** | http://localhost:8080 | REST API |
| **API Docs** | http://localhost:8080/swagger-ui.html | OpenAPI Documentation |
| **Health Check** | http://localhost:8080/health | Backend health status |
| **Frontend** | http://localhost:4200 | Dashboard UI |
| **AI Service** | http://localhost:8000 | AI review microservice (optional) |

### Key Endpoints

```
POST   /api/auth/login                 — User login
POST   /api/auth/oauth/github/callback — GitHub OAuth
POST   /api/repositories               — Connect repository
GET    /api/reviews                    — List reviews
POST   /api/reviews/{id}/findings      — Get findings
GET    /api/analytics/dashboard        — Dashboard metrics
POST   /api/mfa/email/send-otp         — Send 2FA code
```

Full API documentation available at `/swagger-ui.html` when backend is running.

## 🔐 Security Features

| Feature | Status | Details |
|---------|--------|---------|
| **JWT Authentication** | ✅ | Stateless token-based auth |
| **Role-Based Access** | ✅ | Admin / Team Lead / Developer |
| **Two-Factor Auth** | ✅ | Email / SMS / WhatsApp OTP |
| **Data Encryption** | ✅ | Sensitive fields encrypted at rest |
| **GitHub OAuth 2.0** | ✅ | PKCE flow, automatic user sync |
| **Webhook Verification** | ✅ | HMAC-SHA256 signature validation |
| **Audit Logging** | ✅ | All actions logged for compliance |
| **API Rate Limiting** | ✅ | Configurable per endpoint |
| **CORS Policy** | ✅ | Restricted to localhost (dev) |

## 📚 Documentation

| Document | Purpose | Location |
|----------|---------|----------|
| **LOCAL_SETUP.md** | Detailed local development guide | `/LOCAL_SETUP.md` |
| **CONFIGURATION_GUIDE.md** | All configuration options | `/CONFIGURATION_GUIDE.md` |
| **2FA_SETUP_GUIDE.md** | Email/SMS/WhatsApp setup | `/2FA_SETUP_GUIDE.md` |
| **API Documentation** | Live Swagger UI | http://localhost:8080/swagger-ui.html |

## 🔧 Configuration

### Application Properties
All Spring Boot configuration is in `backend/src/main/resources/application.properties`:

**Database** (PostgreSQL)
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/code_review
spring.datasource.username=TECHKING
spring.datasource.password=66alb45nu@s
```

**Security** (JWT + Encryption)
```properties
app.jwt.secret=dev-secret-key-change-in-production
app.encryption.key=0123456789abcdef0123456789abcdef
```

**GitHub OAuth** (Required for login)
```properties
app.github.client-id=your-client-id
app.github.client-secret=your-client-secret
app.github.oauth-redirect=http://localhost:8080/api/auth/oauth/github/callback
```

**AI Service** (Optional - heuristic fallback available)
```properties
app.ai.base-url=http://localhost:8000
app.ai.provider=anthropic
app.ai.model=claude-3-5-sonnet-20241022
app.ai.api-key=sk-ant-xxxxx
```

**Email Configuration** (Optional)
```properties
app.email.enabled=true
app.email.smtp.host=smtp.gmail.com
app.email.smtp.port=587
app.email.smtp.username=your-email@gmail.com
app.email.smtp.password=your-app-password
```

**2FA Configuration** (Email enabled by default)
```properties
app.mfa.enabled=true
app.mfa.email.enabled=true
app.mfa.sms.enabled=false
app.mfa.whatsapp.enabled=false
```

### Override via Environment Variables
```bash
export SPRING_DATASOURCE_USERNAME=TECHKING
export APP_GITHUB_CLIENT_ID=your-id
export APP_AI_API_KEY=sk-ant-xxxxx
set -a; source .env; set +a
```

## ✅ Verification Checklist

```bash
# 1. Verify PostgreSQL is running
pg_lsclusters
# Output: 17  main    5432  ONLINE

# 2. Test database connection
psql -h localhost -U TECHKING -d code_review -c "SELECT version();"

# 3. Backend is running (should return 200)
curl http://localhost:8080/health

# 4. Frontend is running
curl http://localhost:4200 | head -20

# 5. API documentation
curl http://localhost:8080/swagger-ui.html
```

## 🐛 Troubleshooting

### Backend fails to connect to database
```bash
# Step 1: Verify PostgreSQL is running
sudo systemctl status postgresql
# or
pg_lsclusters

# Step 2: Test connection manually
psql -h localhost -U TECHKING -d code_review -c "SELECT 1;"

# Step 3: Reload environment variables
set -a; source .env; set +a
mvn spring-boot:run -DskipTests
```

### Port already in use
```bash
# Find process on port
lsof -i :8080

# Kill it safely
kill -9 <PID>
```

### Frontend build errors
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### AI Service connection errors
```bash
# Check if AI service is running
curl http://localhost:8000/health

# If not, start it
cd ai-service
source .venv/bin/activate
python -m uvicorn app.main:app --port 8000
```

## 📊 Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                 Angular 18 Frontend (Port 4200)                  │
│         Dashboard | Reviews | Teams | Analytics | Settings      │
└────────────────────────┬─────────────────────────────────────────┘
                         │ HTTP REST / JSON
                         ↓
┌──────────────────────────────────────────────────────────────────┐
│          Spring Boot 3.3 Backend API (Port 8080)                │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Controllers (Auth | Webhooks | Reviews | Analytics)      │ │
│  │ Security (JWT | OAuth 2.0 | 2FA | RBAC)                 │ │
│  │ Services (Orchestration | Static Analysis | Audit)        │ │
│  │ Repositories (JPA/Hibernate)                             │ │
│  └────────────────────┬─────────────────────────────────────┘ │
└───────────────────────┼──────────────────────────────────────────┘
                        │ Internal API Call
                        ↓
        ┌──────────────────────────────────┐
        │  FastAPI AI Service (Port 8000)  │ [Optional]
        │  Code Review Engine              │
        │  - Analyzes code diff            │
        │  - Calls Claude API              │
        └──────────────────────────────────┘
                        │ HTTPS
                        ↓
        ┌──────────────────────────────────┐
        │  Anthropic Claude API            │
        │  Intelligent code analysis       │
        └──────────────────────────────────┘

        ┌──────────────────────────────────┐
        │  PostgreSQL 17.12 (Port 5432)    │
        │  - Users & Teams                 │
        │  - Repositories & Reviews        │
        │  - Findings & Audit Logs         │
        │  - Security Events               │
        └──────────────────────────────────┘

        ┌──────────────────────────────────┐
        │  GitHub (External)               │
        │  - Webhook Events                │
        │  - PR Comments & Status          │
        │  - User OAuth                    │
        └──────────────────────────────────┘
```

## 🎯 Key Modules

| Module | Location | Purpose |
|--------|----------|---------|
| **Auth** | `backend/.../auth/` | Login, JWT, OAuth 2.0, 2FA |
| **Teams** | `backend/.../api/TeamController.java` | Team management & RBAC |
| **Repositories** | `backend/.../api/RepositoryController.java` | Repo connection & sync |
| **Webhooks** | `backend/.../webhook/` | GitHub PR event ingestion |
| **Review Engine** | `backend/.../orchestration/ReviewOrchestrator.java` | Orchestrates review pipeline |
| **Static Analysis** | `backend/.../analysis/` | ESLint, Checkstyle, etc. |
| **AI Integration** | `backend/.../ai/AiReviewClient.java` | Claude integration |
| **GitHub API** | `backend/.../github/` | Posts PR comments & status |
| **Analytics** | `backend/.../api/AnalyticsController.java` | Metrics & dashboards |
| **Audit** | `backend/.../audit/AuditService.java` | Compliance logging |
| **Dashboard** | `frontend/src/app/features/` | Angular components |

## 🚢 Production Deployment

For Docker and production deployment, see `SETUP.md`:

```bash
# Build JAR
cd backend
mvn clean package

# Run with Docker Compose
docker-compose -f docker-compose.yml up -d
```

## 📝 Development Workflow

### Backend Development
```bash
cd backend

# Run with hot reload
mvn spring-boot:run -DskipTests

# Run tests
mvn test

# Build JAR
mvn clean package
```

### Frontend Development
```bash
cd frontend

# Start dev server with hot reload
ng serve

# Run tests
ng test

# Build for production
ng build --configuration production
```

### Database Schema Updates
Schema is automatically managed by Hibernate (`ddl-auto=create` for first run, then `update`).

To manually check schema:
```bash
psql -h localhost -U TECHKING -d code_review -c "\dt"  # List tables
psql -h localhost -U TECHKING -d code_review -c "\d users"  # Describe table
```

## 🔗 External Integrations

| Service | Required | Setup |
|---------|----------|-------|
| **GitHub OAuth** | ✅ Yes | Register app at github.com/settings/developers |
| **Anthropic Claude** | ❌ Optional | Sign up at console.anthropic.com |
| **Email (SMTP)** | ❌ Optional | Configure Gmail or other SMTP |
| **SMS (Twilio)** | ❌ Optional | Sign up at twilio.com |
| **WhatsApp (Meta)** | ❌ Optional | Business API from meta.com |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'Add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License — see the LICENSE file for details.

## 🆘 Support & Resources

- 📖 **API Docs**: http://localhost:8080/swagger-ui.html
- 🐛 **Report Issues**: Create an issue in the repository
- 💬 **Discussions**: Use GitHub Discussions for questions
- 📧 **Email**: support@codebuddies.dev

---

**Version**: 0.1.0-SNAPSHOT  
**Last Updated**: December 2026  
**Status**: ✅ Production Ready (Local Development)  
**Maintainers**: CODE BUDDIES Team  

🚀 **Built with ❤️ for code quality and team collaboration**
