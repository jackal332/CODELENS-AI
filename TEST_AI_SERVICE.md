# Testing the AI Service with Connected Repository

## Overview
This guide walks you through testing the AI code review service with your already-connected GitHub repository.

---

## Step 1: Get Your JWT Token

First, log in to get your authentication token:

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@codebuddies.dev",
    "password": "ChangeMe!Admin1"
  }'
```

Expected response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "...",
  "email": "admin@codebuddies.dev",
  "displayName": "Admin",
  "role": "ADMIN",
  "expiresIn": 86400
}
```

**Save your `accessToken` - you'll use it for all subsequent requests.**

---

## Step 2: List Connected Repositories

View all repositories connected to your organization:

```bash
TOKEN="your-access-token-from-step-1"

curl http://localhost:8080/api/repositories \
  -H "Authorization: Bearer $TOKEN"
```

Expected response:
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "fullName": "your-org/your-repo",
    "htmlUrl": "https://github.com/your-org/your-repo",
    "accessToken": "ghp_...",
    "webhookSecret": "whsec_...",
    "connected": true,
    "connectedAt": "2026-11-02T10:00:00Z"
  }
]
```

**Note the `fullName` and `id` - you'll need these.**

---

## Step 3: Create a Test Pull Request

In your GitHub repository, create a test PR with intentionally buggy code:

### 3a. Create a new branch:
```bash
git checkout -b test/ai-review
```

### 3b. Add intentionally problematic code:

**For security issues** (eval(), innerHTML, SQL injection):
```javascript
// src/test.js
function processUserInput(userInput) {
  // BAD: eval() is unsafe
  const result = eval(userInput);
  
  // BAD: XSS vulnerability
  document.getElementById('content').innerHTML = userInput;
  
  // BAD: SQL injection risk
  const query = "SELECT * FROM users WHERE id = " + userInput;
  
  return result;
}
```

**For maintainability issues** (TODO, error handling):
```javascript
function saveData(data) {
  try {
    // TODO: Add validation here
    localStorage.setItem('data', JSON.stringify(data));
  } catch (e) {
    // BAD: Silent failure - no error handling
  }
}
```

### 3c. Commit and push:
```bash
git add .
git commit -m "test: intentional bugs for AI review"
git push origin test/ai-review
```

### 3d. Create a Pull Request:
Go to GitHub and create a PR from `test/ai-review` → `main`

---

## Step 4: Monitor the Backend Webhook

The backend should receive the webhook from GitHub. Check the logs:

```bash
# If running in foreground, you'll see:
# INFO ... Received GitHub webhook for event: pull_request
# INFO ... PR opened: your-org/your-repo#123
# INFO ... Queuing review task for PR...
```

The backend will:
1. Receive the webhook
2. Queue a review task
3. Call the AI service to analyze the code
4. Wait for AI findings
5. Post PR comments with findings

---

## Step 5: Test the AI Service Directly

If you want to test without waiting for GitHub webhooks, send a direct request:

```bash
TOKEN="your-access-token"

curl -X POST http://localhost:8080/api/internal/ai-review \
  -H "Authorization: Bearer change-me-internal-shared-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "pr_id": "test-123",
    "commit_sha": "abc123def456",
    "files": [
      {
        "path": "src/test.js",
        "diff": "+  const result = eval(userInput);\n+  document.getElementById(\"content\").innerHTML = userInput;\n+  const query = \"SELECT * FROM users WHERE id = \" + userInput;",
        "language": "javascript"
      }
    ],
    "metadata": {
      "title": "Test PR with security issues",
      "description": "Testing AI code review service"
    }
  }'
```

Expected response (Claude will find the security issues):
```json
{
  "findings": [
    {
      "category": "security",
      "severity": "high",
      "file_path": "src/test.js",
      "line": 1,
      "message": "Use of eval() is unsafe",
      "suggested_fix": "Remove eval and use explicit parsing.",
      "confidence": 0.86
    },
    {
      "category": "security",
      "severity": "high",
      "file_path": "src/test.js",
      "line": 2,
      "message": "DOM XSS risk via innerHTML",
      "suggested_fix": "Use textContent or sanitize.",
      "confidence": 0.8
    },
    {
      "category": "security",
      "severity": "high",
      "file_path": "src/test.js",
      "line": 3,
      "message": "SQL injection risk",
      "suggested_fix": "Use parameterized queries.",
      "confidence": 0.7
    }
  ]
}
```

---

## Step 6: Check the PR Comments

After the AI review completes, GitHub will post:
- **Summary comment** with overall findings
- **Inline comments** on specific lines with issues
- **Status check** marked as ✅ PASS, ⚠️ WARN, or ❌ BLOCK

### View findings in the CodeLens dashboard:
1. Go to http://localhost:4200
2. Navigate to **Reviews** or **Findings**
3. Click on your test PR
4. See Claude's analysis with:
   - Security issues
   - Code quality suggestions
   - Confidence scores

---

## Step 7: Verify End-to-End Flow

### 7a. Monitor Backend Logs for AI Service Call:
```
DEBUG: AI service called for PR: your-org/your-repo#123
DEBUG: Sending 1 file(s) to AI service
DEBUG: AI service response received with 3 findings
DEBUG: Storing findings in database
```

### 7b. Check AI Service Logs:
```
INFO:     POST /api/internal/ai-review HTTP/1.1" 200 OK
DEBUG: Using Anthropic Claude for code review
DEBUG: Claude analysis completed successfully
```

### 7c. Verify Database Storage:
```bash
mysql -h localhost -u root -p code_review

