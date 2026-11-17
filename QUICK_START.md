# Quick Start Guide - AI Code Review Platform

## 🚀 Get Everything Running in 4 Steps

### Step 1: Start the Database

```bash
docker run -d --name mysql-review \
  -e MYSQL_ROOT_PASSWORD=66alb45nu@s \
  -p 3306:3306 \
  mysql:8
```

Or if using Docker Compose:
```bash
docker-compose up -d mysql
```

### Step 2: Start the Backend

```bash
cd backend
mvn spring-boot:run
```

The backend will start at **http://localhost:8080**

### Step 3: Start the AI Service (with Claude)

**Linux/Mac:**
```bash
cd ai-service
source .venv/bin/activate
export LLM_API_KEY="sk-...MrEA"  # Your Anthropic API key
export LLM_PROVIDER="anthropic"
export LLM_MODEL="claude-3-5-sonnet-20241022"
export AI_SERVICE_TOKEN="change-me-internal-shared-secret"
python3 -m uvicorn app.main:app --port 8000
```

**Windows:**
```bash
cd ai-service
.venv\Scripts\activate.bat
set LLM_API_KEY=sk-...MrEA
set LLM_PROVIDER=anthropic
set LLM_MODEL=claude-3-5-sonnet-20241022
set AI_SERVICE_TOKEN=change-me-internal-shared-secret
python3 -m uvicorn app.main:app --port 8000
```

**Or use the startup script:**
```bash
# Linux/Mac
chmod +x start-ai-service.sh
./start-ai-service.sh

# Windows
start-ai-service.bat
```

The AI service will start at **http://localhost:8000**

### Step 4: Start the Frontend

```bash
cd frontend
npm install  # First time only
npm start
```

The frontend will open at **http://localhost:4200**

---

## 🔐 Login

Use these default credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@codebuddies.dev | ChangeMe!Admin1 |
| Team Lead | lead@codebuddies.dev | ChangeMe!Lead1 |
| Developer | dev@codebuddies.dev | ChangeMe!Dev1 |

---

## 🔗 Connect GitHub

1. Go to **Profile** → **Connected Accounts**
2. Click **Connect GitHub**
3. Authorize the app in GitHub
4. Your GitHub account will be connected

---

## 📝 Test the AI Review

1. Connect a GitHub repository
2. Create a pull request with some code
3. The backend will automatically:
   - Receive the webhook
   - Send code to the AI service
   - Claude will analyze the code
   - Post findings as PR comments

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if port 8080 is in use
lsof -i :8080  # Mac/Linux
netstat -ano | findstr :8080  # Windows

# Kill the process
kill -9 <PID>  # Mac/Linux
taskkill /PID <PID> /F  # Windows
```

### AI Service won't start
```bash
# Check Python installation
python3 --version

# Install dependencies
pip install -r ai-service/requirements.txt

# Verify Claude API key
echo $LLM_API_KEY  # Should show your sk-... key
```

### Frontend won't start
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules package-lock.json

# Reinstall
npm install
npm start
```

### Backend can't connect to AI Service
```bash
# Check if AI service is running
curl http://localhost:8000/health

# Verify the shared secret matches:
# Backend: APP_AI_SHARED_SECRET=change-me-internal-shared-secret
# AI Service: AI_SERVICE_TOKEN=change-me-internal-shared-secret
```

---

## 📊 System Architecture

```
┌─────────────┐
│  Frontend   │  Angular 18 @ localhost:4200
│  (4200)     │
└──────┬──────┘
       │ HTTP/REST
       ↓
┌─────────────────────────────┐
│  Spring Boot Backend        │  localhost:8080
│  - OAuth, JWT, REST APIs    │
│  - PR Webhook Processing    │
│  - Static Analysis          │
└──────┬──────────────────────┘
       │ Internal API
       ↓
┌──────────────────────────────┐
│  FastAPI AI Service          │  localhost:8000
│  - Claude API Integration    │
│  - Code Review Analysis      │
│  - Heuristic Fallback        │
└──────────────────────────────┘
       │ HTTPS
       ↓
┌──────────────────────────────┐
│  Anthropic Claude API        │
│  - Intelligent Code Review   │
└──────────────────────────────┘

┌──────────────────────────────┐
│  MySQL Database              │  localhost:3306
│  - Users, Repos, Findings    │
└──────────────────────────────┘
```

---

## 🚀 Running Services Check

After starting all services, verify everything is running:

```bash
# Check Backend
curl http://localhost:8080/api/me \
  -H "Authorization: Bearer <your-jwt-token>"

# Check AI Service
curl http://localhost:8000/health

# Check Frontend
curl http://localhost:4200
```

---

## 📚 Additional Resources

- **Setup Details**: See `AI_SERVICE_SETUP.md`
- **API Documentation**: Backend provides Swagger UI at `/swagger-ui.html`
- **Database**: View with `mysql -h localhost -u root -p code_review`

---

## ⚡ Tips

- **First time setup takes ~5 minutes** (installing dependencies, starting services)
- **Claude API calls cost money** - monitor usage at https://console.anthropic.com
- **Heuristic mode works without API key** - falls back automatically if Claude is unavailable
- **Keep `AI_SERVICE_TOKEN` secure** - change in production

---

## 🎯 Next Steps

1. Create a test repository
2. Connect it to CodeLens AI
3. Create a PR with intentional bugs
4. Watch Claude review your code in real-time!

Happy coding! 🎉
