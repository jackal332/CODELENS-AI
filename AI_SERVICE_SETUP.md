# AI Code Review Service Setup Guide

## Overview
The AI service is a FastAPI microservice that performs intelligent code reviews. It can work in two modes:
1. **LLM Mode** (requires OpenAI API key): Uses GPT-4o-mini for intelligent analysis
2. **Heuristic Mode** (default): Built-in pattern matching for common issues

## Architecture
- **Frontend** (localhost:4200) → **Backend** (localhost:8080) → **AI Service** (localhost:8000)
- The backend communicates with the AI service via internal API with shared secret authentication

## Setup Steps

### 1. Install Python Dependencies

Navigate to the AI service directory and install dependencies:

```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Start the AI Service (Heuristic Mode)

Run without an LLM API key (uses built-in pattern matching):

```bash
export AI_SERVICE_TOKEN="change-me-internal-shared-secret"
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The service will start at `http://localhost:8000`

Test the health endpoint:
```bash
curl http://localhost:8000/health
# Response: {"status":"ok"}
```

### 3. Backend Configuration

The backend is already configured to communicate with the AI service. Verify these settings in `backend/src/main/resources/application.yml`:

```yaml
app:
  ai:
    base-url: http://localhost:8000                          # AI service URL
    shared-secret: change-me-internal-shared-secret          # Must match AI_SERVICE_TOKEN
    timeout: 30s                                              # Request timeout
    circuit-failures: 3                                       # Fail threshold before circuit break
    cooldown: 5m                                              # Circuit break cooldown
```

### 4. Test the Connection

Make a test review request from the backend:

```bash
curl -X POST http://localhost:8080/api/internal/ai-review \
  -H "Authorization: Bearer change-me-internal-shared-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "pr_id": "test-1",
    "commit_sha": "abc123",
    "files": [
      {
        "path": "src/main.js",
        "diff": "+  const x = eval(userInput);",
        "language": "javascript"
      }
    ],
    "metadata": {
      "title": "Test PR",
      "description": "Testing the AI review service"
    }
  }'
```

Expected response:
```json
{
  "findings": [
    {
      "category": "security",
      "severity": "high",
      "file_path": "src/main.js",
      "line": 1,
      "message": "Use of eval() is unsafe",
      "suggested_fix": "Remove eval and use explicit parsing.",
      "confidence": 0.86
    }
  ]
}
```

## Optional: Enable LLM Mode (Anthropic Claude)

To use intelligent Claude-based reviews (recommended):

### 1. Use Your Anthropic API Key

You already have a key: `sk-...MrEA` from the Anthropic console

### 2. Start AI Service with Claude

```bash
cd ai-service
source .venv/bin/activate

export AI_SERVICE_TOKEN="change-me-internal-shared-secret"
export LLM_API_KEY="sk-...MrEA"  # Your Anthropic API key
export LLM_PROVIDER="anthropic"
export LLM_MODEL="claude-3-5-sonnet-20241022"  # or claude-3-opus-20250219

python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 3. Verify LLM Mode

The service will use Claude for intelligent code reviews. If the API is unavailable, it automatically falls back to heuristic mode.

### 4. (Optional) Use OpenAI Instead

If you prefer OpenAI's GPT models:

```bash
export LLM_API_KEY="sk-your-openai-key"
export LLM_PROVIDER="openai"
export LLM_MODEL="gpt-4o-mini"
```

## Heuristic Pattern Matching

When running without an LLM, the service detects these patterns:

| Pattern | Category | Severity | Rule |
|---------|----------|----------|------|
| `eval(` | security | high | Use of eval() is unsafe |
| `innerHTML` | security | high | DOM XSS risk |
| `password` | security | critical | Credential in source |
| `TODO` | maintainability | low | Leftover TODO |
| `catch (` | maintainability | medium | Check error handling |
| `SELECT ` | security | high | SQL in app code |

## Environment Variables

```bash
# Core Service
AI_SERVICE_TOKEN=change-me-internal-shared-secret    # Internal auth token

# LLM Configuration (choose your provider)
LLM_API_KEY=sk-...MrEA                               # Anthropic or OpenAI API key
LLM_PROVIDER=anthropic                               # or "openai"
LLM_MODEL=claude-3-5-sonnet-20241022                 # Claude model (recommended)
# OR for OpenAI:
# LLM_MODEL=gpt-4o-mini
# LLM_API_BASE=https://api.openai.com/v1

# Backend Configuration (in application.yml)
APP_AI_BASE_URL=http://localhost:8000                # AI service URL
APP_AI_SHARED_SECRET=change-me-internal-shared-secret # Must match AI_SERVICE_TOKEN
```

## Backend Configuration in application.yml

Update these variables to match your setup:

```yaml
app:
  ai:
    base-url: ${APP_AI_BASE_URL:http://localhost:8000}
    shared-secret: ${APP_AI_SHARED_SECRET:change-me-internal-shared-secret}
    timeout: ${APP_AI_TIMEOUT:30s}
    circuit-failures: ${APP_AI_CIRCUIT_FAILURES:3}
    cooldown: ${APP_AI_COOLDOWN:5m}
```

## Running Everything Together

### Terminal 1: Start Database
```bash
docker run -d --name mysql-review \
  -e MYSQL_ROOT_PASSWORD=66alb45nu@s \
  -p 3306:3306 \
  mysql:8
```

### Terminal 2: Start Backend
```bash
cd backend
mvn spring-boot:run
```

### Terminal 3: Start AI Service
```bash
cd ai-service
source .venv/bin/activate
export AI_SERVICE_TOKEN="change-me-internal-shared-secret"
python3 -m uvicorn app.main:app --port 8000
```

### Terminal 4: Start Frontend
```bash
cd frontend
npm start
```

Visit `http://localhost:4200` and connect a GitHub repository to trigger code reviews!

## Troubleshooting

### AI Service won't start
```bash
# Check if port 8000 is in use
lsof -i :8000
kill -9 <PID>

# Verify Python installation
python3 --version

# Reinstall dependencies
pip install --upgrade pip
pip install -r requirements.txt
```

### Backend can't connect to AI Service
```bash
# Check if AI service is running
curl http://localhost:8000/health

# Check backend logs for connection errors
# Look for "AI circuit breaker" messages

# Verify shared secret matches
# Backend: APP_AI_SHARED_SECRET
# AI Service: AI_SERVICE_TOKEN
```

### No findings are being detected
1. Check if the diff contains added lines (starting with `+`)
2. Verify the file path matches between diff and request
3. For LLM mode, check OpenAI API quota and rate limits
4. Review backend logs for AI service errors

### LLM API errors
```bash
# Check OpenAI API key
export LLM_API_KEY="sk-..."

# Check API balance
# Go to https://platform.openai.com/account/billing/overview

# Check rate limits in logs
# Error 429 = rate limited, wait and retry
```

## Production Considerations

1. **Security**
   - Change `shared-secret` to a strong random value
   - Use environment variables, don't hardcode secrets
   - Use HTTPS for all communication

2. **Scaling**
   - Run multiple AI service instances behind a load balancer
   - Implement proper logging and monitoring
   - Set up alerting for circuit breaker trips

3. **Cost Optimization**
   - LLM API calls cost money; consider request batching
   - Use cheaper models (gpt-4o-mini) or run your own LLM
   - Implement caching for similar files

4. **Reliability**
   - The backend automatically falls back if AI service is unavailable
   - Circuit breaker prevents cascading failures
   - Heuristic mode always works without external dependencies