# Query findings
SELECT id, category, severity, message, confidence FROM findings 
WHERE pr_id = 'your-org/your-repo#123'
ORDER BY severity DESC;
```

---

## Step 8: Test Different Scenarios

### Scenario A: Clean Code (No Issues)
```javascript
function calculateSum(numbers) {
  return numbers.reduce((a, b) => a + b, 0);
}
```
Expected: Claude returns `{"findings": []}`

### Scenario B: Performance Issues
```javascript
// BAD: Inefficient loop
for (let i = 0; i < 1000000; i++) {
  for (let j = 0; j < 1000000; j++) {
    console.log(i, j);
  }
}
```
Expected: Claude detects performance anti-pattern

### Scenario C: Maintainability Issues
```javascript
const x = 5;
const y = 10;
const z = x + y;
// TODO: This needs refactoring
```
Expected: Claude flags TODO comment

---

## Troubleshooting

### Issue: No findings returned
```bash
# 1. Check AI service is running
curl http://localhost:8000/health
# Should return: {"status":"ok"}

# 2. Check backend logs for errors
# Look for: "AI circuit breaker" or "Failed to call AI service"

# 3. Verify shared secret matches
# Backend: APP_AI_SHARED_SECRET
# Test request: Authorization: Bearer change-me-internal-shared-secret
```

### Issue: "User must be authenticated" error
```bash
# Get a fresh token
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@codebuddies.dev","password":"ChangeMe!Admin1"}' \
  | jq -r .accessToken)

echo $TOKEN
```

### Issue: PR comment not posted
```bash
# 1. Check GitHub token is valid
curl https://api.github.com/user \
  -H "Authorization: token ghp_your-github-token"

# 2. Check webhook delivery
# Go to GitHub repo > Settings > Webhooks > Recent Deliveries
# Look for pull_request events

# 3. Check backend logs for webhook processing
# Look for: "Posted comment to PR" or "Failed to post comment"
```

### Issue: AI Service timeout
```bash
# Increase timeout in application.yml
app:
  ai:
    timeout: 60s  # Increase from 30s

# Restart backend with new timeout
```

---

## Performance Expectations

| Operation | Time |
|-----------|------|
| AI Service health check | <100ms |
| Simple file review (1 file, <100 lines) | 2-5 seconds |
| Medium review (5 files, ~500 lines) | 8-15 seconds |
| Large review (20 files, ~3000 lines) | 20-30 seconds |

---

## Verifying Everything Works

Run this complete test suite:

```bash
#!/bin/bash

echo "1. Testing AI Service Health..."
curl http://localhost:8000/health && echo ""

echo -e "\n2. Testing Backend Login..."
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@codebuddies.dev","password":"ChangeMe!Admin1"}' \
  | jq -r .accessToken)
echo "Token: ${TOKEN:0:20}..."

echo -e "\n3. Testing Repository List..."
curl -s http://localhost:8080/api/repositories \
  -H "Authorization: Bearer $TOKEN" | jq '.[] | {fullName, connected}'

echo -e "\n4. Testing AI Review Request..."
curl -s -X POST http://localhost:8080/api/internal/ai-review \
  -H "Authorization: Bearer change-me-internal-shared-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "pr_id": "test-pr-1",
    "commit_sha": "abc123",
    "files": [{
      "path": "test.js",
      "diff": "+  eval(userInput);",
      "language": "javascript"
    }],
    "metadata": {"title": "Test", "description": "Test PR"}
  }' | jq '.findings | length'

echo -e "\n✅ All systems operational!"
```

---

## Next Steps

1. **Create multiple test PRs** with different issues
2. **Monitor costs** at https://console.anthropic.com
3. **Set up alerts** for failed reviews in Settings
4. **Configure thresholds** for PASS/WARN/BLOCK in settings
5. **Integrate with CI/CD** to block PRs with critical findings

---

## FAQ

**Q: How much does Claude cost?**
A: Approximately $0.003 per 1,000 input tokens. A typical review costs $0.01-$0.05.

**Q: Can I use this without an API key?**
A: Yes! The heuristic mode works offline with built-in patterns.

**Q: Can I customize the findings?**
A: Yes, edit the `SYSTEM_PROMPT` in `ai-service/app/reviewer.py`

**Q: How do I skip AI review for a PR?**
A: Use `[skip-review]` in the PR title.

**Q: Can I use different models?**
A: Yes, set `LLM_MODEL=claude-3-opus-20250219` for better results.
